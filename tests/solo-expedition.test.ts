import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter } from '@vagabond/domain/gm-table'
import { coin } from '@vagabond/domain/choices'
import { collectDragonTreasure } from '../apps/web/src/solo/dragon-occupation'
import { automaticRewardShares, outstandingRewards } from '../apps/web/src/solo/rewards'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { addProfileEnemies } from '../apps/web/src/sheet/GmEnemies'
import { activeMission, advance, available, dungeonDanger, dungeonPassages, dungeonRoll, huntGame, huntingTerrain, investigationFoe, infestationVictory, locationFor, missionTargets, occupiedByDragons, forageMissionAt, weaponBlessingAt, xryMatch, procedureDice, procedureDieSides, prompt, retreatDestinations, terrainAt } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { applyHarvest, carriedMeat, giveMeat } from '../apps/web/src/solo/hunting'
import { applyBreatherEffect, applyJourneyEffect, applyTensionFatigue, breatherUsed, breatherVitals, innPrices, innTotal, journeyEffect, journeyStatus } from '../apps/web/src/solo/journey'
import type { BreatherReview } from '../apps/web/src/solo/journey'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { hazardEffects } from '../apps/web/src/solo/hazards'
import { applyRoomFind } from '../apps/web/src/solo/icemark-room-search'
import { applyLockpickEffect, carriedLockpicks } from '../apps/web/src/solo/lockpicking'
import { distantTrollMountains, icemarkAdjacent, icemarkBountyMountainBySettlement, icemarkLocationHex, icemarkRoute, knownIcemarkPlaces, nearestMountainRegion, trollMountainsFrom, wolfHillBySettlement } from '../apps/web/src/solo/icemark-world'
import { applyForbiddenRelic, applyPlunder, applyWeaponSack, forbiddenTemple, mediationFortress, mediationModifier, mediationSkill, relicNote, xryCity } from '../apps/web/src/solo/icemark-diplomacy'
import { altarRelicCount, templeAltarAt, ulrokHunterSetup, ulrokReturnHindered } from '../apps/web/src/solo/engine'
import { icemarkDistance } from '../apps/web/src/solo/icemark-geometry'
import { expeditionDestination, nearestStones } from '../apps/web/src/solo/icemark-missions'
import { createRecruit } from '../apps/web/src/solo/recruits'
import { infestationFamily, infestationRoster, namedWarbandEnemy } from '../apps/web/src/solo/icemark-warband'
import { canLocateCorrupted, corruptedGround, nearbyRimehornGround, rimehornGround, rollCorruptedSurvey } from '../apps/web/src/solo/icemark-hunts'
import { carriesSickle, changeSickle, herbArea, herbAtRoll, herbDestination } from '../apps/web/src/solo/foraging'
import { enemyStrike } from '../apps/web/src/solo/opposition'
import { specialLoot } from '../apps/web/src/solo/icemark-special-loot'
import { undeadTarget } from '../apps/web/src/solo/hero-attack'
import { nearestTunnelGate, tunnelGates, tunnelRoutes } from '../apps/web/src/solo/icemark-tunnels'
import { tunnelEvent } from '../apps/web/src/solo/icemark-tunnel-events'
import { iceMawPlains, woodForestFrom } from '../apps/web/src/solo/icemark-world'
import { luckRollTarget, nextWoodSave, shakenInForest } from '../apps/web/src/solo/engine'
import { addLumberAxe, addWood, carriedAxes, carriedWood, giveWood } from '../apps/web/src/solo/woodcutting'
import { redSearchPath } from '../apps/web/src/solo/engine'
import { leadFromTrail, redDragons } from '../apps/web/src/solo/red-dragon-trail'
import { fugitiveSite } from '../apps/web/src/solo/fugitive'
import { fugitiveGangFled, fugitiveSurrenderReady } from '../apps/web/src/solo/engine'
import { availableTunnelRoutes, currentGuardhouseVersion, escortingTraveler, forecastIcemarkShift, slayingVictory, tunnelClearanceCombat, tunnelClearanceVictory, tunnelDice, wagonFoesHindered } from '../apps/web/src/solo/engine'
import { canLocateCaravan, caravanIncident, caravanSite } from '../apps/web/src/solo/caravan'
import { wagonRoad } from '../apps/web/src/solo/frostcrown'

const home = 'hex-35-33'
const hill = 'hex-37-33'
const nearby = icemarkRoute(home, hill)[1]!
const base = () => replay([{ type: 'startIcemark', site: home }, { type: 'link', hero: 'hazel' }], true)
const apply = (initial: SoloState, ...commands: Command[]) => commands.reduce((state, command) => {
  const next = advance(state, command)
  expect(next, JSON.stringify(command)).toBeDefined()
  return next!
}, initial)
const hero = () => createRecruit({ id: 'hero', ancestry: 'human', names: [49, 74, 67], profile: 1, quirk: 40 })!.choices
const rationLine = (choices: ReturnType<typeof hero>) => deriveCharacter(choices).gear.lines.find(line => line.item.id === 'rations')

describe('SM30 sewer rescue', () => {
  const confirm = { type: 'confirm' } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const contract = (): SoloState => apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 26 },
    pool([5, 9]), confirm, roll(3), confirm)
  const entrance = (initial = contract()) => apply(initial, { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true },
    roll(1), roll(2), pool([1, 2, 3, 4]), roll(1), roll(7))

  it('resolves a T5 approach with Influence and builds the correct group on a failed check', () => {
    const incident = apply(contract(), { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true },
      roll(1), roll(2), pool([1, 2, 3, 4]), roll(1), roll(9))
    const result = (d20: number): Command => ({ type: 'checkRoll', roll: { kind: 'sewerInfluence', actor: 'hazel',
      d20, adjustment: 0, difficulty: 10, kin: 'fey' } })
    const entered = apply(incident, result(20), confirm)
    expect(entered.inside).toBe(true)
    const failed = apply(incident, result(2), roll(1), roll(1))
    expect(prompt(failed)?.encounter?.roster).toEqual([
      { profile: 'guard', name: ['Guerreiro Fey', 'Fey Warrior'], count: 1 },
    ])
    expect(advance(failed, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })).toBeUndefined()
  })

  it('charges a T5 toll at the entrance and finds the pet in the final room before leaving by the known path', () => {
    const barrier = entrance()
    expect(advance(barrier, confirm)).toBeUndefined()
    const paid = apply(barrier, { type: 'sewerChoice', choice: 'paid', payer: 'hazel', key: 'toll-first' })
    expect(advance(paid, { type: 'sewerChoice', choice: 'paid', payer: 'hazel', key: 'toll-first' })).toBeUndefined()
    const reached = apply(paid, confirm, { type: 'begin', id: 'explore', target: 'passage-0', companySize: 1, guided: true },
      roll(1), pool([1, 2]), roll(8), roll(6), confirm)
    expect(activeMission(reached)).toMatchObject({ kind: 'lostPet', pet: 3, petRoom: 0, objectiveFound: true, objectiveDone: false })
    expect(available(reached)).not.toContain('success')
    const left = apply(reached, { type: 'begin', id: 'leave', dungeonBacktrack: true }, pool([2, 2]), confirm, { type: 'begin', id: 'leave' }, confirm)
    expect(activeMission(left)).toMatchObject({ objectiveDone: true })
    expect(left.inside).toBe(false)
    expect(available(left)).toContain('success')
    const completed = apply(left, { type: 'begin', id: 'success' }, confirm)
    expect(completed.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    expect(locationFor(completed, home)?.dungeon?.special?.sewer?.overview).toBe(1)
  })
})

describe('SM31 and SM32 settlement contracts', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const

  it('restores a prior SM31 draw, limits travel to the priests’ speed, and allows payment at either settlement', () => {
    const old = apply(base(), { ...visit, guardhouseVersion: 26 }, { type: 'rollPool', faces: [6, 1] }, confirm)
    expect(old.guardhouseDraws?.[home]).toBe(31)
    const escort = apply(old, visit, confirm)
    const mission = activeMission(escort)!
    expect(mission).toMatchObject({ kind: 'escort', sacred: true, destination: 'hex-30-43' })
    if (mission.kind !== 'escort') throw new Error('Expected the sacred escort')
    const route = icemarkRoute(home, mission.destination)
    expect(escortingTraveler(escort)).toBe(true)
    expect(forecastIcemarkShift(escort, route, 100, 'normal', false)).toEqual(forecastIcemarkShift(escort, route, 30, 'normal', false))
    expect(forecastIcemarkShift(escort, route, 20, 'normal', false)).toEqual(forecastIcemarkShift(base(), route, 20, 'normal', false))
    expect(forecastIcemarkShift(escort, route, 100, 'normal', false)).not.toEqual(forecastIcemarkShift(base(), route, 100, 'normal', false))
    expect(available(escort)).not.toContain('escortArrival')
    const arrived = apply({ ...escort, current: mission.destination }, { type: 'begin', id: 'escortArrival' }, confirm)
    expect(activeMission(arrived)).toMatchObject({ objectiveDone: true })
    expect(escortingTraveler(arrived)).toBe(false)
    for (const site of [home, mission.destination]) {
      const completed = apply({ ...arrived, current: site }, { type: 'begin', id: 'success' }, confirm)
      expect(completed.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    }
  })

  it('opens SM32 at dusk with one Undead per member and preserves the same named foe and survivors after retreat', () => {
    const accepted = apply(base(), { type: 'link', hero: 'ally' }, visit, { type: 'rollPool', faces: [6, 3] }, confirm)
    const enter = { type: 'begin', id: 'graveyardBattle', companySize: 2 } as const
    expect(activeMission(accepted)).toMatchObject({ kind: 'graveyard', destination: home })
    expect(available(accepted)).toContain('graveyardWait')
    expect(advance(accepted, enter)).toBeUndefined()
    const dusk = apply(accepted, { type: 'begin', id: 'graveyardWait' }, confirm)
    expect(dusk.minute).toBe(1080)
    const engaged = apply(dusk, enter, { type: 'rollPool', faces: [7, 10] }, { type: 'roll', face: 1 })
    const roster = prompt(engaged)?.encounter?.roster
    expect(roster?.map(group => [group.profile, group.count, group.namedId])).toEqual([['skeleton', 1, undefined], ['wraith', 1, 'undead-1']])
    const board = roster!.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const damaged = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.namedId ? 1 : 0 })) }
    const combat = apply(engaged, { type: 'tactical', board: damaged })
    expect(advance(combat, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } })).toBeUndefined()
    const withdrew = apply(combat, { type: 'review', resolution: { outcome: 'withdraw', ending: 'escape', note: '' } }, confirm)
    expect(withdrew.current).toBe(home)
    const rematch = apply(withdrew, enter)
    expect(procedureDice(rematch, rematch.pending!)).toBe(0)
    expect(rematch.pending!.tactical!.enemies).toEqual(damaged.enemies.map(enemy => enemy.hp ? { ...enemy, hp: enemy.maxHp } : enemy))
    const ended = apply(rematch, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } })
    expect(slayingVictory(ended)).toBe(true)
    const won = apply(ended, { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } }, confirm)
    expect(won.namedWarbands?.['undead-1']?.defeatedAt).toBe(won.minute)
    const completed = apply(won, { type: 'begin', id: 'success' }, confirm)
    expect(completed.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })
})

describe('SM33 and SM34 field contracts', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const boardFor = (state: SoloState) => prompt(state)!.encounter!.roster!.reduce(
    (board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
    { ...newEncounter(1), heroIds: state.party.map((_, index) => index + 1), time: { round: 1, scene: 0, shift: 0 } })
  const curse = (face: number) => apply(base(), { type: 'link', hero: 'ally' }, visit, pool([6, 5]), confirm, roll(face))
  const arrived = (state: SoloState, id: 'cursedBattle' | 'mountainBountyBattle') => {
    const site = missionTargets(state, activeMission(state))[0]!
    return apply({ ...state, current: site }, { type: 'begin', id, companySize: state.party.length, geographicRetreat: true })
  }

  it.each([
    [1, ['wraith', 'wight']], [2, ['skeleton', 'skeleton']], [3, ['wight', 'wight']],
    [4, ['orc', 'orc']], [5, ['wight', 'wight']], [6, ['skeleton', 'skeleton']],
  ] as const)('builds the native roster for SM33 disturbance %i', (face, profiles) => {
    const offered = curse(face)
    expect(procedureDice(offered, offered.pending!)).toBe(3)
    const accepted = apply(offered, pool([1, 1, 1]), confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'cursedSite', incident: face, issuer: home })
    let encounter = arrived(accepted, 'cursedBattle')
    if (procedureDice(encounter, encounter.pending!)) encounter = apply(encounter, pool([1, 1]))
    const roster = prompt(encounter)?.encounter?.roster
    expect(roster?.flatMap(group => Array<string>(group.count).fill(group.profile))).toEqual(profiles)
    const board = boardFor(encounter)
    expect(advance(apply(encounter, { type: 'tactical', board }), victory)).toBeUndefined()
    const won = apply(encounter, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    expect(activeMission(won)?.objectiveDone).toBe(true)
    expect(missionTargets(won, activeMission(won))).toEqual([home])
    expect(locationFor(won, won.current)?.destroyedMonolith).toBe(face === 1 ? true : undefined)
    expect(available(won)).not.toContain('success')
    const paid = apply({ ...won, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('restores a historical SM33 draw and rerolls only the coordinates of a shattered monolith', () => {
    const old = apply(base(), { ...visit, guardhouseVersion: 27 }, pool([6, 5]), confirm)
    expect(old.guardhouseDraws?.[home]).toBe(33)
    const scout = apply(old, visit, confirm, roll(1), pool([1, 1, 1]))
    const site = 'hex-35-31'
    expect(missionTargets(apply(scout, confirm), activeMission(apply(scout, confirm)))).toEqual([site])
    const place = locationFor(scout, site)!
    const retry = apply({ ...old, locations: old.locations.map(entry => entry.id === site ? { ...place, destroyedMonolith: true } : entry) }, visit, confirm, roll(1), pool([1, 1, 1]))
    expect(retry.pending).toMatchObject({ face: 1, cursedRoute: [1, 1, 1] })
    expect(advance(retry, confirm)).toBeUndefined()
    expect(procedureDice(retry, retry.pending!)).toBe(3)
    expect(activeMission(apply(retry, pool([1, 2, 1]), confirm))).toMatchObject({ incident: 1, destination: 'hex-35-30' })
  })

  it('keeps SM34 active when the fugitive escapes and reports his eventual death at a friendly settlement', () => {
    const seen = namedWarbandEnemy('bandit', 1)!
    const contract = apply({ ...base(), namedWarbands: { [seen.id]: { at: 1, site: home, sightings: 1 } } },
      { type: 'link', hero: 'ally' }, visit, pool([6, 7]), confirm)
    expect(activeMission(contract)).toMatchObject({ kind: 'mountainBounty', destination: 'hex-32-32' })
    expect(terrainAt(contract, 'hex-32-32')).toBe('mountain')
    const encounter = arrived(contract, 'mountainBountyBattle')
    expect(procedureDieSides(encounter, encounter.pending!)).toBe(6)
    const previouslySeen = apply(encounter, roll(1))
    expect(previouslySeen.pending!.warband?.namedId).toBeUndefined()
    expect(previouslySeen.namedWarbands?.[seen.id]?.sightings).toBe(1)
    const identified = apply(previouslySeen, roll(2), roll(1))
    const named = namedWarbandEnemy('bandit', 2)!
    expect(identified.pending!.warband?.namedId).toBe(named.id)
    expect(advance(identified, { type: 'cancel' })).toBeUndefined()
    const board = boardFor(identified)
    expect(board.enemies).toHaveLength(2)
    const damaged = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.namedId ? 1 : 0 })) }
    const combat = apply(identified, { type: 'tactical', board: damaged })
    const routed = { ...combat, pending: { ...combat.pending!, opposition: { routed: true as const } } }
    expect(infestationVictory(routed)).toBe(false)
    expect(advance(routed, victory)).toBeUndefined()
    const withdrew = apply(routed, { type: 'review', resolution: { ending: 'alternative', outcome: 'withdraw', note: '' } }, confirm)
    const rematch = arrived(withdrew, 'mountainBountyBattle')
    expect(rematch.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual(damaged.enemies.map(enemy => enemy.hp ? enemy.maxHp : 0))
    const won = apply(rematch, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    expect(won.namedWarbands?.[named.id]?.defeatedAt).toBe(won.minute)
    expect(missionTargets(won, activeMission(won))).toContain('hex-30-43')
    const paid = apply({ ...won, current: 'hex-30-43' }, { type: 'begin', id: 'success' }, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('uses verified mountains at least three hexes away and gives another draw when all six bandits are known', () => {
    expect(icemarkBountyMountainBySettlement.size).toBe(19)
    for (const [settlement, mountain] of icemarkBountyMountainBySettlement) {
      expect(icemarkDistance(icemarkLocationHex(settlement)!, icemarkLocationHex(mountain)!)).toBeGreaterThanOrEqual(3)
    }
    const namedWarbands = Object.fromEntries(Array.from({ length: 6 }, (_, index) =>
      [namedWarbandEnemy('bandit', index + 1)!.id, { at: 1, site: home, sightings: 1 }]))
    const state = apply({ ...base(), namedWarbands }, visit, pool([6, 7]), confirm)
    expect(activeMission(state)).toBeUndefined()
    expect(available(state)).toContain('guardhouse')
    expect(state.guardhouseDraws?.[home]).toBeUndefined()
  })
})

describe('SM35 and SM36 diplomacy and temple contracts', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const test = (d20: number, adjustment = 0, actor = 'hazel'): Command =>
    ({ type: 'checkRoll', roll: { kind: 'mediation', actor, difficulty: 12, d20, adjustment } })
  const rest = { type: 'begin', id: 'rest', managedJourney: true } as const
  const restReview = { type: 'journeyReview', review: { key: 'fortress-rest', effects: [{ hero: 'hazel', result: 'hungry', fatigue: 0 }] } } as const
  const pickup = { type: 'relicCustody', action: 'take', hero: 'hazel', key: 'relic-test-1' } as const
  const deposit = { ...pickup, action: 'deposit' } as const

  it('restores a historical SM35 draw, stores both dice independently, and requires night rest before reporting', () => {
    const historical = apply(base(), { ...visit, guardhouseVersion: 28 }, pool([6, 9]), confirm)
    expect(historical.guardhouseDraws?.[home]).toBe(35)
    const contract = apply(historical, visit, confirm)
    const destination = mediationFortress(home)!
    expect(destination).not.toBe(home)
    const arrived = { ...contract, current: destination, minute: 820 }
    const opening = apply(arrived, { type: 'begin', id: 'mediationOpening' }, pool([1, 5]))
    expect(advance(opening, test(16))).toBeUndefined()
    const reopened = apply(opening, { type: 'cancel' }, { type: 'begin', id: 'mediationOpening' })
    expect(reopened.pending?.faces).toEqual([1, 5])
    expect(advance(reopened, pool([6, 6]))).toBeUndefined()
    const greeted = apply(reopened, test(17, -2), confirm)
    expect(activeMission(greeted)).toMatchObject({ kind: 'mediation', mediator: [1, 5], opening: { d20: 17 } })
    expect(greeted.minute).toBe(820)
    const negotiating = apply(greeted, { type: 'begin', id: 'mediationDispute' })
    expect(advance(negotiating, { type: 'mediationTerms', approach: 'trade' })).toBeUndefined()
    const terms = apply(negotiating, { type: 'mediationTerms', approach: 'trade', payer: 'hazel' })
    expect(advance(terms, test(16))).toBeUndefined()
    expect(advance(terms, { type: 'cancel' })).toBeUndefined()
    const settled = apply(terms, test(11, 3), confirm)
    expect(settled.minute).toBe(1080)
    expect(available(settled)).toEqual(['rest'])
    expect(advance(settled, { type: 'begin', id: 'rest' })).toBeUndefined()
    const resting = apply(settled, rest)
    expect(advance(resting, confirm)).toBeUndefined()
    const rested = apply(resting, { ...restReview, review: { ...restReview.review, effects: [...restReview.review.effects] } }, confirm)
    expect(rested.minute).toBe(1440)
    expect(available(rested)).not.toContain('success')
    const paid = apply({ ...rested, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ kind: 'mediation', status: 'succeeded', paidSilver: 20, restedAt: 1440 })
  })

  it('allows Luck before resolving a wrong opening and preserves a failed dispute after night rest', () => {
    const contract = apply(base(), visit, pool([6, 9]), confirm)
    const opening = apply({ ...contract, current: mediationFortress(home)!, minute: 1120 },
      { type: 'begin', id: 'mediationOpening' }, pool([6, 2]), test(3))
    expect(luckRollTarget(opening)).toMatchObject({ hero: 'hazel', sides: 20 })
    const rerolled = apply(opening, { type: 'luckRoll', key: 'reroll-mediation', face: 4 }, { type: 'luckApply', key: 'reroll-mediation' }, confirm)
    const terms = apply(rerolled, { type: 'begin', id: 'mediationDispute' }, { type: 'mediationTerms', approach: 'intimidate' })
    const failed = apply(terms, test(9, -1), confirm)
    expect(failed.minute).toBe(1120)
    const end = apply(failed, rest, { ...restReview, review: { ...restReview.review, effects: [...restReview.review.effects] } }, confirm)
    expect(end.minute).toBe(1480)
    expect(end.missions.at(-1)).toMatchObject({ status: 'failed', objectiveDone: false, restedAt: 1480 })
    expect(mediationSkill('intimidate')).toBe('leadership')
    expect(mediationSkill('history')).toBe('influence')
    expect(mediationModifier(1, { kind: 'mediation', d20: 2, difficulty: 10, adjustment: 0 }, 'trade')).toBe(0)
  })

  it.each([5, 2])('uses an early altar or guarantees one in the last room of SM36 from entrance %i', entrance => {
    const accepted = apply(base(), visit, pool([7, 1]), confirm)
    const destination = forbiddenTemple(home)!
    expect(activeMission(accepted)).toMatchObject({ kind: 'forbiddenRelic', destination })
    expect(available(accepted)).toContain('relicPickup')
    expect(decodeCommand(pickup)).toEqual(pickup)
    const loaded = apply(accepted, { type: 'begin', id: 'relicPickup' }, pickup)
    expect(advance(loaded, pickup)).toBeUndefined()
    const enter = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 } as const
    const arrived = apply(loaded, { type: 'begin', id: 'travel', target: destination, navigator: 'hazel',
      route: icemarkRoute(home, destination), pace: 'normal', speed: 300 }, confirm,
      { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
    const hall = apply(arrived, enter, roll(6), roll(entrance), pool([1, 1, 1, 6]), roll(8), roll(4), confirm)
    expect(templeAltarAt(hall)).toBe(entrance === 5)
    expect(available(hall).includes('relicDeposit')).toBe(entrance === 5)
    const atAltar = entrance === 5 ? hall
      : apply(hall, { type: 'begin', id: 'explore', target: 'passage-0' }, roll(1), roll(1), roll(8), roll(4), confirm)
    expect(templeAltarAt(atAltar)).toBe(true)
    const consecrated = apply(atAltar, { type: 'consecrateWeapons', weapons: [{ hero: 'hazel', weapon: 'shortbow-1' }] })
    const pending = apply(consecrated, { type: 'begin', id: 'relicDeposit' })
    expect(advance(pending, { ...deposit, key: 'wrong-relic' })).toBeUndefined()
    const placed = apply(pending, deposit)
    expect(altarRelicCount(placed)).toBe(1)
    expect(advance(placed, deposit)).toBeUndefined()
    expect(activeMission(placed)).toMatchObject({ objectiveDone: true, altarRoom: entrance === 5 ? -1 : 0 })
    expect(missionTargets(placed, activeMission(placed))).toContain('hex-32-34')
    const vestibule = entrance === 5 ? placed : apply(placed, { type: 'begin', id: 'leave', dungeonBacktrack: true }, pool([2, 2]), confirm)
    const outside = apply(vestibule, { type: 'begin', id: 'leave' }, confirm)
    const done = apply({ ...outside, current: 'hex-32-34' }, { type: 'begin', id: 'success' }, confirm)
    expect(done.missions.at(-1)).toMatchObject({ kind: 'forbiddenRelic', status: 'succeeded', paidSilver: 20 })
    expect(locationFor(done, destination)?.dungeon?.[entrance === 5 ? 'entranceRoom' : 'rooms']).toBeDefined()
    const exterior = { ...done, current: destination }
    const revisited = apply(exterior, enter, roll(6), pool([2, 2]), confirm)
    const revisitedAltar = entrance === 5 ? revisited : apply(revisited, { type: 'begin', id: 'explore', target: 'passage-0' }, pool([2, 2]), confirm)
    expect(altarRelicCount(revisitedAltar)).toBe(1)
  })

  it('adds one marked slot and removes only the carried relic belonging to this contract', () => {
    const choices = hero()
    const loaded = applyForbiddenRelic(choices, pickup.key, true, false)!
    expect(loaded).toBeDefined()
    expect(applyForbiddenRelic(loaded, pickup.key, true, false)).toBe(loaded)
    expect(deriveCharacter(loaded).gear.customItems).toMatchObject([{ note: relicNote(pickup.key), carried: 1, slots: 1 }])
    expect(applyForbiddenRelic(loaded, 'different', false, false)).toBeUndefined()
    const placed = applyForbiddenRelic(loaded, pickup.key, false, false)!
    expect(deriveCharacter(placed).gear.customItems).toEqual([])
  })
})

describe('SM47 palace plunder and SM48 Frostcrown Ale', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const enter = { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true } as const
  const journey = (state: SoloState, city: string) => apply(state, { type: 'begin', id: 'travel', target: city, navigator: 'hazel',
    route: icemarkRoute(state.current, city), pace: 'normal', speed: 300 }, confirm,
    { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)

  it.each([[3, 'palacePlunder'], [5, 'wagonOffer']] as const)('restores a saved guardhouse draw of 9%i', (face, objective) => {
    const old = apply(base(), { ...visit, guardhouseVersion: 34 }, pool([9, face]), confirm)
    expect(old.pending).toBeUndefined()
    expect(activeMission(old)).toBeUndefined()
    const unlocked = apply(old, visit, confirm)
    expect(activeMission(unlocked)?.kind ?? unlocked.pending?.id).toBe(objective)
  })

  it.each([true, false])('finds the plunder in the final chamber with a single room: %s', oneRoom => {
    const accepted = apply(base(), visit, pool([9, 3]), confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'palacePlunder', issuer: home, objectiveDone: false })
    const destination = missionTargets(accepted, activeMission(accepted))[0]!
    const arrived = journey(accepted, destination)
    const hall = apply(arrived, enter, roll(4), roll(oneRoom ? 2 : 5), pool(oneRoom ? [1, 1, 1, 1] : [1, 1, 1, 6]),
      ...(oneRoom ? [] : [roll(8), roll(4)]), confirm)
    if (!oneRoom) expect(available(hall)).not.toContain('recoverPlunder')
    const chamber = oneRoom ? hall
      : apply(hall, { type: 'begin', id: 'explore', target: 'passage-0', dungeonBacktrack: true, companySize: 1 }, roll(1), roll(1), confirm)
    expect(chamber.pending?.id).toBe('recoverPlunder')
    expect(prompt(chamber)?.encounter).toBeUndefined()
    const pickup = { type: 'plunderCargo', hero: 'hazel', key: 'sm47-hoard' } as const
    expect(decodeCommand(pickup)).toEqual(pickup)
    expect(advance(chamber, { ...pickup, hero: 'stranger' })).toBeUndefined()
    const packed = apply(chamber, pickup)
    expect(advance(packed, pickup)).toBeUndefined()
    expect(activeMission(packed)).toMatchObject({ plunder: { hero: 'hazel', key: pickup.key }, objectiveDone: true })
    const nearExit = oneRoom ? packed : apply(packed, { type: 'begin', id: 'leave', dungeonBacktrack: true }, pool([2, 2]), confirm)
    const outside = apply(nearExit, { type: 'begin', id: 'leave' }, confirm)
    expect(available({ ...outside, current: 'hex-32-34' })).not.toContain('success')
    const returned = journey(outside, home)
    expect(available({ ...returned, party: [] })).not.toContain('success')
    const delivered = apply(returned, { type: 'begin', id: 'success' }, confirm)
    expect(delivered.missions.at(-1)).toMatchObject({ kind: 'palacePlunder', status: 'succeeded', paidSilver: 20 })
  })

  it('keeps the SM47 inventory entry unique and removes only the marked item at delivery', () => {
    const choices = hero()
    const packed = applyPlunder(choices, 'first-hoard', true, false)!
    expect(deriveCharacter(packed).gear.customItems).toMatchObject([{ name: 'Saque recuperado', carried: 1, slots: 1 }])
    expect(applyPlunder(packed, 'first-hoard', true, true)).toBe(packed)
    expect(applyPlunder(packed, 'wrong-hoard', false, false)).toBeUndefined()
    const delivered = applyPlunder(packed, 'first-hoard', false, false)!
    expect(deriveCharacter(delivered).gear.customItems).toHaveLength(0)
    expect(applyPlunder(delivered, 'first-hoard', false, false)).toBeUndefined()
  })

  it('returns to the same wagon encounter after a geographic escape', () => {
    const waypoint = wagonRoad(home)!.sites[0]!
    const accepted = apply(base(), visit, pool([9, 5]), confirm, { type: 'selectWagonHex', site: waypoint }, confirm)
    const found = apply(journey(accepted, waypoint), { type: 'begin', id: 'wagonSearch' }, roll(4), confirm)
    const begin = { type: 'begin', id: 'wagonBattle', companySize: 1, geographicRetreat: true } as const
    const battle = apply(found, begin, roll(2))
    const [group] = prompt(battle)!.encounter!.roster!
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      group!.profile, group!.name[0], group!.count)
    const staged = apply(battle, { type: 'tactical', board })
    const retreatTo = retreatDestinations(staged, 'wagonBattle')[0]!.id
    const fled = apply(staged, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    expect(fled.current).toBe(retreatTo)
    expect(available(fled)).not.toContain('wagonRecovery')
    const resumed = apply(journey(fled, waypoint), begin)
    expect(procedureDice(resumed, resumed.pending!)).toBe(0)
    expect(resumed.pending?.tactical?.enemies).toEqual(board.enemies)
    expect(prompt(resumed)?.encounter?.roster).toEqual([group])
  })

  it.each([1, 2, 3, 4, 5, 6])('resolves the wagon incident from face %i and escorts the cargo to its issuer', face => {
    expect(knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
      .every(place => !!wagonRoad(place.id))).toBe(true)
    const road = wagonRoad(home)!
    const cityRoute = icemarkRoute(home, road.city)
    const waypoint = road.sites.find(id => cityRoute.includes(id))!
    const offering = apply(base(), visit, pool([9, 5]), confirm)
    expect(offering.pending?.id).toBe('wagonOffer')
    expect(advance(offering, { type: 'selectWagonHex', site: road.city })).toBeUndefined()
    expect(advance(offering, confirm)).toBeUndefined()
    const accepted = apply(offering, { type: 'selectWagonHex', site: waypoint }, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'frostcrown', city: road.city, destination: waypoint })
    const arrived = journey(accepted, road.city)
    expect(arrived.current).toBe(waypoint)
    expect(arrived.travel).toBeUndefined()
    const found = apply(arrived, { type: 'begin', id: 'wagonSearch' }, roll(face), confirm)
    expect(activeMission(found)).toMatchObject({ incident: face, objectiveDone: false })
    let freed = found
    if (face < 5) {
      expect(available(found)).toContain('wagonBattle')
      expect(available(found)).not.toContain('wagonRecovery')
      const composing = apply(found, { type: 'begin', id: 'wagonBattle', companySize: 1, geographicRetreat: true })
      expect(wagonFoesHindered(composing)).toBe(face === 2 || face === 3)
      expect(procedureDieSides(composing, composing.pending!)).toBe(10)
      const combat = apply(composing, roll(1))
      const [group] = prompt(combat)!.encounter!.roster!
      expect(group?.profile).toBe(face === 1 ? 'wolf' : face === 4 ? 'bandit' : 'goblin')
      if (face === 4) expect(group?.name[0]).toBe('Cocheiro cúmplice')
      const template = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
      const board = addProfileEnemies(template, group!.profile, group!.name[0], group!.count)
      const started = apply(combat, { type: 'tactical', board })
      const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
      expect(advance(started, victory)).toBeUndefined()
      const defeated = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
      freed = apply(started, { type: 'tactical', board: defeated }, victory, confirm)
    } else {
      expect(available(found)).not.toContain('wagonBattle')
    }
    const secured = apply(freed, { type: 'begin', id: 'wagonRecovery' }, confirm)
    expect(escortingTraveler(secured)).toBe(true)
    expect(missionTargets(secured, activeMission(secured))).toEqual([home])
    expect(available({ ...secured, current: road.city })).not.toContain('success')
    const returned = journey(secured, home)
    const paid = apply(returned, { type: 'begin', id: 'success' }, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })
})

describe('SM45 corrupted packs and SM46 priest rescue', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const enter = { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true } as const

  it.each([
    [1, [10, 10], 'bone-gnasher-leader', 'bone-gnasher', [3, 4]],
    [3, [10, 10], 'frost-hound-leader', 'frost-hound', [2, 4]],
    [5, [9, 9], 'wolf', 'wolf', [2, 4]],
  ] as const)('forms the SM45 pack on face %i and rewards the correct trophy', (face, leaders, leader, ordinary, loot) => {
    expect(knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
      .every(place => canLocateCorrupted(place.id))).toBe(true)
    const legacy = apply(base(), { ...visit, guardhouseVersion: 33 }, pool([8, 9]), confirm)
    expect(legacy.pending).toBeUndefined()
    const survey = apply(base(), visit, pool([8, 9]), confirm)
    expect(survey.pending?.id).toBe('corruptedOffer')
    const dice = rollCorruptedSurvey(home)!
    const ground = corruptedGround(home, dice)!
    const accepted = apply(survey, pool(dice), confirm)
    expect(locationFor(accepted, ground.site)?.terrain).toBe(ground.terrain)
    expect(icemarkDistance(icemarkLocationHex(home)!, icemarkLocationHex(ground.site)!)).toBe(dice[0] + dice[1])
    const arrived = apply({ ...accepted, current: ground.site }, { type: 'link', hero: 'ally' })
    const start = { type: 'begin', id: 'corruptedBattle', companySize: 2, geographicRetreat: true } as const
    const battle = apply(arrived, start, roll(face), pool([...leaders]))
    expect(procedureDice(battle, battle.pending!)).toBe(1)
    expect(procedureDieSides(battle, battle.pending!)).toBe(10)
    const formed = apply(battle, roll(4))
    const groups = prompt(formed)!.encounter!.roster!
    expect(groups.map(group => group.profile)).toEqual([leader, ordinary])
    const template = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } }
    const board = groups.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count), template)
    const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
    const deployed = apply(formed, { type: 'tactical', board })
    expect(advance(deployed, victory)).toBeUndefined()
    const down = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const defeated = apply(deployed, { type: 'tactical', board: down }, victory, confirm)
    expect(activeMission(defeated)).toMatchObject({ kind: 'corruptedBeasts', lootDue: 2, foe: face })
    expect(available({ ...defeated, current: home })).not.toContain('success')
    const gathered = apply(defeated, { type: 'begin', id: 'corruptedSpoils' }, pool([...loot]), confirm)
    const paid = apply({ ...gathered, current: 'hex-32-34' }, { type: 'begin', id: 'success' }, roll(4), confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 24, trophies: 1 })
  })

  it.each([20, 1, undefined])('resolves the priest in the final chamber with Medicine %s', face => {
    const accepted = apply(base(), visit, pool([9, 1]), confirm)
    const mission = activeMission(accepted)
    expect(mission).toMatchObject({ kind: 'priestRescue', issuer: home, objectiveDone: false })
    const destination = missionTargets(accepted, mission)[0]!
    const arrived = apply(accepted, { type: 'begin', id: 'travel', target: destination, navigator: 'hazel',
      route: icemarkRoute(home, destination), pace: 'normal', speed: 300 }, confirm,
      { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
    const hall = apply(arrived, enter, roll(6), roll(2), pool([1, 1, 1, 6]), roll(8), roll(4), confirm)
    expect(available(hall)).not.toContain('recoverPriest')
    const chamber = apply(hall, { type: 'begin', id: 'explore', target: 'passage-0', dungeonBacktrack: true, companySize: 1 }, roll(1), roll(1))
    expect(prompt(chamber)?.encounter).toBeUndefined()
    expect(dungeonRoll(chamber)).toBeUndefined()
    const patient = apply(chamber, confirm)
    expect(patient.pending?.id).toBe('recoverPriest')
    expect(advance(patient, { type: 'cancel' })).toBeUndefined()
    const treatment: Command = face === undefined ? { type: 'childWithoutAid' } : { type: 'childMedicine',
      key: 'save-priest', roll: { kind: 'childMedicine', actor: 'hazel', d20: face, difficulty: 10, adjustment: 0 } }
    const result = apply(patient, treatment)
    expect(advance(result, treatment)).toBeUndefined()
    const recovered = apply(result, confirm)
    expect(activeMission(recovered)).toMatchObject({ priest: face === 20 ? 'saved' : 'dead', objectiveDone: true })
    expect(escortingTraveler(recovered)).toBe(face === 20)
    const outside = apply(recovered, { type: 'begin', id: 'leave', dungeonBacktrack: true }, pool([2, 2]), confirm,
      { type: 'begin', id: 'leave' }, confirm)
    expect(available({ ...outside, current: 'hex-32-34' })).not.toContain('success')
    const delivery = apply({ ...outside, current: home }, { type: 'begin', id: 'success' })
    expect(procedureDice(delivery, delivery.pending!)).toBe(face === 20 ? 1 : 0)
    const paid = face === 20 ? apply(delivery, roll(4), confirm) : apply(delivery, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: face === 20 ? 24 : 20 })
  })
})

