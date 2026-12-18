
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import type { LiveMove, LiveMoveConfirmation, LiveOperatorState, LivePublication, LiveScene } from '@vagabond/contracts/live-table'
import { diffCloudDesk } from '@vagabond/domain/gm-cloud'
import { rebaseGmLivePawns } from '@vagabond/domain/gm-live-rebase'
import { demoAccounts, startLiveDatabase } from '../fixtures/live-table'

let pilot: Awaited<ReturnType<typeof startLiveDatabase>>
beforeAll(async () => { pilot = await startLiveDatabase(['http://127.0.0.1:4173']) }, 30_000)
afterAll(async () => { await pilot?.close() })

test('projects, moves and preserves the canonical encounter across authorization and lifecycle changes', async () => {
  const { call, desk, campaign, path, heroes } = pilot
  const operator = '/live/campaigns/' + campaign.id
  const publication: LivePublication = { background: true, areas: [1], pawns: [
    { tokenId: 1, heroId: heroes[0].id }, { tokenId: 2, heroId: heroes[1].id },
    { tokenId: 3, heroId: heroes[0].id }, { tokenId: 4 }, { tokenId: 5 },
  ] }
  const startup = { ...publication, revision: campaign.revision, sessionKey: 1, encounterKey: 1 }
  const control = async () => (await (await call('gm', operator)).json() as LiveOperatorState).room!
  expect((await call(undefined, '/live')).status).toBe(401)
  expect((await call('player', operator, 'POST', startup)).status).toBe(404)
  expect(await (await call('outsider', '/live')).json()).toEqual([])
  expect((await call('gm', operator, 'POST', { ...startup, pawns: [{ tokenId: 1, heroId: heroes[1].id }] })).status).toBe(422)

  const opened = await call('gm', operator, 'POST', startup)
  expect(opened.status, opened.ok ? '' : await opened.clone().text()).toBe(201)
  const { id } = await opened.json()
  const room = '/live/' + id
  const sceneFor = async (role: 'player' | 'second') => (await (await call(role, room)).json()) as LiveScene
  const scene = await sceneFor('player')
  expect(scene.tokens.map(({ name }) => name)).toEqual(['Lia', 'Nilo', 'Bruma', 'Sentinela', 'Batedor'])
  expect(scene.tokens.filter(({ control }) => control).map(({ name }) => name)).toEqual(['Lia', 'Bruma'])
  expect((await sceneFor('second')).tokens.filter(({ control }) => control).map(({ name }) => name)).toEqual(['Nilo'])
  expect(scene.overlays).toHaveLength(1)
  expect(JSON.stringify(scene)).not.toMatch(/(Espião secreto|GM_SECRET|Escolha secreta|protege o túmulo|Dreno arcano|prepared|Altar secreto|Ameaça oculta|revision|footprint.*original_of)/i)
  const [liaView, niloView, brumaView, enemyView] = scene.tokens
  expect(liaView).toMatchObject({ rollerHero: heroes[0].id, participant: { hp: { current: 4, maximum: 8 }, armor: 2,
    casting: { spells: expect.arrayContaining([expect.objectContaining({ id: 'gas', discount: 1 })]) } } })
  expect(liaView.movement).toMatchObject({ tracked: true, maximum: 40, remaining: 40 })
  expect(brumaView.movement).toMatchObject({ tracked: true, maximum: 20, remaining: 20 })
  expect((await desk()).desk.encounters[0].state.tokens[0]).not.toHaveProperty('movement')
  expect(liaView.participant?.actions).not.toHaveLength(0)
  expect(brumaView.participant?.actions).not.toHaveLength(0)
  expect(brumaView.participant).not.toHaveProperty('hp')
  expect(brumaView.participant).not.toHaveProperty('armor')
  for (const pawn of [niloView, enemyView, (await sceneFor('second')).tokens[0], (await sceneFor('second')).tokens[2]]) {
    for (const field of ['participant', 'rollerHero', 'rollerName', 'movement', 'moveVersion']) expect(pawn).not.toHaveProperty(field)
  }
  expect(await (await call('outsider', '/live')).json()).toEqual([])
  expect((await call('outsider', room)).status).toBe(404)
  expect((await call('player', path + '/desk')).status).toBe(404)
  expect((await call('player', path + '/assets?urls=' + pilot.original)).status).toBe(404)
  const imagePath = scene.background!.src.replace('/api/v1', '')
  expect((await call('player', imagePath)).headers.get('Content-Type')).toBe('image/png')
  expect((await call('outsider', imagePath)).status).toBe(404)
  expect((await call('player', room + '/map?v=' + pilot.original)).status).toBe(404)
  const firstView = await call('player', room)
  const etag = firstView.headers.get('ETag')!
  expect((await call('player', room, 'GET', undefined, { 'If-None-Match': etag })).status).toBe(304)
  expect((await call('second', room, 'GET', undefined, { 'If-None-Match': etag })).status).toBe(200)
  expect((await call('outsider', room, 'GET', undefined, { 'If-None-Match': etag })).status).toBe(404)
  expect((await fetch(pilot.api + '/rest/v1/rpc/live_table_command', {
    method: 'POST', headers: { apikey: 'sb_secret_fake' }, body: '{}',
  })).status).toBe(401)
  const privateBefore = await desk()
  const privateAfter = structuredClone(privateBefore.desk)
  privateAfter.encounters[0].state.discoveries = [
    { id:1, x:3, y:6, width:1, height:1, kind:'trap', rule:1, title:'GM_SECRET: trap', state:'hidden' },
    { id:2, x:4, y:1, width:1, height:1, kind:'treasure', title:'Offering', notes:'GM_SECRET: reward', state:'hidden' },
  ]
  privateAfter.encounters[0].state.notes = 'GM_SECRET: nota revisada'
  expect((await call('gm', path, 'PATCH', {
    revision: privateBefore.campaign.revision, desk: diffCloudDesk(privateBefore.desk, privateAfter),
  })).status).toBe(200)
  expect((await call('player', room, 'GET', undefined, { 'If-None-Match': etag })).status).toBe(304)

  const move = (body: LiveMove, key = randomUUID()) => call('player', room + '/moves', 'POST', body, { 'Idempotency-Key': key })
  const lia = scene.tokens[0]
  const valid: LiveMove = { pawn: lia.id, pawnVersion: lia.control!, boardVersion: scene.boardVersion, x: 5, y: 6 }
  const setMovement = async (enabled: boolean) => call('gm', room + '/movement', 'POST', { enabled, version: (await control()).version })
  expect((await move(valid)).status).toBe(409)
  expect((await call('player', room + '/end', 'POST')).status).toBe(404)
  expect((await setMovement(true)).status).toBe(200)
  expect((await move({ ...valid, pawn: scene.tokens[1].id })).status).toBe(403)
  expect((await move({ ...valid, pawn: scene.tokens[3].id })).status).toBe(403)
  expect((await move({ ...valid, y: -1 })).status).toBe(422)
  const bruma = scene.tokens[2]
  expect((await move({ ...valid, pawn: bruma.id, pawnVersion: bruma.control!, x: 11, y: 8 })).status).toBe(422)

  const before = await desk()
  expect(before.desk.encounters[0].state.discoveries?.[0].state).toBe('hidden')
  expect(await sceneFor('player')).not.toHaveProperty('discoveries')
  const gmChange = structuredClone(before.desk)
  gmChange.head.heroes[0].color = 'purple'
  gmChange.encounters[0].state.tokens[0].color = 'purple'
  // Overlap is permitted. The hidden pawn here must not affect the legal result.
  const data = { ...valid, x: 8, y: 6 }
  const key = randomUUID()
  const [accepted, stale] = await Promise.all([move(data, key), move({ ...valid, x: 10 })])
  expect([accepted.status, stale.status].sort()).toEqual([200, 409])
  const winner = accepted.ok ? { data, key, confirmed: accepted } : { data: { ...valid, x: 10 }, key: '', confirmed: stale }
  const ack = await winner.confirmed.json()
  expect(ack).toMatchObject({ x: winner.data.x, y: 6, pawnVersion: lia.control! + 1,
    movement: { tracked: true, remaining: 40 - 5 * (winner.data.x - lia.x) } })
  if (winner.key) {
    expect(await (await move(winner.data, winner.key)).json()).toEqual(ack)
    expect((await move({ ...winner.data, x: 1 }, winner.key)).status).toBe(409)
  }
  expect((await sceneFor('second')).tokens[0]).toMatchObject({ x: winner.data.x, y: 6 })
  expect((await call('gm', path, 'PATCH', { revision: before.campaign.revision, desk: diffCloudDesk(before.desk, gmChange) })).status).toBe(409)

  const after = await desk()
  expect(JSON.stringify(ack)).not.toMatch(/discoveries|GM_SECRET|Offering/)
  expect(after.desk.encounters[0].state.discoveries?.[0]).toMatchObject({state:'triggered', pending:true, triggeredBy:1})
  expect(await sceneFor('player')).not.toHaveProperty('discoveries')
  const rebased = rebaseGmLivePawns(before.desk, gmChange, after.desk)!
  expect(rebased.desk.encounters[0].state.discoveries).toEqual(after.desk.encounters[0].state.discoveries)
  rebased.desk.encounters[0].state.discoveries![1].revealed = true
  expect(rebased.pawnsChanged).toBe(true)
  expect((await call('gm', path, 'PATCH', {
    revision: after.campaign.revision, desk: diffCloudDesk(after.desk, rebased.desk),
  })).status).toBe(200)
  expect((await sceneFor('player')).discoveries).toEqual([{ x:4, y:1, width:1, height:1, kind:'treasure', title:'Offering' }])
  expect((await sceneFor('player')).tokens[0]).toMatchObject({ color: 'purple', x: winner.data.x })
  const then = await desk()
  expect(then.desk.encounters[0].state.tokens[0]).toMatchObject({ movement: { enabled: true, displacement: 'reposition',
    spent: 5 * (winner.data.x - lia.x) } })
  expect(then.desk.encounters[0].state.time).toEqual(before.desk.encounters[0].state.time)
  expect(then.desk.encounters[0].state.enemies).toEqual(before.desk.encounters[0].state.enemies)

  const change = (route: string, subject: typeof lia, fields: object = {}, key = randomUUID()) =>
    call('player', room + '/' + route, 'POST', { pawn: subject.id, pawnVersion: subject.control,
      boardVersion: scene.boardVersion, ...fields }, { 'Idempotency-Key': key })
  const own = async (name: string) => (await sceneFor('player')).tokens.find((pawn) => pawn.name === name)!
  const confirmation = async (response: Response) => {
    expect(response.status, response.ok ? '' : await response.clone().text()).toBe(200)
    return await response.json() as LiveMoveConfirmation
  }
  expect((await change('tracking', { ...scene.tokens[1], control: 1 }, { enabled: true })).status).toBe(403)
  expect((await change('new-turn', lia)).status).toBe(409)
  const tracked = await confirmation(await change('new-turn', await own('Lia')))
  expect(tracked.movement).toMatchObject({ tracked: true, maximum: 40, remaining: 40, range: 40, mode: 'walk' })
  expect((await sceneFor('second')).tokens.find(({ name }) => name === 'Lia')).not.toHaveProperty('movement')
  const liaison = await own('Lia')
  const firstStep = { pawn: lia.id, pawnVersion: liaison.control!, boardVersion: scene.boardVersion, x: winner.data.x - 4, y: 6 }
  const trackedKey = randomUUID()
  const spent = await confirmation(await move(firstStep, trackedKey))
  expect(spent.movement.remaining).toBe(20)
  const secondStep = { ...firstStep, pawnVersion: spent.pawnVersion, x: firstStep.x - 2 }
  const partial = await confirmation(await move(secondStep))
  expect(partial.movement.remaining).toBe(10)
  // Replaying the first accepted step must find the receipt even though that
  // same destination evaluated against the current budget may now differ.
  expect(await confirmation(await move(firstStep, trackedKey))).toEqual(spent)
  const rejected = await move({ ...secondStep, pawnVersion: partial.pawnVersion, x: secondStep.x + 3 })
  expect(rejected.status).toBe(422)
  expect((await rejected.json()).error.details.reason).toBe('budget')
  expect(await own('Lia')).toMatchObject({ x: secondStep.x, movement: { remaining: 10 } })

  const companion = await own('Bruma')
  const diagonal = await confirmation(await move({ ...valid, pawn: companion.id, pawnVersion: companion.control!, x: 5, y: 5 }))
  expect(diagonal.movement.remaining).toBeCloseTo(20 - Math.hypot(1, 1) * 5, 12)
  const twoDiagonals = await confirmation(await move({ ...valid, pawn: companion.id, pawnVersion: diagonal.pawnVersion, x: 6, y: 4 }))
  expect(twoDiagonals.movement.remaining).toBeCloseTo(20 - Math.hypot(1, 1) * 10, 12)
  expect((await change('mode', await own('Bruma'), { mode: 'swim' })).status).toBe(422)
  expect((await change('mode', { ...niloView, control: 1 }, { mode: 'walk' })).status).toBe(403)
  const changingMode = await desk()
  const flies = await confirmation(await change('mode', await own('Bruma'), { mode: 'fly' }))
  expect(flies.movement.mode).toBe('fly')
  expect(flies.movement.maximum! - flies.movement.remaining!).toBeCloseTo(20 - twoDiagonals.movement.remaining!, 12)
  const changedMode = await desk()
  const concurrentEdit = structuredClone(changingMode.desk)
  concurrentEdit.encounters[0].state.tokens[2].name = 'Novo nome'
  expect(rebaseGmLivePawns(changingMode.desk, concurrentEdit, changedMode.desk)?.desk.encounters[0].state.tokens[2])
    .toMatchObject({ name: 'Novo nome', movementMode: 'fly' })
  await confirmation(await change('mode', await own('Bruma'), { mode: 'walk' }))
  expect((await own('Bruma')).movement).toEqual(twoDiagonals.movement)
  const sharedVitals = { ...publication, revision: (await desk()).campaign.revision, version: (await control()).version,
    pawns: publication.pawns.map((pin) => pin.tokenId === 3 ? { ...pin, vitals: true } : pin) }
  expect((await call('player', room + '/publication', 'POST', sharedVitals)).status).toBe(404)
  expect((await call('gm', room + '/publication', 'POST', sharedVitals)).status).toBe(200)
  expect((await own('Bruma')).participant).toMatchObject({ hp: { current: 5, maximum: 37 }, armor: 3 })
  expect((await sceneFor('second')).tokens[2]).not.toHaveProperty('participant')
  expect((await change('rush', await own('Bruma'))).status).toBe(422)
  expect((await change('rush', { ...niloView, control: 1 })).status).toBe(403)
  const readyToRush = await own('Lia')
  expect(readyToRush.movement?.rush).toBe(40)
  const rushKey = randomUUID()
  const rushed = await confirmation(await change('rush', readyToRush, {}, rushKey))
  expect(rushed.movement).toMatchObject({ maximum: 80, remaining: 50, rushDeclared: 40 })
  expect(await confirmation(await change('rush', readyToRush, {}, rushKey))).toEqual(rushed)
  expect((await change('rush', readyToRush)).status).toBe(409)
  const repeated = await change('rush', await own('Lia'))
  expect(repeated.status).toBe(422)
  expect((await repeated.json()).error.details.reason).toBe('rush')
  await confirmation(await change('tracking', await own('Lia'), { enabled: false }))
  const free = await own('Lia')
  const freeStep = await confirmation(await move({ ...valid, pawnVersion: free.control!, x: 11, y: 6 }))
  expect(freeStep.movement.tracked).toBe(false)
  const resumed = await confirmation(await change('tracking', await own('Lia'), { enabled: true }))
  expect(resumed.movement).toMatchObject({ maximum: 80, remaining: 50, rushDeclared: 40 })

  const beforeUndo = await desk()
  const undo = structuredClone(beforeUndo.desk)
  const corrected = undo.encounters[0].state.tokens[0].movement!
  delete corrected.rush
  expect((await call('gm', path, 'PATCH', {
    revision: beforeUndo.campaign.revision, desk: diffCloudDesk(beforeUndo.desk, undo),
  })).status).toBe(200)
  expect((await own('Lia')).movement).toMatchObject({ maximum: 40, remaining: 10, rush: 40 })
  await confirmation(await change('rush', await own('Lia')))
  const reset = await confirmation(await change('new-turn', await own('Lia')))
  expect(reset).toMatchObject({ x: 11, movement: { remaining: 40, rush: 40 } })
  expect(reset.movement).not.toHaveProperty('rushDeclared')
  expect((await own('Bruma')).movement).toEqual(twoDiagonals.movement)

  // A reused local ID cannot inherit the original publication or grant.
  const beforeReplacement = await desk()
  const replacement = structuredClone(beforeReplacement.desk)
  replacement.encounters[0].state.tokens[2] = { ...replacement.encounters[0].state.tokens[2], instanceId: randomUUID() }
  expect((await call('gm', path, 'PATCH', {
    revision: beforeReplacement.campaign.revision, desk: diffCloudDesk(beforeReplacement.desk, replacement),
  })).status).toBe(200)
  expect((await sceneFor('player')).tokens.some(({ id }) => id === bruma.id)).toBe(false)
  expect((await move({ ...valid, pawn: bruma.id, pawnVersion: bruma.control! })).status).toBe(403)
  expect((await setMovement(false)).status).toBe(200)
  expect((await move({ ...valid, pawnVersion: ack.pawnVersion })).status).toBe(409)
  expect((await setMovement(true)).status).toBe(200)

  const current = await desk()
  expect((await call('gm', room + '/publication', 'POST', { ...publication, pawns: publication.pawns.filter(({ tokenId }) => tokenId !== 3)
    .map((item) => item.tokenId === 1 ? { tokenId: 1 } : item), version: (await control()).version, revision: current.campaign.revision })).status).toBe(200)
  expect((await move({ ...valid, pawnVersion: ack.pawnVersion })).status).toBe(403)
  expect((await change('rush', readyToRush)).status).toBe(403)
  const revoked = (await sceneFor('player')).tokens.find(({ name }) => name === 'Lia')
  for (const field of ['control', 'movement', 'participant', 'rollerHero']) expect(revoked).not.toHaveProperty(field)
  expect((await call('gm', path + '/members/' + demoAccounts.second, 'DELETE')).status).toBe(200)
  expect((await call('second', room)).status).toBe(404)
  expect((await call('second', imagePath)).status).toBe(404)

  await pilot.db.query("update private.live_tables set operator_seen = now() - interval '65 seconds' where id = $1", [id])
  expect((await sceneFor('player')).movement).toBe(false)
  expect((await call('gm', room + '/presence', 'POST')).status).toBe(200)
  expect((await control()).movement).toBe(false)
  expect((await call('gm', room + '/end', 'POST')).status).toBe(200)
  expect((await call('player', room)).status).toBe(404)
  expect((await move(valid)).status).toBe(404)
  expect(await (await call('player', '/live')).json()).toEqual([])
  const previous = (await (await call('gm', operator + '?session=1&encounter=1')).json() as LiveOperatorState).previous!
  expect(previous).toMatchObject({ background: true, areas: [1] })
  expect(previous.pawns).toContainEqual({ tokenId: 2 })
  expect(previous.pawns.some(({ tokenId }) => tokenId === 3)).toBe(false)
  expect((await call('player', operator + '?session=1&encounter=1')).status).toBe(404)
  const finalDesk = await desk()
  expect(finalDesk.desk.encounters[0].state.tokens[0]).toMatchObject({ x: 11, color: 'purple', movement: { spent: 0, enabled: true } })
  const reopened = await call('gm', operator, 'POST', { ...startup, pawns: [{ tokenId: 1 }], revision: finalDesk.campaign.revision })
  expect(reopened.status).toBe(201)
  const { id: reopenedId } = await reopened.json()
  expect(reopenedId).not.toBe(id)
  const reopenedPath = '/live/' + reopenedId
  const scenery = await desk()
  const draftWithTerrain = structuredClone(scenery.desk)
  draftWithTerrain.encounters[0].state.tokens.push(
    { id: 21, instanceId: randomUUID(), kind: 'object', color: 'blue', symbol: 'waves', terrain: 'water', name: 'Vau público',
      x: 2, y: 1, width: 3, height: 2, publication: { showTerrain: true } },
    { id: 22, instanceId: randomUUID(), kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', mapRole: 'obstacle', name: 'Estrutura reservada',
      x: 5, y: 1, publication: { showTerrain: false } },
    { id: 23, instanceId: randomUUID(), kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall', name: 'Estrutura secreta',
      x: 6, y: 1, publication: { showTerrain: true } },
  )
  expect((await call('gm', path, 'PATCH', {
    revision: scenery.campaign.revision, desk: diffCloudDesk(scenery.desk, draftWithTerrain),
  })).status).toBe(200)
  const sceneryState = await desk()
  expect((await call('gm', reopenedPath + '/publication', 'POST', {
    background: false, areas: [], pawns: [{ tokenId: 1 }, { tokenId: 21 }, { tokenId: 22 }],
    version: (await control()).version, revision: sceneryState.campaign.revision,
  })).status).toBe(200)
  const projected = await (await call('player', reopenedPath)).json() as LiveScene
  expect(projected.tokens).toHaveLength(3)
  expect(projected.tokens[1]).toMatchObject({ terrain: 'water', kind: 'object', name: 'Vau público' })
  expect(projected.tokens[2]).toMatchObject({ kind: 'object', symbol: 'initials' })
  expect(projected.tokens[2].terrain).toBeUndefined()
  expect(projected.tokens[2].mapRole).toBeUndefined()
  expect(JSON.stringify(projected)).not.toMatch(/Estrutura reservada|Estrutura secreta/)
  expect((await call('player', room)).status).toBe(404)
}, 45_000)
