import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { campaignDeskWriteBytes } from '@vagabond/contracts/campaign-transfer'
import { handleRequest } from '@vagabond/server/router'
import { loadCampaignDesk, sendCampaignDesk } from '../../apps/web/src/cloud/campaign-transfer'
import type { CampaignTransfer } from '../../apps/web/src/cloud/campaign-transfer'
import { diffCloudDesk, patchCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmTable, newSession, patchGmEncounter } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

const owner = '00000000-0000-4000-8000-000000000001'
const player = '00000000-0000-4000-8000-000000000002'
const gm = '00000000-0000-4000-8000-000000000003'
const db = new PGlite()
const assetId = 'c'.repeat(64)

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key);
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `)
  await db.query('insert into auth.users (id) values ($1), ($2), ($3)', [owner, player, gm])
  for (const migration of ['202612060001_heroes.sql', '202612060002_campaigns.sql', '202612060003_assets.sql', '202612060004_campaign_transfers.sql']) {
    await db.exec(await readFile(new URL('../../supabase/migrations/' + migration, import.meta.url), 'utf8'))
  }
})
afterAll(() => db.close())

async function asDatabaseRole<T>(role: 'authenticated' | 'service_role', task: () => Promise<T>) {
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

  await asDatabaseRole('authenticated', async () => {
    for (const user of [player, gm]) {
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user])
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
  const environment = {
    SUPABASE_URL: 'http://isolated-campaign.invalid', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake', SUPABASE_SECRET_KEY: 'sb_secret_fake',
  }
  const created = await mutate(owner, 'create', null, null, 11, { name: 'Ruínas', desk: splitCloudDesk(initialGmTable()) })
  const id = created.record!.id
  const path = '/campaigns/' + id
  const token = 'isolated-owner-test-token'
  const playerToken = 'isolated-player-test-token'
  const testUsers = new Map([[token, owner], [playerToken, player]])
  await asDatabaseRole('service_role', () => db.query('select public.set_campaign_member($1, $2, $3, $4)', [owner, id, player, 'player']))

  const sql = new Map([
    ['read_campaign_desk', ['p_campaign']],
    ['read_campaign_desk_slice', ['p_campaign', 'p_offset', 'p_revision']],
    ['stage_campaign_desk_chunk', ['p_user', 'p_campaign', 'p_upload', 'p_revision', 'p_index', 'p_total', 'p_body']],
    ['read_campaign_desk_upload', ['p_user', 'p_campaign', 'p_upload', 'p_revision']],
    ['apply_campaign_mutation', ['p_user', 'p_action', 'p_campaign', 'p_revision', 'p_request', 'p_fingerprint', 'p_payload']],
  ])
  const attempt = { id: crypto.randomUUID(), transfer: undefined as CampaignTransfer | undefined }
  const uploadPath = path + '/desk/uploads/' + attempt.id
  let responseLost = false
  let waitingFinalize: (() => void) | undefined
  let resumeFinalize: (() => void) | undefined
  let delayFirstRead = false

  const api = (path: string, init?: RequestInit) => handleRequest(new Request('http://localhost/api/v1' + path, init), environment)
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/v1/')) {
      const result = await api(input.slice('/api/v1'.length), init)
      if (init?.method === 'PUT' && result.ok && !responseLost) {
        responseLost = true
        throw new TypeError('Connection failed after staging')
      }
      return result
    }
    const request = new Request(input, init)
    const { origin, pathname, searchParams } = new URL(request.url)
    expect(origin).toBe(environment.SUPABASE_URL)
    const user = testUsers.get(request.headers.get('authorization')?.slice(7) ?? '')
    const service = request.headers.get('apikey') === environment.SUPABASE_SECRET_KEY
    if (pathname === '/auth/v1/user') return Response.json({ id: user, aud: 'authenticated' })
    if (!user && !service) return Response.json({}, { status: 401 })

    const name = pathname.replace('/rest/v1/rpc/', '')
    const rpc = sql.get(name)
    if (delayFirstRead && name === 'read_campaign_desk_upload') {
      delayFirstRead = false
      await new Promise<void>((resolve) => { resumeFinalize = resolve; waitingFinalize?.() })
    }
    return db.transaction(async (connection) => {
      await connection.exec(service ? 'set local role service_role' : 'set local role authenticated')
      if (user) await connection.query("select set_config('request.jwt.claim.sub', $1, true)", [user])
      if (rpc) {
        const input = await request.json() as Record<string, unknown>
        const args = rpc.map((key) => key === 'p_payload' ? JSON.stringify(input[key]) : input[key])
        const params = rpc.map((_, index) => '$' + (index + 1)).join(', ')
        const { rows } = await connection.query<{ result: unknown }>('select public.' + name + '(' + params + ') as result', args)
        return Response.json(rows[0].result)
      }
      const eq = (key: string) => searchParams.get(key)?.slice(3)
      if (pathname === '/rest/v1/campaign_mutations') {
        return Response.json((await connection.query('select campaign_id, fingerprint from public.campaign_mutations where user_id = $1 and request_id = $2',
          [eq('user_id'), eq('request_id')])).rows)
      }
      if (pathname === '/rest/v1/campaigns') {
        return Response.json((await connection.query('select * from public.campaigns where id = $1', [eq('id')])).rows)
      }
      if (pathname === '/rest/v1/campaign_desk_uploads' && request.method === 'DELETE') {
        await connection.query('delete from public.campaign_desk_uploads where user_id = $1 and campaign_id = $2 and upload_id = $3',
          [eq('user_id'), eq('campaign_id'), eq('upload_id')])
        return new Response(null, { status: 204 })
      }
      throw new Error('Unexpected Supabase route ' + pathname)
    })
  })

  try {
    const note = '🎲 Árvore '.repeat(5_500)
    const table = initialGmTable()
    table.sessions = Array.from({ length: 28 }, (_, index) => {
      const session = newSession(index + 1, 'Sessão ' + index)
      return { ...session, notes: note, encounters: [{ ...session.encounters[0], notes: note }] }
    })
    const patch = splitCloudDesk(table)
    expect(Buffer.byteLength(JSON.stringify(patch))).toBeGreaterThan(campaignDeskWriteBytes)
    await expect(sendCampaignDesk(path, token, 1, patch, attempt)).rejects.toThrow('Connection failed')
    expect((await loadCampaignDesk(path, token)).campaign.revision).toBe(1)
    expect(restoreCloudDesk((await loadCampaignDesk(path, token)).desk)).toEqual(initialGmTable())

    const finalize = () => api(uploadPath, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'Idempotency-Key': attempt.id },
      body: JSON.stringify({ revision: 1 }),
    })
    expect((await finalize()).status).toBe(409)
    await expect(loadCampaignDesk(path + '/unknown', token)).rejects.toMatchObject({ status: 404 })
    const playerHeaders = { Authorization: 'Bearer ' + playerToken, 'Content-Type': 'application/json' }
    expect((await api(path + '/desk?offset=0', { headers: playerHeaders })).status).toBe(404)
    expect((await api(uploadPath, { method: 'PUT', headers: playerHeaders,
      body: JSON.stringify({ revision: 1, index: 0, total: 1, body: '{}' }) })).status).toBe(404)

    delayFirstRead = true
    const stagingRead = new Promise<void>((resolve) => { waitingFinalize = resolve })
    const upload = sendCampaignDesk(path, token, 1, patch, attempt)
    await Promise.race([stagingRead, upload])
    const committed = await finalize()
    resumeFinalize?.()
    expect(committed.status).toBe(200)
    expect(await committed.json()).toMatchObject({ revision: 2 })
    expect(await upload).toMatchObject({ revision: 2 })
    expect((await finalize()).headers.get('Idempotency-Replayed')).toBe('true')

    const data = await loadCampaignDesk(path, token)
    expect(data.campaign).toMatchObject({ revision: 2, role: 'owner', name: 'Ruínas' })
    expect(restoreCloudDesk(data.desk)).toEqual(table)
    const oldSlice = await api(path + '/desk?offset=240000&revision=1', { headers: { Authorization: 'Bearer ' + token } })
    expect(oldSlice.status).toBe(409)
    expect(await oldSlice.json()).toMatchObject({ error: { details: { revision: 2 } } })
  } finally {
    resumeFinalize?.()
    vi.unstubAllGlobals()
  }
}, 30_000)
