import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { campaignImageBucket, campaignImageQuotaReason, campaignOriginalBucket } from '@vagabond/contracts/assets'
import type { ImageTicket } from '@vagabond/contracts/assets'
import { campaignDeskWriteBytes } from '@vagabond/contracts/campaign-transfer'
import { handleRequest } from '@vagabond/server/router'
import type { SupabaseEnvironment } from '@vagabond/server/supabase'
import { loadCampaignDesk, sendCampaignDesk } from '../../apps/web/src/cloud/campaign-transfer'
import type { CampaignTransfer } from '../../apps/web/src/cloud/campaign-transfer'
import { diffCloudDesk, patchCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmTable, newSession, patchGmEncounter } from '@vagabond/domain/gm-table'
import { initializeCampaignDatabase, isolatedCampaignEnvironment as environment, isolatedCampaignStorage, queryCampaignDatabase, startIsolatedIdentity } from '../fixtures/isolated-campaign'
import { presentationFixture } from '../fixtures/gm-presentation'

const owner = '00000000-0000-4000-8000-000000000001'
const player = '00000000-0000-4000-8000-000000000002'
const gm = '00000000-0000-4000-8000-000000000003'
const db = new PGlite()
const assetId = 'c'.repeat(64)

let identity: Awaited<ReturnType<typeof startIsolatedIdentity>>
const api = (path: string, init?: RequestInit, env: SupabaseEnvironment = {}) => {
  const headers = new Headers(init?.headers)
  const account = headers.get('X-Vagabond-Account') ?? owner
  headers.set('Cookie', identity.cookies.get(account)!)
  headers.set('Origin', 'http://localhost')
  return handleRequest(new Request('http://localhost/api/v1' + path, { ...init, headers }), { ...identity.environment, ...env })
}

beforeAll(async () => {
  await initializeCampaignDatabase(db, [owner, player, gm])
  identity = await startIsolatedIdentity(db, [owner, player, gm])
  await db.query('insert into private.hero_directory_admins values ($1), ($2)', [owner, gm])
  await db.query('insert into private.gm_accounts values ($1), ($2)', [owner, gm])
}, 30_000)
afterAll(async () => { await identity?.close(); await db.close() })

async function asDatabaseRole<T>(role: 'vagabond_reader' | 'service_role', task: () => Promise<T>) {
  await db.exec('set role ' + role)
  try { return await task() }
  finally { await db.exec('reset role') }
}

async function mutate(user: string, operation: string, id: string | null, revision: number | null, key: number, payload: unknown) {
  return asDatabaseRole('service_role', async () => {
    const { rows } = await db.query<{ result: { outcome: string; record?: { id: string; revision: number } } }>(
      'select public.apply_campaign_mutation($1, $2, $3, $4, $5, $6, $7::jsonb) as result', [
        user, operation, id, revision, '00000000-0000-4000-8000-' + String(key).padStart(12, '0'),
        'a'.repeat(64), JSON.stringify(payload),
      ],
    )
    return rows[0].result
  })
}

it('restores a campaign with separate encounter updates and reuses a detached map image', () => {
  const { table, encounter, session } = presentationFixture()
  const before = splitCloudDesk({
    ...table,
    mapLibrary: [{ id: assetId, name: 'Ruínas', src: encounter.underlay!.src }],
    sessions: [{ ...session, encounters: session.encounters.map((entry) => entry.id === encounter.id
      ? { ...entry, underlay: { ...encounter.underlay!, assetId } } : entry) }],
  })
  const available = new Map([[assetId, encounter.underlay!.src]])
  const loaded = restoreCloudDesk(before, available)!
  expect(loaded.sessions[0].encounters[0].underlay?.src).toBe(encounter.underlay!.src)
  expect(JSON.stringify(before)).not.toContain('base64')
  expect(restoreCloudDesk(before)).toBeDefined()
  const changed = patchGmEncounter(loaded, session.id, encounter.id, (entry) => ({ ...entry, notes: 'updated' }))
  const after = splitCloudDesk(changed)
  const delta = diffCloudDesk(before, after)
  expect(delta.encounters).toHaveLength(1)
  expect(delta.sessions).toHaveLength(0)
  expect(delta.head).toBeUndefined()
  expect(restoreCloudDesk(patchCloudDesk(before, delta)!, available)).toEqual(changed)
})

