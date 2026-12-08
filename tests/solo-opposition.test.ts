import { afterEach, describe, expect, it, vi } from 'vitest'
import { gmCreatureById, gmCreatures } from '@vagabond/rulebook/gm-creatures'
import { linkedToken, moveGmToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { actEnemy, defenseMode, defenseResult, finishDefense, guardChoices, initialOpposition, nextMorale, oppositionTargets,
  planEnemy, rechargeWeb, dragonBreathAction, resolveMorale, resolveDragonBreath, rollDefense, webRecharge } from '../apps/web/src/solo/opposition'
import type { Opposition } from '../apps/web/src/solo/opposition'
import type { HeroLink } from '../apps/web/src/solo/PlayArea'
import type { WeaponOption } from '../apps/web/src/solo/hero-attack'
import { decodeCommand } from '../apps/web/src/solo/library'
import { combatTerrain } from '../apps/web/src/solo/combat-movement'
import type { CombatMovement } from '../apps/web/src/solo/combat-movement'

const hero: HeroLink = { id: 'hazel', name: 'Hazel', speed: 35, hp: 15, maxHp: 15, armor: 2, level: 3,
  luck: 3, fatigue: 0, mana: null, saves: { reflex: 9, fortitude: 12, will: 13 } }
const enemy = (id: number, profileId = 'hobgoblin'): GmEnemy => ({
  id, profileId, name: profileId + ' ' + id, hp: profileId === 'knight' ? 13 : 9, maxHp: profileId === 'knight' ? 13 : 9,
  armor: 2, morale: profileId === 'knight' ? 10 : 9, conditions: [], attacks: '',
})
const start: Opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
const initial = (enemies: GmEnemy[]): GmEncounter => ({ ...newEncounter(1), heroIds: [1], enemies, time: { round: 1, scene: 0, shift: 0 } })
const put = (board: GmEncounter, type: 'hero' | 'creature', id: number, x: number, y: number) => placeParticipant(board, { id, type }, x, y)

afterEach(() => vi.restoreAllMocks())

describe('opposition turns on the Solo battlemap', () => {
  it('grants Favor when defending against an intoxicated Skulkrin', () => {
    const skulkrin = enemy(1, 'goblin')
    const board = put(put(initial([skulkrin]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    const plan = planEnemy(board, skulkrin, targets)
    const sober = actEnemy(board, start, skulkrin, plan, 'sober')
    const intoxicated = actEnemy(board, start, skulkrin, plan, 'intoxicated', undefined, true)
    expect(sober.opposition.turn?.incoming?.circumstances).toBe(0)
    expect(intoxicated.opposition.turn?.incoming).toMatchObject({ circumstances: 1 })
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    const attack = intoxicated.opposition.turn!.incoming!
    const mode = defenseMode(attack.circumstances, 'normal', false, false)
    const defense = rollDefense(attack, hero, mode, false)
    expect(defense.bonus).toBe(6)
  })

  it('resolves a frenzied bite and the last Bone Gnasher fleeing', () => {
    const gnasher = enemy(1, 'bone-gnasher')
    const leader = { ...enemy(2, 'bone-gnasher-leader'), hp: 0 }
    const board = put(put(initial([gnasher, leader]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const targets = oppositionTargets(board, [hero])
    const attack = actEnemy(board, start, gnasher, planEnemy(board, gnasher, targets), 'gnasher')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.99)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    const result = finishDefense(attack.board, attack.opposition, hero, 'normal', targets)
    expect(result.effect).toMatchObject({ nextHp: 12, wound: true })
    const check = nextMorale(board, { ...start, passes: 3 }, board.enemies, false)!
    expect(resolveMorale(board, start, check)).toMatchObject({ routed: true })
  })

  it('restores a Frost Hound’s coordinated free bite without spending its Swift turn', () => {
    const leader = enemy(1, 'frost-hound-leader')
    const hound = enemy(2, 'frost-hound')
    const board = put(put(put(initial([leader, hound]), 'hero', 1, 0, 0), 'creature', 1, 1, 0), 'creature', 2, 1, 1)
    const targets = oppositionTargets(board, [hero])
    const swift: Opposition = { ...start, swiftRound: 1, turn: { round: 1, damage: 0, swift: true } }
    const attack = actEnemy(board, swift, leader, planEnemy(board, leader, targets), 'hound-leader')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValue(0)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    const coordinated = finishDefense(attack.board, attack.opposition, hero, 'normal', targets)
    expect(coordinated.board.acted?.enemyIds).toEqual([1])
    expect(coordinated.opposition.turn?.incoming).toMatchObject({ enemy: 2, hero: 1, free: true })
    expect(decodeCommand({ type: 'tactical', board: coordinated.board, opposition: coordinated.opposition })).toBeDefined()
    const bite = coordinated.opposition.turn!.incoming!
    bite.roll = rollDefense(bite, { ...hero, hp: coordinated.effect.nextHp }, 'normal', false)
    const finished = finishDefense(coordinated.board, coordinated.opposition, hero, 'normal')
    expect(finished.board.acted?.enemyIds).toEqual([1])
    expect(finished.effect.wound).toBe(true)
  })

  it('prioritizes the commander’s Maul in reach and Rally when the commander cannot attack', () => {
    const chief = enemy(1, 'commander')
    const gang = [chief, enemy(2, 'bandit')]
    const board = put(put(put(initial(gang), 'hero', 1, 0, 0), 'creature', 1, 11, 0), 'creature', 2, 1, 0)
    const plan = planEnemy(board, chief, oppositionTargets(board, [hero]))
    expect(plan.kind).toBe('rally')
    const rally = actEnemy(board, start, chief, plan, 'rally-chief')
    expect(rally.opposition.rallies?.[0]?.allies).toEqual([2])
    const melee = put(put(put(initial(gang), 'hero', 1, 0, 0), 'creature', 1, 1, 1), 'creature', 2, 1, 0)
    expect(planEnemy(melee, chief, oppositionTargets(melee, [hero]))).toMatchObject({ kind: 'strike', strike: { action: ['Malho', 'Maul'], sides: 10 } })
  })

  it('prepares, saves and recharges a red cone with one shared damage roll and individual results', () => {
    const dragon = enemy(1, 'dragon-hatchling')
    const ally = { ...hero, id: 'ally', name: 'Aliada' }
    const third = { ...hero, id: 'third', name: 'Distante' }
    const started = { ...initial([dragon]), heroIds: [1, 2, 3] }
    const board = put(put(put(put(started, 'creature', 1, 1, 3), 'hero', 1, 4, 3), 'hero', 2, 5, 4), 'hero', 3, 10, 3)
    const targets = oppositionTargets(board, [hero, ally, third])
    const plan = dragonBreathAction(board, start, dragon, targets)!
    expect(plan.kind).toBe('prepare')
    const prepared = resolveDragonBreath(board, start, dragon, plan, 'fire')
    expect(prepared.board.acted?.enemyIds).toEqual([1])
    expect(prepared.opposition.turn?.incoming).toBeUndefined()
    const nextBoard = { ...prepared.board, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = { ...prepared.opposition, turn: { round: 2, damage: 0 } }
    const cone = dragonBreathAction(nextBoard, ready, dragon, targets)!
    expect(cone).toMatchObject({ kind: 'release', targets: [1, 2] })
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.99).mockReturnValueOnce(.99).mockReturnValueOnce(0)
    const released = resolveDragonBreath(nextBoard, ready, dragon, cone, 'breath')
    const first = released.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    expect(decodeCommand({ type: 'tactical', ...released })).toMatchObject({ opposition: { turn: { incoming: { fire: [6, 6] } } } })
    const firstResult = finishDefense(released.board, released.opposition, hero, 'action')
    expect(firstResult.effect).toMatchObject({ key: 'breath-1', nextHp: 11 })
    expect(firstResult.effect.burning).toBeUndefined()
    expect(firstResult.opposition.turn).toMatchObject({ reaction: 1, incoming: { hero: 2, fire: [6, 6] } })
    expect(decodeCommand({ type: 'tactical', board: firstResult.board, opposition: firstResult.opposition })).toBeDefined()
    const second = firstResult.opposition.turn!.incoming!
    second.roll = rollDefense(second, ally, 'normal', false)
    const secondResult = finishDefense(firstResult.board, firstResult.opposition, ally, 'normal')
    expect(secondResult.effect).toMatchObject({ key: 'breath-2', nextHp: 5, burning: dragon.name })
    expect(secondResult.board.acted?.enemyIds).toEqual([1])
    expect(dragonBreathAction(nextBoard, secondResult.opposition, dragon, targets)).toBeUndefined()
    const roundThree = { ...nextBoard, time: { ...nextBoard.time, round: 3 } }
    const later = { ...secondResult.opposition, turn: { round: 3, damage: 0 } }
    const recharge = dragonBreathAction(roundThree, later, dragon, targets)!
    expect(recharge).toEqual({ kind: 'recharge', sides: 6 })
    random.mockReturnValueOnce(0)
    const checked = resolveDragonBreath(roundThree, later, dragon, recharge, 'recharge')
    expect(checked.opposition.breaths).toEqual([{ enemy: 1, cooldown: 4, lastCheck: 3 }])
    expect(dragonBreathAction(roundThree, checked.opposition, dragon, targets)).toBeUndefined()
  })

  it('telegraphs a fixed black line, shares one acid die and resumes Reflex saves after reload', () => {
    const dragon = enemy(1, 'dragon-hatchling')
    const allies = [hero, { ...hero, id: 'ally' }, { ...hero, id: 'scout' }]
    const started = { ...initial([dragon]), heroIds: [1, 2, 3] }
    const board = put(put(put(put(started, 'creature', 1, 1, 3), 'hero', 1, 4, 3), 'hero', 2, 6, 3), 'hero', 3, 5, 5)
    const targets = oppositionTargets(board, allies)
    const plan = dragonBreathAction(board, start, dragon, targets, undefined, 'black')!
    expect(plan).toMatchObject({ kind: 'prepare', area: { acid: true, end: { y: 3 } } })
    const prepared = resolveDragonBreath(board, start, dragon, plan, 'acid')
    const nextBoard = { ...prepared.board, acted: undefined, time: { ...board.time, round: 2 } }
    const ready = { ...prepared.opposition, turn: { round: 2, damage: 0 } }
    const saved = decodeCommand({ type: 'tactical', board: nextBoard, opposition: ready })
    expect(saved).toMatchObject({ opposition: { breaths: [{ enemy: 1, aim: { y: 0 } }] } })
    const moved = moveGmToken(nextBoard, linkedToken(nextBoard, { type: 'hero', id: 2 })!.id, 6, 5)
    expect(dragonBreathAction(moved, ready, dragon, oppositionTargets(moved, allies), undefined, 'black'))
      .toMatchObject({ kind: 'release', area: plan.kind === 'prepare' && plan.area, targets: [1] })
    const line = dragonBreathAction(nextBoard, ready, dragon, targets, undefined, 'black')!
    expect(line).toMatchObject({ kind: 'release', targets: [1, 2] })
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.7).mockReturnValueOnce(0)
    const released = resolveDragonBreath(nextBoard, ready, dragon, line, 'acid')
    const first = released.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    expect(decodeCommand({ type: 'tactical', ...released })).toMatchObject({ opposition: { turn: { incoming: { acid: [6] } } } })
    expect(decodeCommand({ type: 'tactical', board: released.board, opposition: { ...released.opposition,
      turn: { ...released.opposition.turn, incoming: { ...first, acid: [6, 6] } } } })).toBeUndefined()
    const firstResult = finishDefense(released.board, released.opposition, hero, 'normal')
    expect(firstResult.effect).toMatchObject({ nextHp: 14 })
    expect(firstResult.effect.burning).toBeUndefined()
    const second = firstResult.opposition.turn!.incoming!
    expect(second.acid).toEqual([6])
    second.roll = rollDefense(second, allies[1]!, 'normal', false)
    const secondResult = finishDefense(firstResult.board, firstResult.opposition, allies[1]!, 'normal')
    expect(secondResult.effect).toMatchObject({ nextHp: 11, burning: dragon.name })
    expect(secondResult.board.acted?.enemyIds).toEqual([1])
    expect(secondResult.opposition.breaths).toEqual([{ enemy: 1, cooldown: 6, lastCheck: 2 }])

    const melee = moveGmToken(board, linkedToken(board, { type: 'hero', id: 1 })!.id, 2, 3)
    const combo = planEnemy(melee, dragon, oppositionTargets(melee, allies), undefined, true)
    expect(combo).toMatchObject({ kind: 'strike', strike: { sides: 4 }, followups: [{ sides: 4 }, { sides: 8 }] })
  })

  it('pierces Armor and applies the Matron’s cold venom only on a wide Reflex failure', () => {
    const rat = enemy(1, 'frost-rat-matron')
    const board = put(put(initial([rat]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const attack = actEnemy(board, start, rat, planEnemy(board, rat, oppositionTargets(board, [hero])), 'matron-bite')
    const incoming = attack.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, hero, 'normal', false)
    expect(incoming.roll.armor).toBe(1)
    expect(defenseResult(incoming)).toMatchObject({ frostPoison: true, freezingBite: true, damage: 5 })
    expect(finishDefense(attack.board, attack.opposition, hero, 'normal').effect.conditions).toMatchObject([{ id: 'sickened' }])
    expect(defenseResult({ ...incoming, roll: { ...incoming.roll, d20: [8] } })).toMatchObject({ frostPoison: false, freezingBite: false, damage: 4 })
  })

  it('charges when a viable approach covers two squares and sweeps toward another adjacent foe', () => {
    const rimehorn = { ...enemy(1, 'rimehorn'), morale: null }
    const victim = { ...hero, hp: 2, armor: 0, luck: 0 }
    const ally = { ...hero, id: 'ally', name: 'Ally' }
    let board = { ...initial([rimehorn]), heroIds: [1, 2] }
    board = put(put(put(board, 'hero', 1, 4, 1), 'hero', 2, 4, 2), 'creature', 1, 1, 1)
    const targets = oppositionTargets(board, [victim, ally])
    const charged = actEnemy(board, start, rimehorn, planEnemy(board, rimehorn, targets), 'glacial-charge')
    const incoming = charged.opposition.turn!.incoming!
    expect(incoming.strike).toMatchObject({ action: ['Investida glacial', 'Glacial charge'], fixedBonus: 4 })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    incoming.roll = rollDefense(incoming, victim, 'normal', false)
    const struck = finishDefense(charged.board, charged.opposition, victim, 'normal', targets)
    expect(struck.effect.nextHp).toBe(0)
    expect(struck.opposition.turn?.incoming).toMatchObject({ hero: 2, strike: { action: ['Chifrada ampla', 'Sweeping gore'], fixedBonus: 2 } })
    expect(decodeCommand({ type: 'tactical', board: struck.board, opposition: struck.opposition })).toBeDefined()
  })

  it('emerges in an unoccupied cell, resolves each adjacent Reflex save, and still bites', () => {
    const profile = gmCreatureById.get('ice-maw-ancient')
    expect(profile).toMatchObject({ hp: 16, armor: 3, morale: null, source: 'icemark' })
    expect(gmCreatures.some(entry => entry.id === profile?.id)).toBe(false)
    const maw = { ...enemy(1, 'ice-maw-ancient'), hp: 16, maxHp: 16, armor: 3, morale: null }
    const ally = { ...hero, id: 'ally', name: 'Ally' }
    let board = { ...initial([maw]), heroIds: [1, 2] }
    board = put(put(put(board, 'hero', 1, 1, 1), 'hero', 2, 3, 1), 'creature', 1, 9, 8)
    const motion = combatTerrain(board, undefined, { x: 2, y: 1 }, 'wall')
    const targets = oppositionTargets(board, [hero, ally])
    const plan = planEnemy(board, maw, targets, motion, false, false, start)
    expect(plan).toMatchObject({ kind: 'emerge', to: { x: 2, y: 2 }, targets: [1, 2] })
    const emerged = actEnemy(board, start, maw, plan, 'maw-emergence', motion)
    expect(decodeCommand({ type: 'tactical', ...emerged })).toBeDefined()
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const first = emerged.opposition.turn!.incoming!
    first.roll = rollDefense(first, hero, 'normal', false)
    const prone = finishDefense(emerged.board, emerged.opposition, hero, 'normal')
    expect(prone.effect).toMatchObject({ nextHp: 15, conditions: [{ id: 'prone' }] })
    expect(prone.opposition.turn?.incoming?.hero).toBe(2)
    expect(decodeCommand({ type: 'tactical', ...prone })).toBeDefined()
    random.mockReturnValue(.65)
    const second = prone.opposition.turn!.incoming!
    second.roll = rollDefense(second, ally, 'normal', false)
    const steady = finishDefense(prone.board, prone.opposition, ally, 'normal')
    expect(steady.effect.conditions).toBeUndefined()
    expect(steady.board.acted?.enemyIds ?? []).toEqual([])
    expect(steady.opposition.turn?.positioned).toEqual([1])
    const bite = planEnemy(steady.board, maw, oppositionTargets(steady.board, [{ ...hero, conditionIds: ['prone'] }, ally]),
      motion, false, true, steady.opposition)
    expect(bite).toMatchObject({ kind: 'strike', strike: { action: ['Mordida', 'Bite'], sides: 6, fixedBonus: 2 } })
    expect(actEnemy(steady.board, steady.opposition, maw, bite, 'maw-bite').opposition.turn?.incoming?.circumstances).toBe(-1)
  })

  it('queues Giant Spider web and poison separately and persists their consequences', () => {
    const spider = enemy(1, 'spider-giant')
    const board = put(put(initial([spider]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    const targets = oppositionTargets(board, [hero])
    const plan = planEnemy(board, spider, targets, undefined, false, false, start)
    const web = actEnemy(board, start, spider, plan, 'web-attempt')
    const shot = web.opposition.turn!.incoming!
    expect(shot.strike).toMatchObject({ special: 'web', count: 0 })
    shot.roll = rollDefense(shot, hero, 'normal', false)
    const caught = finishDefense(web.board, web.opposition, hero, 'normal')
    expect(caught.effect).toMatchObject({ nextHp: 15, conditions: [{ id: 'restrained' }] })
    const nextBoard = { ...board, time: { ...board.time, round: 2 } }
    const nextTurn = { ...caught.opposition, turn: { round: 2, damage: 0 } }
    expect(webRecharge(nextBoard, nextTurn, spider)).toBe(true)
    random.mockReturnValueOnce(.99)
    const recharged = rechargeWeb(nextBoard, nextTurn, spider)
    expect(webRecharge(nextBoard, recharged, spider)).toBe(false)
    const bitePlan = planEnemy(nextBoard, spider, targets, undefined, false, false, recharged)
    const bite = actEnemy(nextBoard, recharged, spider, bitePlan, 'bite-attempt')
    const attack = bite.opposition.turn!.incoming!
    expect(attack.strike.special).toBe('spider-bite')
    random.mockReturnValueOnce(0).mockReturnValueOnce(.99)
    attack.roll = rollDefense(attack, hero, 'normal', false)
    const bitten = finishDefense(bite.board, bite.opposition, hero, 'normal')
    expect(bitten.effect.nextHp).toBe(9)
    const venom = bitten.opposition.turn!.incoming!
    expect(venom.strike.special).toBe('venom')
    venom.roll = rollDefense(venom, { ...hero, hp: 9, heroClass: 'dancer' }, 'normal', false)
    expect(venom.roll).toMatchObject({ difficulty: 12, d20: [1] })
    expect(decodeCommand({ type: 'tactical', board: bitten.board, opposition: bitten.opposition })).toBeDefined()
    const poisoned = finishDefense(bitten.board, bitten.opposition, hero, 'normal')
    expect(poisoned.effect.conditions).toEqual([
      { id: 'sickened', note: 'Cd8 · spider-giant 1' }, { id: 'paralyzed', note: 'Cd8 · spider-giant 1' },
    ])
    expect(poisoned.board.acted?.enemyIds).toEqual([1])
  })

  it('records an automatic Reflex failure when the target is paralyzed', () => {
    const boar = enemy(1, 'boar')
    const down = { ...hero, conditionIds: ['paralyzed' as const] }
    const board = put(put(initial([boar]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const plan = planEnemy(board, boar, oppositionTargets(board, [down], true))
    const combat = actEnemy(board, start, boar, plan, 'paralyzed')
    const incoming = combat.opposition.turn!.incoming!
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    incoming.roll = rollDefense(incoming, down, 'favor', true)
    expect(incoming.roll).toMatchObject({ autoFail: true, d20: [], harm: [4, 4] })
    expect(incoming.roll.usedLuck).toBeUndefined()
    expect(defenseResult(incoming)).toMatchObject({ passed: false, critical: false, damage: 6 })
    expect(decodeCommand({ type: 'tactical', ...combat })).toBeDefined()
  })

  it('resolves a published melee Combo in order across saves and reloads', () => {
    const griffon = enemy(1, 'griffon')
    const board = put(put(initial([griffon]), 'hero', 1, 0, 0), 'creature', 1, 2, 0)
    const plan = planEnemy(board, griffon, oppositionTargets(board, [hero]))
    const combat = actEnemy(board, start, griffon, plan, 'combo-start')
    const first = combat.opposition.turn!.incoming!
    expect(first.strike.action[1]).toBe('Claw')
    expect(first.followups?.map(strike => strike.action[1])).toEqual(['Claw', 'Beak'])
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    first.roll = rollDefense(first, hero, 'normal', false)
    const following = finishDefense(combat.board, combat.opposition, hero, 'action')
    expect(following.opposition.turn).toMatchObject({ reaction: 1, incoming: { strike: { action: ['Garra', 'Claw'] } } })
    expect(decodeCommand({ type: 'tactical', ...following })).toBeDefined()
    expect(following.board.acted?.enemyIds).toBeUndefined()
  })

  it('moves a patrol without overlapping blocking tokens and saves against Tactics and flanking only once', () => {
    const attacker = enemy(1)
    const partner = enemy(2)
    const line = put(put(initial([attacker, partner]), 'hero', 1, 0, 0), 'creature', 2, 1, 0)
    const distant = put(line, 'creature', 1, 7, 0)
    expect(planEnemy(distant, attacker, oppositionTargets(distant, [hero]))).toMatchObject({ kind: 'move' })
    const board = put(line, 'creature', 1, 6, 0)
    const plan = planEnemy(board, attacker, oppositionTargets(board, [hero]))
    expect(plan).toMatchObject({ kind: 'strike', target: { id: 1 }, to: { x: 1, y: 1 } })
    const pending = actEnemy(board, start, attacker, plan, 'strike-one')
    const incoming = pending.opposition.turn!.incoming!
    expect(incoming).toMatchObject({ circumstances: -1, strike: { adjustment: 2, sides: 6 } })
    expect(pending.board.acted).toBeUndefined()
    expect(pending.board.tokens.map(({ x, y }) => [x, y])).toEqual([[0, 0], [1, 0], [1, 1]])
    expect(defenseMode(incoming.circumstances, 'normal', true, false)).toBe('normal')
    expect(defenseMode(incoming.circumstances, 'normal', false, true)).toBe('normal')
    vi.spyOn(Math, 'random').mockReturnValueOnce(.1).mockReturnValueOnce(.9)
    incoming.roll = rollDefense(incoming, hero, 'normal', true)
    expect(decodeCommand({ type: 'tactical', ...pending })).toMatchObject({ opposition: { turn: { incoming } } })
    const recorded = finishDefense(pending.board, pending.opposition, hero, 'normal')
    expect(recorded.effect).toMatchObject({ hp: 15, nextHp: 9, luck: 3, nextLuck: 2, loseFocus: true })
    expect(recorded.board.acted?.enemyIds).toEqual([1])
    expect(recorded.opposition.turn).toMatchObject({ damage: 6, incoming: undefined })
  })

  it('charges marked terrain to opponents and applies Vulnerable from the map to a save', () => {
    const foe = enemy(1)
    const board = put(put(initial([foe]), 'hero', 1, 0, 0), 'creature', 1, 7, 0)
    let motion: CombatMovement | undefined
    for (let x = 0; x < board.columns; x++) motion = combatTerrain(board, motion, { x, y: 1 }, 'wall')
    for (let x = 2; x <= 6; x++) motion = combatTerrain(board, motion, { x, y: 0 }, 'difficult')
    const targets = oppositionTargets(board, [hero])
    expect(planEnemy(board, foe, targets, motion)).toMatchObject({ kind: 'move', to: { x: 4, y: 0 } })
    const markedTarget = combatTerrain(board, undefined, { x: 0, y: 0 }, 'difficult')
    const attack = planEnemy(board, foe, targets, markedTarget)
    expect(actEnemy(board, start, foe, attack, 'difficult-save', markedTarget).opposition.turn?.incoming)
      .toMatchObject({ circumstances: -1 })
  })

  it('honors leadership, strict below-half thresholds and one group check for coinciding triggers', () => {
    const alive = [enemy(2), enemy(3, 'knight')]
    const half = { ...enemy(1), hp: 4, maxHp: 8 }
    const board = initial([half, ...alive])
    expect(nextMorale(board, start, board.enemies, false)).toBeUndefined()
    const below = [{ ...half, hp: 3 }, ...alive]
    const test = nextMorale(board, start, below, false)!
    expect(test).toMatchObject({ checks: ['below-1'], leader: { id: 3 } })
    const protectedGroup = resolveMorale(board, start, test)
    expect(protectedGroup.passes).toBe(0)
    const defeatedLeader = [...below.slice(0, 2), { ...alive[1]!, hp: 0 }]
    const later = { ...board, enemies: defeatedLeader }
    const loss = nextMorale(later, protectedGroup, defeatedLeader, false)!
    expect(loss).toMatchObject({ checks: ['first', 'leader'], morale: 9, leader: undefined })
    vi.spyOn(Math, 'random').mockReturnValue(.99)
    expect(resolveMorale(later, protectedGroup, loss)).toMatchObject({ routed: true, checked: ['below-1', 'first', 'leader'] })
  })

  it('sticks to the captain’s viable priorities and grants a Rally damage die to allies', () => {
    const captain = enemy(1, 'knight')
    const patrol = enemy(2)
    const board = put(put(put(initial([captain, patrol]), 'hero', 1, 0, 0), 'creature', 1, 9, 0), 'creature', 2, 1, 1)
    const plan = planEnemy(board, captain, oppositionTargets(board, [hero]))
    expect(plan).toMatchObject({ kind: 'rally', to: { x: 4, y: 0 }, steps: 5 })
    const rallied = actEnemy(board, start, captain, plan, 'rally-one')
    expect(rallied.opposition.rallies).toEqual([{ allies: [2], enemy: 1, round: 1 }])
    const next = planEnemy(rallied.board, patrol, oppositionTargets(rallied.board, [hero]))
    const pending = actEnemy(rallied.board, rallied.opposition, patrol, next, 'strike-two')
    expect(pending.opposition.turn?.incoming?.strike.rally).toBe(true)
    const later = { ...rallied.opposition, turn: { round: 2, damage: 0 } }
    const defeatedCaptain = { ...rallied.board, enemies: [{ ...captain, hp: 0 }, patrol] }
    const laterStrike = actEnemy(defeatedCaptain, later, patrol, next, 'strike-next-round')
    expect(laterStrike.opposition.rallies).toEqual([])
    expect(laterStrike.opposition.turn?.incoming?.strike.rally).toBeUndefined()
    const sourceMoved = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 5, 0)
    expect(planEnemy(sourceMoved, captain, oppositionTargets(sourceMoved, [hero]))).toMatchObject({
      kind: 'strike', strike: { action: ['Espada grande', 'Greatsword'], sides: 10 },
    })
  })

  it('uses the highest equipped Defense die, applies armor once and reserves the critical bonus for one choice', () => {
    const weapon = (id: string, sides: number): WeaponOption => ({ id, alternate: false, name: [id, id], damage: 'd' + sides,
      range: 5, rangedWeapon: false, rangedHinder: false, roll: { base: sides, die: true },
      skills: [{ id: 'melee', difficulty: 10, attribute: 5, crit: 20, keen: false, defense: true, vicious: false, sneakEligible: false, range: 5 }],
    })
    const guarded = { ...hero, weapons: [weapon('Shield', 4), weapon('Great Shield', 6)] }
    const captain = enemy(1, 'knight')
    const board = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const pending = actEnemy(board, start, captain, planEnemy(board, captain, oppositionTargets(board, [guarded])), 'guard-test')
    const incoming = pending.opposition.turn!.incoming!
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValueOnce(.99).mockReturnValueOnce(.6).mockReturnValueOnce(.2).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, guarded, 'normal', false, guardChoices(guarded)[0])
    expect(incoming.roll).toMatchObject({ difficulty: 10, d20: [20], harm: [10], guard: { reductions: [{ dice: [3] }, { dice: [2] }] } })
    expect(defenseResult(incoming)).toMatchObject({ passed: true, damage: 5, reduction: 3 })
    expect(defenseResult(incoming, true).damage).toBe(0)
    expect(decodeCommand({ type: 'tactical', ...pending })).toBeDefined()
    expect(finishDefense(board, pending.opposition, guarded, 'guard').effect).toMatchObject({ nextHp: 15, nextLuck: 3 })
    expect(finishDefense(board, pending.opposition, guarded, 'luck').effect).toMatchObject({ nextHp: 10, nextLuck: 4 })
    random.mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, guarded, 'normal', false, guardChoices(guarded)[0])
    expect(defenseResult(incoming)).toMatchObject({ passed: false, damage: 8, reduction: 0 })
  })

  it('lets the hero choose Plot Armor or death and records a critical interruption instead of a second benefit', () => {
    const captain = enemy(1, 'knight')
    const fragile = { ...hero, hp: 4 }
    const board = put(put(initial([captain]), 'hero', 1, 0, 0), 'creature', 1, 1, 0)
    const pending = actEnemy(board, start, captain, planEnemy(board, captain, oppositionTargets(board, [fragile])), 'strike-three')
    const incoming = pending.opposition.turn!.incoming!
    expect(incoming.circumstances).toBe(0)
    expect(decodeCommand({ type: 'tactical', ...pending })).toBeDefined()
    const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(.99)
    incoming.roll = rollDefense(incoming, fragile, 'normal', false)
    expect(finishDefense(board, pending.opposition, fragile, 'normal').effect).toMatchObject({ nextHp: 0, nextLuck: 3 })
    expect(finishDefense(board, pending.opposition, fragile, 'survive').effect).toMatchObject({ nextHp: 2, nextLuck: 2 })
    random.mockReturnValue(.99)
    incoming.roll = rollDefense(incoming, fragile, 'normal', false)
    const extra = finishDefense(board, pending.opposition, fragile, 'action')
    expect(extra.opposition.turn).toMatchObject({ reaction: 1, incoming: undefined })
    expect(extra.effect.nextLuck).toBe(3)
    expect(finishDefense(board, pending.opposition, fragile, 'luck').effect.nextLuck).toBe(4)
  })
})
