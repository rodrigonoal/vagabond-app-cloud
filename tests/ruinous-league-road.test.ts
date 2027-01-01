import { describe, expect, it } from 'vitest'
import { canForage, claimRoadFind, resolveRoadCheck, rollRoadCheck, roadWeatherAfterShift, startRoadComplication,
  startRoadForaging } from '../apps/web/src/ruinous-league/road-rules'
import { addStudiedDie, advanceTownTime, gainStudiedDie } from '../apps/web/src/ruinous-league/town-time'
import { usePartyRecovery } from '../apps/web/src/ruinous-league/recovery-potions'
import { isRoadState } from '../apps/web/src/ruinous-league/road-state'
import { leagueAdvancement, withLeagueProgress } from '../apps/web/src/ruinous-league/advancement'
import { arriveFromExpedition, beginExpedition, isExpeditionSummary, markExpedition } from '../apps/web/src/ruinous-league/expedition-xp'
import type { PartySave } from '../apps/web/src/ruinous-league/party-save'
import { advancedPlayClass } from './fixtures/class-play'

const party = (): PartySave => ({ version: 1, elapsedShifts: 0, distanceFromTown: 0, heroes: [
  { id: 1, choices: advancedPlayClass('vanguard', 1) }, { id: 2, choices: advancedPlayClass('wizard', 1) },
] })

function travel(seed: number) {
  const before = party()
  return startRoadComplication(before, advanceTownTime(before, 1)!, 1, 6, seed)
}

function sickParty(hp: number, die: 4 | 6): PartySave {
  const state = party()
  const [hero, ...others] = state.heroes
  return { ...state, sicknessRandom: 1, heroes: [{ ...hero, choices: { ...hero.choices, name: 'Lia',
    tracking: { ...hero.choices.tracking, hp, conditions: [{ id: 'sickened', note: '' }] } },
  sickness: [{ id: 1, name: '', condition: 'sickened', timing: 'round', endsCondition: true, die,
    sicknessDamage: { interval: 6, untilRoll: 6 } }] }, ...others] }
}