it('isolates private desk data, makes writes atomic and retains maps behind role checks', async () => {
  const desk = splitCloudDesk(initialGmTable())
  const created = await mutate(owner, 'create', null, null, 1, { name: 'Campaign', desk: { ...desk, refs: { 1: [1] } } })
  expect(created.outcome).toBe('saved')
  const id = created.record!.id
  for (const [member, role] of [[player, 'player'], [gm, 'gm']]) {
    const result = await asDatabaseRole('service_role', () => db.query<{ result: string }>(
      'select public.set_campaign_member($1, $2, $3, $4) as result', [owner, id, member, role],
    ))
    expect(result.rows[0].result).toBe('saved')
  }
  const heroId = '00000000-0000-4000-8000-000000000022'
  await asDatabaseRole('service_role', async () => {
    await db.query("insert into public.heroes (id, owner_id, name, ancestry_id, class_id, level, ruleset_version, schema_version, state) values ($1,$2,'Vera','elf','druid',1,'Alpha 4',2,'{}')", [heroId, owner])
    const insertion = await db.query<{ result: string }>("select public.set_campaign_hero($1, $2, $3, true, 1, $4::jsonb) as result",
      [owner, id, heroId, JSON.stringify({ id: heroId, name: 'Vera', level: 1, ancestry: 'elf', heroClass: 'druid', hp: 4, mana: 3 })])
    expect(insertion.rows[0].result).toBe('saved')
  })
  expect(await mutate(player, 'save', id, 1, 2, {})).toMatchObject({ outcome: 'forbidden' })
  expect(await mutate(gm, 'save', id, 1, 3, { name: 'Other' })).toMatchObject({ outcome: 'forbidden' })
  expect(await mutate(gm, 'save', id, 1, 4, {
    desk: { sessions: [], encounters: [{ ...desk.encounters[0], state: { ...desk.encounters[0].state, notes: 'secret GM note' } }] },
  })).toMatchObject({ outcome: 'saved', record: { revision: 2 } })
  expect(await mutate(owner, 'archive', id, 1, 5, {})).toMatchObject({ outcome: 'stale', revision: 2 })

  const pending = await asDatabaseRole('service_role', () => db.query<{ result: { outcome: string } }>(
    'select public.reserve_campaign_image($1, $2, $3, $4, $5, $6, 800000, 800000, 800000) as result',
    [gm, id, assetId, 'map.webp', 'image/webp', 1000],
  ))
  expect(pending.rows[0].result.outcome).toBe('pending')
  const assetDesk = { head: { ...desk.head, mapLibrary: [{ id: assetId, name: 'map' }] }, sessions: [], encounters: [] }
  await expect(mutate(owner, 'save', id, 2, 6, { desk: assetDesk })).rejects.toThrow('Unverified campaign asset')
  expect(await asDatabaseRole('service_role', async () => {
    const completion = await db.query<{ result: boolean }>('select public.complete_campaign_image($1, $2, $3, 10, 10) as result', [gm, id, assetId])
    return completion.rows[0].result
  })).toBe(true)
  expect(await mutate(owner, 'save', id, 2, 6, { desk: assetDesk })).toMatchObject({ outcome: 'saved', record: { revision: 3 } })

  await asDatabaseRole('vagabond_reader', async () => {
    for (const user of [player, gm]) {
      await db.query("select set_config('vagabond.account_id', $1, false)", [user])
      const read = await db.query<{ result: unknown }>('select public.read_campaign_desk($1) as result', [id])
      const images = await db.query('select id from public.campaign_assets where campaign_id = $1', [id])
      const party = await db.query<{ result: Record<string, unknown>[] }>('select public.read_campaign_heroes($1) as result', [id])
      if (user === player) {
        expect((await db.query('select id from public.campaigns')).rows).toEqual([{ id }])
        expect(read.rows[0].result).toBeNull()
        expect(images.rows).toEqual([])
        expect(party.rows[0].result[0]).toEqual({ id: heroId, name: 'Vera', level: 1, ancestry: 'elf', heroClass: 'druid' })
        expect((await db.query('select shared_summary from public.campaign_heroes where campaign_id = $1', [id])).rows).toEqual([])
      } else {
        expect(JSON.stringify(read.rows[0].result)).toContain('secret GM note')
        expect(images.rows).toEqual([{ id: assetId }])
        expect(party.rows[0].result[0]).toMatchObject({ name: 'Vera', hp: 4, mana: 3 })
      }
      await expect(db.query('update public.campaigns set owner_id = $1 where id = $2', [user, id])).rejects.toThrow(/permission denied/)
    }
  })
  expect(await mutate(owner, 'archive', id, 3, 7, {})).toMatchObject({ outcome: 'saved', record: { revision: 4 } })
  expect(await mutate(owner, 'restore', id, 4, 8, {})).toMatchObject({ outcome: 'saved', record: { revision: 5 } })
})