describe('SM43 and SM44 sewer plague and Rimehorn herds', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const defeat = (state: SoloState) => {
    const groups = prompt(state)!.encounter!.roster!
    const template = { ...newEncounter(1), heroIds: state.party.map((_, i) => i + 1), time: { round: 1, scene: 0, shift: 0 } }
    const board = groups.reduce((current, group) => addProfileEnemies(current, group.profile, group.name[0], group.count), template)
    const down = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    return apply(state, { type: 'tactical', board: down }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
  }

  it('fills only encounters with rats and requires the complete city sewer and tail payout', () => {
    const accepted = apply(base(), visit, pool([8, 5]), confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'frostRatPurge', destination: home })
    const approach = apply(accepted, { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true },
      roll(1), roll(2), pool([1, 2, 3, 4]), roll(1))
    expect(dungeonRoll(approach)?.key).toBe('count')
    const composition = apply(approach, roll(2), pool([10, 10]))
    expect(dungeonRoll(composition)).toMatchObject({ key: 'defenders', count: 1, sides: 10 })
    const formed = apply(composition, roll(4))
    expect(prompt(formed)?.encounter?.roster).toMatchObject([{ profile: 'frost-rat', count: 1 }, { profile: 'frost-rat-matron', count: 1 }])
    const defeated = defeat(formed)
    expect(activeMission(defeated)).toMatchObject({ purgeRooms: [-1], objectiveDone: false, lootDue: 2 })
    expect(available({ ...defeated, inside: false })).not.toContain('success')
    const looted = apply(defeated, { type: 'begin', id: 'dungeonContractSpoils' }, pool([2, 6]), confirm)
    const explored = apply(looted, { type: 'begin', id: 'explore', target: 'passage-0', dungeonBacktrack: true, companySize: 1 },
      roll(1), pool([1, 2]), roll(8), roll(6), confirm)
    expect(activeMission(explored)).toMatchObject({ purgeRooms: [-1, 0], objectiveDone: true, trophies: 1 })
    const outside = { ...explored, inside: false, room: undefined }
    expect(available({ ...outside, current: 'hex-32-34' })).not.toContain('success')
    const paid = apply(outside, { type: 'begin', id: 'success' }, roll(4), confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 24 })
  })

  it('points a fortress contract to the nearest city and keeps the explored sewer plan', () => {
    const fortress = { ...base(), current: 'hex-32-34' }
    expect(activeMission(apply(fortress, visit, pool([8, 5]), confirm))).toMatchObject(
      { kind: 'frostRatPurge', issuer: 'hex-32-34', destination: home })
    const known = apply(base(), { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true },
      roll(1), roll(2), pool([1, 2, 3, 4]), roll(8), roll(6), confirm, { type: 'begin', id: 'leave' }, confirm)
    const accepted = apply(known, visit, pool([8, 5]), confirm)
    const revisited = apply(accepted, { type: 'begin', id: 'enter', companySize: 1, sourceWorld: true }, pool([10, 1]))
    expect(dungeonRoll(revisited)?.key).toBe('count')
    const ambush = apply(revisited, roll(1), roll(1))
    expect(prompt(ambush)?.encounter?.roster).toMatchObject([{ profile: 'frost-rat', count: 1 }])
    expect(locationFor(accepted, home)?.dungeon?.entranceRoom?.face).toBe(2)
  })

  it('tracks more herds after an empty and a partial haul until two horns go back to the issuer', () => {
    const first = rimehornGround(home)!
    expect(icemarkDistance(icemarkLocationHex(home)!, icemarkLocationHex(first.id)!)).toBe(6)
    expect(rimehornGround('hex-54-56')).toEqual({ id: 'hex-60-53', direction: 2 })
    expect(knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
      .every(place => !!rimehornGround(place.id))).toBe(true)
    const accepted = apply(base(), visit, pool([8, 7]), confirm)
    expect(activeMission(accepted)).toMatchObject({ destination: first.id, horns: 0 })
    expect(locationFor(accepted, first.id)?.terrain).toBe('mountain')
    const collect = (state: SoloState, face: number) => {
      const company = { ...state, current: missionTargets(state, activeMission(state))[0] }
      const fight = apply(company, { type: 'begin', id: 'rimehornBattle', companySize: 1, geographicRetreat: true })
      const victory = defeat(fight)
      return apply(victory, { type: 'begin', id: 'rimehornSpoils' }, roll(face), confirm)
    }
    const follow = (state: SoloState, visited: string[]) => {
      const target = nearbyRimehornGround(state.current!, visited)[0]!
      expect(icemarkAdjacent(state.current).includes(target)).toBe(true)
      return apply(state, { type: 'begin', id: 'rimehornTrail' }, { type: 'selectRimehornHex', site: target }, confirm)
    }
    const missed = collect(accepted, 2)
    expect(activeMission(missed)).toMatchObject({ horns: 0, hides: 1, hunted: [first.id], objectiveDone: false })
    const second = collect(follow(missed, [first.id]), 4)
    expect(activeMission(second)).toMatchObject({ horns: 1, objectiveDone: false })
    const third = collect(follow(second, [first.id, second.current!]), 6)
    expect(activeMission(third)).toMatchObject({ horns: 2, hides: 1, objectiveDone: true })
    expect(available({ ...third, current: 'hex-32-34' })).not.toContain('success')
    const done = apply({ ...third, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(done.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })
})

describe('SM41 and SM42 berry gathering and Ice Maw attacks', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const offer = (faces: number[]) => apply(base(), visit, pool(faces), confirm)

  it('reserves only Frostberries gathered outdoors and accepts ten only at the original tavern', () => {
    const accepted = offer([8, 1])
    expect(activeMission(accepted)).toMatchObject({ kind: 'ale', berries: 0 })
    expect(forageMissionAt(accepted)).toBeUndefined()
    const targeted = { ...accepted, current: hill }
    expect(forageMissionAt(targeted)?.kind).toBe('ale')
    expect(forageMissionAt({ ...targeted, inside: true })).toBeUndefined()
    const forage = (initial: SoloState, faces: number[], face: number, d20 = 19) => apply(initial,
      { type: 'begin', id: 'forage', target: 'herbs' },
      { type: 'checkRoll', roll: { kind: 'foraging', actor: 'hazel', d20, difficulty: 12, adjustment: 0 } },
      { type: 'forageHerb', faces }, { type: 'forageYield', face, key: 'gather-' + initial.minute }, confirm)
    const other = forage(targeted, [1, 7], 4)
    expect(activeMission(other)).toMatchObject({ berries: 0 })
    const first = forage(other, [3, 5], 6)
    expect(activeMission(first)).toMatchObject({ berries: 6, objectiveDone: false })
    expect(available({ ...first, current: home })).not.toContain('success')
    const second = forage(first, [4, 2], 4, 20)
    expect(activeMission(second)).toMatchObject({ berries: 10, objectiveDone: true })
    expect(available({ ...second, current: 'hex-32-34' })).not.toContain('success')
    const done = apply({ ...second, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(done.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('keeps assistance with the berry collection and checks that it actually grants Favor', () => {
    const accepted = offer([8, 1])
    const pending = apply({ ...accepted, current: hill, party: ['hazel', 'ally'] }, { type: 'begin', id: 'forage', target: 'herbs' })
    const assisted = { type: 'checkRoll', roll: { kind: 'foraging', actor: 'hazel', d20: 14, difficulty: 12, adjustment: 3 },
      forageAssistants: ['ally'] } as const
    const command: Command = { ...assisted, forageAssistants: [...assisted.forageAssistants] }
    expect(decodeCommand(command)).toEqual(command)
    expect(advance(pending, { ...command, forageAssistants: ['hazel'] })).toBeUndefined()
    expect(advance(pending, { ...command, roll: { ...assisted.roll, adjustment: 0 } })).toBeUndefined()
    expect(apply(pending, command).pending?.forageAssistants).toEqual(['ally'])
  })

  it('buys and breaks exactly one carried sickle with the native inventory operations', () => {
    const choices = hero()
    expect(carriesSickle(deriveCharacter(choices))).toBe(false)
    const bought = changeSickle(choices, true, false)!
    expect(deriveCharacter(bought).gear.customItems).toMatchObject([{ name: 'Foice de coleta', slots: 1, carried: 1 }])
    const two = changeSickle(bought, true, false)!
    const remaining = changeSickle(two, false, false)!
    expect(deriveCharacter(remaining).gear.customItems).toMatchObject([{ slots: 1, carried: 1 }])
    expect(carriesSickle(deriveCharacter(changeSickle(remaining, false, false)!))).toBe(false)
  })

  it('offers verified plains and preserves the Ice Maws across a retreat and return', () => {
    const issuers = knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
    expect(issuers.length).toBeGreaterThanOrEqual(19)
    for (const issuer of issuers) {
      const plains = iceMawPlains(issuer.id)
      expect(plains.some(site => site.distance === 5), issuer.id).toBe(true)
      expect(plains.every(site => site.distance >= 4 && site.distance <= 6 && locationFor(base(), site.id)?.kind === 'outdoors')).toBe(true)
    }
    const offered = offer([8, 3])
    expect(offered.pending?.id).toBe('iceMawOffer')
    expect(advance(offered, { type: 'selectMawPlain', site: home })).toBeUndefined()
    const destination = iceMawPlains(home)[0]!.id
    const accepted = apply(offered, { type: 'selectMawPlain', site: destination }, confirm)
    expect(locationFor(accepted, destination)?.terrain).toBe('plains')
    const traveled = apply(accepted, { type: 'begin', id: 'travel', navigator: 'hazel', route: icemarkRoute(home, destination),
      target: destination, pace: 'normal', speed: 300 }, confirm, { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
    expect(available(traveled)).toEqual(['iceMawBattle', 'failure', 'abandon'])
    const two = apply({ ...traveled, party: ['hazel', 'ally'] }, { type: 'begin', id: 'iceMawBattle', geographicRetreat: true, companySize: 2 },
      pool([10, 10]))
    expect(procedureDice(two, two.pending!)).toBe(1)
    const formed = apply(two, { type: 'roll', face: 4 })
    const roster = prompt(formed)!.encounter!.roster!
    expect(roster).toMatchObject([{ profile: 'ice-maw', count: 1 }, { profile: 'ice-maw-ancient', count: 1 }])
    expect(advance(formed, confirm)).toBeUndefined()
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const damaged = { ...board, enemies: board.enemies.map(enemy => enemy.id === 1
      ? { ...enemy, hp: 9, counters: [{ id: 1, name: 'Fortificado', value: 1, max: 2 }] } : enemy) }
    const retreatTo = icemarkAdjacent(destination)[0]!
    const withdrawn = apply(formed, { type: 'tactical', board: damaged },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    expect(withdrawn.current).toBe(retreatTo)
    expect(activeMission(withdrawn)).toMatchObject({ kind: 'iceMawAttack', guardCount: 2, objectiveDone: false })
    const returned = apply({ ...withdrawn, current: destination }, { type: 'begin', id: 'iceMawBattle', geographicRetreat: true, companySize: 2 })
    expect(procedureDice(returned, returned.pending!)).toBe(0)
    expect(returned.pending?.tactical?.enemies[0]).toMatchObject({ hp: 9, counters: [{ value: 1 }] })
  })
})

describe('SM39 weapon consignment and SM40 Xry tournament', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const offer = (faces: number[]) => apply(base(), visit, pool(faces), confirm)

  it.each([5, 2])('finds the altar for SM39 with entrance %i and only accepts a return at the issuing settlement', entrance => {
    const accepted = offer([7, 7])
    const destination = forbiddenTemple(home)!
    const cargo = { hero: 'hazel', key: 'weapon-test' }
    const take = { type: 'weaponCargo', action: 'take', ...cargo } as const
    const bless = { ...take, action: 'bless' } as const
    expect(missionTargets(accepted, activeMission(accepted))).toEqual([home])
    expect(advance(accepted, take)).toBeUndefined()
    const loaded = apply(accepted, { type: 'begin', id: 'weaponsPickup' }, take)
    expect(missionTargets(loaded, activeMission(loaded))).toEqual([destination])
    const arrived = apply(loaded, { type: 'begin', id: 'travel', target: destination, navigator: 'hazel',
      route: icemarkRoute(home, destination), pace: 'normal', speed: 300 }, confirm,
      { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
    expect(advance(arrived, bless)).toBeUndefined()
    const hall = apply(arrived, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 },
      roll(6), roll(entrance), pool([1, 1, 1, 6]), roll(8), roll(4), confirm)
    expect(weaponBlessingAt(hall)).toEqual(entrance === 5 ? cargo : undefined)
    const altar = entrance === 5 ? hall
      : apply(hall, { type: 'begin', id: 'explore', target: 'passage-0' }, roll(1), roll(1), roll(8), roll(4), confirm)
    expect(advance(altar, { ...bless, key: 'different' })).toBeUndefined()
    expect(decodeCommand(bless)).toEqual(bless)
    const blessed = apply(altar, bless)
    expect(templeAltarAt(blessed)).toBe(true)
    expect(advance(blessed, bless)).toBeUndefined()
    expect(activeMission(blessed)).toMatchObject({ objectiveDone: true, altarRoom: entrance === 5 ? -1 : 0 })
    expect(available({ ...blessed, inside: false, current: 'hex-32-34' })).not.toContain('success')
    const done = apply({ ...blessed, inside: false, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(done.missions.at(-1)).toMatchObject({ kind: 'weaponBlessing', status: 'succeeded', paidSilver: 20 })
  })

  it('updates only the carried consignment and requires its consecration before removing it', () => {
    const key = 'weapon-test'
    const loaded = applyWeaponSack(hero(), key, 'take', false)!
    expect(deriveCharacter(loaded).gear.customItems).toMatchObject([{ name: 'Saco de armas', slots: 2, carried: 1 }])
    expect(applyWeaponSack(loaded, key, 'return', false)).toBeUndefined()
    const blessed = applyWeaponSack(loaded, key, 'bless', false)!
    expect(deriveCharacter(blessed).gear.customItems).toMatchObject([{ name: 'Saco de armas consagradas', slots: 2, carried: 1 }])
    expect(applyWeaponSack(blessed, key, 'bless', false)).toBe(blessed)
    expect(applyWeaponSack(blessed, 'different', 'return', false)).toBeUndefined()
    const returned = applyWeaponSack(blessed, key, 'return', false)!
    expect(deriveCharacter(returned).gear.customItems).toHaveLength(0)
  })

  const bet = (silver: number, key: string): Command => ({ type: 'xryBet', hero: 'hazel', silver, key })
  const openTournament = () => {
    const accepted = offer([7, 9])
    const current = xryCity(home)!
    expect(activeMission(accepted)).toMatchObject({ kind: 'xryTournament', destination: current, purse: 25, wins: 0 })
    return apply({ ...accepted, current, locations: [...accepted.locations, locationFor(accepted, current)!] }, { type: 'begin', id: 'xry' })
  }

  it('plays three escalating stakes, keeps a tied stake and grants the prize only on the last win', () => {
    const opened = openTournament()
    expect(advance(opened, bet(15, 'bet-1'))).toBeUndefined()
    expect(advance(opened, pool([6, 6, 1, 1]))).toBeUndefined()
    expect(decodeCommand(bet(10, 'bet-1'))).toEqual(bet(10, 'bet-1'))
    const wagered = apply(opened, bet(10, 'bet-1'))
    expect(wagered.minute - opened.minute).toBe(360)
    expect(advance(wagered, { type: 'cancel' })).toBeUndefined()
    const tied = apply(wagered, pool([2, 1, 2, 1]), confirm)
    expect(tied.pending?.xryWager?.key).toBe('bet-1')
    expect(activeMission(tied)).toMatchObject({ purse: 25, wins: 0 })
    expect(xryMatch([2, 1, 6, 6])?.result).toBe('win')
    expect(xryMatch([6, 6, 2, 1])?.result).toBe('loss')
    const first = apply(tied, pool([2, 1, 6, 6]), confirm)
    expect(activeMission(first)).toMatchObject({ purse: 35, wins: 1 })
    expect(advance(first, bet(15, 'bet-1'))).toBeUndefined()
    const second = apply(first, bet(15, 'bet-2'), pool([6, 6, 1, 2]), confirm)
    const third = apply(second, bet(20, 'bet-3'), pool([3, 5, 3, 4]), { ...confirm, rewardId: 'xry-prize', sessionXp: true })
    expect(third.minute).toBe(wagered.minute)
    expect(third.pending).toBeUndefined()
    expect(third.missions.at(-1)).toMatchObject({ status: 'succeeded', wins: 3, reputation: 2, paidSilver: 22,
      returnedSilver: 48, purse: 0, rewardId: 'xry-prize', rewardParty: ['hazel'] })
    expect(advance(third, confirm)).toBeUndefined()
  })

  it('eliminates the company on a loss and returns the unused advance', () => {
    const opened = { ...openTournament(), reputation: 2 }
    const lost = apply(opened, bet(10, 'bet-1'), pool([1, 2, 2, 1]), confirm)
    expect(lost.pending).toBeUndefined()
    expect(lost.missions.at(-1)).toMatchObject({ status: 'failed', reputation: -1, returnedSilver: 15, purse: 0 })
    expect(lost.missions.at(-1)?.paidSilver).toBeUndefined()
  })
})

describe('SM37 and SM38 mountain rescues', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const roll = (face: number): Command => ({ type: 'roll', face })
  const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
  const travel = (state: SoloState, site: string, complications = [2, 1]) => {
    let next = state
    for (let shift = 0; shift < 5; shift++) {
      const route = next.travel?.route ?? icemarkRoute(next.current, site)
      next = apply(next, { type: 'begin', id: 'travel', target: next.travel?.target ?? site, navigator: 'hazel', route,
        pace: 'normal', speed: 300 }, confirm, { type: 'begin', id: 'checkTravel' }, pool(complications), confirm)
      if (!next.travel || next.eventDue) break
    }
    return next
  }

  const boardFor = (state: SoloState) => {
    const field = prompt(state)!.encounter!.roster!.reduce((board, group) =>
      addProfileEnemies(board, group.profile, group.name[0], group.count, 0, group),
      { ...newEncounter(1), heroIds: state.party.map((_, index) => index + 1), time: { round: 1, scene: 0, shift: 0 } })
    const captive = ulrokHunterSetup(state)
    if (!captive) return field
    const encounter = addProfileEnemies(field, captive.profileId, captive.name[0], 1, 0, { namedId: captive.namedId, morale: null })
    return { ...encounter, enemies: encounter.enemies.map(enemy => enemy.namedId === captive.namedId
      ? { ...enemy, kind: 'npc' as const, hp: captive.hp ?? enemy.hp } : enemy) }
  }
  const beat = (board: ReturnType<typeof boardFor>): Command =>
    ({ type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => enemy.kind === 'npc' ? enemy : { ...enemy, hp: 0 }) } })

  it('lets the company choose the distant mountain, requires the named troll’s death, and only pays after recovering the body', () => {
    const past = apply(base(), { ...visit, guardhouseVersion: 29 }, pool([7, 3]), confirm)
    expect(past.guardhouseDraws?.[home]).toBe(37)
    const offered = apply(past, visit, confirm)
    expect(advance(offered, { type: 'selectTrollMountain', site: 'hex-32-32' })).toBeUndefined()
    const { id: site, distance } = distantTrollMountains(home)[0]!
    expect(distance).toBe(10)
    const accepted = apply(offered, { type: 'selectTrollMountain', site }, confirm)
    expect(terrainAt(accepted, site)).toBe('mountain')
    const arrived = travel(accepted, site)
    expect(arrived.current).toBe(site)
    const encounter = apply(arrived, { type: 'begin', id: 'fallenWarriorBattle', companySize: 1, geographicRetreat: true }, roll(10))
    const board = boardFor(encounter)
    expect(board.enemies).toMatchObject([{ namedId: 'troll-10' }])
    const live = apply(encounter, { type: 'tactical', board })
    expect(advance(live, victory)).toBeUndefined()
    const fought = apply(live, beat(board), victory, confirm)
    expect(activeMission(fought)).toMatchObject({ kind: 'fallenWarrior', objectiveFound: true, objectiveDone: false })
    expect(fought.namedWarbands?.['troll-10']?.defeatedAt).toBe(fought.minute)
    const recovered = apply(fought, { type: 'begin', id: 'fallenWarriorRecover' }, confirm)
    expect(activeMission(recovered)).toMatchObject({ objectiveDone: true, recoveredAt: recovered.minute })
    expect(missionTargets(recovered, activeMission(recovered))).toEqual([home])
    const returned = travel(recovered, home)
    expect(apply(returned, { type: 'begin', id: 'success' }, confirm).missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('counts three confirmed mountain hexes once, keeps the hunter neutral, and pays for recovered earrings', () => {
    const mission = apply(base(), visit, pool([7, 5]), confirm)
    expect(activeMission(mission)).toMatchObject({ kind: 'ulrokRescue', trail: [], range: nearestMountainRegion(home) })
    for (const issuer of icemarkBountyMountainBySettlement.keys()) {
      expect(nearestMountainRegion(issuer).length, issuer).toBeGreaterThanOrEqual(3)
      expect(distantTrollMountains(issuer)[0]?.distance ?? 0, issuer).toBeGreaterThanOrEqual(10)
    }
    const first = missionTargets(mission, activeMission(mission))[0]!
    const disrupted = travel(mission, first, [1, 2])
    let searching = apply(disrupted, { type: 'begin', id: 'event' },
      { type: 'checkRoll', roll: { kind: 'survival', actor: 'hazel', difficulty: 10, d20: 2, adjustment: 0 } },
      { type: 'review', resolution: { outcome: 'failure', result: 2, note: '' } }, confirm)
    expect(searching.current).toBe(home)
    expect(activeMission(searching)).toMatchObject({ trail: [] })
    for (const step of [1, 2, 3]) {
      const next = missionTargets(searching, activeMission(searching))[0]!
      if (step < 3) searching = travel(searching, next)
      else {
        const route = icemarkRoute(searching.current, next)
        const beyond = icemarkAdjacent(next).find(id => !route.includes(id))!
        searching = apply(searching, { type: 'begin', id: 'travel', target: beyond, navigator: 'hazel', route: [...route, beyond],
          pace: 'normal', speed: 300 }, confirm, { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
        expect(searching.current).toBe(next)
        expect(searching.travel).toBeUndefined()
      }
      expect(activeMission(searching)).toMatchObject({ trail: expect.any(Array) })
      const tracked = activeMission(searching)!
      if (tracked.kind !== 'ulrokRescue') throw new Error('Expected the Ulrok rescue')
      expect(tracked.trail).toHaveLength(step)
      expect(tracked.destination).toBe(step === 3 ? searching.current : undefined)
    }
    const encounter = apply(searching, { type: 'begin', id: 'ulrokRescueBattle', companySize: 1, geographicRetreat: true }, roll(3))
    const board = boardFor(encounter)
    const captive = board.enemies.find(enemy => enemy.kind === 'npc')!
    expect(captive).toMatchObject({ namedId: 'ulrok-prisoner', hp: 4, profileId: 'archer' })
    expect(board.enemies.filter(enemy => enemy.kind !== 'npc')).toHaveLength(1)
    const withoutGuest = { ...board, enemies: board.enemies.filter(enemy => enemy.kind !== 'npc') }
    expect(advance(encounter, beat(withoutGuest))).toBeUndefined()
    const rescued = apply(encounter, beat(board), victory, confirm)
    expect(activeMission(rescued)).toMatchObject({ objectiveDone: true, hunterHp: 4 })
    expect(escortingTraveler(rescued)).toBe(true)
    const loot = apply(rescued, { type: 'begin', id: 'ulrokSpoils' }, roll(2), confirm)
    expect(activeMission(loot)).toMatchObject({ trophies: 1, drops: {} })
    const returned = apply({ ...loot, current: 'hex-32-34' }, { type: 'begin', id: 'success' }, roll(5), confirm)
    expect(returned.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 25 })
    const routeTarget = icemarkRoute(loot.current, home)[1]!
    const lost = travel(loot, routeTarget, [1, 2])
    expect(ulrokReturnHindered(lost)).toBe(true)
    const orientation = apply(lost, { type: 'begin', id: 'event' })
    const denied = { type: 'checkRoll', roll: { kind: 'survival', actor: 'hazel', difficulty: 10, d20: 2, adjustment: -2 } } as const
    expect(advance(orientation, denied)).toBeUndefined()
    const failed = apply(orientation, { ...denied, roll: { ...denied.roll, kind: 'ulrokTracks' } },
      { type: 'review', resolution: { outcome: 'failure', result: 0, note: '' } }, confirm)
    expect(activeMission(failed)).toMatchObject({ pursuit: failed.current, hunterHp: 4 })
    expect(available(failed)).toContain('ulrokRescueBattle')
    const pursuit = apply(failed, { type: 'begin', id: 'ulrokRescueBattle', companySize: 1, geographicRetreat: true }, roll(3))
    const casualty = boardFor(pursuit)
    const active = apply(pursuit, { type: 'tactical', board: casualty })
    casualty.enemies = casualty.enemies.map(enemy => ({ ...enemy, hp: 0 }))
    const fallen = apply(active, { type: 'tactical', board: casualty }, victory, confirm)
    expect(fallen.missions.at(-1)).toMatchObject({ status: 'failed', hunterHp: 0, objectiveDone: false })
    const named = apply(failed, { type: 'begin', id: 'ulrokRescueBattle', companySize: 1, geographicRetreat: true }, roll(10), roll(1))
    const won = apply(named, beat(boardFor(named)), victory, confirm)
    expect(won.namedWarbands?.['ulrok-1']?.defeatedAt).toBe(won.minute)
    const spoils = apply(won, { type: 'begin', id: 'ulrokSpoils' }, pool([2, 2]), confirm)
    expect(spoils.journal.at(-1)?.percentile).toBe(22)
    expect(activeMission(spoils)).toMatchObject({ trophies: 1, namedDrops: {} })
  })
})

describe('Icemark foraging', () => {
  it('restores a previously recorded SM21 and uses T17 only with a forager inside the area', () => {
    const saved = replay([{ type: 'startIcemark', site: home }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 16 },
      { type: 'rollPool', faces: [4, 2] }, { type: 'confirm' }])
    expect(saved.guardhouseDraws?.[home]).toBe(21)
    const surveyed = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 17 },
      { type: 'confirm' }, { type: 'herbSurvey', face: 1 }, { type: 'herbSurvey', face: 1 }, { type: 'confirm' })
    const destination = herbDestination(home, 1, 1)!
    expect(herbArea(destination)).toHaveLength(7)
    expect(activeMission(surveyed)).toMatchObject({ kind: 'herbs', destination, issuer: home, stock: {} })
    expect(advance(surveyed, { type: 'begin', id: 'forage', target: 'herbs' })).toBeUndefined()
    const start = { ...surveyed, current: destination, minute: 1079 }
    const begun = apply(start, { type: 'begin', id: 'forage', target: 'herbs' },
      { type: 'checkRoll', roll: { kind: 'foraging', d20: 20, adjustment: -6, actor: 'hazel', difficulty: 21 } })
    expect(advance(begun, { type: 'cancel' })).toBeUndefined()
    expect(advance(begun, { type: 'forageYield', face: 6, key: 'early' })).toBeUndefined()
    const collected = apply(begun, { type: 'forageHerb', faces: [10, 10] }, { type: 'forageYield', face: 1, key: 'moon' },
      { type: 'confirm' })
    expect(activeMission(collected)).toMatchObject({ stock: { moonpetal: 1 }, objectiveDone: false })
    expect(collected.minute).toBe(start.minute + 360)
    expect(collected.journal.at(-1)).toMatchObject({ id: 'forage', face: 1, percentile: 100, effectKey: 'moon' })
    expect(herbAtRoll(100, 0)).toBe('moonpetal')
    expect(herbAtRoll(100, 360)).toBeUndefined()
    expect(herbAtRoll(100, 720)).toBe('moonpetal')
    expect(herbAtRoll(100, 1080)).toBeUndefined()
  })
})

describe('Icemark woodcutting', () => {
  it('restores a recorded SM24, stops at the forest, and runs its encounter and checks', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 19 },
      { type: 'rollPool', faces: [4, 8] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(24)
    const accepted = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 20 }, { type: 'confirm' })
    const forest = woodForestFrom(home)!
    expect(knownIcemarkPlaces.filter(place => place.realm === 'dwarven' && place.settlementType)
      .every(place => woodForestFrom(place.id))).toBe(true)
    expect(forest).toBe('hex-37-34')
    expect(activeMission(accepted)).toMatchObject({ kind: 'wood', destination: forest })
    expect(available(accepted)).not.toContain('woodcut')
    expect(terrainAt(accepted, forest)).toBe('forest')
    const target = 'hex-38-34'
    const arrived = apply(accepted, { type: 'begin', id: 'travel', target, route: [home, 'hex-36-34', forest, target], pace: 'normal', speed: 300, navigator: 'hazel' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' })
    expect(arrived.current).toBe(forest)
    const started = apply(arrived, { type: 'begin', id: 'woodcut', companySize: 1 },
      { type: 'woodCheck', roll: { kind: 'woodcutting', adjustment: 0, d20: 1, actor: 'hazel', difficulty: 10 }, assistants: [] })
    const fight = apply(started, { type: 'roll', face: 1 })
    expect(prompt(fight)?.encounter?.roster).toEqual([{ profile: 'treant', name: ['Ente de Fangrim', 'Fangrim Treant'], count: 3 }])
    expect(advance(fight, { type: 'confirm' })).toBeUndefined()
    const whisper = apply({ ...started, minute: 360 }, { type: 'roll', face: 4 })
    expect(nextWoodSave(whisper)).toBe('hazel')
    const failed = apply(whisper, { type: 'woodSave', roll: { kind: 'woodTrouble', adjustment: 0, d20: 1, actor: 'hazel', difficulty: 10 } })
    expect(luckRollTarget(failed, undefined, 'hazel')).toEqual({ hero: 'hazel', before: 1, sides: 20 })
    const recovered = apply(failed, { type: 'luckRoll', key: 'will-luck', face: 20, actor: 'hazel' }, { type: 'luckApply', key: 'will-luck' },
      { type: 'woodReview', key: 'tree', dust: 0 }, { type: 'confirm' })
    expect(shakenInForest(recovered, 'hazel')).toBe(false)
    const shaken = apply(failed, { type: 'woodReview', key: 'tree', dust: 0 }, { type: 'confirm' })
    expect(shakenInForest(shaken, 'hazel')).toBe(true)
    expect(shakenInForest({ ...shaken, current: home }, 'hazel')).toBe(false)
    expect(shakenInForest({ ...shaken, minute: 1440 }, 'hazel')).toBe(false)
  })

  it('delivers pieces across wood types and preserves the axe, dust and surplus on retry', () => {
    const tool = addLumberAxe(hero())!
    const first = addWood(tool, [4, 4], 11, 1)!
    const second = addWood(first, [10, 10], 12, 0)!
    expect(carriedWood(deriveCharacter(second))).toBe(23)
    const delivered = giveWood(second, 20, 'delivery')!
    expect(carriedWood(deriveCharacter(delivered))).toBe(3)
    expect(carriedAxes(deriveCharacter(delivered))).toBe(1)
    expect(deriveCharacter(delivered).gear.customItems.some(item => item.name === 'Pó de Runa de Lentidão')).toBe(true)
    expect(giveWood(delivered, 20, 'delivery')).toBe(delivered)
  })
})

describe('Icemark red dragon trail', () => {
  it('searches each new cell of a Shift, stops on a hit, and confirms the lead after travel complications', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 20 },
      { type: 'rollPool', faces: [5, 10] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(25)
    const accepted = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 21 }, { type: 'confirm' })
    const route = [home, 'hex-35-34', 'hex-35-35', 'hex-35-36', 'hex-35-37']
    const travel = { type: 'begin', id: 'travel', target: route.at(-1), route, speed: 300, pace: 'normal', navigator: 'hazel' } as const
    const planned = apply(accepted, travel)
    expect(redSearchPath(planned)).toEqual(route.slice(1))
    expect(advance(planned, { type: 'confirm' })).toBeUndefined()
    expect(advance(planned, { type: 'redSearch', faces: [8] })).toBeUndefined()
    expect(advance(planned, { type: 'redSearch', faces: [8, 2, 6] })).toBeUndefined()
    const searched = apply(planned, { type: 'redSearch', faces: [8, 2] }, { type: 'confirm' })
    expect(searched.current).toBe('hex-35-35')
    expect(searched.travel).toBeUndefined()
    expect(searched.journal.at(-1)?.redSearch).toEqual([{ site: 'hex-35-34', face: 8 }, { site: 'hex-35-35', face: 2 }])
    expect(available(searched)).toEqual(expect.arrayContaining(['checkTravel']))
    expect(available(searched)).not.toContain('redDragonTrail')
    const ready = apply(searched, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' })
    expect(activeMission(ready)).toMatchObject({ kind: 'redDragons', searched: route.slice(1, 3), clue: 'hex-35-35' })
    const invalid = apply(ready, { type: 'begin', id: 'redDragonTrail' }, { type: 'redDirection', direction: 1, distance: 2 })
    expect(advance(invalid, { type: 'confirm' })).toBeUndefined()
    const marked = apply(invalid, { type: 'redDirection', direction: 1, distance: 1 }, { type: 'confirm' })
    expect(activeMission(marked)).toMatchObject({ destination: 'hex-35-34' })
    expect(leadFromTrail('hex-36-08', 4, 1)).toEqual({ blocked: 'settlement' })
    expect(leadFromTrail('hex-36-08', 1, 1)).toEqual({ site: 'hex-36-07' })
    expect([1, 3, 5].map(redDragons)).toEqual([2, 2, 4])
  })

  it('discards the trail from an undone Shift', () => {
    const accepted = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 21 },
      { type: 'rollPool', faces: [4, 9] }, { type: 'confirm' })
    const site = 'hex-35-34'
    const lost = apply(accepted, { type: 'begin', id: 'travel', target: site, route: [home, site], speed: 10, pace: 'normal', navigator: 'hazel' },
      { type: 'redSearch', faces: [1] }, { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
      { type: 'begin', id: 'event' }, { type: 'review', resolution: { outcome: 'failure', note: '' } }, { type: 'confirm' })
    expect(lost.current).toBe(home)
    expect(activeMission(lost)).toMatchObject({ searched: [] })
    expect(activeMission(lost)).not.toHaveProperty('clue')
  })
})

describe('Icemark fugitive hunt', () => {
  const search = () => apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 22 },
    { type: 'rollPool', faces: [5, 1] }, { type: 'confirm' }, { type: 'roll', face: 2 }, { type: 'confirm' })

  it('restores a known SM26, confirms its terrain, ends the route there, and moves the fugitive after a failed Detect Check', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 21 },
      { type: 'rollPool', faces: [5, 2] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(26)
    const forest = fugitiveSite(home, 4)!
    const mission = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 22 }, { type: 'confirm' },
      { type: 'roll', face: 4 }, { type: 'confirm' })
    expect(knownIcemarkPlaces.filter(place => place.realm === 'dwarven' && place.settlementType)
      .every(place => [4, 7, 10].every(face => fugitiveSite(place.id, face)))).toBe(true)
    expect([4, 7, 10].map(face => fugitiveSite(home, face))).toEqual(['hex-37-34', 'hex-37-33', 'hex-34-32'])
    expect(terrainAt(mission, forest)).toBe('forest')
    const end = 'hex-38-34'
    const arrived = apply(mission, { type: 'begin', id: 'travel', target: end, route: [home, 'hex-36-34', forest, end], pace: 'normal', speed: 300, navigator: 'hazel' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' })
    expect(arrived.current).toBe(forest)
    const read = apply(arrived, { type: 'begin', id: 'fugitiveSearch' }, { type: 'roll', face: 3 },
      { type: 'checkRoll', roll: { kind: 'fugitiveDetect', actor: 'hazel', d20: 1, adjustment: 0, difficulty: 10 } })
    expect(luckRollTarget(read)).toMatchObject({ sides: 20, hero: 'hazel' })
    expect(advance(read, { type: 'fugitiveRelocate', site: home })).toBeUndefined()
    const fled = apply(read, { type: 'fugitiveRelocate', site: end }, { type: 'confirm' })
    expect(fled.current).toBe(forest)
    expect(activeMission(fled)).toMatchObject({ phase: 'search', destination: end })
    expect(available(fled)).not.toContain('fugitiveBattle')
  })

  it('requires the chief alive, keeps casualties and catches the same fugitive after a rout', () => {
    const initial = search()
    const destination = fugitiveSite(home, 2)!
    const pending = apply({ ...initial, current: destination }, { type: 'begin', id: 'fugitiveSearch' }, { type: 'roll', face: 4 },
      { type: 'confirm' }, { type: 'begin', id: 'fugitiveBattle', companySize: 1, geographicRetreat: true },
      { type: 'rollPool', faces: [2, 10] }, { type: 'roll', face: 3 })
    const roster = prompt(pending)!.encounter!.roster!
    expect(roster.map(entry => entry.profile)).toEqual(['commander', 'bandit', 'thug'])
    const initialBoard = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
    const board = roster.reduce((current, entry) => addProfileEnemies(current, entry.profile, entry.name[0], entry.count, 0, entry), initialBoard)
    const tactical = apply(pending, { type: 'tactical', board })
    expect(advance(tactical, { type: 'confirm' })).toBeUndefined()
    const routed = apply(tactical, { type: 'tactical', board, opposition: { passes: 0, checked: [], log: [], routed: true } })
    expect(fugitiveGangFled(routed)).toBe(true)
    const neighbor = 'hex-37-33'
    const relocated = apply(routed, { type: 'fugitiveRelocate', site: neighbor }, { type: 'confirm' })
    expect(activeMission(relocated)).toMatchObject({ phase: 'search', destination: neighbor, fight: { warband: { namedId: 'bandit-3' } } })
    const surrender = { ...board, enemies: board.enemies.map(enemy => enemy.profileId === 'commander' ? enemy
      : { ...enemy, hp: enemy.profileId === 'thug' ? enemy.hp : 0, conditions: ['unconscious' as const] }) }
    const cornered = apply(tactical, { type: 'tactical', board: surrender })
    expect(fugitiveSurrenderReady(cornered)).toBe(true)
    const captured = apply(cornered, { type: 'confirm' })
    expect(activeMission(captured)).toMatchObject({ phase: 'custody', prisoner: { site: destination, hp: 22 }, objectiveDone: true })
    expect(advance(captured, { type: 'begin', id: 'success' })).toBeUndefined()
    const delivered = apply({ ...captured, current: 'hex-32-34' }, { type: 'begin', id: 'success' }, { type: 'confirm' })
    expect(delivered.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    const slain = apply(tactical, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, { type: 'confirm' })
    expect(slain.missions[0]).toMatchObject({ status: 'failed' })
    expect(slain.missions[0]?.paidSilver).toBeUndefined()
  })
})

describe('Icemark missing resident', () => {
  it('restores a previously drawn SM27 and reveals either report only after a full day in the named city', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 22 },
      { type: 'rollPool', faces: [5, 3] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(27)
    const mission = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 23 }, { type: 'confirm' })
    const city = 'hex-30-43'
    expect(activeMission(mission)).toMatchObject({ kind: 'missingPerson', destination: city })
    expect(advance(mission, { type: 'begin', id: 'missingInquiry' })).toBeUndefined()
    const looking = apply({ ...mission, current: city }, { type: 'begin', id: 'missingInquiry' })
    expect(advance(looking, { type: 'roll', face: 4 })).toBeUndefined()
    const researched = apply(looking, { type: 'confirm' })
    expect(researched.minute).toBe(looking.minute + 1440)
    expect(researched.pending?.id).toBe('missingReport')
    expect(advance(researched, { type: 'confirm' })).toBeUndefined()
    const absent = apply(researched, { type: 'roll', face: 3 }, { type: 'confirm' })
    expect(activeMission(absent)).toMatchObject({ result: 'absent', objectiveDone: true })
    expect(escortingTraveler(absent)).toBe(false)
    expect(advance(absent, { type: 'begin', id: 'success' })).toBeUndefined()
    const found = apply(researched, { type: 'roll', face: 4 })
    expect(advance(found, { type: 'confirm' })).toBeUndefined()
    const escort = apply(found, { type: 'missingEscort', escort: true }, { type: 'confirm' })
    expect(activeMission(escort)).toMatchObject({ result: 'found', escort: true })
    expect(escortingTraveler(escort)).toBe(true)
    expect(missionTargets(escort, activeMission(escort))).toEqual([home])
    const reportOnly = apply(found, { type: 'missingEscort', escort: false }, { type: 'confirm' })
    expect(escortingTraveler(reportOnly)).toBe(false)
    for (const returning of [absent, escort, reportOnly]) {
      const delivered = apply({ ...returning, current: home }, { type: 'begin', id: 'success' }, { type: 'confirm' })
      expect(delivered.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    }
  })
})

