import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { handleRequest } from '@vagabond/server/router'
import type { DiceRollPage, DiceRollReceipt } from '@vagabond/contracts/dice'
import { diffCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { initialGmTable, newEncounter, newSession } from '@vagabond/domain/gm-table'
import { initializeCampaignDatabase, queryCampaignDatabase, startIsolatedIdentity } from '../fixtures/isolated-campaign'

const player = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const heroId = '00000000-0000-4000-8000-000000000011'
const db = new PGlite()
const admin = '00000000-0000-4000-8000-000000000003'
let identity: Awaited<ReturnType<typeof startIsolatedIdentity>>

beforeAll(async () => {
  await initializeCampaignDatabase(db, [player, other, admin])
  identity = await startIsolatedIdentity(db, [player, other, admin])
  await db.query('insert into private.hero_directory_admins values ($1)', [admin])
  await db.query('insert into private.gm_accounts values ($1)', [admin])
  await db.query("insert into public.heroes (id, owner_id, name, ancestry_id, class_id, level, ruleset_version, schema_version, state) values ($1,$2,'Vera','elf','druid',1,'Alpha 5',2,'{}')", [heroId, player])
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => queryCampaignDatabase(db, new Request(input, init)))
}, 30_000)

afterAll(async () => {
  vi.unstubAllGlobals()
  await identity?.close()
  await db.close()
})

const roll = (input: object, account?: string, key = randomUUID()) => {
  const headers = new Headers({ Origin: 'http://localhost', 'Content-Type': 'application/json', 'Idempotency-Key': key })
  if (account) {
    headers.set('Cookie', identity.cookies.get(account)!)
    headers.set('X-Vagabond-Account', account)
  }
  return handleRequest(new Request('http://localhost/api/v1/dice/roll', { method: 'POST', headers, body: JSON.stringify(input) }), identity.environment)
}
const review = (account?: string, query = '') => handleRequest(new Request('http://localhost/api/v1/dice/rolls' + query, {
  headers: account ? { Cookie: identity.cookies.get(account)!, 'X-Vagabond-Account': account } : {},
}), identity.environment)

