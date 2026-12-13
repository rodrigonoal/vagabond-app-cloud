import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import pg from 'pg'
import { expect, test } from 'vitest'
import type { LiveScene } from '@vagabond/contracts/live-table'
import { diffCloudDesk, restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { rebaseGmLivePawns } from '@vagabond/domain/gm-live-rebase'
import { gmApplyDruidForm } from '@vagabond/domain/gm-size'
import { demoAccounts, startLiveDatabase } from '../fixtures/live-table'

const postgres = process.env.VAGABOND_LIVE_TEST_POSTGRES
const origin = 'http://127.0.0.1:44517'

test.skipIf(!postgres)('Live Table transaction races and authorization on native PostgreSQL', async () => {
  const pilot = await startLiveDatabase([origin], undefined, { postgres, largeEncounters: true })
  const observer = new pg.Pool({ connectionString: postgres, max: 4, statement_timeout: 12_000 })
  const { call, desk, campaign, path, heroes } = pilot
  const operator = '/live/campaigns/' + campaign.id
  type Player = 'player' | 'second'
  const evidence: Record<string, unknown> = {}
  let room: string

  async function current(role: Player) {
    const reply = await call(role, room)
    expect(reply.status).toBe(200)
    return await reply.json() as LiveScene
  }
  async function open(encounterKey: number, pawns: { tokenId: number; heroId?: string }[]) {
    const response = await call('gm', operator, 'POST', {
      revision: (await desk()).campaign.revision, sessionKey: 1, encounterKey, background: true, areas: [1], pawns,
    })
    expect(response.status, await response.clone().text()).toBe(201)
    room = '/live/' + (await response.json()).id
    const { room: { version } } = await (await call('gm', operator)).json()
    expect((await call('gm', room + '/movement', 'POST', { enabled: true, version })).status).toBe(200)
  }
  function command(scene: LiveScene, name: string, dx: number) {
    const pawn = scene.tokens.find(({ name: label }) => label === name)!
    return { pawn: pawn.id, pawnVersion: pawn.control, boardVersion: scene.boardVersion, moveVersion: pawn.moveVersion,
      x: pawn.x + dx, y: pawn.y }
  }
  const move = (role: Player, body: object, key = randomUUID()) => call(role, room + '/moves', 'POST', body, { 'Idempotency-Key': key })
  async function holdCampaign() {
    const client = await observer.connect()
    await client.query('BEGIN')
    await client.query('select id from public.campaigns where id = $1 for update', [campaign.id])
    return client
  }
  async function waitForLock(count: number) {
    for (let attempt = 0; attempt < 120; attempt++) {
      const { rows } = await observer.query<{ count: number }>(`
        select count(*)::int as count from pg_stat_activity
        where datname = current_database() and state = 'active' and wait_event_type = 'Lock'
          and query like 'select public.live_table_command(%'`)
      if (rows[0].count >= count) return rows[0].count
      await delay(25)
    }
    throw new Error('Expected concurrent Live Table transactions to wait on PostgreSQL row locks.')
  }

  try {
    evidence.database = (await observer.query('select version() as version')).rows[0].version
    await open(1, [{ tokenId: 1, heroId: heroes[0].id }, { tokenId: 2, heroId: heroes[1].id }, { tokenId: 4 }])
    const [lia, nilo] = await Promise.all([current('player'), current('second')])
    const own = command(lia, 'Lia', 1)
    const ally = command(nilo, 'Nilo', 1)
    const before = (await desk()).campaign.revision
    const firstLock = await holdCampaign()
    const parallel = [move('player', own), move('second', ally)]
    try { evidence.differentPawnWaiters = await waitForLock(2) }
    finally { await firstLock.query('COMMIT'); firstLock.release() }
    const accepted = await Promise.all(parallel)
    expect(accepted.map((reply) => reply.status)).toEqual([200, 200])
    expect((await desk()).campaign.revision).toBe(before + 2)
    expect((await current('player')).tokens.slice(0, 2).map(({ x }) => x)).toEqual([own.x, ally.x])
    evidence.differentPawns = accepted.map((reply) => reply.status)

    const snapshot = await current('player')
    const left = command(snapshot, 'Lia', -1)
    const right = command(snapshot, 'Lia', 1)
    const key = randomUUID()
    const secondLock = await holdCampaign()
    const samePawn = [move('player', left, key), move('player', right)]
    try { evidence.samePawnWaiters = await waitForLock(2) }
    finally { await secondLock.query('COMMIT'); secondLock.release() }
    const outcomes = await Promise.all(samePawn)
    expect(outcomes.map((reply) => reply.status).sort()).toEqual([200, 409])
    evidence.samePawn = outcomes.map((reply) => reply.status)
    const fence = await current('player')
    const fresh = command(fence, 'Lia', 1)
    const onceKey = randomUUID()
    const ledgerRevision = (await desk()).campaign.revision
    const first = await move('player', fresh, onceKey)
    expect(first.status).toBe(200)
    const receipt = await first.json()
    expect(await (await move('player', fresh, onceKey)).json()).toEqual(receipt)
    expect((await move('player', { ...fresh, x: fresh.x - 1 }, onceKey)).status).toBe(409)
    expect((await desk()).campaign.revision).toBe(ledgerRevision + 1)
    evidence.idempotency = 'same response, one revision, changed payload rejected'

    const restricted = await current('player')
    expect((await move('player', { ...command(restricted, 'Lia', 1), pawn: restricted.tokens[1].id })).status).toBe(403)
    expect((await move('player', { ...command(restricted, 'Lia', 1), pawn: randomUUID() })).status).toBe(403)
    expect((await move('player', { ...command(restricted, 'Lia', 1), x: 2.5 })).status).toBe(422)
    expect((await move('player', { ...command(restricted, 'Lia', 1), x: -1 })).status).toBe(422)
    expect((await move('player', { ...command(restricted, 'Lia', 1), x: 49 })).status).toBe(422)
    expect((await call('outsider', room)).status).toBe(404)
    expect((await call('player', '/live/' + randomUUID())).status).toBe(404)
    expect(restricted.tokens[1]).not.toHaveProperty('rollerHero')
    expect(restricted.tokens[1]).not.toHaveProperty('participant')
    expect(restricted.tokens[1]).not.toHaveProperty('moveVersion')
    expect(JSON.stringify(restricted)).not.toMatch(/GM_SECRET|Espião secreto|Original privado/)
    const etag = (await call('player', room)).headers.get('ETag')!
    const polls = await Promise.all(Array.from({ length: 12 }, () => call('player', room, 'GET', undefined, { 'If-None-Match': etag })))
    expect(polls.map((reply) => reply.status)).toEqual(Array(12).fill(304))
    evidence.conditionalBurst = polls.map((reply) => reply.status)

    const savedDesk = await desk()
    const proposed = structuredClone(savedDesk.desk)
    proposed.encounters.find(({ state }) => state.id === 1)!.state.notes = 'GM edit with live movement'
    const gmMove = command(await current('player'), 'Lia', -1)
    expect((await move('player', gmMove)).status).toBe(200)
    const write = (revision: number, patch: unknown) => call('gm', path, 'PATCH', { revision, desk: patch })
    expect((await write(savedDesk.campaign.revision, diffCloudDesk(savedDesk.desk, proposed))).status).toBe(409)
    const advanced = await desk()
    const rebased = rebaseGmLivePawns(savedDesk.desk, proposed, advanced.desk)
    expect(rebased?.pawnsChanged).toBe(true)
    expect((await write(advanced.campaign.revision, diffCloudDesk(advanced.desk, rebased!.desk))).status).toBe(200)
    const preserved = (await desk()).desk.encounters.find(({ state }) => state.id === 1)!.state
    expect(preserved.notes).toBe('GM edit with live movement')
    expect(preserved.tokens[0].x).toBe(gmMove.x)
    evidence.gmEdit = 'stale rejected, rebased edit and movement preserved'

    const stalled = await current('player')
    const retry = command(stalled, 'Lia', 1)
    const failedKey = randomUUID()
    const old = await desk()
    const record = old.desk.encounters.find(({ state }) => state.id === 1)!.state.tokens[0].movement!
    const producer = new pg.Client({ connectionString: postgres, statement_timeout: 12_000 })
    await producer.connect()
    try {
      await producer.query('BEGIN')
      const pending = await producer.query(
        'select public.live_table_command($1, null, $2, $3, $4) as answer',
        [demoAccounts.player, room.split('/').at(-1), 'move', JSON.stringify({ ...retry, request: failedKey, fingerprint: 'interrupted-test',
          revision: old.campaign.revision, record: { ...record, spent: record.spent + 5, traveled: record.traveled + 5 }, budget: { tracked: true } })],
      )
      expect(pending.rows[0].answer.outcome).toBe('saved')
      expect((await desk()).campaign.revision).toBe(old.campaign.revision)
    } finally { await producer.end() }
    expect((await desk()).campaign.revision).toBe(old.campaign.revision)
    expect((await observer.query('select 1 from private.live_move_receipts where request_id = $1', [failedKey])).rowCount).toBe(0)
    expect((await move('player', retry, failedKey)).status).toBe(200)
    evidence.interruption = 'disconnect rolled back pawn, receipt and revision; same key accepted on retry'

    const revokedMove = command(await current('second'), 'Nilo', 1)
    const revokedRevision = (await desk()).campaign.revision
    const revocation = await holdCampaign()
    const pendingRevocation = move('second', revokedMove)
    try {
      evidence.revocationWaiters = await waitForLock(1)
      await revocation.query('select public.set_campaign_member($1, $2, $3, null)', [demoAccounts.gm, campaign.id, demoAccounts.second])
    } finally { await revocation.query('COMMIT'); revocation.release() }
    expect([403, 404]).toContain((await pendingRevocation).status)
    expect((await call('second', room)).status).toBe(404)
    expect((await desk()).desk.encounters.find(({ state }) => state.id === 1)!.state.tokens[1].x).toBe(ally.x)
    evidence.revocation = { priorRevision: revokedRevision, positionPreserved: true }
    expect((await call('gm', path + '/members', 'POST', { userId: demoAccounts.second, role: 'player' })).status).toBe(200)

    const endMove = command(await current('player'), 'Lia', 1)
    const ending = await holdCampaign()
    const pendingEnd = move('player', endMove)
    try {
      evidence.endWaiters = await waitForLock(1)
      const result = await ending.query("select public.live_table_command($1, null, $2, 'end', '{}') as answer", [demoAccounts.gm, room.split('/').at(-1)])
      expect(result.rows[0].answer.outcome).toBe('saved')
    } finally { await ending.query('COMMIT'); ending.release() }
    expect((await pendingEnd).status).toBe(404)
    expect((await call('player', room)).status).toBe(404)

    await open(4, [{ tokenId: 4, heroId: heroes[3].id }])
    const priorForm = await desk()
    const beforeMove = restoreCloudDesk(priorForm.desk)!
    const transformed = gmApplyDruidForm(beforeMove, 1, 4, 4)
    expect(transformed).not.toBe(beforeMove)
    const displaced = command(await current('second'), 'Iara', 1)
    expect((await move('second', displaced)).status).toBe(200)
    expect((await write(priorForm.campaign.revision, diffCloudDesk(priorForm.desk, splitCloudDesk(transformed)))).status).toBe(409)
    const refreshed = await desk()
    const latest = restoreCloudDesk(refreshed.desk)!
    const reapplied = gmApplyDruidForm(latest, 1, 4, 4)
    expect((await write(refreshed.campaign.revision, diffCloudDesk(refreshed.desk, splitCloudDesk(reapplied)))).status).toBe(200)
    const form = (await current('second')).tokens[0]
    expect(form.footprint).toBeUndefined()
    const actor = (await desk()).desk.encounters.find(({ state }) => state.id === 4)!.state.tokens.find(({ heroId }) => heroId === 4)!
    expect(actor.movement?.spent).toBe(5)
    evidence.transformation = { movedX: displaced.x, anchor: [form.x, form.y], spent: actor.movement?.spent }

    const throttle = await current('second')
    const hold = command(throttle, 'Iara', 0)
    await observer.query('delete from private.live_move_receipts where room_id = $1', [room.split('/').at(-1)])
    const statuses: number[] = []
    for (let index = 0; index < 17; index++) statuses.push((await move('second', hold)).status)
    expect(statuses.slice(0, 16)).toEqual(Array(16).fill(200))
    expect(statuses[16]).toBe(429)
    evidence.commandBurst = statuses
  } finally {
    console.log(JSON.stringify(evidence))
    if (process.env.VAGABOND_LIVE_NATIVE_EVIDENCE) {
      await mkdir('docs/ui-review/live-table-readiness', { recursive: true })
      await writeFile('docs/ui-review/live-table-readiness/postgres.json', JSON.stringify(evidence, null, 2))
    }
    await pilot.close()
    await observer.end()
  }
}, 90_000)