describe('complicações na estrada da Liga Ruinosa', () => {
  it.each([1, 2, 3, 4])('uses the Jester Reflex threshold and award at level %i on the road', level => {
    const state = travel(1)
    state.heroes[0].choices = { ...advancedPlayClass('rogue', level), heroClass: 'jester', jesterPath: 'sneak-attack' }
    state.road!.pending!.checks[0].face = 19
    const lucky = resolveRoadCheck(state, 'luck')
    expect(lucky?.heroes[0].choices.tracking?.luck).toBe(level === 1 ? undefined : level === 4 ? 6 : 5)
    expect(!!resolveRoadCheck(state)).toBe(level === 1)
    state.road!.pending!.checks[0].kind = 'endure'
    expect(resolveRoadCheck(state, 'luck')).toBeUndefined()
    state.road!.pending!.checks[0].face = 20
    state.heroes[0].choices.heroClass = 'rogue'
    expect(resolveRoadCheck(state, 'save')?.heroes[0].choices.tracking?.luck).toBe(level === 4 ? 5 : 4)
    expect(resolveRoadCheck(state, 'luck')?.heroes[0].choices.tracking?.luck).toBe(level === 4 ? 6 : 5)
  })

  it('advances active Regeneration during a Shift and expires the die without a second dose', () => {
    const before = party()
    const hero = before.heroes[0]
    hero.choices.tracking = { ...hero.choices.tracking, hp: 1, inventory: [{ id: 'potion-regeneration-ii', quantity: 1 }] }
    const started = usePartyRecovery(before, 1, 'potion-regeneration-ii', 1)!
    expect(started).toMatchObject({ elapsedShifts: 0, heroes: [{ choices: { tracking: { hp: 1, regenerationPotion: { die: 6 } } } }, { id: 2 }] })
    const after = advanceTownTime(JSON.parse(JSON.stringify(started)), 1)!
    expect(after.heroes[0].choices.tracking?.regenerationPotion).toBeUndefined()
    expect(after.heroes[0].choices.tracking?.hp).toBe(3)
    expect(after.lastRegeneration).toMatchObject({ shift: 1, healing: [{ hero: 1, restored: 2 }] })
    expect(advanceTownTime(after, 1)?.lastRegeneration).toBeUndefined()
  })
  it('resolves a saved sickness Countdown Die during a Shift and clears it when it expires', () => {
    const before = sickParty(4, 6)
    const after = advanceTownTime(before, 1)!
    expect(advanceTownTime(before, 1)).toEqual(after)
    expect(after.elapsedShifts).toBe(1)
    expect(after.heroes[0].choices.tracking).toMatchObject({ hp: 2, conditions: [] })
    expect(after.heroes[0].sickness).toBeUndefined()
    expect(after.heroes[1]).toEqual(before.heroes[1])
    expect(after.lastSickness).toEqual({ shift: 1, hits: [{ hero: 1, name: 'Lia', damage: 2, fallen: false }] })
    const reloaded = JSON.parse(JSON.stringify(after)) as PartySave
    expect(advanceTownTime(reloaded, 1)).toMatchObject({ elapsedShifts: 2, heroes: reloaded.heroes, sicknessRandom: after.sicknessRandom })
  })

  it('keeps the group in place when sickness kills the navigator and awards no Study to a fallen Hero', () => {
    const before = { ...sickParty(1, 4), distanceFromTown: 2 }
    const advanced = advanceTownTime(before, 1)!
    const road = startRoadComplication(before, advanced, 1, 6, 2690)
    expect(road).toMatchObject({ distanceFromTown: 2, elapsedShifts: 1, heroes: [{ id: 1, fallen: true }, { id: 2 }],
      lastSickness: { shift: 1, hits: [{ hero: 1, damage: 1, fallen: true }] } })
    expect(road.road?.pending).toBeUndefined()
    expect(startRoadForaging(before, advanced, [1], 2690)).toEqual(advanced)
    expect(gainStudiedDie(sickParty(1, 4), 1)?.heroes[0].choices.tracking?.counters?.study ?? 0).toBe(0)
  })
  it('applies Bookworm only to Study and keeps one valid feature revision through expiry', () => {
    const before = party()
    const swap = { method: 'study', location: { kind: 'spell', slot: 'class-4' }, before: 'light', after: 'knock' } as const
    expect(gainStudiedDie(before, 2, { ...swap, after: 'burn' })).toBeUndefined()
    const learned = gainStudiedDie(before, 2, swap)!
    expect(before.heroes[1].choices.spells['class-4']).toBe('light')
    expect(learned.heroes[1].choices.spells['class-4']).toBe('knock')
    expect(learned.heroes[1].choices.progress?.revisions).toHaveLength(1)
    expect(learned.heroes[1].studied).toEqual([{ count: 2, expiresAt: 5 }])
    const later = addStudiedDie(advanceTownTime(learned, 2)!, 2)!
    expect(later.heroes[1].choices.tracking?.counters?.study).toBe(3)
    const after = gainStudiedDie(advanceTownTime(later, 1)!, 2)!
    expect(after.heroes[1].studied).toEqual([{ count: 1, expiresAt: 7 }, { count: 2, expiresAt: 9 }])
    expect(after.heroes[1].choices.spells['class-4']).toBe('knock')
  })

  it('uses the native d66 branches and opens only the checks required by each complication', () => {
    expect(travel(1).road?.pending?.checks.map(({ hero, kind }) => [hero, kind])).toEqual([[1, 'reflex'], [2, 'reflex']])
    expect(travel(21).road?.pending?.checks.map(({ hero, kind }) => [hero, kind])).toEqual([[1, 'survival']])
    expect(travel(22).road?.weather).toEqual({ fog: 6 })
    expect(travel(32).road?.weather).toEqual({ storm: 6 })
    expect(Object.keys(travel(53).road?.weather ?? {})).toHaveLength(1)
    expect(travel(2690)).toMatchObject({ distanceFromTown: 6, elapsedShifts: 1, road: { last: { faces: [2, 3] } } })
  })

  it('uses the two highest dice in slow travel and the two lowest in fast travel, keeping their order', () => {
    const before = party()
    const after = advanceTownTime(before, 1)!
    expect(startRoadComplication(before, after, 1, 6, 21, 'slow').road?.last).toMatchObject({ faces: [2, 1], discarded: 1, journey: { origin: 0, destination: 6, pace: 'slow', navigator: before.heroes[0].choices.name.trim() } })
    expect(startRoadComplication(before, after, 1, 6, 21, 'fast').road?.last).toMatchObject({ faces: [1, 1], discarded: 2 })
  })

  it('keeps the previous location when navigation fails and does not advance another Shift', () => {
    const rolled = rollRoadCheck(travel(21), 'none')!
    expect(isRoadState(JSON.parse(JSON.stringify(rolled.road)), [1, 2], 8)).toBe(true)
    expect(advanceTownTime(rolled, 1)).toBeUndefined()
    const resolved = resolveRoadCheck(rolled, undefined)!
    expect(resolved).toMatchObject({ distanceFromTown: 0, elapsedShifts: 1 })
    expect(resolved.road?.pending).toBeUndefined()
  })

  it('spends the oldest Studied die on a road check without spending Luck or paying on reload', () => {
    const start = travel(21)
    expect(rollRoadCheck(start, 'study')).toBeUndefined()
    const studied = addStudiedDie({ ...start, elapsedShifts: 2, heroes: addStudiedDie(start, 1)!.heroes }, 1)!
    const paid = rollRoadCheck(studied, 'study')!
    expect(paid.heroes[0].studied).toEqual([{ count: 1, expiresAt: 6 }])
    expect(paid.heroes[0].choices.tracking?.counters?.study).toBe(1)
    expect(paid.heroes[0].choices.tracking?.luck).toBe(studied.heroes[0].choices.tracking?.luck)
    expect(paid.road?.pending?.checks[0]).toMatchObject({ edge: 1, edgeFace: expect.any(Number) })
    expect(rollRoadCheck(JSON.parse(JSON.stringify(paid)), 'study')).toBeUndefined()
    expect(advanceTownTime(resolveRoadCheck(paid)!, 4)!.heroes[0].choices.tracking?.counters?.study).toBe(0)
  })

  it('rerolls only the chosen die and spends Luck before committing the new result', () => {
    const rolled = rollRoadCheck(travel(21), 'none')!
    expect(rolled.road?.pending?.checks[0].face).toBe(1)
    const rerolled = rollRoadCheck(rolled, 'reroll')!
    expect(rerolled.road?.pending?.checks[0].face).toBe(16)
    expect(rerolled.heroes[0].choices.tracking?.luck).toBe(3)
    expect(rollRoadCheck(rerolled, 'none')).toBeUndefined()
    expect(resolveRoadCheck(rerolled, undefined)).toMatchObject({ distanceFromTown: 6, elapsedShifts: 1 })
  })

  it('steps Countdown Dice once per Shift and queues Saves for exposure during that Shift', () => {
    expect(roadWeatherAfterShift({ random: 1, weather: { storm: 6 } }).weather).toEqual({ storm: 4 })
    expect(roadWeatherAfterShift({ random: 1, weather: { storm: 4 } }).weather).toEqual({})
    const before = { ...party(), road: { random: 2690, weather: { heat: 6 as const } } }
    const advanced = advanceTownTime(before, 1)!
    const result = startRoadComplication(before, advanced, 1, 6, 2690)
    expect(result.road?.pending?.checks.map(({ hero, kind }) => [hero, kind])).toEqual([[1, 'endure'], [2, 'endure']])
  })

  it('lets eligible Heroes forage while traveling and grants Scout its pace exception', () => {
    const before = party()
    const after = advanceTownTime(before, 1)!
    const [regular] = before.heroes
    const scout = { ...regular, choices: { ...regular.choices, perks: { initial: { id: 'scout' } } } }
    const hunter = { ...regular, choices: { ...regular.choices, heroClass: 'hunter' } }
    expect(canForage(regular, 'normal')).toBe(false)
    expect(canForage(hunter, 'normal')).toBe(true)
    expect(canForage(hunter, 'fast')).toBe(false)
    expect(canForage(scout, 'fast')).toBe(true)
    expect(startRoadComplication(before, after, 1, 6, 21, 'slow', [2]).road?.pending?.checks)
      .toEqual([{ hero: 2, kind: 'forage', edge: 0 }])
    expect(startRoadComplication(before, after, 1, 6, 2690, 'normal', [2]).road?.pending).toBeUndefined()
    const scouting = { ...before, heroes: [scout] }
    expect(startRoadComplication(scouting, advanceTownTime(scouting, 1)!, 1, 6, 21).road?.pending).toBeUndefined()
  })

  it('persists a doubled find and claims a portion exactly once without moving the group', () => {
    const before = { ...party(), distanceFromTown: 2 }
    const activity = startRoadForaging(before, advanceTownTime(before, 1)!, [1, 2], 15500)!
    const rolled = rollRoadCheck(activity, 'none')!
    const found = resolveRoadCheck(rolled, 'forage')!
    expect(found).toMatchObject({ elapsedShifts: 1, distanceFromTown: 2,
      road: { pending: { find: { hero: 1, face: 5, doubled: true }, checks: [{ hero: 2, kind: 'forage' }] } } })
    expect(isRoadState(JSON.parse(JSON.stringify(found.road)), [1, 2], 8)).toBe(true)
    expect(rollRoadCheck(found, 'none')).toBeUndefined()
    expect(claimRoadFind(found, { hero: 2, kind: 'materials', quantity: 11 })).toBeUndefined()
    const claimed = claimRoadFind(found, { hero: 2, kind: 'materials', quantity: 3 })!
    expect(claimed.heroes[1].choices.tracking?.inventory).toContainEqual(expect.objectContaining({ id: 'materials', quantity: 3, materialValue: 500 }))
    expect(claimRoadFind(claimed)).toBeUndefined()
    expect(claimed.road?.pending?.checks[0].hero).toBe(2)
  })

  it('does not generate loot on failure or enter a stationary activity from town', () => {
    const town = party()
    expect(startRoadForaging(town, advanceTownTime(town, 1)!, [1], 1)).toBeUndefined()
    const before = { ...town, distanceFromTown: 2 }
    const activity = startRoadForaging(before, advanceTownTime(before, 1)!, [1], 1)!
    const rolled = rollRoadCheck(activity, 'none')!
    const resolved = resolveRoadCheck(rolled)!
    expect(resolved).toMatchObject({ elapsedShifts: 1, distanceFromTown: 2 })
    expect(resolved.road?.pending).toBeUndefined()
    expect(resolved.heroes[0].choices.tracking?.inventory).toBeUndefined()
  })
})