describe('Weathered Stones and Undead', () => {
  it('restores a stored SM22 and interrupts a longer route at the nearest Stones', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 17 },
      { type: 'rollPool', faces: [4, 4] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(22)
    const underway = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 18 }, { type: 'confirm' })
    const site = 'hex-35-31'
    expect(nearestStones(home)).toBe(site)
    expect(activeMission(underway)).toMatchObject({ kind: 'stones', destination: site })
    expect(knownIcemarkPlaces.filter(place => place.realm === 'dwarven' && place.settlementType)
      .every(place => nearestStones(place.id))).toBe(true)
    const target = 'hex-35-29'
    const arrived = apply(underway, { type: 'begin', id: 'travel', target, route: icemarkRoute(home, target), pace: 'normal', speed: 300, navigator: 'hazel' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' })
    expect(arrived.current).toBe(site)
    expect(available(arrived)).toContain('stonesBattle')
    expect(available(arrived)).not.toContain('travel')
  })

  it('fills one slot per unique role and preserves the archer’s native weapon through the tactical board', () => {
    const drawn = infestationRoster('undead', 6, { followers: [8, 8, 9, 9, 10, 10, 1, 3, 5], namedId: 'undead-6' }, undefined, 'none')
    expect(drawn.remaining).toBe(0)
    expect(drawn.roster.map(group => group.name[1])).toEqual(['Spectre Lord', 'Necromancer', 'Spectre Warrior', 'Spectre Archer',
      'Spectre Sorcerer', 'Valgorr, King of the Fallen'])
    expect(drawn.roster.every(group => group.count === 1)).toBe(true)
    const bow = drawn.roster.find(group => group.weapon === 'shortbow')!
    const board = addProfileEnemies(newEncounter(1), bow.profile, bow.name[0], bow.count, 0, bow)
    expect(enemyStrike(board.enemies[0]!)).toMatchObject({ action: ['Arco curto', 'Shortbow'], sides: 6, ranged: true })
    const necromancer = drawn.roster.find(group => group.profile === 'necromancer')!
    const withNecromancer = addProfileEnemies(board, necromancer.profile, necromancer.name[0], 1, 0, necromancer)
    expect(undeadTarget(withNecromancer, withNecromancer.enemies[1]!.id)).toBe(true)
    const defeatedAt = { 'undead-6': { at: 360, site: 'hex-35-31', sightings: 1, defeatedAt: 370 } }
    expect(infestationRoster('undead', 1, { followers: [10] }, defeatedAt, 'none').needsName).toBe(true)
    const last = specialLoot(100)
    expect(last).toEqual({ name: ['Martelo da aurora sagrada', 'Hammer of the Sacred Dawn'], silver: 20 })
  })
})