const campaignApi = (account: string, path: string, method = 'GET', body?: unknown) =>
  handleRequest(new Request('http://localhost/api/v1/campaigns' + path, {
    method, headers: { Cookie: identity.cookies.get(account)!, 'X-Vagabond-Account': account, Origin: 'http://localhost',
      'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: body === undefined ? undefined : JSON.stringify(body),
  }), identity.environment)

it('registers only server-generated ordered rolls, safely replays duplicates and rejects forged or unowned input', async () => {
  const pool = [{ sides: 20, count: 2 }, { sides: 66, count: 1 }, { sides: 6, count: 3 }]
  const input = { pool, heroId }
  const key = randomUUID()
  expect((await roll(input)).status).toBe(401)
  expect((await roll(input, other)).status).toBe(404)
  expect((await roll({ ...input, results: [20, 20] }, player)).status).toBe(422)
  expect((await roll({ pool: [{ sides: 66, count: 1, explosion: { from: 6, to: 6 } }] }, player)).status).toBe(422)
  expect((await roll({ pool: [{ sides: 12, count: 21 }] }, player)).status).toBe(422)

  const [first, replayed] = await Promise.all([roll(input, player, key), roll(input, player, key)])
  expect(first.status).toBe(200)
  expect(first.headers.get('Cache-Control')).toBe('private, no-store')
  const receipt: DiceRollReceipt = await first.json()
  expect(await replayed.json()).toEqual(receipt)
  expect((await roll({ pool: [{ sides: 6, count: 1 }] }, player, key)).status).toBe(409)
  const { rows } = await db.query<{ configuration: unknown; results: unknown; count: string }>(
    'select configuration, results, count(*) over () from private.dice_rolls where user_id = $1 and id = $2', [player, key],
  )
  expect(rows).toEqual([{ configuration: pool, results: receipt.result, count: 1 }])
  expect(Object.keys(receipt.result)).toEqual(expect.arrayContaining(['groups', 'capped']))
  expect(Object.keys(receipt.result)).toHaveLength(2)
  expect(receipt.result.groups.map(({ sides, dice }) => [sides, dice.length])).toEqual([[20, 2], [66, 1], [6, 3]])
  expect(receipt.result.groups[1].dice[0]).toHaveLength(2)
  for (const { sides, dice } of receipt.result.groups) {
    for (const face of dice.flat()) expect(face).toBeGreaterThanOrEqual(1)
    for (const face of dice.flat()) expect(face).toBeLessThanOrEqual(sides === 66 ? 6 : sides)
  }
})

it('preserves ordered contextual modifiers and explosion ranges in signed-in dice receipts', async () => {
  const pool = [
    { sides: 6, count: 1, explosion: { from: 5, to: 6 }, damage: { fixed: 1, perDie: 2 } },
    { sides: 6, count: 2, damage: { fixed: 0, perDie: 0 } },
    { sides: 20, count: 1 },
  ]
  const key = randomUUID()
  const response = await roll({ pool }, player, key)
  expect(response.status).toBe(200)
  const receipt: DiceRollReceipt = await response.json()
  expect(receipt.result.groups.map(({ sides, damage }) => ({ sides, damage })))
    .toEqual(pool.map(({ sides, damage }) => ({ sides, damage })))
  expect(await (await roll({ pool }, player, key)).json()).toEqual(receipt)
  await db.query('delete from private.dice_rolls where user_id = $1 and id = $2', [player, key])
})

it('lets the admin filter reviews, withholds expired rolls and physically removes them', async () => {
  const key = randomUUID()
  expect((await roll({ pool: [{ sides: 4, count: 1 }] }, other, key)).status).toBe(200)
  expect((await review()).status).toBe(401)
  expect((await review(player)).status).toBe(403)
  expect((await review(admin, '?hero=' + heroId)).status).toBe(200)
  const page = await (await review(admin, '?limit=1')).json()
  expect(page.entries).toHaveLength(1)
  expect(page.entries[0].userId).toBe(other)
  const cursor = new URLSearchParams({ before: page.next.createdAt, beforeId: page.next.id, beforeUser: page.next.userId })
  expect((await (await review(admin, '?' + cursor)).json()).entries.map(({ userId }: { userId: string }) => userId)).toEqual([player])
  await db.query("update private.dice_rolls set created_at = statement_timestamp() - interval '24 hours' where user_id = $1 and id = $2", [other, key])
  expect((await (await review(admin, '?player=' + other)).json()).entries).toEqual([])
  const { rows } = await db.query<{ deleted: number }>('select private.purge_expired_dice_rolls() as deleted')
  expect(rows[0].deleted).toBe(1)
  const remaining = await db.query('select user_id from private.dice_rolls')
  expect(remaining.rows).toEqual([{ user_id: player }])
})

it('allows a campaign GM to see only their own and currently shared hero rolls', async () => {
  const created = await campaignApi(admin, '', 'POST', { name: 'Shared', desk: splitCloudDesk(initialGmTable()) })
  expect(created.status).toBe(201)
  const { id } = await created.json()
  const scope = '?campaign=' + id
  await db.query("insert into public.campaign_members (campaign_id, user_id, role) values ($1,$2,'gm'),($1,$3,'player')", [id, other, player])
  await db.query('insert into public.campaign_heroes (campaign_id, hero_id, shared_summary) values ($1,$2,$3)', [
    id, heroId, JSON.stringify({ name: 'Vera compartilhada' }),
  ])

  const pool = [{ sides: 6, count: 1 }]
  const ownKey = randomUUID()
  const privateKey = randomUUID()
  expect((await roll({ pool }, other, ownKey)).status).toBe(200)
  expect((await roll({ pool }, player, privateKey)).status).toBe(200)
  expect((await review(other)).status).toBe(403)
  expect((await review(player, scope)).status).toBe(403)
  expect((await review(other, '?campaign=' + randomUUID())).status).toBe(403)
  expect((await campaignApi(other, '/' + id + '/desk')).status).toBe(200)
  expect((await campaignApi(player, '/' + id + '/desk')).status).toBe(404)
  expect((await campaignApi(other, '', 'POST', { name: 'Private' })).status).toBe(404)
  const page: DiceRollPage = await (await review(other, scope)).json()
  expect(page.entries.map(({ userId }) => userId)).toEqual([other, player])
  expect(page.entries[0].id).toBe(ownKey)
  expect(page.entries[1]).toMatchObject({ heroId, heroName: 'Vera compartilhada' })
  const filtered: DiceRollPage = await (await review(other, scope + '&player=' + player)).json()
  expect(filtered.entries.map(({ heroId }) => heroId)).toEqual([heroId])
  expect((await (await review(admin)).json()).entries.some(({ id: entry }: { id: string }) => entry === privateKey)).toBe(true)

  await db.query('delete from public.campaign_heroes where campaign_id = $1 and hero_id = $2', [id, heroId])
  expect((await (await review(other, scope + '&hero=' + heroId)).json()).entries).toEqual([])
  await db.query('delete from public.campaign_members where campaign_id = $1 and user_id = $2', [id, other])
  expect((await review(other, scope)).status).toBe(403)
  expect((await campaignApi(other, '/' + id + '/desk')).status).toBe(404)
})

it('only lets the co-GM delete sessions and encounters they created', async () => {
  const table = initialGmTable()
  const base = splitCloudDesk(table)
  const creation = await campaignApi(admin, '', 'POST', { name: 'Ownership', desk: base })
  expect(creation.status).toBe(201)
  const { id, revision } = await creation.json()
  await db.query("insert into public.campaign_members (campaign_id, user_id, role) values ($1,$2,'gm')", [id, other])
  const ownSession = newSession(2, 'GM')
  const ownerSession = table.sessions[0]
  const ownEncounter = newEncounter(2, 'Do GM')
  const plusEncounter = { ...ownerSession, nextEncounterId: 3, encounters: [...ownerSession.encounters, ownEncounter] }
  const expanded = splitCloudDesk({ ...table, sessions: [plusEncounter, ownSession] })
  const save = (before: typeof base, after: typeof base, current: number) =>
    campaignApi(other, '/' + id, 'PATCH', { revision: current, desk: diffCloudDesk(before, after) })
  const saved = await save(base, expanded, revision)
  expect(saved.status, await saved.clone().text()).toBe(200)
  const current = (await saved.json()).revision
  const deleteOwnerSession = splitCloudDesk({ ...table, activeSession: ownSession.id, sessions: [ownSession] })
  expect((await save(expanded, deleteOwnerSession, current)).status).toBe(403)
  expect((await campaignApi(admin, '/' + id, 'PATCH', { revision: current, desk: diffCloudDesk(expanded, base) })).status).toBe(403)
  const onlyNewEncounter = { ...plusEncounter, activeEncounter: ownEncounter.id, encounters: [ownEncounter] }
  expect((await save(expanded, splitCloudDesk({ ...table, sessions: [onlyNewEncounter, ownSession] }), current)).status).toBe(403)
  expect((await save(expanded, base, current)).status).toBe(200)
})