it('streams a Unicode backup through the TypeScript API and PostgreSQL without exposing a partial restore', async () => {
  const created = await mutate(owner, 'create', null, null, 11, { name: 'Ruínas', desk: splitCloudDesk(initialGmTable()) })
  const id = created.record!.id
  const path = '/campaigns/' + id
  await asDatabaseRole('service_role', () => db.query('select public.set_campaign_member($1, $2, $3, $4)', [owner, id, player, 'player']))

  const attempt = { id: crypto.randomUUID(), transfer: undefined as CampaignTransfer | undefined }
  const uploadPath = path + '/desk/uploads/' + attempt.id
  let responseLost = false
  let waitingFinalize: (() => void) | undefined
  let resumeFinalize: (() => void) | undefined
  let delayFirstRead = false

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/v1/')) {
      const result = await api(input.slice('/api/v1'.length), init)
      if (init?.method === 'PUT' && result.ok && !responseLost) {
        responseLost = true
        throw new TypeError('Connection failed after staging')
      }
      return result
    }
    return queryCampaignDatabase(db, new Request(input, init), async (name) => {
      if (delayFirstRead && name === 'read_campaign_desk_upload') {
        delayFirstRead = false
        await new Promise<void>((resolve) => { resumeFinalize = resolve; waitingFinalize?.() })
      }
    })
  })

  try {
    const note = '🎲 Árvore '.repeat(5_500)
    const table = initialGmTable()
    table.sessions = Array.from({ length: 28 }, (_, index) => {
      const session = newSession(index + 1, 'Sessão ' + index)
      return { ...session, notes: note, encounters: [{ ...session.encounters[0], notes: note }] }
    })
    const { creature } = presentationFixture()
    const encounter = table.sessions[0].encounters[0]
    encounter.enemies.push({ ...creature, profileId: 'skeleton', hp: 0, remains: 'fire' })
    encounter.tokens.push({ id: 1, enemyId: creature.id, x: 2, y: 1, name: '', kind: 'enemy', color: 'red', symbol: 'skull' })
    const patch = splitCloudDesk(table)
    expect(Buffer.byteLength(JSON.stringify(patch))).toBeGreaterThan(campaignDeskWriteBytes)
    await expect(sendCampaignDesk(path, owner, 1, patch, attempt)).rejects.toThrow('Connection failed')
    const inline = await api(path + '/desk', { headers: { 'X-Vagabond-Account': owner } })
    expect(inline.status).toBe(200)
    expect(inline.headers.get('Content-Type')).toBe('application/json')
    expect(inline.headers.get('Cache-Control')).toBe('private, no-store')
    expect(inline.headers.get('X-Content-Type-Options')).toBe('nosniff')
    const saved = await inline.json()
    expect(saved.campaign).toMatchObject({ name: 'Ruínas', revision: 1 })
    expect(restoreCloudDesk(saved.desk)).toEqual(initialGmTable())

    const finalize = () => api(uploadPath, {
      method: 'POST', headers: { 'X-Vagabond-Account': owner, 'Content-Type': 'application/json', 'Idempotency-Key': attempt.id },
      body: JSON.stringify({ revision: 1 }),
    })
    expect((await finalize()).status).toBe(409)
    await expect(loadCampaignDesk(path + '/unknown', owner)).rejects.toMatchObject({ status: 404 })
    const playerHeaders = { 'X-Vagabond-Account': player, 'Content-Type': 'application/json' }
    expect((await api(path + '/desk?offset=0', { headers: playerHeaders })).status).toBe(404)
    expect((await api(uploadPath, { method: 'PUT', headers: playerHeaders,
      body: JSON.stringify({ revision: 1, index: 0, total: 1, body: '{}' }) })).status).toBe(404)

    delayFirstRead = true
    const stagingRead = new Promise<void>((resolve) => { waitingFinalize = resolve })
    const upload = sendCampaignDesk(path, owner, 1, patch, attempt)
    await Promise.race([stagingRead, upload])
    const committed = await finalize()
    resumeFinalize?.()
    expect(committed.status).toBe(200)
    expect(await committed.json()).toMatchObject({ revision: 2 })
    expect(await upload).toMatchObject({ revision: 2 })
    expect((await finalize()).headers.get('Idempotency-Replayed')).toBe('true')

    const tooLarge = await api(path + '/desk', { headers: { 'X-Vagabond-Account': owner } })
    expect(tooLarge.status).toBe(413)
    expect(await tooLarge.json()).toMatchObject({ error: { code: 'TOO_LARGE' } })
    const data = await loadCampaignDesk(path, owner)
    expect(data.campaign).toMatchObject({ revision: 2, role: 'owner', name: 'Ruínas' })
    expect(restoreCloudDesk(data.desk)).toEqual(table)
    const oldSlice = await api(path + '/desk?offset=240000&revision=1', { headers: { 'X-Vagabond-Account': owner } })
    expect(oldSlice.status).toBe(409)
    expect(await oldSlice.json()).toMatchObject({ error: { details: { revision: 2 } } })
  } finally {
    resumeFinalize?.()
    vi.unstubAllGlobals()
  }
}, 30_000)