describe('Icemark tunnel crossings', () => {
  it('uses the 32 published gates and directed durations, and distinguishes all 50 T15 bands', () => {
    expect(tunnelGates).toHaveLength(32)
    expect(tunnelRoutes('hex-17-56')).toContainEqual({ exit: 'hex-22-61', days: 2 })
    expect(tunnelRoutes('hex-22-61')).toContainEqual({ exit: 'hex-17-56', days: 4 })
    expect(tunnelRoutes('hex-54-38')).toContainEqual({ exit: 'hex-59-35', days: 2 })
    expect(new Set(Array.from({ length: 100 }, (_, i) => tunnelEvent(i + 1)?.label[1])).size).toBe(50)
    expect(tunnelEvent(100)).toMatchObject({ fatigue: -1, shelter: true })
  })

  it('resumes a published SM23 roll and forces the company to return after fleeing an underground encounter', () => {
    const saved = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 18 },
      { type: 'rollPool', faces: [4, 6] }, { type: 'confirm' })
    expect(saved.guardhouseDraws?.[home]).toBe(23)
    const sought = apply(saved, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 19 }, { type: 'confirm' })
    const gate = nearestTunnelGate(home)!
    expect(gate).toBe('hex-40-37')
    const landing = { ...sought, current: gate }
    expect(advance(landing, { type: 'begin', id: 'enterTunnel', target: 'hex-59-35' })).toBeUndefined()
    const entered = apply(landing, { type: 'begin', id: 'enterTunnel', target: 'hex-37-26' }, { type: 'confirm' })
    expect(entered.tunnel).toMatchObject({ entrance: gate, exit: 'hex-37-26', shifts: 16, progress: 0 })
    const begin = { type: 'begin', id: 'tunnelTravel', companySize: 1, managedJourney: true } as const
    const review = (key: string) => ({ type: 'journeyReview' as const, review: { key, effects: [{ hero: 'hazel', result: 'travel' as const, fatigue: 0 as const }] } })
    const underway = apply(entered, begin, { type: 'roll', face: 6 }, review('journey-1'), { type: 'confirm' })
    const threatened = apply(underway, begin, { type: 'roll', face: 1 }, { type: 'rollPool', faces: [1, 5] },
      { type: 'rollPool', faces: [6, 6, 6] })
    const group = prompt(threatened)!.encounter!.roster![0]!
    expect(group).toMatchObject({ profile: 'skeleton', count: 3 })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      group.profile, group.name[0], group.count, 0, group)
    const fled = apply(threatened, { type: 'tactical', board }, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } },
      review('journey-2'), { type: 'confirm' })
    expect(fled.tunnel).toMatchObject({ progress: 1, returning: true })
    const returned = apply(fled, begin, { type: 'roll', face: 6 }, review('journey-3'), { type: 'confirm' })
    expect(available(returned)).toEqual(['tunnelCamp', 'loseTunnel'])
    const outside = apply(returned, { type: 'begin', id: 'tunnelCamp', companySize: 1, managedJourney: true },
      { type: 'checkRoll', roll: { kind: 'tunnelCamp', d20: 20, adjustment: 0, actor: 'hazel', difficulty: 8 } },
      { type: 'journeyReview', review: { key: 'night-1', effects: [{ hero: 'hazel', result: 'fatigue', food: 'ration', fatigue: 0 }] } },
      { type: 'confirm' }, { type: 'begin', id: 'exitTunnel' }, { type: 'confirm' })
    expect(outside.current).toBe(gate)
    expect(outside.tunnel).toBeUndefined()
    expect(activeMission(outside)?.objectiveDone).toBe(false)
    const lost = apply(returned, { type: 'begin', id: 'loseTunnel' }, { type: 'confirm' })
    expect(lost.tunnel).toBeUndefined()
    expect(lost.current).toBe(gate)
    expect(lost.missions[0]?.status).toBe('failed')
  })
})

describe('SM50 guardhouse coverage', () => {
  it('uses the verified nearest hill for every mapped dwarven issuer', () => {
    const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
    const confirm = { type: 'confirm' } as const
    const issuers = knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
    expect(issuers).toHaveLength(19)
    for (const issuer of issuers) {
      const current = { ...base(), current: issuer.id }
      const accepted = apply(current, visit, { type: 'rollPool', faces: [9, 9] }, confirm)
      const hill = wolfHillBySettlement.get(issuer.id)
      expect(hill).toBeDefined()
      expect(activeMission(accepted)).toMatchObject({ kind: 'dragon', issuer: issuer.id, destination: hill })
      expect(locationFor(accepted, hill)?.terrain).toBe('hill')

      const saved = { ...current, guardhouseDraws: { [issuer.id]: 50 } }
      const resumed = apply(saved, visit, confirm)
      expect(activeMission(resumed)).toMatchObject({ kind: 'dragon', issuer: issuer.id, destination: hill })
      expect(resumed.guardhouseDraws?.[issuer.id]).toBeUndefined()
    }
  })
})

describe('SM49 clearance of the full tunnel branch', () => {
  const confirm = { type: 'confirm' } as const
  const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: currentGuardhouseVersion } as const
  const gate = nearestTunnelGate(home)!
  const exit = 'hex-37-26'
  const travel = { type: 'begin', id: 'tunnelTravel', companySize: 1, managedJourney: true } as const
  const roll = (face: number): Command => ({ type: 'roll', face })
  const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
  const journey = (state: SoloState) => ({ type: 'journeyReview', review: { key: 'travel-' + state.minute,
    effects: [{ hero: 'hazel', result: 'travel', fatigue: 0 }] } }) as const satisfies Command
  const completedShift = (state: SoloState) => apply(state, journey(state), confirm)
  const fed = (state: SoloState) => {
    if (!state.tunnel?.campDue) return state
    return apply(state, { type: 'begin', id: 'tunnelCamp', companySize: 1, managedJourney: true },
      { type: 'checkRoll', roll: { kind: 'tunnelCamp', actor: 'hazel', d20: 20, difficulty: 8, adjustment: 0 } },
      { type: 'journeyReview', review: { key: 'camp-' + state.minute, effects: [{ hero: 'hazel', result: 'fatigue', food: 'ration', fatigue: 0 }] } }, confirm)
  }
  const offer = () => apply(base(), visit, pool([9, 7]), confirm)
  const enter = (state: SoloState, target: string) => apply(state, { type: 'begin', id: 'enterTunnel', target }, confirm)
  const emerge = (state: SoloState) => apply(state, { type: 'begin', id: 'exitTunnel' }, confirm)
  const safeShift = (state: SoloState) => fed(completedShift(apply(state, travel, roll(6))))
  const finishRoute = (state: SoloState) => {
    let current = fed(state)
    for (let i = 0; i < 30 && !available(current).includes('exitTunnel'); i++) current = safeShift(current)
    return emerge(current)
  }
  const ambush = (state: SoloState) => {
    const rolled = apply(state, travel, roll(1), pool([1, 5]), pool([6, 6, 6]))
    const groups = prompt(rolled)!.encounter!.roster!
    const template = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
    const board = groups.reduce((current, group) =>
      addProfileEnemies(current, group.profile, group.name[0], group.count, 0, group), template)
    return apply(rolled, { type: 'tactical', board })
  }
  const escape = { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } } as const
  const victory = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } } as const
  const clearFight = (state: SoloState) => {
    const board = state.pending!.tactical!
    const defeated = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    return fed(completedShift(apply(state, { type: 'tactical', board: defeated }, victory)))
  }

  it('unlocks a stored SM49 draw and does not award a premature exit', () => {
    const previous = apply(base(), { ...visit, guardhouseVersion: 35 }, pool([9, 7]), confirm)
    expect(previous.guardhouseDraws?.[home]).toBe(49)
    const accepted = apply(previous, visit, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'tunnels', destination: gate, clearance: { threats: [], cleared: 0 } })
    const entered = enter({ ...accepted, current: gate }, exit)
    const turned = apply(entered, { type: 'begin', id: 'turnTunnel' }, confirm)
    const outside = emerge(turned)
    expect(outside.current).toBe(gate)
    expect(availableTunnelRoutes(outside).map(route => route.exit)).toEqual([exit])
    expect(available({ ...outside, current: home })).not.toContain('success')
  })

  it('conserves the opposition across a retreat and credits a full crossing only after elimination', () => {
    const entered = enter({ ...offer(), current: gate }, exit)
    const threatened = ambush(safeShift(entered))
    expect(tunnelClearanceCombat(threatened)).toBe(true)
    expect(tunnelClearanceVictory(threatened)).toBe(false)
    expect(advance(threatened, victory)).toBeUndefined()
    const fleeing = fed(completedShift(apply(threatened, escape)))
    expect(fleeing.tunnel).toMatchObject({ progress: 1, returning: true })
    expect(activeMission(fleeing)).toMatchObject({ objectiveDone: false, clearance: { threats: [{ roster: [{ profile: 'skeleton', count: 3 }] }] } })
    const outside = finishRoute(fleeing)
    expect(outside.current).toBe(gate)
    const retry = apply(safeShift(enter(outside, exit)), travel)
    expect(tunnelDice(retry)).toBeUndefined()
    expect(retry.pending?.tactical?.enemies).toEqual(threatened.pending?.tactical?.enemies)
    const cleared = clearFight(retry)
    expect(cleared.tunnel?.progress).toBe(2)
    expect(activeMission(cleared)).toMatchObject({ clearance: { threats: [], cleared: 1 }, objectiveDone: false })
    const crossed = finishRoute(cleared)
    expect(crossed.current).toBe(exit)
    expect(activeMission(crossed)).toMatchObject({ crossedTo: exit, objectiveDone: true })
    expect(available(crossed)).not.toContain('success')
    const paid = apply({ ...crossed, current: home }, { type: 'begin', id: 'success' }, confirm)
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('keeps routed enemies in the tunnel until eliminated and leaves their remaining HP intact', () => {
    const attack = ambush(enter({ ...offer(), current: gate }, exit))
    const board = attack.pending!.tactical!
    const scatteredBoard = { ...board, enemies: board.enemies.map((enemy, index) => ({ ...enemy, hp: index === 0 ? 1 : 0 })) }
    const routed = apply(attack, { type: 'tactical', board: scatteredBoard, opposition: { passes: 0, checked: ['first', 'half'], log: [], routed: true } })
    expect(advance(routed, victory)).toBeUndefined()
    const dispersal = { type: 'review', resolution: { ending: 'alternative', outcome: 'failure', note: '' } } as const
    const unresolved = fed(completedShift(apply(routed, dispersal)))
    expect(unresolved.tunnel?.progress).toBe(0)
    const retry = apply(unresolved, travel)
    expect(retry.pending?.opposition).toMatchObject({ checked: ['first', 'half'] })
    expect(retry.pending?.opposition?.routed).toBeUndefined()
    expect(retry.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([1, 0, 0])
    expect(activeMission(clearFight(retry))).toMatchObject({ clearance: { threats: [], cleared: 1 } })
  })

  it('recognizes new threats on the return route and permits a cleared return to the entrance', () => {
    const crossed = finishRoute(enter({ ...offer(), current: gate }, exit))
    const returning = enter(crossed, gate)
    const threatened = ambush(returning)
    const withdrew = finishRoute(completedShift(apply(threatened, escape)))
    expect(withdrew.current).toBe(exit)
    expect(activeMission(withdrew)).toMatchObject({ crossedTo: exit, objectiveDone: false })
    expect(available({ ...withdrew, current: home })).not.toContain('success')
    const resumed = apply(enter(withdrew, gate), travel)
    const outside = finishRoute(clearFight(resumed))
    expect(outside.current).toBe(gate)
    expect(activeMission(outside)).toMatchObject({ crossedTo: exit, objectiveDone: true })
  })

  it('blocks the opposite gate when a camp threat disperses at the end of the route', () => {
    let current = { ...enter({ ...offer(), current: gate }, exit), minute: 0 }
    for (let index = 0; index < 15; index++) current = safeShift(current)
    const atGate = completedShift(apply(current, travel, roll(6)))
    expect(atGate.tunnel).toMatchObject({ progress: 16, campDue: true })
    const attacked = apply(atGate, { type: 'begin', id: 'tunnelCamp', companySize: 1, managedJourney: true },
      { type: 'checkRoll', roll: { kind: 'tunnelCamp', actor: 'hazel', d20: 1, difficulty: 8, adjustment: 0 } }, roll(6))
    const [group] = prompt(attacked)!.encounter!.roster!
    const template = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }
    const board = addProfileEnemies(template, group!.profile, group!.name[0], group!.count)
    const dispersed = apply(attacked, { type: 'tactical', board, opposition: { passes: 0, checked: [], log: [], routed: true } },
      { type: 'review', resolution: { ending: 'alternative', outcome: 'failure', note: '' } },
      { type: 'journeyReview', review: { key: 'ambushed-camp', effects: [{ hero: 'hazel', result: 'vigil', food: 'ration', fatigue: 0 }] } }, confirm)
    expect(available(dispersed)).not.toContain('exitTunnel')
    expect(activeMission(dispersed)?.objectiveDone).toBe(false)
    const resolved = clearFight(apply(dispersed, travel))
    const outside = emerge(resolved)
    expect(activeMission(outside)).toMatchObject({ objectiveDone: true, crossedTo: exit })
  })

  it('spends four additional Shifts on rubble while keeping the encounter locations anchored', () => {
    const entered = enter({ ...offer(), current: gate }, exit)
    const delayed = fed(completedShift(apply(entered, travel, roll(1), pool([4, 5]))))
    expect(delayed.tunnel).toMatchObject({ progress: 1, shifts: 16, delay: 4 })
    let current = delayed
    for (let index = 0; index < 4; index++) current = safeShift(current)
    expect(current.tunnel).toMatchObject({ progress: 1, shifts: 16, delay: undefined })
    expect(safeShift(current).tunnel?.progress).toBe(2)
  })
})

describe('travel and camp sheets', () => {
  it('charges a shared ration once, heals Might, and records the Breather per participant and Shift', () => {
    const wounded = { ...hero(), tracking: { hp: 1, fatigue: 1, luck: 1 } }
    const carrier = hero()
    const inventory = planInventoryChange(carrier, deriveCharacter(carrier), { id: 'rations', quantity: 3, carried: 2 })
    expect(inventory.error).toBeUndefined()
    const stocked = { ...carrier, ...inventory.patch }
    const vitals = breatherVitals(wounded)!
    const sheet = deriveCharacter(wounded)
    expect(vitals.nextHp).toBe(Math.min(currentResources(sheet, wounded.tracking).maxHp!, 1 + sheet.attributes.might!))
    const effect = { hero: 'hazel', rationFrom: 'carrier', ...vitals }
    const review: BreatherReview = { key: 'breather-1', water: true, effects: [effect] }
    const pause = { type: 'breatherReview', review } as const
    const at = { ...base(), party: ['hazel', 'carrier'], travelShifts: 2 }
    const ready = apply(at, { type: 'begin', id: 'breather', guided: true })
    expect(decodeCommand({ type: 'breatherReview', review: { ...review, water: false } })).toBeUndefined()
    expect(advance(ready, { type: 'confirm' })).toBeUndefined()
    expect(advance(ready, { ...pause, review: { ...review, effects: [effect, effect] } })).toBeUndefined()
    const prepared = apply(ready, pause)
    expect(advance(prepared, { type: 'cancel' })).toBeUndefined()
    const healed = applyBreatherEffect(wounded, 'hazel', review)!
    const supplied = applyBreatherEffect(stocked, 'carrier', review)!
    expect(healed.tracking).toMatchObject({ hp: vitals.nextHp, fatigue: 1, luck: 1 })
    expect(rationLine(supplied)).toMatchObject({ quantity: 2, carried: 1 })
    expect(applyBreatherEffect(healed, 'hazel', review)).toBe(healed)
    expect(applyBreatherEffect(supplied, 'carrier', review)).toBe(supplied)
    const after = apply(prepared, { type: 'confirm' })
    expect(after.minute).toBe(at.minute + 10)
    expect(after.journal.at(-1)).toMatchObject({ id: 'breather', elapsed: 10, breather: [effect] })
    expect(breatherUsed(after, 'hazel')).toBe(true)
    expect(breatherUsed(after, 'carrier')).toBe(false)
    expect(journeyStatus(after, 'hazel')).toMatchObject({ shifts: 2, fedDay: 0 })
    expect(journeyEffect(after, healed, 'hazel').food).toBe('earlier')
    const repeated = apply(after, { type: 'begin', id: 'breather' })
    expect(advance(repeated, pause)).toBeUndefined()
    expect(breatherUsed({ ...after, minute: at.minute + 360 }, 'hazel')).toBe(false)
  })

  it('uses one carried ration per day, removes only fatigue at full HP, and preserves a hungry member’s travel count', () => {
    const choices = { ...hero(), tracking: { fatigue: 2 } }
    const add = planInventoryChange(choices, deriveCharacter(choices), { id: 'rations', quantity: 3, carried: 2 })
    expect(add.error).toBeUndefined()
    const stocked = { ...choices, ...add.patch }
    const atCamp = { ...base(), current: hill, travelShifts: 3, party: ['hazel', 'hungry'] }
    const resting = apply(atCamp, { type: 'begin', id: 'rest', managedJourney: true })
    const fed = journeyEffect(resting, stocked, 'hazel')
    const hungry = journeyEffect(resting, choices, 'hungry')
    expect(fed).toMatchObject({ result: 'fatigue', food: 'ration', fatigue: -1 })
    expect(hungry).toMatchObject({ result: 'hungry', fatigue: 0 })
    const review = { key: 'camp-1', effects: [fed, hungry] }
    const updated = applyJourneyEffect(resting, stocked, fed, review)!
    expect(rationLine(updated)).toMatchObject({ quantity: 2, carried: 1 })
    expect(updated.tracking?.fatigue).toBe(1)
    expect(applyJourneyEffect(resting, updated, fed, review)).toBe(updated)
    const rested = apply(resting, { type: 'journeyReview', review }, { type: 'confirm' })
    expect(journeyStatus(rested, 'hazel').shifts).toBe(0)
    expect(journeyStatus(rested, 'hungry').shifts).toBe(3)
    const again = apply(rested, { type: 'begin', id: 'rest', managedJourney: true })
    expect(journeyEffect(again, updated, 'hazel')).toMatchObject({ food: 'earlier', fatigue: -1 })
    expect(journeyEffect({ ...again, minute: 1440 }, updated, 'hazel').food).toBe('ration')
  })

  it('debits a shared ration once from its carrier and resets Luck at full HP', () => {
    const choices = { ...hero(), tracking: { hp: 1, luck: 0 } }
    const carrier = { ...hero(), tracking: { luck: 0 } }
    const add = planInventoryChange(carrier, deriveCharacter(carrier), { id: 'rations', quantity: 2, carried: 2 })
    expect(add.error).toBeUndefined()
    const stocked = { ...carrier, ...add.patch }
    const resting = apply({ ...base(), current: hill, party: ['hazel', 'ally'] }, { type: 'begin', id: 'rest', managedJourney: true })
    const fed = journeyEffect(resting, stocked, 'hazel')
    const shared = journeyEffect(resting, choices, 'ally', false, 'hazel')
    const review = { key: 'camp-shared', effects: [fed, shared] }
    expect(fed).toMatchObject({ result: 'fatigue', fatigue: 0, food: 'ration' })
    expect(shared).toMatchObject({ result: 'recover', rationFrom: 'hazel' })
    const donor = applyJourneyEffect(resting, stocked, fed, review)!
    const ally = applyJourneyEffect(resting, choices, shared, review)!
    expect(rationLine(donor)?.carried ?? 0).toBe(0)
    expect(rationLine(ally)).toBeUndefined()
    expect(donor.tracking?.luck).toBe(deriveCharacter(donor).luck)
    expect(ally.tracking?.hp).toBe(deriveCharacter(ally).hp)
    expect(applyJourneyEffect(resting, donor, fed, review)).toBe(donor)
    const rested = apply(resting, { type: 'journeyReview', review }, { type: 'confirm' })
    expect(journeyStatus(rested, 'ally').shifts).toBe(0)
  })

  it('charges fatigue from the third travel Shift, caps it, and applies the zero-PV rule', () => {
    const traveler = { ...hero(), tracking: { fatigue: 4 } }
    const begun = apply(base(), {
      type: 'begin', id: 'travel', target: nearby, route: [home, nearby], navigator: 'hazel', speed: 10, pace: 'normal', managedJourney: true,
    })
    for (const [shifts, fatigue] of [[0, 0], [1, 0], [2, 1]] as const) {
      const state = { ...begun, travelShifts: shifts }
      const effect = journeyEffect(state, traveler, 'hazel')
      expect(effect.fatigue).toBe(fatigue)
    }
    const state = { ...begun, travelShifts: 2 }
    const effect = journeyEffect(state, traveler, 'hazel')
    const camp = { key: 'camp-long', effects: [effect] }
    const updated = applyJourneyEffect(state, traveler, effect, camp)!
    const result = apply(state, { type: 'journeyReview', review: camp }, { type: 'confirm' })
    expect(journeyStatus(result, 'hazel').shifts).toBe(3)
    expect(currentResources(deriveCharacter(updated), updated.tracking)).toMatchObject({ hp: 0, maxHp: 0, fatigue: 5 })
    expect(journeyEffect(state, updated, 'hazel').fatigue).toBe(0)
  })

  it('quotes and debits a paid inn stay once and retains the booking for that day', () => {
    const resting = apply(base(), { type: 'begin', id: 'rest', managedJourney: true })
    const currency = 100000
    const guest = { ...hero(), tracking: { hp: 1, currency } }
    const effect = journeyEffect(resting, guest, 'hazel', true)
    const prices = innPrices(resting)!
    const total = innTotal(resting, [effect], 'room')!
    expect(total).toBe(prices.meal + prices.room)
    const review = { key: 'paid-inn', lodging: true as const, inn: { service: 'room' as const, payer: 'hazel', total }, effects: [effect] }
    expect(advance(resting, { type: 'journeyReview', review: { ...review, inn: { ...review.inn, total: total - 1 } } })).toBeUndefined()
    expect(applyJourneyEffect(resting, { ...guest, tracking: { hp: 1, currency: 0 } }, effect, review)).toBeUndefined()
    const updated = applyJourneyEffect(resting, guest, effect, review)!
    expect(updated.tracking?.currency).toBe(currency - total)
    expect(applyJourneyEffect(resting, updated, effect, review)).toBe(updated)
    const rested = apply(resting, { type: 'journeyReview', review }, { type: 'confirm' })
    expect(innTotal(rested, [effect], 'room')).toBe(0)
    expect(innTotal({ ...rested, minute: rested.minute + 1440 }, [effect], 'room')).toBe(total)
  })

  it('allows an already-paid meal in a settlement and restores an injured member before reducing fatigue', () => {
    const injured = { ...hero(), tracking: { hp: 1, fatigue: 2, luck: 0 } }
    const resting = apply(base(), { type: 'begin', id: 'rest', managedJourney: true })
    const effect = journeyEffect(resting, injured, 'hazel', true)
    const review = { key: 'camp-inn', lodging: true as const, effects: [effect] }
    expect(effect).toMatchObject({ food: 'lodging', result: 'recover', fatigue: 0 })
    expect(advance({ ...resting, current: hill }, { type: 'journeyReview', review })).toBeUndefined()
    const rested = applyJourneyEffect(resting, injured, effect, review)!
    const resources = currentResources(deriveCharacter(rested), rested.tracking)
    expect(resources.hp).toBe(resources.maxHp)
    expect(resources.fatigue).toBe(2)
    expect(rationLine(rested)).toBeUndefined()
    const fallen = { ...injured, tracking: { ...injured.tracking, hp: 0 } }
    expect(journeyEffect(resting, fallen, 'hazel', true)).toEqual({ hero: 'hazel', result: 'fallen', fatigue: 0 })
  })
})

it('uses verified terrain first and supplies an atlas estimate for wilderness without recorded terrain', () => {
  const state = base()
  expect(huntingTerrain(state, hill)).toBe(terrainAt(state, hill))
  const unclassified = 'hex-35-32'
  expect(huntingTerrain(state, unclassified)).toMatch(/^(plains|hill|forest|mountain)$/)
})