describe('progressão por expedição da Liga Ruinosa', () => {
  it('uses Normal costs through level 4 for imported characters and keeps their original advancement records', () => {
    for (const [level, cost] of [[1, 10], [2, 15], [3, 20], [4, null]] as const) {
      const source = advancedPlayClass('vanguard', level)
      expect(leagueAdvancement(source).cost).toBe(cost)
      const imported = withLeagueProgress(source)
      expect(imported.progress).toMatchObject({ method: 'normal', xp: 15, advances: source.progress?.advances })
      expect(source.progress?.method).toBe('quick')
    }
  })

  it('credits each answer only once and keeps the last award stable after a reload', () => {
    const current = beginExpedition({ ...party(), elapsedShifts: 3, distanceFromTown: 2 }, 0)
    const first = markExpedition(current, 'failed')
    expect(markExpedition(first, 'failed')).toBe(first)
    const next = markExpedition(first, 'hindered')
    const returned = arriveFromExpedition(next, 0)
    expect(returned.heroes.map(({ choices }) => choices.progress?.xp)).toEqual([17, 17])
    expect(returned.lastExpedition).toEqual({ startedAt: 0, returnedAt: 3, marks: ['failed', 'hindered'],
      awards: current.heroes.map(({ choices }) => ({ name: choices.name.trim(), before: 15, after: 17 })) })
    expect(isExpeditionSummary({ ...returned.lastExpedition, awards: [{ name: 'Lia', before: 15, after: 18 }] }, 3)).toBe(false)
    expect(isExpeditionSummary({ startedAt: 0, returnedAt: 3, marks: ['failed'] }, 3)).toBe(true)
    const reloaded = JSON.parse(JSON.stringify(returned)) as PartySave
    expect(isExpeditionSummary(reloaded.lastExpedition, 3)).toBe(true)
    expect(arriveFromExpedition(reloaded, 0)).toEqual(reloaded)
  })
})