it('signs, verifies, reuses and protects campaign maps and originals through the REST API', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4tX3KfwAHeQMVXn++dwAAAABJRU5ErkJggg==', 'base64')
  const src = 'data:image/png;base64,' + png.toString('base64')
  const checksum = createHash('sha256').update(src).digest('hex')
  const original = createHash('sha256').update(checksum).update(png).digest('hex')
  const created = await mutate(owner, 'create', null, null, 12, { name: 'Cisterna', desk: splitCloudDesk(initialGmTable()) })
  const campaign = created.record!.id
  const path = '/campaigns/' + campaign
  const assets = path + '/assets'
  await asDatabaseRole('service_role', async () => {
    await db.query('select public.set_campaign_member($1, $2, $3, $4)', [owner, campaign, player, 'player'])
    await db.query('select public.set_campaign_member($1, $2, $3, $4)', [owner, campaign, gm, 'gm'])
  })

  const { handle: handleStorage, uploads } = isolatedCampaignStorage()
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    return new URL(request.url).pathname.startsWith('/storage/v1/object/') ? handleStorage(request)
      : queryCampaignDatabase(db, request)
  })

  const call = (path: string, method = 'GET', body?: unknown, account = owner, env: SupabaseEnvironment = {}) => api(path, {
    method, headers: { 'X-Vagabond-Account': account, 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
    body: body === undefined ? undefined : JSON.stringify(body),
  }, env)
  const file = new Blob([new Uint8Array(png)], { type: 'image/png' })
  const display = { id: checksum, filename: 'Cisterna.png', bytes: png.length, mimeType: 'image/png' }
  const reserve = async (input: typeof display & { originalOf?: string }, bucket: string) => {
    const reply = await call(assets, 'POST', input)
    expect(reply.status).toBe(201)
    const { upload } = await reply.json() as ImageTicket
    const signedUrl = new URL(upload!.url)
    expect(signedUrl.pathname).toBe('/storage/v1/object/upload/sign/' + bucket + '/' + campaign + '/' + input.id)
    expect(uploads.get(signedUrl.searchParams.get('token')!)).toBe(bucket + '/' + campaign + '/' + input.id)
    return signedUrl
  }
  const signed = (ids: string[], account = owner) => call(assets + '?urls=' + ids.join(','), 'GET', undefined, account)
  const finish = (id: string) => call(assets + '/' + id + '/complete', 'POST')
  const putImage = (url: URL) => {
    const form = new FormData()
    form.append('', file)
    return fetch(url, { method: 'PUT', body: form, headers: { 'x-upsert': 'false' } })
  }
  try {
    expect((await call(assets, 'POST', display, player)).status).toBe(404)
    const displayTicket = await reserve(display, campaignImageBucket)
    expect((await finish(checksum)).status).toBe(409)
    expect((await signed([checksum], gm)).status).toBe(404)

    expect((await putImage(displayTicket)).ok).toBe(true)
    expect((await putImage(displayTicket)).ok).toBe(false)
    expect(await (await finish(checksum)).json()).toMatchObject({ status: 'ready', width: 1, height: 1 })

    const invalid = { ...display, id: 'b'.repeat(64) }
    const invalidTicket = await reserve(invalid, campaignImageBucket)
    expect((await putImage(invalidTicket)).ok).toBe(true)
    expect((await finish(invalid.id)).status).toBe(422)
    expect((await signed([invalid.id])).status).toBe(404)

    const originalTicket = await reserve({ ...display, id: original, originalOf: checksum }, campaignOriginalBucket)
    expect((await putImage(originalTicket)).ok).toBe(true)
    expect(await (await finish(original)).json()).toMatchObject({ status: 'ready', originalOf: checksum })
    expect(await (await call(assets, 'POST', display)).json()).not.toHaveProperty('upload')

    const limited = await call(assets, 'POST', { ...display, id: 'd'.repeat(64) }, owner,
      { ...environment, CAMPAIGN_IMAGE_CAMPAIGN_BYTES: '480000' })
    expect(limited.status).toBe(409)
    expect(await limited.json()).toMatchObject({ error: { details: { reason: campaignImageQuotaReason } } })

    const reference = { src, assetId: checksum, x: 0, y: 1, width: 2, height: 2, scale: 100 }
    const table = initialGmTable()
    table.mapLibrary = [{ id: checksum, name: 'Cisterna', src }]
    const session = table.sessions[0]
    session.encounters[0].underlay = reference
    session.encounters.push({ ...session.encounters[0], id: session.nextEncounterId++, underlay: { ...reference, x: 2 } })
    const saved = await call(path, 'PATCH', { revision: 1, desk: splitCloudDesk(table) })
    expect(saved.status, await saved.text()).toBe(200)
    const remote = (await (await call(path + '/desk', 'GET', undefined, gm)).json()).desk
    expect(JSON.stringify(remote)).not.toContain('data:image')
    expect((await signed([checksum], player)).status).toBe(404)
    expect((await fetch(environment.SUPABASE_URL + '/storage/v1/object/public/' + campaignImageBucket + '/' + campaign + '/' + checksum)).status).toBe(404)
    const { items } = await (await signed([checksum, original], gm)).json() as { items: { id: string; url: string }[] }
    expect(items).toHaveLength(2)
    for (const { id, url } of items) {
      const stored = await fetch(url)
      expect(stored.status).toBe(200)
      expect(Buffer.from(await stored.arrayBuffer())).toEqual(png)
      if (id === original) expect(new URL(url).searchParams.has('download')).toBe(true)
    }
    expect(restoreCloudDesk(remote, new Map([[checksum, src]]))?.sessions[0].encounters.map(({ underlay }) => underlay))
      .toEqual([reference, { ...reference, x: 2 }])
    await asDatabaseRole('service_role', () => db.query('select public.set_campaign_member($1, $2, $3, $4)', [owner, campaign, gm, null]))
    expect((await signed([checksum], gm)).status).toBe(404)
  } finally { vi.unstubAllGlobals() }
})