describe('room searches', () => {
  it('credits the T49 sling stones once and leaves ordinary arrows untracked', () => {
    const starting = hero()
    const quantity = (choices: typeof starting, id: string) => deriveCharacter(choices).gear.lines.find(({ item }) => item.id === id)?.quantity ?? 0
    const result = applyRoomFind(starting, [6, 7], undefined, 'found-ammo', false)!
    expect(quantity(result, 'arrow')).toBe(quantity(starting, 'arrow'))
    expect(quantity(result, 'sling-stone')).toBe(quantity(starting, 'sling-stone') + 30)
    expect(applyRoomFind(result, [6, 7], undefined, 'found-ammo', false)).toBe(result)
    expect(applyRoomFind(starting, [6, 6], undefined, 'missing-amount', false)).toBeUndefined()
  })

  it('identifies the T50 rune by its d6 and credits the same crafting stock as T27', () => {
    const starting = hero()
    expect(applyRoomFind(starting, [8, 8], undefined, 'secret-rune', false, true)).toBeUndefined()
    expect(applyRoomFind(starting, [8, 8], 7, 'secret-rune', false, true)).toBeUndefined()
    const result = applyRoomFind(starting, [8, 8], 6, 'secret-rune', false, true)!
    expect(deriveCharacter(result).gear.customItems).toContainEqual(expect.objectContaining({
      name: 'Runa da Restauração', note: expect.stringContaining('Icemark T27 · restoration ·'), carried: 1,
    }))
    expect(applyRoomFind(result, [8, 8], 6, 'secret-rune', false, true)).toBe(result)
  })

  it('uses one Scene and opens the immediate encounter when a failed search fills the last segment', () => {
    const id = 'hex-31-31'
    const start = base()
    const place = locationFor(start, id)!
    const entered = apply({ ...start, current: id, locations: [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 2 }, { type: 'roll', face: 4 },
      { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 2 }, { type: 'roll', face: 6 }, { type: 'confirm' })
    const loadedPlace = locationFor(entered, id)!
    const dungeon = loadedPlace.dungeon!
    const noisy = { ...entered, locations: entered.locations.map(item => item.id === id ? { ...loadedPlace,
      dungeon: { ...dungeon, special: { ...dungeon.special!, tension: { danger: 1 as const, filled: 7 } } } } : item) }
    const check = { kind: 'roomSearch', actor: 'hazel', d20: 1, adjustment: 0, difficulty: 16 } as const
    const ready = apply(noisy, { type: 'begin', id: 'roomSearch' }, { type: 'checkRoll', roll: check })
    expect(advance(ready, { type: 'roomSearchDice', faces: [10, 10] })).toBeUndefined()
    const searched = apply(ready, { type: 'roomSearchReview', review: { key: 'search-last' } }, { type: 'confirm' })
    expect(searched.pending?.tensionWear?.key).toBe('search-last-wear')
    expect(searched.minute).toBe(noisy.minute + 10)
    expect(locationFor(searched, id)?.dungeon?.entranceRoom?.search).toMatchObject({ check })
    expect(available(searched)).not.toContain('roomSearch')

    const found = apply(entered, { type: 'begin', id: 'roomSearch' }, { type: 'checkRoll', roll: { ...check, d20: 20 } },
      { type: 'roomSearchDice', faces: [1, 3] })
    const leftBehind = apply(found, { type: 'roomSearchReview', review: { key: 'leave-bow' } }, { type: 'confirm' })
    expect(leftBehind.journal.at(-1)?.detail?.[0]).toContain('deixou o achado no local')
    expect(available(leftBehind)).not.toContain('roomSearch')
  })
})

describe('dungeon recovery', () => {
  it('closes successful Rest and starts a Tension encounter after a failed Camp without recovery', () => {
    const id = 'hex-31-31'
    const start = base()
    const place = locationFor(start, id)!
    const entered = apply({ ...start, current: id, locations: [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 2 }, { type: 'roll', face: 4 },
      { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 2 }, { type: 'roll', face: 6 }, { type: 'confirm' })
    const known = locationFor(entered, id)!
    const dungeon = known.dungeon!
    const night: SoloState = { ...entered, minute: 1080, travelShifts: 2,
      locations: entered.locations.map(item => item.id === id ? { ...known,
        dungeon: { ...dungeon, special: { ...dungeon.special!, tension: { danger: 2, filled: 5 } } } } : item) }
    const begin = { type: 'begin', id: 'dungeonCamp', managedJourney: true } as const
    expect(decodeCommand(begin)).toMatchObject(begin)
    expect(advance(entered, begin)).toBeUndefined()
    const safety = apply(entered, { type: 'begin', id: 'dungeonRest', managedJourney: true }, {
      type: 'checkRoll', pressureKey: 'day-safety',
      roll: { kind: 'dungeonRest', d20: 20, adjustment: -6, actor: 'hazel', difficulty: 16 },
    })
    const rested = apply(safety, { type: 'journeyReview', review: {
      key: 'day-recovery', effects: [{ hero: 'hazel', result: 'hungry', fatigue: 0 }],
    } }, { type: 'confirm' })
    expect(rested.pending).toBeUndefined()
    expect(rested.minute).toBe(entered.minute + 360)
    const command: Command = { type: 'checkRoll', pressureKey: 'night-watch', roll: {
      kind: 'dungeonRest', d20: 2, adjustment: 0, actor: 'hazel', difficulty: 16,
    } }
    expect(decodeCommand(command)).toEqual(command)
    const ready = apply(night, begin, command)
    expect(advance(ready, { type: 'cancel' })).toBeUndefined()
    expect(advance(ready, { type: 'confirm' })).toBeUndefined()
    const wounded = { ...hero(), tracking: { hp: 1, luck: 0, fatigue: 2 } }
    const stock = planInventoryChange(wounded, deriveCharacter(wounded), { id: 'rations', quantity: 2, carried: 2 })
    expect(stock.error).toBeUndefined()
    const stocked = { ...wounded, ...stock.patch }
    const effect = journeyEffect(ready, stocked, 'hazel')
    expect(effect).toEqual({ hero: 'hazel', food: 'ration', result: 'vigil', fatigue: 0 })
    const review = { key: 'night-rations', effects: [effect] }
    expect(advance(ready, { type: 'journeyReview', review: { ...review, effects: [{ ...effect, result: 'recover' }] } })).toBeUndefined()
    expect(decodeCommand({ type: 'journeyReview', review })).toMatchObject({ type: 'journeyReview', review })
    const after = apply(ready, { type: 'journeyReview', review }, { type: 'confirm' })
    expect(after.minute).toBe(1440)
    expect(journeyStatus(after, 'hazel')).toEqual({ fedDay: 0, shifts: 2 })
    expect(after.pending?.tensionWear?.key).toBe('night-watch-wear')
    expect(dungeonDanger(locationFor(after, id))).toBe(3)
    const fed = applyJourneyEffect(ready, stocked, effect, review)!
    expect(fed.tracking).toMatchObject({ hp: 1, luck: 0, fatigue: 2 })
    expect(rationLine(fed)?.carried).toBe(1)
    expect(applyJourneyEffect(ready, fed, effect, review)).toBe(fed)
  })
})

describe('dungeon lockpicking', () => {
  it('keeps the lock closed and raises Tension when an attempt with Master Breaker fails', () => {
    const id = 'hex-36-30'
    const start = base()
    const place = locationFor(start, id)!
    const entered = apply({ ...start, current: id, locations: start.locations.some(item => item.id === id)
      ? start.locations.map(item => item.id === id ? { ...place, visited: true } : item)
      : [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 4 },
      { type: 'rollPool', faces: Array(10).fill(6) }, { type: 'roll', face: 4 }, { type: 'roll', face: 5 }, { type: 'confirm' })
    const known = locationFor(entered, id)!
    const dungeon = known.dungeon!
    const tense: SoloState = { ...entered, locations: entered.locations.map(item => item.id === id ? { ...known,
      dungeon: { ...dungeon, special: { ...dungeon.special!, tension: { danger: 3, filled: 3 } } } } : item) }
    const begin = { type: 'beginLockpick', passage: 1, key: 'lock-failed' } as const
    expect(decodeCommand(begin)).toEqual(begin)
    expect(advance(entered, { ...begin, passage: 0 })).toBeUndefined()
    const check = { type: 'checkRoll', spareLockpick: true, roll: {
      kind: 'lockpick', actor: 'hazel', d20: 1, adjustment: 0, difficulty: 16,
    } } as const
    expect(decodeCommand(check)).toEqual(check)
    const ready = apply(tense, begin, check)
    expect(advance(ready, { type: 'cancel' })).toBeUndefined()
    const result = apply(ready, { type: 'confirm' })
    expect(result.minute).toBe(tense.minute + 1)
    expect(dungeonPassages(result)[1]).toMatchObject({ kind: 'locked', open: false })
    expect(result.pending?.tensionWear?.key).toBe('lock-failed-wear')
    expect(result.journal.at(-1)?.detail?.[0]).toContain('Mestre arrombador')

    const success = apply(entered, { ...begin, key: 'lock-opened' }, {
      type: 'checkRoll', roll: { ...check.roll, d20: 20, adjustment: -6 },
    }, { type: 'confirm' })
    expect(success.pending).toBeUndefined()
    expect(dungeonPassages(success)[1]).toMatchObject({ kind: 'locked', open: true })
    expect(advance(success, { ...begin, key: 'already-open' })).toBeUndefined()
  })

  it('breaks one carried lockpick only on failure and records natural 20 Luck once', () => {
    const decisions = { ...hero(), tracking: { luck: 1 } }
    const stock = planInventoryChange(decisions, deriveCharacter(decisions), { id: 'lockpick', quantity: 2, carried: 1 })
    expect(stock.error).toBeUndefined()
    const stocked = { ...decisions, ...stock.patch }
    const roll = { kind: 'lockpick', actor: 'hazel', d20: 1, adjustment: 0, difficulty: 16 } as const
    expect(applyLockpickEffect(stocked, roll, 'protections', true)).toBe(stocked)
    const failed = applyLockpickEffect(stocked, roll, 'failed-once')!
    expect(carriedLockpicks(deriveCharacter(failed))).toBe(0)
    expect(deriveCharacter(failed).gear.lines.find(({ item }) => item.id === 'lockpick')?.quantity).toBe(1)
    expect(applyLockpickEffect(failed, roll, 'failed-once')).toBe(failed)
    expect(applyLockpickEffect(failed, roll, 'failed-twice')).toBeUndefined()
    const critical = { ...roll, d20: 20, adjustment: -6 }
    const opened = applyLockpickEffect(stocked, critical, 'crit-luck')!
    expect(carriedLockpicks(deriveCharacter(opened))).toBe(1)
    expect(opened.tracking?.luck).toBe(2)
    expect(applyLockpickEffect(opened, critical, 'crit-luck')).toBe(opened)
  })
})

describe('secret room discovery', () => {
  const secretEntry = () => {
    const id = 'hex-31-31'
    const start = base()
    const place = locationFor(start, id)!
    const entered = apply({ ...start, current: id, locations: [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 2 }, { type: 'roll', face: 4 },
      { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 2 }, { type: 'roll', face: 6 }, { type: 'confirm' })
    const check = { actor: 'hazel', d20: 20, adjustment: 0, difficulty: 16 } as const
    const found = apply(entered, { type: 'begin', id: 'roomSearch' }, { type: 'checkRoll', roll: { ...check, kind: 'roomSearch' } },
      { type: 'roomSearchDice', faces: [1, 1] }, { type: 'roomSearchReview', review: { key: 'secret-door' } }, { type: 'confirm' })
    expect(dungeonPassages(found).find(passage => passage.index === 4)).toMatchObject({ kind: 'locked', open: false })
    const lock = { type: 'beginLockpick', passage: 4, key: 'hidden-lock' } as const
    expect(decodeCommand(lock)).toEqual(lock)
    const investigating = apply(found, lock, { type: 'checkRoll', roll: { ...check, kind: 'lockpick' } }, { type: 'confirm' },
      { type: 'begin', id: 'explore', target: 'passage-4' })
    expect(dungeonRoll(investigating)).toMatchObject({ key: 'danger', sides: 10, count: 1 })
    const safe = apply(investigating, { type: 'roll', face: 10 })
    expect(dungeonRoll(safe)).toMatchObject({ key: 'secretEvent', sides: 10, count: 2 })
    return { safe, check, id }
  }

  it('reveals the legacy T49 locked door and keeps a secret branch outside the Size clock', () => {
    const { safe, check, id } = secretEntry()
    const event = apply(safe, { type: 'rollPool', faces: [3, 5] })
    expect(advance(event, { type: 'confirm' })).toBeUndefined()
    const tense: SoloState = { ...event, locations: event.locations.map(place => place.id === id && place.dungeon?.special ? {
      ...place, dungeon: { ...place.dungeon, special: { ...place.dungeon.special, tension: { danger: 1, filled: 7 } } },
    } : place) }
    const warned = apply(tense, { type: 'secretSleeper', key: 'warned', face: 3 }, { type: 'confirm' })
    expect(locationFor(warned, id)?.dungeon?.special?.tension?.filled).toBe(6)
    expect(warned.pending).toBeUndefined()
    const alarmed = apply(tense, { type: 'secretSleeper', key: 'alarmed', face: 2 }, { type: 'confirm' })
    expect(alarmed.pending?.tensionWear?.key).toBe('alarmed-wear')
    expect(locationFor(alarmed, id)?.dungeon?.special?.tension).toEqual({ danger: 2, filled: 0 })
    const sleeper = { type: 'secretSleeper', key: 'sleep-quietly' } as const
    expect(decodeCommand(sleeper)).toMatchObject(sleeper)
    const room = apply(event, sleeper, { type: 'confirm' })
    expect(locationFor(room, id)?.dungeon?.special).toMatchObject({ dice: 4, final: undefined })
    expect(dungeonPassages(room)).toHaveLength(0)
    const searching = apply(room, { type: 'begin', id: 'roomSearch' }, { type: 'checkRoll', roll: { ...check, kind: 'roomSearch' } },
      { type: 'roomSearchDice', faces: [4, 5] }, { type: 'roomSearchQuantity', face: 10 })
    expect(advance(searching, { type: 'roomSearchReview', review: { key: 'herbs' } })).toBeUndefined()
    const searched = apply(searching, { type: 'roomSearchReview', review: { key: 'herbs', note: 'Ervas registradas na ficha.' } }, { type: 'confirm' })
    expect(locationFor(searched, id)?.dungeon?.rooms[0]?.search).toMatchObject({ secret: true, dice: [4, 5], quantity: 10 })
  })
  it('disarms cleanly and resolves the falling net and the combined T48 alarm and full Tension clock', () => {
    const { safe, check, id } = secretEntry()
    const event = apply(safe, { type: 'rollPool', faces: [5, 5] })
    expect(advance(event, { type: 'confirm' })).toBeUndefined()
    const disarm = { type: 'checkRoll', pressureKey: 'trap-b', roll: { ...check, kind: 'disarm' } } as const
    expect(decodeCommand(disarm)).toEqual(disarm)
    const disabled = apply(event, disarm, { type: 'confirm' })
    expect(disabled.pending).toBeUndefined()
    expect(disabled.room).toBe(0)
    expect(locationFor(disabled, id)?.dungeon?.special?.tension?.filled ?? 0).toBe(0)
    const failed = apply(event, { ...disarm, roll: { ...disarm.roll, d20: 1 } })
    expect(advance(failed, { type: 'confirm' })).toBeUndefined()

    const delayed = apply(failed, { type: 'dungeonTrap', face: 4, actors: [] }, { type: 'confirm' })
    expect(delayed.minute).toBe(failed.minute + 370)
    expect(locationFor(delayed, id)?.dungeon?.special?.tension?.filled).toBe(1)
    expect(delayed.pending).toBeUndefined()

    const scout = { hero: 'hazel', hp: 8, maxHp: 8, luck: 3, armor: 2, reflex: 10 }
    const alarm = { type: 'dungeonTrap', face: 10, actors: [scout] } satisfies Command
    expect(decodeCommand(alarm)).toEqual(alarm)
    const withFallen = { ...failed, party: [...failed.party, 'fallen-1', 'fallen-2', 'fallen-3'] }
    const summoned = apply(withFallen, alarm, { type: 'confirm' })
    expect(summoned.pending?.survey).toMatchObject({ alarm: true, tension: true, count: 3 })
    expect(prompt(summoned)?.encounter?.count).toBe(3)
    const tense: SoloState = { ...failed, locations: failed.locations.map(site => site.id === id && site.dungeon?.special ? {
      ...site, dungeon: { ...site.dungeon, special: { ...site.dungeon.special, tension: { danger: 1, filled: 7 } } },
    } : site) }
    const crowded = apply(tense, alarm, { type: 'confirm' })
    expect(crowded.pending?.tensionWear?.key).toBe('trap-b-wear')
    expect(crowded.pending?.survey?.count).toBe(3)
    expect(prompt(crowded)?.encounter).toBeUndefined()
    const wear = apply(crowded, { type: 'tensionReview', key: 'trap-b-wear', effects: [{ hero: 'hazel', fatigue: 0 }] },
      { type: 'tensionApply', key: 'trap-b-wear' })
    expect(prompt(wear)?.encounter?.count).toBe(3)
    expect(locationFor(wear, id)?.dungeon?.special?.tension).toEqual({ danger: 2, filled: 0 })
  })

  it.each([
    { face: 1, poison: true, save: false, group: false },
    { face: 2, poison: true, save: true, group: true },
    { face: 3, poison: false, save: false, group: false },
    { face: 5, poison: false, save: true, group: true },
    { face: 6, poison: false, save: true, group: false },
    { face: 7, poison: false, save: true, group: true },
    { face: 8, poison: true, save: false, group: false },
    { face: 9, poison: false, save: false, group: false },
  ])('applies T48 $face only to the exposed members', ({ face, poison, save, group }) => {
    const { safe, check, id } = secretEntry()
    const event = apply({ ...safe, party: ['hazel', 'ally'] }, { type: 'rollPool', faces: [5, 5] })
    const failed = apply(event, { type: 'checkRoll', pressureKey: 'trap-exposure', roll: { ...check, kind: 'disarm', d20: 1 } })
    const actor = { hero: 'hazel', hp: 8, maxHp: 8, luck: 3, armor: 2, reflex: 10, autoFail: save ? undefined : true as const }
    const actors = group ? [actor, { ...actor, hero: 'ally' }] : [actor]
    const revealed = apply(failed, { type: 'dungeonTrap', face, actors })
    expect(advance(revealed, { type: 'luckRoll', key: 'late-disarm', face: 20 })).toBeUndefined()
    const saved = save ? apply(revealed, { type: 'checkRoll', roll: { ...check, kind: 'hazard', d20: 2, difficulty: 10 } },
      ...(group ? [{ type: 'checkRoll', roll: { ...check, kind: 'hazard', actor: 'ally', difficulty: 10 } } as const] : [])) : revealed
    expect(advance(saved, { type: 'confirm' })).toBeUndefined()
    if (poison) expect(advance(saved, { type: 'hazardHarm', faces: [6] })).toBeUndefined()
    const outcome = poison ? saved : apply(saved, { type: 'hazardHarm', faces: [6] })
    const reviewed = apply(outcome, { type: 'hazardReview', key: 'trap-review', survive: [] })
    expect(hazardEffects(reviewed.pending!.hazard!)).toMatchObject([
      { hero: 'hazel', hp: 8, nextHp: poison ? 8 : 4, ...(poison && { sickened: true }) },
    ])
    const closed = apply(reviewed, { type: 'confirm' })
    expect(locationFor(closed, id)?.dungeon?.special?.tension?.filled).toBe(1)
    expect(closed.journal.at(-1)?.survey?.trap).toBe(face)
    expect(closed.pending).toBeUndefined()
  })
})

describe('dungeon tension', () => {
  it('records T46 43–44 once, leaves historical confirms unchanged, and consumes the modifier on the next failure', () => {
    const id = 'hex-31-31'
    const start = base()
    const place = locationFor(start, id)!
    const event = apply({ ...start, current: id, locations: [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 2 }, { type: 'roll', face: 3 },
      { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 2 }, { type: 'roll', face: 1 },
      { type: 'rollPool', faces: [4, 4] }, { type: 'review', resolution: { outcome: 'success', note: 'Entramos em silêncio.' } })
    const historical = apply(event, { type: 'confirm' })
    expect(locationFor(historical, id)?.dungeon?.special?.tension).toBeUndefined()
    const current = apply(event, { type: 'confirm', tensionEvent: true })
    expect(locationFor(current, id)?.dungeon?.special?.tension).toEqual({ danger: 1, filled: 0, doubleNext: true })
    const door = { type: 'doorCheck', passage: 0, pressureKey: 'door-first', attempts: 0,
      roll: { kind: 'door', actor: 'hazel', d20: 1, difficulty: 16, adjustment: 0 } } satisfies Command
    const doubled = apply(current, door)
    expect(locationFor(doubled, id)?.dungeon?.special?.tension).toEqual({ danger: 1, filled: 2 })
    const another = apply(doubled, { ...door, attempts: 1, pressureKey: 'door-second' })
    expect(locationFor(another, id)?.dungeon?.special?.tension).toEqual({ danger: 1, filled: 3 })
  })

  it('escalates Danger after eight new failures, uses at least three inhabitants, and preserves the door and floor plan', () => {
    const id = 'hex-31-31'
    const start = base()
    const place = locationFor(start, id)!
    const entrance = apply({ ...start, current: id, locations: [...start.locations, { ...place, visited: true }] },
      { type: 'begin', id: 'enter', sourceWorld: true }, { type: 'roll', face: 2 }, { type: 'roll', face: 3 },
      { type: 'rollPool', faces: [6, 6, 6, 6] }, { type: 'roll', face: 2 }, { type: 'roll', face: 6 }, { type: 'confirm' })
    const failed = { kind: 'door', actor: 'hazel', d20: 1, adjustment: 0, difficulty: 16 } as const
    const historic = apply(entrance, { type: 'doorCheck', passage: 0, attempts: 0, roll: failed })
    expect(locationFor(historic, id)?.dungeon?.special?.tension).toBeUndefined()
    let next = historic
    for (let attempt = 1; attempt <= 8; attempt++) {
      next = apply(next, { type: 'doorCheck', passage: 0, attempts: attempt, roll: failed, pressureKey: 'noise-' + attempt })
      if (attempt < 8) expect(locationFor(next, id)?.dungeon?.special?.tension).toEqual({ danger: 1, filled: attempt })
    }
    expect(next.minute).toBe(historic.minute)
    expect(dungeonDanger(locationFor(next, id))).toBe(2)
    expect(locationFor(next, id)?.dungeon?.special).toMatchObject({ tension: { filled: 0 }, dice: 4, entrance: 3 })
    expect(advance(next, { type: 'cancel' })).toBeUndefined()
    expect(advance(next, { type: 'roll', face: 1 })).toBeUndefined()

    const effect = { hero: 'hazel', fatigue: 0 }
    const prepared = apply(next, { type: 'tensionReview', key: 'noise-8', effects: [effect] })
    const worn = apply(prepared, { type: 'tensionApply', key: 'noise-8' })
    expect(dungeonRoll(worn)).toEqual({ key: 'count', count: 1, sides: 6 })
    expect(advance(worn, { type: 'tensionApply', key: 'noise-8' })).toBeUndefined()
    const encounter = apply(worn, { type: 'roll', face: 1 })
    expect(prompt(encounter)?.encounter).toMatchObject({ count: 3, roster: [{ profile: 'bandit', count: 3 }] })
    const withdrew = apply(encounter, { type: 'review', resolution: { outcome: 'withdraw' } }, { type: 'confirm' })
    expect(withdrew).toMatchObject({ inside: false, pending: undefined })
    expect(locationFor(withdrew, id)?.dungeon?.special).toMatchObject({ entrance: 3, dice: 4, tension: { danger: 2, filled: 0 },
      attempts: { 'entrance-0': { failures: 9 } } })

    const original = { ...hero(), tracking: { fatigue: 4 } }
    const collapsed = applyTensionFatigue(original, { ...effect, fatigue: 4 }, 'noise-8')!
    expect(currentResources(deriveCharacter(collapsed), collapsed.tracking)).toMatchObject({ hp: 0, fatigue: 5 })
    expect(applyTensionFatigue(collapsed, { ...effect, fatigue: 4 }, 'noise-8')).toBe(collapsed)
    const nobodyStanding = apply(next, { type: 'tensionReview', key: 'noise-8', effects: [{ ...effect, fatigue: 4 }] },
      { type: 'tensionApply', key: 'noise-8' })
    expect(nobodyStanding.pending).toBeUndefined()
  })
})

describe('hunting', () => {
  it('spends a Shift on Survival even on failure, and only a technical victory opens the harvest', () => {
    const hunting = apply({ ...base(), current: hill }, { type: 'begin', id: 'hunt', habitat: 'hill' })
    const survival = (d20: number): Command => ({ type: 'checkRoll', roll: { kind: 'hunting', d20, adjustment: 0, difficulty: 11, actor: 'hazel' } })
    const miss = apply(hunting, survival(3))
    expect(miss.minute).toBe(hunting.minute + 360)
    expect(miss.pending).toBeUndefined()
    const found = apply(hunting, survival(15), { type: 'rollPool', faces: [1, 1] })
    expect(huntGame(found.pending)).toBe('hare')
    expect(advance(found, { type: 'huntHarvest', harvest: { key: 'hunt-1', kind: 'rations', hero: 'hazel' } })).toBeUndefined()
    const critical = apply(hunting, survival(20), { type: 'huntSelect', game: 'goat' })
    expect(huntGame(critical.pending)).toBe('goat')
    const live = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'rabbit', 'Lebre', 1)
    const played = apply(found, { type: 'tactical', board: live })
    const victory: Command = { type: 'review', resolution: { outcome: 'success', ending: 'victory', note: '' } }
    expect(advance(played, victory)).toBeUndefined()
    const dead = { ...live, enemies: live.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const aftermath = apply(played, { type: 'tactical', board: dead }, victory)
    const harvest = { key: 'hunt-2', kind: 'rations', hero: 'hazel' } as const
    const gathered = apply(aftermath, { type: 'huntHarvest', harvest }, { type: 'confirm' })
    expect(gathered.minute).toBe(aftermath.minute + 10)
    const rations = applyHarvest(hero(), 'hare', harvest)!
    expect(rationLine(rations)?.carried).toBe(3)
    expect(applyHarvest(rations, 'hare', harvest)).toBe(rations)
    const material = applyHarvest(hero(), 'hare', { ...harvest, kind: 'materials' })!
    expect(deriveCharacter(material).gear.lines.find(line => line.item.id === 'materials')?.carriedMaterials).toBe(500)
  })
})

describe('resource and investigation standard missions', () => {
  const confirm: Command = { type: 'confirm' }
  const draw = (faces: number[]) => apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true }, { type: 'rollPool', faces }, confirm)
  const travelTo = (state: SoloState, target: string, faces = [2, 1]) => apply(state,
    { type: 'begin', id: 'travel', target, navigator: 'hazel', route: icemarkRoute(state.current, target), pace: 'normal', speed: 300 },
    confirm, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces }, confirm)

  it('records the first confirmed SM29 arrival and pays the rescue bonus only for surviving workers', () => {
    const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 25 } as const
    const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
    const old = apply(base(), { ...visit, guardhouseVersion: 24 }, pool([5, 7]), confirm)
    expect(old.guardhouseDraws?.[home]).toBe(29)
    expect(decodeCommand(visit)).toEqual(expect.objectContaining(visit))
    for (const issuer of knownIcemarkPlaces.filter(place => place.realm === 'dwarven' && place.settlementType)) {
      expect(canLocateCaravan(issuer.id), issuer.name[0]).toBe(true)
    }
    expect([1, 2, 3, 4, 5, 6].map(face => caravanIncident(face)?.family))
      .toEqual(['bandit', 'bandit', 'bandit', 'troll', 'skulkrin', 'skraeth'])
    const survey = apply(old, visit, confirm)
    expect(survey.pending?.id).toBe('caravanOffer')
    expect(caravanSite(home, 1, 1, 2)).toBe('hex-37-32')
    expect(procedureDice(survey, survey.pending!)).toBe(4)
    expect(advance(survey, pool([1, 1, 1, 1]))).toBeUndefined()
    const accepted = apply(survey, pool([1, 1, 2, 6]), confirm)
    const target = caravanSite(home, 1, 1, 2)!
    expect(target).toBe('hex-37-32')
    expect(terrainAt(accepted, target)).toBe('plains')
    expect(activeMission(accepted)).toMatchObject({ kind: 'caravan', incident: 6, destination: target, acceptedAt: 360 })
    const trip = { type: 'begin', id: 'travel', target, navigator: 'hazel', route: icemarkRoute(home, target), pace: 'normal', speed: 300 } as const
    const lost = apply({ ...accepted, minute: 2519 }, trip, confirm,
      { type: 'begin', id: 'checkTravel' }, pool([1, 2]), confirm,
      { type: 'begin', id: 'event' }, { type: 'review', resolution: { outcome: 'failure', note: '' } }, confirm)
    expect(lost.current).toBe(home)
    expect(activeMission(lost)).not.toHaveProperty('arrivedAt')
    const lateAfterGettingLost = travelTo(lost, target)
    expect(activeMission(lateAfterGettingLost)).toMatchObject({ arrivedAt: 3239 })

    for (const arrivedAt of [2879, 2880]) {
      const survivors = arrivedAt < 2880
      const reached = apply({ ...accepted, minute: arrivedAt - 360 }, trip, confirm)
      expect(activeMission(reached)).not.toHaveProperty('arrivedAt')
      expect(available(reached)).not.toContain('caravanBattle')
      const arrived = apply(reached, { type: 'begin', id: 'checkTravel' }, pool([2, 1]), confirm)
      expect(activeMission(arrived)).toMatchObject({ arrivedAt })
      const open = { type: 'begin', id: 'caravanBattle', companySize: 1, geographicRetreat: true } as const
      const warband = apply(arrived, open, pool([1, 3, 5]))
      const roster = prompt(warband)?.encounter?.roster
      expect(roster?.reduce((total, enemy) => total + enemy.count, 0)).toBe(3)
      const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
        { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
      const wounded = { ...board, enemies: board.enemies.map((enemy, index) => ({ ...enemy, hp: index === 0 ? 0 : 1 })) }
      const retreatTo = retreatDestinations(warband, 'caravanBattle')[0]!.id
      const withdrew = apply(warband, { type: 'tactical', board: wounded },
        { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
      const resumed = apply(travelTo(withdrew, target), open)
      expect(activeMission(resumed)).toMatchObject({ arrivedAt })
      expect(resumed.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([0, ...board.enemies.slice(1).map(enemy => enemy.maxHp)])
      const won = apply(resumed, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
        { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
      expect(activeMission(won)).toMatchObject({ objectiveDone: false, objectiveFound: true })
      const collected = apply(won, { type: 'begin', id: 'caravanRecovery' }, confirm)
      expect(escortingTraveler(collected)).toBe(survivors)
      expect(available(travelTo(collected, 'hex-32-34'))).not.toContain('success')
      const delivery = apply(travelTo(collected, home), { type: 'begin', id: 'success' })
      expect(procedureDice(delivery, delivery.pending!)).toBe(survivors ? 1 : 0)
      const paid = apply(delivery, ...(survivors ? [{ type: 'roll', face: 10 } as const] : []), { type: 'confirm', sessionXp: true })
      expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: survivors ? 30 : 20 })
      expect(paid.journal.at(-1)?.rewardDie).toBe(survivors ? 10 : undefined)
    }
  })

  it('clears the SM28 ruins and pays only for the fangs collected there', () => {
    const visit = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 24 } as const
    const roll = (face: number): Command => ({ type: 'roll', face })
    const pool = (faces: number[]): Command => ({ type: 'rollPool', faces })
    const old = apply(base(), { ...visit, guardhouseVersion: 23 }, pool([5, 5]), confirm)
    expect(old.guardhouseDraws?.[home]).toBe(28)
    const accepted = apply(old, visit, confirm)
    const mission = activeMission(accepted)
    expect(mission).toMatchObject({ kind: 'nightleechPurge', objectiveDone: false })
    if (mission?.kind !== 'nightleechPurge') throw new Error('Ruins contract missing')
    const site = mission.destination
    const enter = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 } as const
    const draft = apply(travelTo(accepted, site), enter, roll(1), roll(10), pool([1, 1, 1, 3]),
      roll(1), roll(3), pool([1, 10, 10]))
    expect(dungeonRoll(draft)).toMatchObject({ key: 'defenders', count: 1, sides: 10 })
    const ready = apply(draft, roll(7))
    const roster = prompt(ready)?.encounter?.roster
    expect(roster?.map(group => [group.name[1], group.count])).toEqual([
      ['Carrion Nightleech', 1], ['Nightleech Spitter', 1], ['Nightleech Matron', 1],
    ])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const damaged = { ...board, enemies: board.enemies.map((enemy, index) => ({ ...enemy, hp: index === 0 ? 0 : enemy.hp })) }
    const withdrew = apply(ready, { type: 'tactical', board: damaged },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, confirm)
    expect(activeMission(withdrew)).toMatchObject({ objectiveDone: false, lootDue: 0 })
    const returned = apply(withdrew, enter)
    expect(returned.pending?.tactical?.enemies).toEqual(damaged.enemies)
    const clearedEntry = apply(returned, { type: 'tactical', board: { ...damaged, enemies: damaged.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
    expect(activeMission(clearedEntry)).toMatchObject({ objectiveDone: false, purgeRooms: [-1], lootDue: 3 })
    const gathered = apply(clearedEntry, { type: 'begin', id: 'dungeonContractSpoils' }, pool([7, 8, 1]), confirm)
    expect(gathered.journal.at(-1)?.detail?.[1]).toBe('Nightleech Fang · Black Ichor Sac · Nightleech Fang')
    const cleared = apply(gathered, { type: 'begin', id: 'explore', target: 'passage-0', companySize: 1 },
      roll(1), roll(1), roll(2), roll(4), confirm)
    expect(activeMission(cleared)).toMatchObject({ objectiveDone: true, purgeRooms: [-1, 0], trophies: 2 })
    const left = apply(cleared, { type: 'begin', id: 'leave', dungeonBacktrack: true }, pool([2, 2]), confirm,
      { type: 'begin', id: 'leave' }, confirm)
    const delivery = apply(travelTo(left, 'hex-32-34'), { type: 'begin', id: 'success' })
    expect(procedureDice(delivery, delivery.pending!)).toBe(2)
    expect(apply(delivery, pool([6, 2]), { type: 'confirm', sessionXp: true }).missions.at(-1))
      .toMatchObject({ status: 'succeeded', paidSilver: 28, trophies: 2 })
  })

  it('lets the company choose a verified SM15 mountain and preserves named trolls and earned tusk bonuses', () => {
    const issuers = knownIcemarkPlaces.filter(place => place.kind === 'settlement' && place.realm === 'dwarven')
    expect(issuers).toHaveLength(19)
    for (const issuer of issuers) {
      const peaks = trollMountainsFrom(issuer.id)
      expect(peaks.length).toBeGreaterThan(0)
      expect(new Set(peaks).size).toBe(peaks.length)
      for (const peak of peaks) expect(icemarkDistance(icemarkLocationHex(issuer.id)!, icemarkLocationHex(peak)!)).toBe(5)
    }

    const stored = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 10 }, { type: 'rollPool', faces: [2, 9] }, confirm)
    expect(activeMission(stored)).toBeUndefined()
    const offer = apply(stored, { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 11 }, confirm)
    expect(offer.pending?.id).toBe('trollMountainOffer')
    expect(advance(offer, confirm)).toBeUndefined()
    expect(advance(offer, { type: 'selectTrollMountain', site: 'hex-34-32' })).toBeUndefined()
    const peak = 'hex-30-33'
    const choice: Command = { type: 'selectTrollMountain', site: peak }
    expect(decodeCommand(choice)).toEqual(choice)
    const accepted = apply(offer, choice, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'iceTrolls', destination: peak })
    expect(locationFor(accepted, peak)).toMatchObject({ terrain: 'mountain', hazardous: true })
    const arrived = travelTo({ ...accepted, namedWarbands: { 'troll-9': { at: 1, site: home, sightings: 1, defeatedAt: 2 } } }, peak)
    expect(available(arrived)).toEqual(['iceTrollBattle', 'failure', 'abandon'])
    const start: Command = { type: 'begin', id: 'iceTrollBattle', companySize: 3, geographicRetreat: true }
    const open = apply(arrived, start)
    expect(prompt(open)?.encounter).toBeUndefined()
    const rejected = apply(open, { type: 'rollPool', faces: [10, 9, 10] }, { type: 'roll', face: 1 }, { type: 'roll', face: 9 })
    expect(prompt(rejected)?.encounter).toBeUndefined()
    const ready = apply(rejected, { type: 'roll', face: 10 })
    const roster = prompt(ready)!.encounter!.roster!
    expect(roster).toMatchObject([{ profile: 'troll', count: 1, name: ['Chefe dos Trolls do Gelo', 'Ice Troll Chieftain'] },
      { profile: 'troll', count: 1, name: ['Guerreiro Troll do Gelo', 'Ice Troll Warrior'] },
      { profile: 'troll', count: 1, namedId: 'troll-10', name: ['Drorgh Bonecrusher', 'Drorgh Bonecrusher'] }])
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0,
      { namedId: group.namedId }), { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } })
    const wounded = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.maxHp - 1 })) }
    const tactical = apply(ready, { type: 'tactical', board: wounded })
    const retreatTo = retreatDestinations(tactical, 'iceTrollBattle')[0]!.id
    const withdrawn = apply(tactical, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    const resumed = apply(travelTo(withdrawn, peak), start)
    expect(resumed.pending).toMatchObject({ warband: { nameSides: 10, followers: [10, 9, 10, 1], names: [9, 10], namedId: 'troll-10' },
      tactical: { enemies: wounded.enemies } })
    const won = apply(resumed, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
    expect(activeMission(won)).toMatchObject({ objectiveDone: true, lootDue: 2 })
    expect(won.namedWarbands?.['troll-10']?.defeatedAt).toBe(won.minute)
    const collected = apply(won, { type: 'begin', id: 'iceTrollSpoils' }, { type: 'rollPool', faces: [5, 6] }, confirm)
    expect(activeMission(collected)).toMatchObject({ trophies: 1 })
    expect(collected.journal.at(-1)).toMatchObject({ faces: [5, 6], detail: ['1 × Fragmento de presa de troll do gelo · 1d6 cristais gélidos',
      '1 × Ice Troll Tusk Fragment · 1d6 ice crystals'] })
    expect(available(travelTo(collected, 'hex-32-34'))).not.toContain('success')
    const paid = apply(travelTo(collected, home), { type: 'begin', id: 'success' }, { type: 'roll', face: 4 }, { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 24 })
  })

  it('generates the SM14 warrant by column and requires the entire gang to fall', () => {
    const stored = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 9 }, { type: 'rollPool', faces: [2, 7] }, confirm)
    expect(activeMission(stored)).toBeUndefined()
    const restored: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 10 }
    expect(decodeCommand(restored)).toMatchObject(restored)
    const offer = apply(stored, restored, confirm)
    expect(offer.pending?.id).toBe('justiceOffer')
    expect(procedureDice(offer, offer.pending!)).toBe(4)
    expect(advance(offer, { type: 'rollPool', faces: [10, 10, 10] })).toBeUndefined()
    const issued = apply(offer, { type: 'rollPool', faces: [10, 10, 10, 3] }, confirm)
    const hut = 'hex-38-37'
    expect(activeMission(issued)).toMatchObject({ kind: 'justice', destination: hut,
      warrant: { name: 'Mara Whisperveil', crime: ['Vendeu a própria guarnição em troca de moedas.', 'Sold out their own garrison for coin.'] } })
    const beyond = 'hex-39-37'
    const reached = apply(issued, { type: 'begin', id: 'travel', target: beyond, navigator: 'hazel',
      route: [...icemarkRoute(home, hut), beyond], pace: 'normal', speed: 300 }, confirm,
    { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, confirm)
    expect(reached.current).toBe(hut)
    expect(available(reached)).toEqual(['justiceBattle', 'failure', 'abandon'])
    const attack: Command = { type: 'begin', id: 'justiceBattle', companySize: 3, geographicRetreat: true }
    const repeats = apply(reached, attack, { type: 'rollPool', faces: [9, 10] })
    expect(procedureDice(repeats, repeats.pending!)).toBe(2)
    expect(prompt(repeats)?.encounter).toBeUndefined()
    const fight = apply(repeats, { type: 'rollPool', faces: [1, 3] })
    const roster = prompt(fight)!.encounter!.roster!
    expect(roster).toMatchObject([{ profile: 'commander', name: ['Mara Whisperveil', 'Mara Whisperveil'], count: 1 },
      { profile: 'bandit', count: 1 }, { profile: 'archer', count: 1 }])
    const board = roster.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } })
    const wounded = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.id === 1 ? 0 : enemy.hp - 1 })) }
    const ready = apply(fight, { type: 'tactical', board: wounded })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(ready, victory)).toBeUndefined()
    expect(advance(ready, { type: 'review', resolution: { ending: 'enemySurrender', outcome: 'success', note: 'Pedido de rendição' } })).toBeUndefined()
    const retreatTo = retreatDestinations(ready, 'justiceBattle')[0]!.id
    const retreated = apply(ready, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    const resumed = apply(travelTo(retreated, hut), attack)
    expect(resumed.pending).toMatchObject({ warband: { followers: [9, 10, 1, 3] }, tactical: { enemies: wounded.enemies } })
    const secured = apply(resumed, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    const paid = apply(travelTo(secured, 'hex-32-34'), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20, rewardPlace: ['Torormarg', 'Torormarg'] })
  })

  it('reserves the named bandit in SM12 and records capture, death and escape distinctly', () => {
    const stored = apply(base(), { type: 'link', hero: 'mara' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 8 }, { type: 'rollPool', faces: [2, 3] }, confirm)
    expect(activeMission(stored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 9 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const exhausted = { ...stored, namedWarbands: Object.fromEntries(Array.from({ length: 6 }, (_, index) =>
      ['bandit-' + (index + 1), { at: 1, site: home, sightings: 1, defeatedAt: 2 }])) }
    const reopened = apply(exhausted, upgrade, confirm)
    expect(activeMission(reopened)).toBeUndefined()
    expect(reopened.guardhouseDraws?.[home]).toBeUndefined()
    expect(available(reopened)).toContain('guardhouse')
    const accepted = apply(stored, upgrade, confirm)
    const site = missionTargets(accepted, activeMission(accepted))[0]!
    const otherBandits = { 'bandit-1': { at: 1, site: home, sightings: 1, defeatedAt: 2 } }
    const arrived = travelTo({ ...accepted, namedWarbands: otherBandits }, site)
    const roll = (face: number): Command => ({ type: 'roll', face })
    const chamber = apply(arrived, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 2 },
      roll(1), roll(5), { type: 'rollPool', faces: [6, 6, 6, 6] }, roll(1), roll(2), { type: 'rollPool', faces: [10, 3] }, confirm)
    expect(locationFor(chamber, site)?.dungeon?.special).toMatchObject({ final: -1, dice: 0 })
    const opening = { type: 'begin', id: 'dungeonContractBattle', companySize: 2, dungeonBacktrack: true } as const
    const rejected = apply(chamber, opening, roll(1))
    expect(rejected.pending?.warband).toMatchObject({ followers: [3], names: [1] })
    expect(prompt(rejected)?.encounter).toBeUndefined()
    expect(advance(rejected, { type: 'cancel' })).toBeUndefined()
    const revealed = apply(rejected, roll(3))
    const roster = prompt(revealed)?.encounter?.roster
    expect(roster).toMatchObject([{ namedId: 'bandit-3', count: 1 }, { profile: 'archer', count: 1 }])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0,
      { namedId: group.namedId }), { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const ready = apply(revealed, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const routed = apply(ready, { type: 'tactical', board, opposition: { routed: true, passes: 0, checked: [], log: [] } })
    expect(advance(routed, victory)).toBeUndefined()
    const escaped = apply(routed, { type: 'review', resolution: { ending: 'defeat', outcome: 'failure', note: '' } }, confirm)
    expect(escaped.missions.at(-1)).toMatchObject({ status: 'failed' })
    expect(escaped.namedWarbands?.['bandit-3']?.defeatedAt).toBeUndefined()

    const surrendered = apply(ready, { type: 'review', resolution: { ending: 'enemySurrender', outcome: 'success',
      note: 'Hedra depôs as armas e aceitou seguir com a companhia.' } }, confirm)
    expect(surrendered.namedWarbands?.['bandit-3']).toMatchObject({ captured: true, defeatedAt: surrendered.minute })
    expect(activeMission(surrendered)).toMatchObject({ wanted: { name: 'Hedra the Whisper', alive: true }, objectiveDone: false })
    const secured = apply(surrendered, { type: 'begin', id: 'secureBandit' }, confirm, { type: 'begin', id: 'leave' }, confirm)
    const delivered = apply(travelTo(secured, 'hex-32-34'), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(delivered.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20, wanted: { alive: true } })

    const nonlethal = apply(ready, { type: 'review', resolution: { ending: 'alternative', outcome: 'success',
      note: 'Imobilizamos Hedra e saímos com ela antes da chegada dos outros.' } }, confirm)
    expect(nonlethal.inside).toBe(false)
    expect(activeMission(nonlethal)).toMatchObject({ wanted: { alive: true }, objectiveDone: true })
    const afterCapture = apply(nonlethal, { type: 'begin', id: 'enter', sourceWorld: true })
    expect(prompt(afterCapture)?.encounter?.roster).toEqual(roster?.slice(1))
    expect(afterCapture.pending?.tactical?.enemies).toEqual(board.enemies.slice(1))

    const fallen = apply(ready, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    expect(activeMission(fallen)).toMatchObject({ wanted: { alive: false }, lootDue: 1 })
    const collected = apply(fallen, { type: 'begin', id: 'secureBandit' }, confirm,
      { type: 'begin', id: 'dungeonContractSpoils' }, roll(4), confirm, { type: 'begin', id: 'leave' }, confirm)
    const paid = apply(travelTo(collected, home), { type: 'begin', id: 'success' }, roll(5), { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 25, trophies: 1, wanted: { alive: false } })
  })

  it('completes SM17 after exploring both branches of a cavern with no encounters', () => {
    const restored = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 12 },
      { type: 'rollPool', faces: [3, 3] }, confirm)
    expect(activeMission(restored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 13 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(restored, upgrade, confirm)
    const site = 'hex-35-36'
    expect(activeMission(accepted)).toMatchObject({ kind: 'cavernPurge', destination: site })
    const arrived = travelTo(accepted, site)
    expect(available(arrived)).toEqual(['cavernOccupants', 'failure', 'abandon'])
    const roll = (face: number): Command => ({ type: 'roll', face })
    const revealed = apply(arrived, { type: 'begin', id: 'cavernOccupants' })
    for (const [face, cavernFamily] of ['bandit', 'spider', 'skulkrin', 'troll', 'skraeth', 'wolf'].entries()) {
      expect(activeMission(apply(revealed, roll(face + 1), confirm))).toMatchObject({ cavernFamily })
    }
    const entrance = apply(revealed, roll(1), confirm, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 },
      roll(1), roll(4), { type: 'rollPool', faces: [1, 1, 2, 6] }, roll(3), roll(4), confirm)
    const first = apply(entrance, { type: 'begin', id: 'explore', target: 'passage-0', companySize: 1 },
      roll(1), roll(6), roll(3), roll(4), confirm)
    expect(activeMission(first)).toMatchObject({ objectiveDone: false, purgeRooms: [-1, 0] })
    const back: Command[] = [{ type: 'begin', id: 'leave', dungeonBacktrack: true }, { type: 'rollPool', faces: [2, 2] }, confirm]
    const second = apply(first, ...back, { type: 'begin', id: 'explore', target: 'passage-1', companySize: 1 },
      roll(1), roll(2), roll(3), roll(4), confirm)
    expect(activeMission(second)).toMatchObject({ objectiveDone: true, purgeRooms: [-1, 0, 1] })
    expect(available(second)).not.toContain('dungeonContractBattle')
    expect(locationFor(second, site)?.dungeon?.special).toMatchObject({ final: 1, dice: 0 })
    const left = apply(second, ...back, { type: 'begin', id: 'leave' }, confirm)
    const delivery = apply(travelTo(left, 'hex-32-34'), { type: 'begin', id: 'success' })
    expect(procedureDice(delivery, delivery.pending!)).toBe(0)
    expect(apply(delivery, { type: 'confirm', sessionXp: true }).missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('resumes the surviving wolves in SM17 and awards only the fangs as mission trophies', () => {
    const accepted = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 13 },
      { type: 'rollPool', faces: [3, 4] }, confirm)
    const site = 'hex-35-36'
    const enter: Command = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 }
    const roll = (face: number): Command => ({ type: 'roll', face })
    const room = apply(travelTo(accepted, site), { type: 'begin', id: 'cavernOccupants' }, roll(6), confirm, enter,
      roll(1), roll(1), { type: 'rollPool', faces: [1, 1, 2, 2] }, roll(1), roll(4), { type: 'rollPool', faces: [9, 9, 10, 10] })
    expect(dungeonRoll(room)).toMatchObject({ key: 'defenders', count: 2, sides: 10 })
    const revealed = apply(room, { type: 'rollPool', faces: [1, 8] })
    const roster = prompt(revealed)?.encounter?.roster
    expect(roster?.map(({ name, profile, count }) => [name[1], profile, count])).toEqual([
      ['Wolf Leader', 'wolf', 1], ['Wolf', 'wolf', 2], ['Dire Wolf', 'wolf-dire', 1],
    ])
    const unalerted = apply(revealed, { type: 'checkRoll', roll: { kind: 'sneak', actor: 'hazel', d20: 20, adjustment: 0, difficulty: 8 } },
      { type: 'review', resolution: { outcome: 'bypass', result: 20, note: '' } }, confirm)
    expect(activeMission(unalerted)).toMatchObject({ objectiveDone: false })
    expect(locationFor(unalerted, site)?.dungeon?.entranceRoom?.heldRoster).toEqual(roster)
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } })
    const wounded = { ...board, enemies: board.enemies.map((enemy, index) => index === 0 ? { ...enemy, hp: 0 } : enemy) }
    const ready = apply(revealed, { type: 'tactical', board: wounded })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(ready, victory)).toBeUndefined()
    const escaped = apply(ready, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, confirm)
    expect(activeMission(escaped)).toMatchObject({ objectiveDone: false, lootDue: 0 })
    const resumed = apply(escaped, enter)
    expect(dungeonRoll(resumed)).toBeUndefined()
    expect(resumed.pending?.tactical?.enemies).toEqual(wounded.enemies)
    const cleared = apply(resumed, { type: 'tactical', board: { ...wounded, enemies: wounded.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    expect(activeMission(cleared)).toMatchObject({ objectiveDone: true, lootDue: 4 })
    const loot = apply(cleared, { type: 'begin', id: 'dungeonContractSpoils' })
    const collected = apply(loot, { type: 'rollPool', faces: [3, 4, 2, 6] }, confirm)
    expect(activeMission(collected)).toMatchObject({ trophies: 2 })
    expect(collected.journal.at(-1)?.detail?.[1]).toBe('Wolf Fang · Wolf Fang · Wolf Blood · Wolf Hide')
    const left = apply(collected, { type: 'begin', id: 'leave' }, confirm)
    const paid = apply(travelTo(left, home), { type: 'begin', id: 'success' },
      { type: 'rollPool', faces: [2, 3] }, { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ kind: 'cavernPurge', status: 'succeeded', paidSilver: 25 })
  })

  it('stops travel on the SM18 hill, retains the wolf pack on retreat, and pays for its fangs in another settlement', () => {
    expect(wolfHillBySettlement.size).toBe(19)
    expect([...wolfHillBySettlement].every(([issuer, hill]) => icemarkDistance(icemarkLocationHex(issuer)!, icemarkLocationHex(hill)!) > 0)).toBe(true)
    const earlier = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 13 }, { type: 'rollPool', faces: [3, 5] }, confirm)
    expect(activeMission(earlier)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 14 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(earlier, upgrade, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'wolves', destination: hill })
    expect(terrainAt(accepted, hill)).toBe('hill')
    const beyond = 'hex-38-33'
    const route = [home, ...icemarkRoute(home, hill).slice(1), beyond]
    const path = apply(accepted, { type: 'begin', id: 'travel', target: beyond, navigator: 'hazel', route, speed: 80, pace: 'normal' },
      confirm, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, confirm)
    expect(path.current).toBe(hill)
    expect(locationFor(path, beyond)?.visited).toBe(false)
    expect(available(path)).toContain('wolfBattle')
    const open: Command = { type: 'begin', id: 'wolfBattle', companySize: 3, geographicRetreat: true }
    expect(decodeCommand(open)).toMatchObject(open)
    const partial = apply(path, open, { type: 'rollPool', faces: [9, 9, 10] })
    expect(procedureDice(partial, partial.pending!)).toBe(1)
    const fight = apply(partial, { type: 'roll', face: 8 })
    const roster = prompt(fight)?.encounter?.roster
    expect(roster?.map(group => group.name[1])).toEqual(['Wolf Leader', 'Wolf', 'Dire Wolf'])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } })
    const wounded = { ...board, enemies: board.enemies.map((enemy, index) => index ? enemy : { ...enemy, hp: 0 }) }
    const ready = apply(fight, { type: 'tactical', board: wounded })
    const escape = retreatDestinations(ready, 'wolfBattle')[0]!.id
    const retreat = apply(ready, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo: escape } }, confirm)
    expect(retreat.current).toBe(escape)
    expect(activeMission(retreat)).toMatchObject({ objectiveDone: false, hideout: { warband: { followers: [9, 9, 10, 8] } } })
    const resumed = apply(travelTo(retreat, hill), open)
    expect(procedureDice(resumed, resumed.pending!)).toBe(0)
    expect(resumed.pending?.tactical?.enemies).toEqual(wounded.enemies)
    const won = apply(resumed, { type: 'tactical', board: { ...wounded, enemies: wounded.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
    const collected = apply(won, { type: 'begin', id: 'wolfSpoils' }, { type: 'rollPool', faces: [1, 4, 6] }, confirm)
    expect(activeMission(collected)).toMatchObject({ trophies: 1, lootDue: undefined })
    expect(available(collected)).not.toContain('wolfSpoils')
    const paid = apply(travelTo(collected, 'hex-32-34'), { type: 'begin', id: 'success' }, { type: 'roll', face: 5 }, { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ kind: 'wolves', status: 'succeeded', paidSilver: 25 })
  })

  it('uses T34 and T40 for SM19, retains the final dragon on retreat, and requires the bypassed spiders to be slain', () => {
    const earlier = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 14 },
      { type: 'rollPool', faces: [3, 7] }, confirm)
    expect(activeMission(earlier)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 15 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(earlier, upgrade, confirm)
    const site = 'hex-40-35'
    expect(activeMission(accepted)).toMatchObject({ kind: 'templePurge', destination: site })
    const arrived = travelTo(accepted, site)
    const roll = (face: number): Command => ({ type: 'roll', face })
    const explore = (target: string): Command => ({ type: 'begin', id: 'explore', target, companySize: 1 })
    const temple = apply(arrived, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 1 }, roll(10), roll(5))
    expect(temple.pending?.survey).toMatchObject({ overview: 10, overviewTable: 'T34', face: 5 })
    expect(dungeonRoll(temple)).toEqual({ key: 'size', count: 6, sides: 6 })
    const spiders = apply(temple, { type: 'rollPool', faces: [1, 1, 1, 1, 2, 6] }, roll(2), roll(1), roll(1))
    expect(prompt(spiders)?.encounter?.roster).toMatchObject([{ profile: 'spider-giant', count: 1 }])
    const altar: Command = { type: 'consecrateWeapons', weapons: [{ hero: 'hazel', weapon: 'shortbow-1' }] }
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const bypass = apply(spiders, { type: 'checkRoll', roll: { kind: 'sneak', actor: 'hazel', d20: 20, adjustment: 0, difficulty: 8 } },
      { type: 'review', resolution: { outcome: 'bypass', result: 20, note: '' } }, confirm)
    expect(advance(bypass, altar)).toBeUndefined()
    expect(dungeonPassages(bypass).map(passage => passage.kind)).toEqual(['open', 'locked'])
    const final = apply(bypass, explore('passage-0'), roll(2), roll(2))
    expect(dungeonRoll(final)).toBeUndefined()
    expect(prompt(final)?.encounter?.roster).toMatchObject([{ profile: 'dragon-hatchling', name: ['Dragão vermelho', 'Red Dragon'], count: 1 }])
    expect(advance(final, confirm)).toBeUndefined()
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      'dragon-hatchling', 'Dragão vermelho', 1)
    const hurt = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 9 })) }
    const withdrawn = apply(final, { type: 'tactical', board: hurt },
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, confirm)
    const resumed = apply(withdrawn, explore('passage-0'))
    expect(dungeonRoll(resumed)).toBeUndefined()
    expect(resumed.pending?.tactical?.enemies).toEqual(hurt.enemies)
    const kill = (encounter: typeof board): Command => ({ type: 'tactical', board: { ...encounter, enemies: encounter.enemies.map(enemy => ({ ...enemy, hp: 0 })) } })
    const slain = apply(resumed, kill(hurt), victory, confirm)
    expect(activeMission(slain)).toMatchObject({ defeated: true, objectiveDone: false, lootDue: 0 })
    const back = apply(slain, { type: 'begin', id: 'leave', dungeonBacktrack: true })
    expect(prompt(back)?.encounter?.roster).toEqual(prompt(spiders)?.encounter?.roster)
    const spider = prompt(back)!.encounter!.roster![0]!
    const spiderBoard = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      spider.profile, spider.name[0], spider.count)
    const cleared = apply(back, kill(spiderBoard), victory, confirm)
    expect(activeMission(cleared)).toMatchObject({ defeated: true, objectiveDone: true, lootDue: 1 })
    expect(decodeCommand(altar)).toEqual(altar)
    const consecrated = apply(cleared, altar)
    expect(consecrated.consecrations).toEqual({ hazel: ['shortbow-1'] })
    expect(consecrated.minute).toBe(cleared.minute)
    expect(advance(consecrated, altar)).toBeUndefined()
    const left = apply(consecrated, { type: 'begin', id: 'dungeonContractSpoils' }, roll(5), confirm, { type: 'begin', id: 'leave' }, confirm)
    const delivery = apply(travelTo(left, 'hex-32-34'), { type: 'begin', id: 'success' })
    expect(procedureDice(delivery, delivery.pending!)).toBe(0)
    expect(apply(delivery, { type: 'confirm', sessionXp: true }).missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20 })
  })

  it('uses the SM16 occupants for its leader band and pays only the base reward at an allied settlement', () => {
    const restored = apply(base(), { type: 'link', hero: 'mara' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 11 }, { type: 'rollPool', faces: [3, 1] }, confirm)
    expect(activeMission(restored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 12 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(restored, upgrade, confirm)
    const site = 'hex-33-35'
    expect(activeMission(accepted)).toMatchObject({ kind: 'palacePurge', destination: site })
    const arrived = travelTo(accepted, site)
    expect(available(arrived)).toEqual(['palaceOccupants', 'failure', 'abandon'])
    const roll = (face: number): Command => ({ type: 'roll', face })
    const reveal = apply(arrived, { type: 'begin', id: 'palaceOccupants' })
    for (const [face, palaceFamily] of ['skraeth', 'bandit', 'bandit', 'skulkrin', 'skulkrin', 'troll'].entries()) {
      expect(activeMission(apply(reveal, roll(face + 1), confirm))).toMatchObject({ palaceFamily })
    }
    const gang = apply(reveal, roll(6), confirm)
    const enter: Command = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 2 }
    const early = apply(gang, enter, roll(1), roll(5), { type: 'rollPool', faces: [6, 6, 6, 6] },
      roll(1), roll(5), { type: 'rollPool', faces: [6, 7, 8, 3, 9] }, confirm)
    const final = apply(gang, enter, roll(1), roll(5), { type: 'rollPool', faces: [1, 1, 1, 1] }, confirm)
    const opening: Command = { type: 'begin', id: 'dungeonContractBattle', companySize: 2, dungeonBacktrack: true }
    expect(locationFor(early, site)?.dungeon?.special).toMatchObject({ final: -1, dice: 0 })
    expect(prompt(apply(early, opening))?.encounter?.roster?.map(group => group.name[1])).toEqual(['Ice Troll Chieftain', 'Ice Troll Warrior'])
    const fight = apply(final, opening, roll(10), roll(10))
    const roster = prompt(fight)?.encounter?.roster
    expect(roster).toMatchObject([{ profile: 'troll', count: 1 }, { name: ['Drorgh Bonecrusher', 'Drorgh Bonecrusher'], count: 1, namedId: 'troll-10' }])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0,
      { namedId: group.namedId }), { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const ready = apply(fight, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(ready, victory)).toBeUndefined()
    const won = apply(ready, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } }, victory, confirm)
    expect(activeMission(won)).toMatchObject({ defeated: true, objectiveDone: true, lootDue: 1 })
    const collected = apply(won, { type: 'begin', id: 'dungeonContractSpoils' }, roll(5), confirm, { type: 'begin', id: 'leave' }, confirm)
    expect(activeMission(collected)).toMatchObject({ trophies: 1 })
    const delivery = apply(travelTo(collected, 'hex-32-34'), { type: 'begin', id: 'success' })
    expect(procedureDice(delivery, delivery.pending!)).toBe(0)
    const paid = apply(delivery, { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ kind: 'palacePurge', status: 'succeeded', paidSilver: 20 })
  })

  it('uses the SM10 gang as the ruins population and returns the relic and its trophies only to the issuer', () => {
    const restored = apply(base(), { type: 'link', hero: 'mara' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 7 }, { type: 'rollPool', faces: [1, 9] }, confirm)
    expect(activeMission(restored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 8 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(restored, upgrade, confirm)
    const site = missionTargets(accepted, activeMission(accepted))[0]!
    const arrived = travelTo(accepted, site)
    expect(available(arrived)).toEqual(['relicAssailants', 'failure', 'abandon'])
    const roll = (face: number): Command => ({ type: 'roll', face })
    const reveal = apply(arrived, { type: 'begin', id: 'relicAssailants' })
    for (const [face, relicFamily] of [[1, 'bandit'], [3, 'skulkrin'], [6, 'skraeth']] as const) {
      expect(activeMission(apply(reveal, roll(face), confirm))).toMatchObject({ kind: 'ruinRelic', relicFamily })
    }
    const gang = apply(reveal, roll(6), confirm)
    const chamber = apply(gang, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 2 },
      roll(8), roll(5), { type: 'rollPool', faces: [6, 6, 6, 6, 6, 6] }, roll(2), roll(1),
      { type: 'rollPool', faces: [9, 3] }, confirm)
    expect(locationFor(chamber, site)?.dungeon?.special).toMatchObject({ final: -1, dice: 0, ruin: { overview: 8 } })
    const fight = apply(chamber, { type: 'begin', id: 'dungeonContractBattle', companySize: 2, dungeonBacktrack: true })
    const roster = prompt(fight)?.encounter?.roster
    expect(roster?.map(group => group.name[1])).toEqual(['Skraeth’khar Chief', 'Skraeth’khar Fighter'])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const ready = apply(fight, { type: 'tactical', board })
    expect(advance(ready, { type: 'review', resolution: { ending: 'alternative', outcome: 'success', note: '' } })).toBeUndefined()
    const creative = apply(ready, { type: 'review', resolution: { ending: 'alternative', outcome: 'success',
      note: 'Negociamos a devolução e saímos com a relíquia.' } }, confirm)
    expect(creative.inside).toBe(false)
    expect(activeMission(creative)).toMatchObject({ objectiveDone: true, hideout: { tactical: { enemies: board.enemies } } })
    expect(available(travelTo(creative, 'hex-32-34'))).not.toContain('success')
    const deliveredWithGangAlive = apply(travelTo(creative, home), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    const revisited = apply(travelTo(deliveredWithGangAlive, site), { type: 'begin', id: 'enter', sourceWorld: true })
    expect(dungeonRoll(revisited)).toBeUndefined()
    expect(revisited.pending?.tactical?.enemies).toEqual(board.enemies)
    expect(prompt(revisited)?.encounter?.roster).toEqual(roster)
    const won = apply(ready, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
    expect(activeMission(won)).toMatchObject({ defeated: true, objectiveDone: false, lootDue: 2 })
    const collected = apply(won, { type: 'begin', id: 'recoverRelic' }, confirm,
      { type: 'begin', id: 'dungeonContractSpoils' }, { type: 'rollPool', faces: [4, 8] }, confirm)
    expect(activeMission(collected)).toMatchObject({ objectiveDone: true, trophies: 1 })
    expect(collected.journal.at(-1)?.detail?.[1]).toBe('1 × Skraeth’khar Fang · Dried Mucus')
    const left = apply(collected, { type: 'begin', id: 'leave' }, confirm)
    expect(missionTargets(left, activeMission(left))).toEqual([home])
    const paid = apply(travelTo(left, home), { type: 'begin', id: 'success' }, roll(5), { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ kind: 'ruinRelic', status: 'succeeded', paidSilver: 25 })
  })

  it('finds the Ice Widow on a natural early 10 and pays the rescue bonus only for a survivor', () => {
    const restored = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 6 }, { type: 'rollPool', faces: [1, 8] }, confirm)
    expect(activeMission(restored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 7 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(restored, upgrade, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'iceWidow', destination: 'hex-35-36' })
    const cave = travelTo(accepted, 'hex-35-36')
    const roll = (face: number): Command => ({ type: 'roll', face })
    const chamber = apply(cave, { type: 'begin', id: 'enter', sourceWorld: true, companySize: 3 },
      roll(4), roll(4), { type: 'rollPool', faces: [6, 6, 6, 6] }, roll(1), roll(1),
      { type: 'rollPool', faces: [1, 9, 10] }, confirm)
    expect(locationFor(chamber, cave.current)?.dungeon?.special).toMatchObject({ final: -1, dice: 0 })
    const fight = apply(chamber, { type: 'begin', id: 'dungeonContractBattle', companySize: 3, dungeonBacktrack: true })
    const roster = prompt(fight)?.encounter?.roster
    expect(roster?.map(group => group.name[1])).toEqual(['Ice Widow Queen', 'Frostfang Spider', 'Acidspit Widow'])
    expect(infestationRoster('spider', 2, { followers: [10] }).remaining).toBe(1)
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } })
    const ready = apply(fight, { type: 'tactical', board })
    expect(advance(ready, { type: 'review', resolution: { ending: 'enemySurrender', outcome: 'success', note: 'Surrender' } })).toBeUndefined()
    const won = apply(ready, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }, confirm)
    expect(activeMission(won)).toMatchObject({ defeated: true, lootDue: 3, queenCarapace: true, objectiveDone: false })
    const looted = apply(won, { type: 'begin', id: 'dungeonContractSpoils' }, { type: 'rollPool', faces: [3, 5, 6] }, confirm)
    expect(looted.journal.at(-1)).toMatchObject({ faces: [3, 5, 6],
      detail: ['Olho de Aranha · Seda de Aranha · Bolsa de Veneno Gélido · Carapaça da Rainha Aranha',
        'Spider Eye · Spider Silk · Frost Venom Sac · Queen Spider Carapace'] })

    const aid = apply(looted, { type: 'begin', id: 'recoverChild' })
    expect(advance(aid, confirm)).toBeUndefined()
    const attempt: Command = { type: 'childMedicine', roll: { kind: 'childMedicine', actor: 'hazel', difficulty: 12, d20: 1, adjustment: 0 }, key: 'aid-hazel' }
    expect(decodeCommand(attempt)).toMatchObject(attempt)
    const failedRoll = apply(aid, attempt)
    expect(advance(failedRoll, attempt)).toBeUndefined()
    expect(advance(failedRoll, { type: 'cancel' })).toBeUndefined()
    const save = apply(failedRoll, { type: 'luckRoll', key: 'save-child', face: 20 })
    expect(advance(save, confirm)).toBeUndefined()
    const revived = apply(save, { type: 'luckApply', key: 'save-child' }, confirm)
    expect(revived.journal.at(-1)).toMatchObject({ effectKey: 'aid-hazel', actor: 'hazel', check: { d20: 20 } })
    const failed = apply(failedRoll, confirm)
    expect(failed.journal.at(-1)).toMatchObject({ effectKey: 'aid-hazel', check: { d20: 1 } })
    const untreated = apply(aid, { type: 'childWithoutAid' }, confirm)
    const deliver = (snapshot: SoloState) => apply(travelTo(apply(snapshot, { type: 'begin', id: 'leave' }, confirm), 'hex-32-34'),
      { type: 'begin', id: 'success' })
    expect(apply(deliver(revived), roll(5), { type: 'confirm', sessionXp: true }).missions.at(-1))
      .toMatchObject({ child: 'saved', status: 'succeeded', paidSilver: 25 })
    for (const snapshot of [failed, untreated]) {
      expect(apply(deliver(snapshot), { type: 'confirm', sessionXp: true }).missions.at(-1))
        .toMatchObject({ child: 'dead', status: 'succeeded', paidSilver: 20 })
    }
  })

  it.each([
    { face: 3, kind: 'banditStronghold', leader: 'Bandit Chief', trophyFace: 4 },
    { face: 5, kind: 'prisonerRescue', leader: 'Skulkrin Patriarch', trophyFace: 3 },
  ])('clears the $kind chamber and pays for a trophy at another allied settlement', ({ face, kind, leader, trophyFace }) => {
    const restored = draw([1, face])
    expect(activeMission(restored)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 6 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(restored, { type: 'link', hero: 'mara' }, upgrade, confirm)
    expect(accepted.guardhouseDraws?.[home]).toBeUndefined()
    const mission = activeMission(accepted)
    if (mission?.kind !== kind || !('destination' in mission)) throw new Error('Expected restored dungeon mission')
    const site = mission.destination
    const arrived = travelTo(accepted, site)
    const roll = (face: number): Command => ({ type: 'roll', face })
    const enter: Command = { type: 'begin', id: 'enter', sourceWorld: true, companySize: 2 }
    let chamber = apply(arrived, enter)
    if (kind === 'banditStronghold') {
      chamber = apply(chamber, roll(1), roll(5), { type: 'rollPool', faces: [6, 6, 6, 6] }, roll(1), roll(1),
        { type: 'rollPool', faces: [9, 1] })
      expect(dungeonRoll(chamber)).toBeUndefined()
      expect(prompt(chamber)?.encounter).toBeUndefined()
      chamber = apply(chamber, confirm)
      expect(locationFor(chamber, site)?.dungeon?.special).toMatchObject({ final: -1, dice: 0 })
    } else {
      chamber = apply(chamber, roll(8), roll(4), { type: 'rollPool', faces: [1, 1, 1, 1, 6] }, roll(3), roll(4), confirm,
        { type: 'begin', id: 'explore', target: 'passage-0', companySize: 2 }, roll(2), roll(1))
      expect(dungeonRoll(chamber)).toBeUndefined()
      expect(chamber.pending?.survey?.danger).toBeUndefined()
      chamber = apply(chamber, confirm)
      expect(locationFor(chamber, site)?.dungeon?.special).toMatchObject({ final: 0, dice: 0 })
    }
    expect(available(chamber)).toEqual(['dungeonContractBattle', 'leave'])
    const begin: Command = { type: 'begin', id: 'dungeonContractBattle', companySize: 2, dungeonBacktrack: true }
    let battle = apply(chamber, begin)
    if (kind === 'prisonerRescue') battle = apply(battle, roll(1))
    const roster = prompt(battle)?.encounter?.roster
    expect(roster?.[0]?.name[1]).toBe(leader)
    expect(roster?.reduce((total, group) => total + group.count, 0)).toBe(2)
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    battle = apply(battle, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(battle, victory)).toBeUndefined()
    if (kind === 'banditStronghold') {
      const wounded = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: enemy.maxHp - 1 })) }
      const withdrawn = apply(battle, { type: 'tactical', board: wounded },
        { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '' } }, confirm)
      expect(withdrawn.inside).toBe(false)
      battle = apply(withdrawn, enter, confirm, begin)
      expect(battle.pending?.tactical?.enemies).toEqual(wounded.enemies)
    }
    let secure = apply(battle, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      victory, confirm, { type: 'begin', id: 'dungeonContractSpoils' }, { type: 'rollPool', faces: [trophyFace, trophyFace + 1] }, confirm)
    expect(activeMission(secure)).toMatchObject({ trophies: 1, defeated: true, objectiveDone: kind === 'banditStronghold' })
    if (kind === 'prisonerRescue') {
      secure = apply(secure, { type: 'begin', id: 'releasePrisoners' }, confirm,
        { type: 'begin', id: 'leave', dungeonBacktrack: true }, { type: 'rollPool', faces: [2, 2] }, confirm)
      expect(activeMission(secure)?.objectiveDone).toBe(true)
    }
    const leaving = apply(secure, { type: 'begin', id: 'leave' }, confirm)
    const alternate = 'hex-32-34'
    const paid = apply(travelTo(leaving, alternate), { type: 'begin', id: 'success' }, roll(5), { type: 'confirm', sessionXp: true })
    expect(paid.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 25, rewardPlace: ['Torormarg', 'Torormarg'] })
    expect(advance(paid, { type: 'begin', id: 'success' })).toBeUndefined()
  })

  it('replays a stored SM2, rejects directions and records only a confirmed overnight camp at the assigned hex', () => {
    const origin = 'hex-32-27'
    const target = 'hex-38-30'
    expect(expeditionDestination(origin, 4)).toEqual({ blocked: 'settlement' })
    expect(expeditionDestination(origin, 2)).toEqual({ blocked: 'settlement' })
    expect(expeditionDestination('hex-64-43', 2)).toEqual({ blocked: 'edge' })
    expect(expeditionDestination(origin, 3)).toEqual({ site: target })
    const commands: Command[] = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, escortContract: true }, { type: 'rollPool', faces: [10, 4] }, confirm,
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 2 }, confirm,
      { type: 'roll', face: 4 }, { type: 'roll', face: 2 }]
    const pending = replay(commands, true)
    expect(pending.pending).toMatchObject({ id: 'expeditionOffer', expeditionRolls: [4, 2] })
    expect(advance(pending, confirm)).toBeUndefined()
    expect(advance(pending, { type: 'cancel' })).toBeUndefined()
    const accepted = apply(pending, { type: 'roll', face: 3 }, confirm)
    expect(accepted.journal.at(-1)?.expeditionRolls).toEqual([4, 2, 3])
    expect(activeMission(accepted)).toMatchObject({ kind: 'expedition', destination: target, direction: 3, objectiveDone: false })
    const at = travelTo(accepted, target)
    const camp = (state: SoloState) => apply(state, { type: 'begin', id: 'rest', managedJourney: true },
      { type: 'journeyReview', review: { key: 'camp-sm2', effects: [{ hero: 'hazel', result: 'fatigue', food: 'ration', fatigue: 0 }] } }, confirm)
    expect(activeMission(camp(at))?.objectiveDone).toBe(false)
    expect(activeMission(camp({ ...accepted, minute: 1080 }))?.objectiveDone).toBe(false)
    const evening = apply(at, { type: 'begin', id: 'waitCamp' }, confirm)
    expect(evening.minute).toBe(1080)
    expect(evening.journey).toBe(at.journey)
    expect(advance(evening, { type: 'begin', id: 'waitCamp' })).toBeUndefined()
    const overnight = camp(evening)
    expect(activeMission(overnight)).toMatchObject({ objectiveDone: true, campedAt: 1440 })
    expect(available(overnight)).not.toContain('success')
    const returned = travelTo(overnight, origin)
    const finished = apply(returned, { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(finished.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    expect(advance(finished, { type: 'begin', id: 'success' })).toBeUndefined()
  })

  it('restores a stored SM3 and keeps the stolen item at the mapped hut until the company collects it', () => {
    const old = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 2 } as const
    const upgrade = { ...old, guardhouseVersion: 3 } as const
    const saved = apply(base(), old, { type: 'rollPool', faces: [10, 5] }, confirm)
    expect(saved.guardhouseDraws?.[home]).toBe(3)
    expect(activeMission(saved)).toBeUndefined()
    const offered = apply(saved, upgrade, confirm)
    expect(offered.pending?.id).toBe('recoveryOffer')
    const accepted = apply(offered, { type: 'roll', face: 1 }, confirm)
    const hut = 'hex-38-37'
    expect(activeMission(accepted)).toMatchObject({ kind: 'recovery', issuer: home, destination: hut, foe: 1 })
    expect(locationFor(accepted, hut)?.name[0]).toBe('Cabana · 38:37')
    const arrived = travelTo(accepted, hut)
    const started = apply(arrived, { type: 'begin', id: 'recoveryBattle', geographicRetreat: true, companySize: 1 })
    expect(prompt(started)?.encounter?.roster).toEqual([{ profile: 'bandit', count: 1, name: ['Bandido', 'Bandit'] }])
    const live = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'bandit', 'Bandido', 1)
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const confronted = apply(started, { type: 'tactical', board: live })
    expect(advance(confronted, victory)).toBeUndefined()
    const retreatTo = retreatDestinations(confronted, 'recoveryBattle')[0]!.id
    const escaped = apply(confronted, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    const reentered = apply(travelTo(escaped, hut), { type: 'begin', id: 'recoveryBattle', geographicRetreat: true, companySize: 1 })
    expect(reentered.pending?.tactical?.enemies).toEqual(live.enemies)
    const slain = { ...live, enemies: live.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const aftermath = apply(reentered, { type: 'tactical', board: slain }, victory, confirm)
    expect(activeMission(aftermath)).toMatchObject({ guardCount: 1, objectiveFound: true, objectiveDone: false })
    const aloneAtIssuer = travelTo(aftermath, home)
    expect(advance(aloneAtIssuer, { type: 'begin', id: 'success' })).toBeUndefined()
    const retrieved = apply(travelTo(aloneAtIssuer, hut), { type: 'begin', id: 'recoveryLoot' }, confirm)
    expect(activeMission(retrieved)?.objectiveDone).toBe(true)
    expect(advance(retrieved, { type: 'begin', id: 'recoveryLoot' })).toBeUndefined()
    const rewarded = apply(travelTo(retrieved, home), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(rewarded.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    expect(advance(rewarded, { type: 'begin', id: 'success' })).toBeUndefined()
  })

  it('replays a stored SM5 and stops on its mountain even when travelling through it', () => {
    const old = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 3 } as const
    const upgrade = { ...old, guardhouseVersion: 4 } as const
    const saved = apply(base(), old, { type: 'rollPool', faces: [10, 9] }, confirm)
    expect(saved.guardhouseDraws?.[home]).toBe(5)
    expect(activeMission(saved)).toBeUndefined()
    const mountain = 'hex-34-32'
    const accepted = apply(saved, upgrade, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'purge', issuer: home, destination: mountain, objectiveDone: false })
    const beyond = 'hex-34-31'
    const route = [...icemarkRoute(home, mountain), beyond]
    const enRoute = apply(accepted, { type: 'begin', id: 'travel', target: beyond, navigator: 'hazel', route, pace: 'normal', speed: 300 }, confirm)
    expect(enRoute.current).toBe(mountain)
    expect(terrainAt(enRoute)).toBe('mountain')
    expect(available(enRoute)[0]).toBe('checkTravel')
    expect(available(enRoute)).not.toContain('purgeBattle')
    const arrival = apply(enRoute, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, confirm)
    expect(available(arrival)).toEqual(['purgeBattle', 'failure', 'abandon'])
    const battle = apply(arrival, { type: 'begin', id: 'purgeBattle', companySize: 1, geographicRetreat: true })
    expect(prompt(battle)?.encounter).toBeUndefined()
    const known = apply(battle, { type: 'roll', face: 3 })
    expect(prompt(known)?.encounter?.roster).toEqual([{ profile: 'giant', name: ['Gigante de Pedra da Montanha', 'Mountain Stone Giant'], count: 1, armor: 3 }])
    expect(prompt(apply(battle, { type: 'roll', face: 1 }))?.encounter?.roster).toMatchObject([{ profile: 'dragon-hatchling', count: 1 }])
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'giant', 'Gigante de Pedra da Montanha', 1, 0, { armor: 3 })
    const engaged = apply(known, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    expect(advance(engaged, victory)).toBeUndefined()
    const slain = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const result = apply(engaged, { type: 'tactical', board: slain }, victory, confirm)
    expect(activeMission(result)?.objectiveDone).toBe(true)
    expect(available(result)).not.toContain('success')
    const delivered = apply(travelTo(result, home), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(delivered.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    expect(advance(delivered, { type: 'begin', id: 'success' })).toBeUndefined()
  })

  it('replaces duplicate Ancient Ice Maws and conserves the group after a withdrawal', () => {
    const accepted = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 4 }, { type: 'rollPool', faces: [1, 10] }, confirm)
    const reached = travelTo(accepted, 'hex-34-32')
    const opening = { type: 'begin', id: 'purgeBattle', companySize: 3, geographicRetreat: true } as const
    const drawn = apply(reached, opening, { type: 'roll', face: 5 }, { type: 'rollPool', faces: [10, 2, 10] })
    expect(prompt(drawn)?.encounter).toBeUndefined()
    expect(procedureDice(drawn, drawn.pending!)).toBe(1)
    const full = apply(drawn, { type: 'roll', face: 6 })
    expect(prompt(full)?.encounter?.roster).toMatchObject([{ count: 2, name: ['Fauce de Gelo', 'Ice Maw'] }, { count: 1, name: ['Fauce de Gelo Ancestral', 'Ancient Ice Maw'] }])
    const startBoard = { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } }
    const board = addProfileEnemies(addProfileEnemies(startBoard, 'purple-worm', 'Fauce de Gelo', 2), 'purple-worm', 'Fauce de Gelo Ancestral', 1)
    const hit = { ...board, enemies: board.enemies.map((enemy, index) => index ? enemy : { ...enemy, hp: enemy.hp - 5 }) }
    const combat = apply(full, { type: 'tactical', board }, { type: 'tactical', board: hit })
    const retreatTo = retreatDestinations(combat, 'purgeBattle')[0]!.id
    const escaped = apply(combat, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    const resumed = apply(travelTo(escaped, 'hex-34-32'), opening)
    expect(resumed.pending).toMatchObject({ face: 5, mawRolls: [10, 2, 10, 6], tactical: { enemies: hit.enemies } })
    expect(procedureDice(resumed, resumed.pending!)).toBe(0)
  })

  it('restores a stored SM6 and rejects a direction beside a fortress identified on the map', () => {
    const old = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 4 } as const
    const upgrade = { ...old, guardhouseVersion: 5 } as const
    const legacy = apply(base(), old, { type: 'rollPool', faces: [1, 1] }, confirm)
    expect(legacy.guardhouseDraws?.[home]).toBe(6)
    expect(activeMission(legacy)).toBeUndefined()
    const offered = apply(legacy, upgrade, confirm, { type: 'roll', face: 2 })
    expect(offered.pending).toMatchObject({ id: 'infestationOffer', expeditionRolls: [2] })
    expect(advance(offered, confirm)).toBeUndefined()
    expect(expeditionDestination('hex-64-43', 2, 10)).toEqual({ blocked: 'edge' })
    const issuers = knownIcemarkPlaces.filter(place => place.realm === 'dwarven' && place.kind === 'settlement')
    expect(issuers).toHaveLength(19)
    expect(issuers.every(place => [1, 2, 3, 4, 5, 6].some(face => 'site' in expeditionDestination(place.id, face, 10)))).toBe(true)
    const accepted = apply(offered, { type: 'roll', face: 4 }, confirm)
    const region = 'hex-35-43'
    expect(activeMission(accepted)).toMatchObject({ kind: 'infestation', issuer: home, destination: region, objectiveDone: false })
    expect(icemarkRoute(home, region)).toHaveLength(11)
    const arrived = travelTo(accepted, region)
    expect(available(arrived)).toEqual(['infestationBattle', 'failure', 'abandon'])
    const battle = apply(arrived, { type: 'begin', id: 'infestationBattle', companySize: 1, geographicRetreat: true }, { type: 'roll', face: 4 })
    expect(prompt(battle)?.encounter?.roster).toEqual([{ profile: 'commander', name: ['Chefe Bandido', 'Bandit Chief'], count: 1 }])
    const roster = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'commander', 'Chefe Bandido', 1)
    const ready = apply(battle, { type: 'tactical', board: roster })
    expect(advance(ready, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })).toBeUndefined()
    expect(advance(ready, { type: 'review', resolution: { ending: 'enemySurrender', outcome: 'success', note: '' } })).toBeUndefined()
    const surrendered = apply(ready, { type: 'review', resolution: { ending: 'partySurrender', outcome: 'failure', note: '' } }, confirm)
    expect(surrendered.missions[0]).toMatchObject({ status: 'failed', objectiveDone: false })
    const freed = apply(ready, { type: 'review', resolution: { ending: 'enemySurrender', outcome: 'success', note: 'O chefe aceitou baixar a arma.' } }, confirm)
    expect(activeMission(freed)?.objectiveDone).toBe(true)
    expect(available(freed)).not.toContain('success')
    const delivered = apply(travelTo(freed, home), { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
    expect(delivered.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
    expect(advance(delivered, { type: 'begin', id: 'success' })).toBeUndefined()
  })

  it('reserves the leader slot, excludes defeated named opponents and persists living followers after retreat', () => {
    const accepted = apply(base(), { type: 'link', hero: 'mara' }, { type: 'link', hero: 'lyria' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 5 }, { type: 'rollPool', faces: [1, 2] }, confirm,
      { type: 'roll', face: 4 }, confirm)
    const region = 'hex-35-43'
    const reached = travelTo(accepted, region)
    const arrived = { ...reached, namedWarbands: { 'bandit-1': { at: 360, site: home, sightings: 1, defeatedAt: 370 } } }
    const opening = { type: 'begin', id: 'infestationBattle', companySize: 3, geographicRetreat: true } as const
    const partial = apply(arrived, opening, { type: 'roll', face: 4 }, { type: 'rollPool', faces: [9, 10] })
    expect(procedureDice(partial, partial.pending!)).toBe(1)
    const named = apply(partial, { type: 'roll', face: 3 }, { type: 'roll', face: 1 })
    expect(named.pending?.warband).toMatchObject({ followers: [9, 10, 3], names: [1] })
    expect(prompt(named)?.encounter).toBeUndefined()
    const ready = apply(named, { type: 'roll', face: 3 })
    const roster = prompt(ready)?.encounter?.roster
    expect(roster).toMatchObject([{ profile: 'commander', count: 1 }, { profile: 'archer', count: 1 }, { profile: 'thug', namedId: 'bandit-3', count: 1 }])
    const board = roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count, 0, { armor: group.armor, namedId: group.namedId }),
      { ...newEncounter(1), heroIds: [1, 2, 3], time: { round: 1, scene: 0, shift: 0 } })
    const fought = apply(ready, { type: 'tactical', board })
    const slain = { ...board, enemies: board.enemies.map(enemy => enemy.namedId === 'bandit-3' ? { ...enemy, hp: 0 } : enemy) }
    const foughtOn = apply(fought, { type: 'tactical', board: slain })
    expect(infestationVictory(foughtOn)).toBe(false)
    const retreatTo = retreatDestinations(foughtOn, 'infestationBattle')[0]!.id
    const withdrawn = apply(foughtOn, { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, confirm)
    expect(withdrawn.namedWarbands?.['bandit-3']?.defeatedAt).toBe(withdrawn.minute)
    const resumed = apply(travelTo(withdrawn, region), opening)
    expect(resumed.pending).toMatchObject({ warband: { followers: [9, 10, 3], names: [1, 3], namedId: 'bandit-3' }, tactical: { enemies: slain.enemies } })
    expect(procedureDice(resumed, resumed.pending!)).toBe(0)
  })

  it('uses the five mandatory leaders and adds a wolf for each Ulrok beastmaster', () => {
    const leaders = [1, 2, 3, 4, 5, 6].map(face => infestationRoster(infestationFamily(face)!, 1, { followers: [] }).roster[0]?.name[1])
    expect(leaders).toEqual(['Skulkrin Patriarch', 'Skulkrin Patriarch', 'Skraeth’khar Chief', 'Bandit Chief', 'Ulrok Chieftain', 'Ice Troll Chieftain'])
    expect(infestationRoster('ulrok', 3, { followers: [6, 6] }).roster).toMatchObject([
      { profile: 'commander', count: 1 }, { profile: 'bandit', count: 2 }, { profile: 'wolf', count: 2 },
    ])
    const defeated = Object.fromEntries([1, 2, 3, 4, 5, 6].map(face => ['bandit-' + face, { at: 1, site: home, sightings: 1, defeatedAt: 2 }]))
    expect(infestationRoster('bandit', 2, { followers: [10] }, defeated)).toMatchObject({ remaining: 1, needsName: false })
  })

  it('accepts a routed band and the escape of a wolf without marking the wolf dead', () => {
    const accepted = apply(base(), { type: 'link', hero: 'mara' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 5 }, { type: 'rollPool', faces: [1, 2] }, confirm,
      { type: 'roll', face: 4 }, confirm)
    const battle = apply(travelTo(accepted, 'hex-35-43'), { type: 'begin', id: 'infestationBattle', companySize: 2, geographicRetreat: true },
      { type: 'roll', face: 5 }, { type: 'roll', face: 6 })
    const board = prompt(battle)!.encounter!.roster!.reduce((board, group) => addProfileEnemies(board, group.profile, group.name[0], group.count),
      { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 } })
    const ready = apply(battle, { type: 'tactical', board })
    const victory: Command = { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } }
    const routed = apply(ready, { type: 'tactical', board, opposition: { routed: true, passes: 0, checked: [], log: [] } }, victory, confirm)
    expect(activeMission(routed)?.objectiveDone).toBe(true)
    const defeated = { ...board, enemies: board.enemies.filter(enemy => enemy.profileId !== 'wolf').map(enemy => ({ ...enemy, hp: 0 })) }
    const cleared = apply(ready, { type: 'tactical', board: defeated }, victory, confirm)
    expect(activeMission(cleared)?.objectiveDone).toBe(true)
  })

  it('limits SM20 to one hex per Shift and assesses the herd once at midnight before delivery', () => {
    const earlier = apply(base(), { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 15 },
      { type: 'rollPool', faces: [3, 9] }, confirm)
    expect(activeMission(earlier)).toBeUndefined()
    const upgrade: Command = { type: 'begin', id: 'guardhouse', sourceWorld: true, guardhouseVersion: 16 }
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(earlier, upgrade, confirm)
    const destination = 'hex-32-34'
    expect(activeMission(accepted)).toMatchObject({ kind: 'livestock', destination, herdLosses: 0, herdNextCheck: 1440 })
    const route = icemarkRoute(home, destination)
    const march: Command[] = [{ type: 'begin', id: 'travel', target: destination, navigator: 'hazel', route, speed: 80, pace: 'normal' },
      confirm, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, confirm]
    const first = apply(accepted, ...march)
    expect(first).toMatchObject({ current: route[1], travel: { distance: 1.5 }, minute: 720 })
    expect(available(first)).not.toContain('herdCare')
    const arrived = apply(first, ...march, ...march)
    expect(arrived).toMatchObject({ current: destination, minute: 1440 })
    expect(available(arrived)).toEqual(['herdCare', 'failure', 'abandon'])
    const deliver: Command = { type: 'begin', id: 'herdArrival' }
    expect(advance(arrived, deliver)).toBeUndefined()
    const failedCheck: Command = { type: 'checkRoll', roll: { kind: 'herdCare', actor: 'hazel', d20: 2, difficulty: 13, adjustment: 0 } }
    expect(decodeCommand(failedCheck)).toMatchObject(failedCheck)
    const reviewed = apply(arrived, { type: 'begin', id: 'herdCare' }, failedCheck)
    const rerolled = apply(reviewed, { type: 'luckRoll', key: 'herd-retry', face: 20 }, { type: 'luckApply', key: 'herd-retry' }, confirm)
    expect(activeMission(rerolled)).toMatchObject({ herdLosses: 0, herdNextCheck: 2880 })
    const reduced = apply(reviewed, confirm)
    expect(activeMission(reduced)).toMatchObject({ herdLosses: 1, herdNextCheck: 2880 })
    expect(reduced.journal.at(-1)?.detail?.[0]).toContain('90%')
    expect(advance(reduced, { type: 'begin', id: 'herdCare' })).toBeUndefined()
    const delivered = apply(reduced, deliver, confirm)
    for (const here of [delivered, travelTo(delivered, home)]) {
      const paid = apply(here, { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
      expect(paid.missions.at(-1)).toMatchObject({ kind: 'livestock', status: 'succeeded', paidSilver: 20, herdLosses: 1 })
      expect(available(paid)).not.toContain('success')
    }
    const depleted = { ...arrived, missions: arrived.missions.map(entry => entry.kind === 'livestock' ? { ...entry, herdLosses: 6 } : entry) }
    const lost = apply(depleted, { type: 'begin', id: 'herdCare' }, failedCheck, confirm)
    expect(lost.missions.at(-1)).toMatchObject({ kind: 'livestock', status: 'failed', herdLosses: 7 })
    expect(available(lost)).not.toContain('herdArrival')
  })

  it('resumes a stored SM1 and pays once at either city only after recording safe arrival', () => {
    const origin = 'hex-32-34'
    const old = [{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' },
      { type: 'begin', id: 'guardhouse', sourceWorld: true }, { type: 'rollPool', faces: [10, 1] }, confirm] satisfies Command[]
    const saved = replay(old, true)
    expect(saved.guardhouseDraws?.[origin]).toBe(1)
    expect(activeMission(saved)).toBeUndefined()
    const upgrade = { type: 'begin', id: 'guardhouse', sourceWorld: true, escortContract: true } as const
    expect(decodeCommand(upgrade)).toMatchObject(upgrade)
    const accepted = apply(saved, upgrade, confirm)
    expect(activeMission(accepted)).toMatchObject({ kind: 'escort', issuer: origin, destination: home, objectiveDone: false })
    expect(advance(accepted, { type: 'begin', id: 'escortArrival' })).toBeUndefined()
    expect(advance(accepted, { type: 'begin', id: 'success' })).toBeUndefined()
    const arrival = travelTo(accepted, home)
    expect(advance(arrival, { type: 'begin', id: 'success' })).toBeUndefined()
    const safe = apply(arrival, { type: 'begin', id: 'escortArrival' }, confirm)
    expect(activeMission(safe)?.objectiveDone).toBe(true)
    expect(advance(safe, { type: 'begin', id: 'escortArrival' })).toBeUndefined()
    for (const at of [safe, travelTo(safe, origin)]) {
      const completed = apply(at, { type: 'begin', id: 'success' }, { type: 'confirm', sessionXp: true })
      expect(completed.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 20 })
      expect(completed.missions[0]?.rewardXp).toBeUndefined()
      expect(advance(completed, { type: 'begin', id: 'success' })).toBeUndefined()
    }
    const injured = apply(arrival, { type: 'begin', id: 'failure' }, confirm)
    expect(injured.missions[0]).toMatchObject({ status: 'failed' })
    expect(available(injured)).not.toContain('success')
  })
  it('keeps SM13 meat separate, requires exactly 20 carried units, and leaves the surplus', () => {
    const legacy = apply(base(), { type: 'begin', id: 'guardhouse' }, { type: 'rollPool', faces: [2, 6] }, confirm)
    expect(activeMission(legacy)).toBeUndefined()
    expect(legacy.guardhouseDraws?.[home]).toBe(13)
    expect(advance(legacy, { type: 'begin', id: 'guardhouse' })).toBeUndefined()
    const resumed = apply(legacy, { type: 'begin', id: 'guardhouse', sourceWorld: true })
    expect(resumed.pending).toMatchObject({ guardhouseNumber: 13 })
    expect(advance(resumed, { type: 'rollPool', faces: [2, 5] })).toBeUndefined()
    expect(activeMission(apply(resumed, confirm))).toMatchObject({ kind: 'provisions' })
    const accepted = draw([2, 5])
    expect(activeMission(accepted)).toMatchObject({ kind: 'provisions', issuer: home, objectiveDone: false })
    expect(advance(apply(accepted, { type: 'begin', id: 'success' }), confirm)).toBeUndefined()
    const hunt = apply(travelTo(accepted, nearby), { type: 'begin', id: 'hunt', habitat: 'plains', contractHunt: true },
      { type: 'checkRoll', roll: { kind: 'hunting', actor: 'hazel', difficulty: 9, d20: 20, adjustment: 0 } },
      { type: 'huntSelect', game: 'boar' })
    const board = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } }, 'boar', 'Javali', 1)
    const field = apply(hunt, { type: 'tactical', board }, { type: 'tactical', board: { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    const harvest = { key: 'hunt-meat', hero: 'hazel', kind: 'meat', quantity: 23 } as const
    expect(advance(field, { type: 'huntHarvest', harvest: { ...harvest, quantity: 99 } })).toBeUndefined()
    const gathered = apply(field, { type: 'huntHarvest', harvest }, confirm)
    expect(gathered.journal.at(-1)?.detail?.[0]).toBe('23 peças de carne')
    const stocked = applyHarvest(hero(), 'boar', harvest)!
    expect(carriedMeat(deriveCharacter(stocked))).toBe(23)
    expect(rationLine(stocked)?.carried).toBe(rationLine(hero())?.carried)
    const ready = apply(travelTo(gathered, home), { type: 'begin', id: 'success' })
    const delivery = { key: 'meat-test', shares: [{ hero: 'hazel', quantity: 20 }] }
    const reviewed = { type: 'meatDelivery', delivery } as const
    expect(decodeCommand(reviewed)).toEqual(reviewed)
    expect(advance(ready, { ...reviewed, delivery: { ...delivery, shares: [{ hero: 'hazel', quantity: 19 }] } })).toBeUndefined()
    const finished = apply(ready, reviewed, confirm)
    expect(activeMission(finished)).toBeUndefined()
    expect(finished.missions.at(-1)).toMatchObject({ status: 'succeeded', paidSilver: 20, reputation: 1 })
    expect(finished.missions.at(-1)?.rewardXp).toBeUndefined()
    const debit = giveMeat(stocked, 20, delivery.key)!
    expect(carriedMeat(deriveCharacter(debit))).toBe(3)
    expect(giveMeat(debit, 20, delivery.key)).toBe(debit)
  })

  it('allows the SM11 round trip with no invented clue and retains a real encounter on the outward route', () => {
    const accepted = draw([2, 1])
    const [fortress] = missionTargets(accepted, activeMission(accepted))
    expect(fortress).toBeDefined()
    const clean = travelTo(accepted, fortress!)
    expect(activeMission(clean)).toMatchObject({ kind: 'investigation', objectiveDone: true, objectiveFound: false })
    expect(available(clean)).not.toContain('success')
    const completed = apply(travelTo(clean, home), { type: 'begin', id: 'success' }, confirm)
    expect(completed.journal.filter(entry => entry.title[0] === 'Vestígios dos mercadores')).toHaveLength(0)
    const road = icemarkRoute(home, fortress)[1]!
    const interrupted = travelTo(accepted, road, [1, 1])
    const opened = apply(interrupted, { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 3 },
      { type: 'encounterRoll', check: 'reaction', faces: [2, 3] })
    const evaded = apply(opened, { type: 'review', resolution: { outcome: 'bypass', note: 'Evita os hostis.' } }, confirm)
    expect(evaded.journal.filter(entry => entry.title[0] === 'Vestígios dos mercadores')).toHaveLength(1)
    expect(investigationFoe(evaded)).toMatchObject({ site: road, face: 3 })
    expect(activeMission(evaded)?.objectiveDone).toBe(false)
    const resumed = apply(evaded, { type: 'begin', id: 'event' })
    expect(resumed.pending).toMatchObject({ face: 3, reaction: [2, 3] })
    expect(advance(resumed, { type: 'roll', face: 5 })).toBeUndefined()
    const withdrew = apply(resumed, { type: 'review', resolution: { outcome: 'withdraw', note: '' } }, confirm)
    expect(withdrew.current).toBe(home)
    expect(activeMission(withdrew)).toMatchObject({ kind: 'investigation', foes: [{ site: road, face: 3 }] })
    const peaceful = apply(resumed, { type: 'review', resolution: { outcome: 'success', note: 'O grupo se desarmou e saiu da rota.' } }, confirm)
    expect(investigationFoe(peaceful)).toBeUndefined()
    expect(peaceful.journal.filter(entry => entry.title[0] === 'Vestígios dos mercadores')).toHaveLength(1)
  })
})

