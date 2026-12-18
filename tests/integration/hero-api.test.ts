import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { handleRequest } from '@vagabond/server/router'
import { validatedHero } from '@vagabond/server/heroes'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { splitCloudDesk } from '@vagabond/domain/gm-cloud'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import example from '../fixtures/example-hazel.json'
import { initializeCampaignDatabase, queryCampaignDatabase, startIsolatedIdentity } from '../fixtures/isolated-campaign'

const db = new PGlite()
const owner = '00000000-0000-4000-8000-000000000001'
const outsider = '00000000-0000-4000-8000-000000000002'
const legacyHero = '00000000-0000-4000-8000-000000000003'
const origin = 'http://127.0.0.1'
let identity: Awaited<ReturnType<typeof startIsolatedIdentity>>
let legacyCampaign: string
const nonce = () => crypto.randomUUID()

beforeAll(async () => {
  await initializeCampaignDatabase(db, [owner, outsider], async () => {
    const hero = validatedHero(example)
    await db.query('insert into auth.users (id) values ($1), ($2)', [owner, outsider])
    await db.query(`insert into public.heroes (id, owner_id, name, ancestry_id, class_id, level, ruleset_version, schema_version, state)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
      [legacyHero, owner, hero.name, hero.ancestry, hero.heroClass, hero.level, hero.rulesetVersion, hero.schemaVersion, JSON.stringify(hero.estado)])
    const desk = initialGmTable()
    desk.sessions[0].notes = 'Legacy private notes'
    const { rows } = await db.query<{ id: string }>(
      "select public.apply_campaign_mutation($1, 'create', null, null, $2, $3, $4::jsonb)->'record'->>'id' as id",
      [owner, nonce(), '1'.repeat(64), JSON.stringify({ name: 'Legacy campaign', desk: splitCloudDesk(desk) })],
    )
    legacyCampaign = rows[0].id
    await db.query("select public.set_campaign_member($1, $2, $3, 'player')", [owner, legacyCampaign, outsider])
  })
  identity = await startIsolatedIdentity(db, [owner, outsider], origin)
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    queryCampaignDatabase(db, new Request(input, init)))
}, 30_000)
afterAll(async () => { vi.unstubAllGlobals(); await identity?.close(); await db.close() })

const call = (path: string, method = 'GET', body?: unknown, who = 'owner', key = nonce()) =>
  handleRequest(new Request(origin + '/api/v1/heroes' + path, {
    method,
    headers: {
      Cookie: identity.cookies.get(who === 'owner' ? owner : outsider)!, Origin: origin,
      'Content-Type': 'application/json', 'Idempotency-Key': key,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), identity.environment)

it('preserves a legacy hero and campaign roles when their owners switch to Better Auth', async () => {
  expect((await call('/' + legacyHero)).status).toBe(200)
  expect((await call('/' + legacyHero, 'GET', undefined, 'outsider')).status).toBe(404)
  const campaign = (actor: string, suffix = '') =>
    handleRequest(new Request(origin + '/api/v1/campaigns/' + legacyCampaign + suffix, {
      headers: { Cookie: identity.cookies.get(actor)! },
    }), identity.environment)
  expect((await campaign(owner, '/desk')).status).toBe(404)
  await db.query('insert into private.gm_accounts values ($1)', [owner])
  try {
    const desk = await campaign(owner, '/desk')
    expect(desk.status).toBe(200)
    expect(await desk.json()).toMatchObject({ desk: { sessions: [{ notes: 'Legacy private notes' }] } })
  } finally {
    await db.query('delete from private.gm_accounts where account_id = $1', [owner])
  }
  expect(await (await campaign(outsider)).json()).toMatchObject({ role: 'player' })
  expect((await campaign(outsider, '/desk')).status).toBe(404)
})

it('gives the assigned account a read-only hero directory and keeps the normal library private', async () => {
  const second = await call('', 'POST', { estado: { ...validatedHero(example).estado, name: 'Outro herói' } }, 'outsider')
  expect(second.status).toBe(201)
  const other = await second.json() as HeroRecord
  const permission = (user: string) => handleRequest(new Request(origin + '/api/v1/account/hero-directory', {
    headers: { Cookie: identity.cookies.get(user)! },
  }), identity.environment)
  expect(await (await permission(owner)).json()).toEqual({ canReadAllHeroes: false, canUseGmTools: false })
  expect((await call('?scope=all')).status).toBe(403)
  expect((await call(`/${other.id}?scope=all`)).status).toBe(403)

  await db.query('insert into private.hero_directory_admins values ($1)', [owner])
  try {
    expect(await (await permission(owner)).json()).toEqual({ canReadAllHeroes: true, canUseGmTools: false })
    expect(await (await call('?scope=all&q=Outro&limit=1')).json()).toMatchObject({
      total: 1, items: [{ id: other.id, ownerId: outsider, ownerUsername: 'fixture.1' }],
    })
    const mine = await (await call('')).json()
    expect(mine.items.map(({ id }: HeroRecord) => id)).not.toContain(other.id)
    expect((await call(`/${other.id}`)).status).toBe(404)
    expect(await (await call(`/${other.id}?scope=all`)).json()).toMatchObject({ estado: { name: 'Outro herói' } })
    expect((await call(`/${other.id}/export`)).status).toBe(404)
    expect((await call(`/${other.id}/duplicate`, 'POST', {})).status).toBe(404)
    expect((await call(`/${other.id}?revision=${other.revision}`, 'DELETE')).status).toBe(404)
    expect((await call('?scope=all', 'GET', undefined, 'outsider')).status).toBe(403)
    expect(await (await permission(outsider)).json()).toEqual({ canReadAllHeroes: false, canUseGmTools: false })
  } finally {
    await db.query('delete from private.hero_directory_admins where account_id = $1', [owner])
  }
  expect((await call(`/${other.id}?scope=all`)).status).toBe(403)
})

it('imports, retrieves, edits, advances, duplicates, exports, archives and restores with a verified owner', async () => {
  const key = nonce()
  const imported = await call('/import', 'POST', example, 'owner', key)
  expect(imported.status).toBe(201)
  const hero = await imported.json() as HeroRecord
  const path = '/' + hero.id
  expect((await call('/import', 'POST', example, 'owner', key)).headers.get('Idempotency-Replayed')).toBe('true')
  expect((await call(path)).status).toBe(200)
  expect((await call('', 'GET')).status).toBe(200)
  expect((await call(path, 'GET', undefined, 'outsider')).status).toBe(404)

  const playLayout = { wide: [
    ['resources', 'attacks', 'creatures', 'inventory'],
    ['speeds', 'conditions', 'saves', 'skills', 'attributes'],
    ['hex', 'wild-shape', 'spells', 'focus', 'formulas', 'virtuoso', 'traits', 'hunter-mark'],
  ] }
  const edit = { revision: 1, estado: { ...hero.estado, notes: 'Private note', tracking: { ...hero.estado.tracking, playLayout } } }
  expect((await call(path, 'PATCH', { ...edit, owner_id: outsider })).status).toBe(422)
  expect((await call(path, 'PATCH', edit, 'outsider')).status).toBe(404)
  expect((await call(path + '?revision=1', 'DELETE', undefined, 'outsider')).status).toBe(404)
  const updated = await call(path, 'PATCH', edit)
  expect(updated.status).toBe(200)
  expect((await updated.json()).revision).toBe(2)
  expect((await call(path, 'PATCH', edit)).status).toBe(409)

  const advance = { revision: 2, level: 2, method: 'manual', choices: { stat: 'might' } }
  const advances = await Promise.all([call(path + '/level-up', 'POST', advance), call(path + '/level-up', 'POST', advance)])
  expect(advances.map(({ status }) => status).sort()).toEqual([200, 409])
  const exported = await call(path + '/export')
  expect(exported.status).toBe(200)
  expect(await exported.json()).toMatchObject({ schemaVersion: 2, estado: { notes: 'Private note' } })
  expect((await call(path + '/duplicate', 'POST', { name: 'Copy' })).status).toBe(201)
  expect((await call(path + '?revision=3', 'DELETE')).status).toBe(200)
  expect((await call(path)).status).toBe(404)
  expect((await call(path + '/restore', 'POST', { revision: 4 }, 'outsider')).status).toBe(404)
  expect((await call(path + '/restore', 'POST', { revision: 4 })).status).toBe(200)
  const restored = await call(path)
  expect(restored.status).toBe(200)
  expect(await restored.json()).toMatchObject({ estado: { tracking: { playLayout } } })
})

it('allows an active directory admin to archive and restore another account’s hero with attribution', async () => {
  const created = await call('', 'POST', { estado: { ...validatedHero(example).estado, name: 'Herói para moderação' } }, 'outsider')
  expect(created.status).toBe(201)
  const hero = await created.json() as HeroRecord
  const path = '/' + hero.id
  const decision = { action: 'archive', revision: hero.revision }
  const requestId = nonce()
  expect((await call(path + '/moderation', 'POST', decision)).status).toBe(403)
  await db.query('insert into private.hero_directory_admins values ($1)', [owner])
  try {
    expect((await call(path + '/moderation', 'POST', decision, 'outsider')).status).toBe(403)
    expect((await call(path + '/moderation', 'POST', { ...decision, action: 'purge' })).status).toBe(422)
    const archived = await call(path + '/moderation', 'POST', decision, 'owner', requestId)
    expect(archived.status).toBe(200)
    expect(await archived.json()).toMatchObject({ deletedAt: expect.any(String), revision: hero.revision + 1 })
    expect((await call(path + '/moderation', 'POST', decision, 'owner', requestId)).headers.get('Idempotency-Replayed')).toBe('true')
    expect((await call(path, 'GET', undefined, 'outsider')).status).toBe(404)
    expect(await (await call('?trash=true', 'GET', undefined, 'outsider')).json()).toMatchObject({ items: [{ id: hero.id }] })
    expect((await call(path + '/moderation', 'POST', { action: 'restore', revision: hero.revision })).status).toBe(409)
    const restored = await call(path + '/moderation', 'POST', { action: 'restore', revision: hero.revision + 1 })
    expect(restored.status).toBe(200)
    expect(await restored.json()).toMatchObject({ deletedAt: null, revision: hero.revision + 2, estado: hero.estado })
    expect((await call(path, 'GET', undefined, 'outsider')).status).toBe(200)
    const receipt = await db.query('select actor_id, owner_id from public.hero_mutations where request_id = $1', [requestId])
    expect(receipt.rows).toEqual([{ actor_id: owner, owner_id: outsider }])
  } finally { await db.query('delete from private.hero_directory_admins where account_id = $1', [owner]) }
  expect((await call(path + '/moderation', 'POST', { action: 'archive', revision: hero.revision + 2 })).status).toBe(403)
})

it('grants and revokes live read-only access for a GM while retaining already-copied data', async () => {
  const author = 'owner'
  const recipient = 'outsider'
  const hero = await (await call('', 'POST', { estado: { ...validatedHero(example).estado, name: 'Shared sheet' } })).json() as HeroRecord
  const path = '/' + hero.id
  const share = path + '/shares/' + outsider
  const list = (who: string) => call('?scope=table&limit=100', 'GET', undefined, who)

  expect(await (await call(path + '/shares')).json()).toEqual([])
  expect((await call(share, 'PUT')).status).toBe(422)
  await db.query('insert into private.gm_accounts values ($1)', [outsider])
  try {
    expect((await call(path + '/shares', 'GET', undefined, recipient)).status).toBe(404)
    expect(await (await call(path + '/shares')).json()).toEqual([{ id: outsider, username: 'fixture.1', shared: false }])
    expect((await call(share, 'PUT')).status).toBe(200)
    expect((await call(share, 'PUT')).status).toBe(200)
    expect(await (await call(path + '/shares')).json()).toEqual([{ id: outsider, username: 'fixture.1', shared: true }])
    expect((await call('?scope=all', 'GET', undefined, recipient)).status).toBe(403)
    expect(await (await list(recipient)).json()).toMatchObject({ items: expect.arrayContaining([expect.objectContaining({ id: hero.id })]) })
    const record = await (await call(path + '?scope=table', 'GET', undefined, recipient)).json()
    expect(record).toMatchObject({ id: hero.id, estado: { name: 'Shared sheet' } })
    expect((await call(path + '/export', 'GET', undefined, recipient)).status).toBe(404)
    expect((await call(path, 'PATCH', { revision: hero.revision, estado: hero.estado }, recipient)).status).toBe(404)
    expect((await call(share, 'DELETE', undefined, recipient)).status).toBe(404)

    const desk = initialGmTable()
    desk.heroes = [{ id: 1, name: record.name, cloudHeroId: hero.id, ancestry: 'elf', heroClass: 'druid',
      archived: false, notes: '', hp: 3, maxHp: 4, armor: 0, level: 1, speed: 10,
      saves: { fortitude: null, reflex: null, will: null }, conditions: [], color: 'blue', symbol: 'person' }]
    await db.query("update public.campaign_desk set head = jsonb_set(head, '{heroes}', $1::jsonb) where campaign_id = $2",
      [JSON.stringify(desk.heroes), legacyCampaign])
    expect((await call(share, 'DELETE', undefined, author)).status).toBe(200)
    expect((await call(path + '?scope=table', 'GET', undefined, recipient)).status).toBe(404)
    expect(await (await list(recipient)).json()).toMatchObject({ items: expect.not.arrayContaining([expect.objectContaining({ id: hero.id })]) })
    expect((await db.query("select head->'heroes' as heroes from public.campaign_desk where campaign_id = $1", [legacyCampaign])).rows)
      .toEqual([{ heroes: desk.heroes }])
  } finally {
    await db.query('delete from private.gm_accounts where account_id = $1', [outsider])
  }
})