describe('SM50 dragon occupation', () => {
  it('moves a fleeing company off the hill and the occupied settlement without charging the failure twice', () => {
    const accepted = apply({ ...base(), reputation: 4 }, { type: 'begin', id: 'guardhouse' }, { type: 'rollPool', faces: [10, 10] }, { type: 'confirm' })
    const landed = { ...accepted, current: hill, enteredFrom: nearby, previous: home }
    const opening = { type: 'begin', id: 'dragonBattle', geographicRetreat: true } as const
    const live = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      'dragon-hatchling', 'Dragão Negro', 2)
    const board = { ...live, enemies: live.enemies.map((enemy, index) => index === 0 ? { ...enemy, hp: 0 } : enemy) }
    const flee = (state: SoloState, retreatTo: string) => apply(state,
      { type: 'review', resolution: { ending: 'escape', outcome: 'withdraw', note: '', retreatTo } }, { type: 'confirm' })
    const inBattle = apply(landed, opening, { type: 'tactical', board })
    expect(retreatDestinations(inBattle, 'dragonBattle')[0]?.id).toBe(nearby)
    const escaped = flee(inBattle, nearby)
    expect(escaped).toMatchObject({ current: nearby, reputation: 2 })
    expect(occupiedByDragons(escaped, home)?.troops).toBe(1)
    const returned = apply({ ...escaped, current: home, enteredFrom: nearby }, opening)
    expect(prompt(returned)?.encounter?.count).toBe(1)
    const destination = retreatDestinations(returned, 'dragonBattle').at(-1)!.id
    expect(destination).not.toBe(nearby)
    const drivenAway = flee(apply(returned, { type: 'tactical', board: { ...live, enemies: live.enemies.slice(0, 1) } }), destination)
    expect(drivenAway).toMatchObject({ current: destination, reputation: 2, travelCheck: undefined })
    expect(occupiedByDragons(drivenAway, home)?.troops).toBe(1)
  })

  it('allocates fresh dragon drops once and excludes abandoned scales from the claim', () => {
    const accepted = apply(base(), { type: 'begin', id: 'guardhouse' }, { type: 'rollPool', faces: [10, 10] }, { type: 'confirm' })
    const live = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      'dragon-hatchling', 'Dragão Negro', 2)
    const resolved = apply({ ...accepted, current: hill }, { type: 'begin', id: 'dragonBattle' },
      { type: 'tactical', board: { ...live, enemies: live.enemies.map(enemy => ({ ...enemy, hp: 0 })) } },
      { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    const draws = [{ face: 6, quantity: [3] }, { face: 5, quantity: [1, 4, 7, 10] }]
    const spoils = { type: 'dragonSpoils', draws, pack: true } as const
    expect(decodeCommand(spoils)).toEqual(spoils)
    const rolled = apply(resolved, spoils)
    expect(advance(rolled, { type: 'confirm' })).toBeUndefined()
    expect(advance(rolled, { type: 'dragonLoot', hero: 'unlinked' })).toBeUndefined()
    const collected = apply(rolled, { type: 'dragonLoot', hero: 'hazel' }, { type: 'confirm' })
    const claim = (state: SoloState) => apply(state,
      { type: 'begin', id: 'travel', target: home, route: icemarkRoute(hill, home), navigator: 'hazel', speed: 100, pace: 'normal' },
      { type: 'confirm' }, { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [2, 1] }, { type: 'confirm' },
      { type: 'begin', id: 'dragonClaim' })
    const campaign = { id: 'camp', name: 'Camp', archived: false, commands: [] }
    const returned = claim(collected)
    expect(procedureDice(returned, returned.pending!)).toBe(3)
    expect(outstandingRewards(campaign, collected, 'hazel', 'silver', new Set())).toEqual([])
    const left = apply(rolled, { type: 'dragonLoot' }, { type: 'confirm' })
    const noBonus = claim(left)
    expect(procedureDice(noBonus, noBonus.pending!)).toBe(0)
    expect(decodeCommand({ type: 'dragonLoot' })).toMatchObject({ type: 'dragonLoot' })

    const choices = hero()
    const initialCurrency = currentResources(deriveCharacter(choices), choices.tracking).currency
    const shared = apply({ ...rolled, party: ['hazel', 'nina', 'liz'] },
      { type: 'dragonLoot', hero: 'hazel' }, { type: 'confirm', rewardId: 'dragon-spoils' })
    const shares = automaticRewardShares(campaign, shared, new Set())
    expect(shares.map(share => share.amount).sort()).toEqual([7, 7, 8])
    expect(shares.every(share => share.key === 'silver-share:dragon-spoils')).toBe(true)
    const materialsOnly = collectDragonTreasure(choices, draws, false, false)!
    expect(currentResources(deriveCharacter(materialsOnly), materialsOnly.tracking).currency).toBe(initialCurrency)
    const inventory = collectDragonTreasure(choices, [...draws, { face: 1 }], false)!
    const twice = collectDragonTreasure(inventory, [{ face: 6, quantity: [1] }], true)!
    const final = deriveCharacter(twice)
    expect(final.gear.customItems).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Cinza de coração de dragão', quantity: 1, carried: 1 }),
      expect.objectContaining({ name: 'Escama de dragão negro', quantity: 4, carried: 4 }),
    ]))
    expect(currentResources(final, twice.tracking).currency).toBe(initialCurrency + 22 * coin.silver)
  })

  it('uses the seven-day deadline away from town, reveals the occupation on arrival, and pays full reward once', () => {
    const accepted = apply({ ...base(), reputation: 4 }, { type: 'begin', id: 'guardhouse' }, { type: 'rollPool', faces: [10, 10] }, { type: 'confirm' })
    expect(activeMission(accepted)).toMatchObject({ kind: 'dragon', destination: hill, deadline: accepted.minute + 7 * 1440 })
    const deadline = accepted.minute + 7 * 1440
    const remote = { ...accepted, current: nearby, minute: deadline - 10 }
    const elapsed = apply(remote, { type: 'begin', id: 'free' },
      { type: 'review', resolution: { scenes: 1, note: 'Foram conferir o estoque.' } }, { type: 'confirm' })
    expect(occupiedByDragons(elapsed, home)).toMatchObject({ occupiedAt: deadline, witnessedAt: undefined, troops: 2 })
    expect(elapsed.reputation).toBe(2)
    const approach = apply(elapsed, { type: 'begin', id: 'travel', target: home, route: [nearby, home], navigator: 'hazel', speed: 20, pace: 'normal' }, { type: 'confirm' })
    const returned = apply(approach, { type: 'begin', id: 'dragonBattle' })
    expect(occupiedByDragons(returned, home)?.witnessedAt).toBe(deadline + 360)
    expect(available(approach)).toEqual(['dragonBattle'])
    const roster = prompt(returned)?.encounter?.roster?.[0]
    expect(roster).toMatchObject({ profile: 'dragon-hatchling', count: 2 })
    const live = addProfileEnemies({ ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 } },
      'dragon-hatchling', 'Dragão Negro', 2)
    const slain = { ...live, enemies: live.enemies.map(enemy => ({ ...enemy, hp: 0 })) }
    const resolved = apply(returned, { type: 'tactical', board: slain }, { type: 'review', resolution: { ending: 'victory', outcome: 'success', note: '' } })
    expect(advance(resolved, { type: 'confirm' })).toBeUndefined()
    const free = apply(resolved, { type: 'dragonSpoils', draws: [{ face: 6, quantity: [1] }, { face: 1 }] }, { type: 'confirm' })
    expect(occupiedByDragons(free, home)).toBeUndefined()
    expect(available(free)).not.toContain('abandon')
    const rewarded = apply(free, { type: 'begin', id: 'dragonClaim' }, { type: 'roll', face: 4 }, { type: 'confirm', rewardId: 'dragon-pay-1' })
    expect(rewarded.missions[0]).toMatchObject({ status: 'succeeded', paidSilver: 24, rewardId: 'dragon-pay-1' })
    expect(available(rewarded)).not.toContain('dragonClaim')
    expect(rewarded.journal.filter(entry => entry.title[0] === 'Prazo de evacuação expirou')).toHaveLength(1)
  })
})
