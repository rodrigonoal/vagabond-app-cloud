import { describe, expect, it } from 'vitest'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { itemById, itemCatalog } from '@vagabond/domain/gear'
import { skraethPoisonDagger } from '@vagabond/rulebook/gear'
import { linkedToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { advance, initialState } from '../apps/web/src/solo/engine'
import type { SoloState } from '../apps/web/src/solo/engine'
import { append, decodeCommand, replay } from '../apps/web/src/solo/library'
import { applyAttackToBoard, applyAttackToSheet, attackDamage, attackHits, attackNextLuck, bullyAttackOnCaptive, fortifiedBlocks, grappleContestSelection, rollAttackDamage, isAttackCheck, prepareAttack, validAttackDamage, weaponOptions } from '../apps/web/src/solo/hero-attack'
import { createRecruit } from '../apps/web/src/solo/recruits'
import type { AttackCheck, AttackSelection } from '../apps/web/src/solo/hero-attack'
import { combatDistanceMoved, combatStep, combatTerrain, movementAllowance, tokenMovementRules } from '../apps/web/src/solo/combat-movement'
import { syncCombatGrips } from '../apps/web/src/solo/combat-grip'
import { applyShove, heroShoveChoices, shoveTarget } from '../apps/web/src/solo/combat-shove'
import { applyBattleRoundCountdowns } from '../apps/web/src/solo/combat-countdowns'
import { fisticuffsChoices, fisticuffsDie, fisticuffsSteps } from '../apps/web/src/solo/fisticuffs'
import { actEnemy, guardChoices, initialOpposition, oppositionTargets, planEnemy, rollDefense } from '../apps/web/src/solo/opposition'
import type { HeroLink } from '../apps/web/src/solo/PlayArea'
import { crowdTriggers } from '../apps/web/src/solo/crowd-control'
import { applyCrowdImpact } from '../apps/web/src/solo/crowd-impact'
import type { CrowdImpact } from '../apps/web/src/solo/crowd-impact'
import { advancedPlayClass } from './fixtures/class-play'
import example from '../docs/example-hazel.json' with { type: 'json' }

function hazel() {
  const saved = readCharacterBackup(JSON.stringify(example))
  if (!('backup' in saved)) throw new Error('Invalid supplied sheet fixture')
  return saved.backup.state
}

const combat = {
  ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 },
  enemies: [{ id: 1, name: 'Alvo', armor: 2, hp: 10, maxHp: 10, morale: 6, attacks: '', conditions: [] }],
}
const normal: AttackSelection = { actor: 1, target: 1, weapon: 'shortbow-1', alternate: false, skill: 'finesse',
  circumstance: 'normal', spendLuck: false, close: true, relation: 'ordinary', flanked: false, steadyAim: false }

describe('guided attacks reuse the weapon and sheet', () => {

  it('aplica Fibra e Na Cabeça somente ao crítico à distância', () => {
    const base = prepareAttack(combat, normal, hazel())!
    const plan = { ...base, crit: 20, sides: 6, bonus: 0, perDie: 0, armor: 9, sneak: 0, explosionFrom: undefined,
      gunslingerCrit: { grit: 2, ignoresArmor: true } }
    const critical: AttackCheck = { key: 'attack-headshot', plan, d20: [20], damage: { benefit: 'luck', dice: [[6, 3]], sneak: [] } }
    expect(validAttackDamage(critical, critical.damage!)).toBe(true)
    expect(attackDamage(critical)).toBe(11)
    const ordinary: AttackCheck = { ...critical, d20: [19], damage: { dice: [[6]], sneak: [] } }
    expect(attackDamage(ordinary)).toBe(0)
  })

  it('applies Mist Hinder and halves damage after armor except for a consecrated attack', () => {
    const board = { ...combat, enemies: combat.enemies.map(enemy => ({ ...enemy, profileId: 'mistblood', armor: 1 })) }
    const choices = hazel()
    const inMist = prepareAttack(board, normal, choices, [], undefined, [], true)!
    const usingLuck = prepareAttack(board, { ...normal, spendLuck: true }, choices, [], undefined, [], true)!
    const consecrated = prepareAttack(board, normal, choices, [], undefined, [normal.weapon], true)!
    expect(inMist).toMatchObject({ ethereal: true, modifier: -1 })
    expect(usingLuck.modifier).toBe(0)
    const hit = { key: 'attack-mistblood', plan: inMist, d20: [20], bonus: 2, damage: { dice: [[4]], sneak: [] } }
    const full = attackDamage({ ...hit, plan: { ...inMist, ethereal: undefined } })
    expect(attackDamage(hit)).toBe(Math.ceil(full / 2))
    expect(attackDamage({ ...hit, plan: consecrated })).toBe(full + 1)
  })

  it('uses the Vulnerable modifier of difficult footing without changing either sheet', () => {
    const heroes = placeParticipant(combat, { type: 'hero', id: 1 }, 0, 0)
    const board = placeParticipant(heroes, { type: 'creature', id: 1 }, 1, 0)
    const targetTerrain = combatTerrain(board, undefined, { x: 1, y: 0 }, 'difficult')
    const actorTerrain = combatTerrain(board, undefined, { x: 0, y: 0 }, 'difficult')
    const both = combatTerrain(board, targetTerrain, { x: 0, y: 0 }, 'difficult')
    const choices = hazel()
    expect(prepareAttack(board, normal, choices, [], targetTerrain)?.modifier).toBe(1)
    expect(prepareAttack(board, normal, choices, [], actorTerrain)?.modifier).toBe(-1)
    expect(prepareAttack(board, normal, choices, [], both)?.modifier).toBe(0)
    expect(board.enemies[0]?.conditions).toEqual([])
  })

  it('wears down Fortified on a hit and blocks damage below its current margin', () => {
    const board = { ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'ice-maw', hp: 14, maxHp: 14,
      counters: [{ id: 1, name: 'Fortificado', value: 2, max: 2 }] }] }
    const plan = { ...prepareAttack(board, normal, hazel())!, difficulty: 10 }
    const attempt: AttackCheck = { key: 'maw-attack', plan, d20: [11], damage: { dice: [[6]], sneak: [] } }
    expect(fortifiedBlocks(board, attempt)).toBe(true)
    const next = applyAttackToBoard(board, attempt, false)
    expect(next.enemies[0]).toMatchObject({ hp: 14, counters: [{ value: 1 }] })
    expect(fortifiedBlocks(next, attempt)).toBe(false)
    const hit = applyAttackToBoard(next, attempt, false)
    expect(hit.enemies[0]).toMatchObject({ hp: 14 - attackDamage(attempt), counters: [{ value: 0 }] })
  })

  it('uses the Skraeth dagger as a normal equipped weapon and poisons on a success margin of at least four', () => {
    const id = skraethPoisonDagger.id
    expect(itemById.get(id)).toMatchObject({ price: 2000, weapon: { die: true, damage: 4 } })
    expect(itemCatalog.some(item => item.id === id)).toBe(false)
    const board = placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 0, 0), { type: 'creature', id: 1 }, 1, 0)
    const choices = { ...hazel(), purchases: [...hazel().purchases, { id, quantity: 1 }],
      weapons: [{ item: id, copy: 1, grip: '1h' as const }] }
    const plan = prepareAttack(board, { ...normal, weapon: id + '-1' }, choices, [])!
    expect(plan).toMatchObject({ weapon: id + '-1', sides: 4 })
    const hit: AttackCheck = { key: 'attack-poison-dagger', plan, d20: [plan.difficulty + 4], damage: { dice: [[4]], sneak: [] } }
    expect(applyAttackToBoard(board, hit, false).enemies[0]?.conditions).toEqual(['sickened'])
    expect(applyAttackToBoard(board, { ...hit, d20: [plan.difficulty + 3] }, false).enemies[0]?.conditions).toEqual([])
    const corpse = { ...board, enemies: [{ ...board.enemies[0]!, profileId: 'skeleton' }] }
    expect(applyAttackToBoard(corpse, hit, false).enemies[0]?.conditions).toEqual([])
  })

  it('uses the Treant mace as an equipped weapon and Dazes on a margin of five', () => {
    const id = 'treant-mace'
    expect(itemCatalog.some(item => item.id === id)).toBe(false)
    const board = placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 0, 0), { type: 'creature', id: 1 }, 1, 0)
    const choices = { ...hazel(), tracking: { inventory: [{ id, quantity: 1 }] }, weapons: [{ item: id, copy: 1, grip: '1h' as const }] }
    const plan = prepareAttack(board, { ...normal, weapon: id + '-1', skill: 'melee' }, choices, [])!
    expect(plan).toMatchObject({ weapon: id + '-1', sides: 6, bonus: 2 })
    const attack: AttackCheck = { key: 'attack-treant-mace', plan: { ...plan, difficulty: 10 }, d20: [15], damage: { dice: [[4]], sneak: [] } }
    expect(applyAttackToBoard(board, attack, false).enemies[0]).toMatchObject({ hp: 6, conditions: ['dazed'] })
    expect(applyAttackToBoard(board, { ...attack, d20: [14] }, false).enemies[0]?.conditions).toEqual([])
  })

  it('applies the consecration bonus only with the recorded weapon and an Undead target', () => {
    const undead = { ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'skeleton' }] }
    const choices = hazel()
    const normalPlan = prepareAttack(undead, normal, choices, [])!
    const consecrated = prepareAttack(undead, normal, choices, [], undefined, [normal.weapon])!
    expect(consecrated).toMatchObject({ consecrated: true, bonus: normalPlan.bonus + 1 })
    const attempt: AttackCheck = { key: 'attack-consecrated', plan: consecrated, d20: [12], damage: { dice: [[6]], sneak: [] } }
    expect(attackDamage(attempt)).toBe(attackDamage({ ...attempt, plan: normalPlan }) + 1)
    expect(prepareAttack(combat, normal, choices, [], undefined, [normal.weapon])?.consecrated).toBeUndefined()
    expect(prepareAttack(undead, normal, choices, [], undefined, ['dagger-1'])?.consecrated).toBeUndefined()
  })

  it('records a boar’s Relentless dice once per day without changing older attack commands', () => {
    const board = { ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'boar', hp: 2 }] }
    const plan = prepareAttack(board, normal, hazel())!
    const attack: AttackCheck = { key: 'relentless-boar', plan, d20: [20], damage: { benefit: 'luck', dice: [[6]], sneak: [] } }
    const pending: SoloState = { ...initialState(), party: ['hazel'], pending: { id: 'hunt', habitat: 'hill', game: 'boar', tactical: board, attack } }
    const attackApply = { type: 'attackApply' as const, key: attack.key, acted: true, relentless: [3] }
    const survived = advance(pending, attackApply)!
    expect(survived.pending?.tactical?.enemies[0]?.hp).toBe(3)
    expect(survived.pending?.opposition?.relentless).toEqual([{ enemy: 1, day: 0 }])
    const next = { ...survived, pending: { ...survived.pending!, attack } }
    expect(advance(next, attackApply)).toBeUndefined()
    expect(advance(next, { ...attackApply, relentless: undefined })?.pending?.tactical?.enemies[0]?.hp).toBe(0)
    expect(advance({ ...next, minute: next.minute + 1440 }, attackApply)?.pending?.tactical?.enemies[0]?.hp).toBe(3)
  })

  it('uses native troll Regeneration against ordinary and critical hits and suspends it in sunlight', () => {
    const board = { ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'troll', hp: 2 }] }
    const plan = prepareAttack(board, normal, hazel())!
    const normalHit: AttackCheck = { key: 'attack-troll', plan, d20: [20], damage: { benefit: 'luck', dice: [[6]], sneak: [] } }
    expect(attackDamage(normalHit)).toBeGreaterThanOrEqual(2)
    expect(applyAttackToBoard(board, normalHit, true, 'protect', true).enemies[0]?.hp).toBe(1)
    expect(applyAttackToBoard(board, normalHit, true, 'sunlight', true).enemies[0]?.hp).toBe(0)
    expect(applyAttackToBoard(board, { ...normalHit, plan: { ...plan, relation: 'weak' } }, true, 'protect', true).enemies[0]?.hp).toBe(0)
    const armored = { ...normalHit, plan: { ...plan, armor: 9 } }
    expect(applyAttackToBoard(board, armored, true, 'protect', true).enemies[0]?.hp).toBe(2)
    expect(applyAttackToBoard(board, armored, true, 'sunlight', true).enemies[0]?.hp).toBe(0)
  })

  it('preserves a zombie at 1 HP for a new ordinary hit and records the explicit sunlight alternative', () => {
    const board = { ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'ghoul', hp: 2 }] }
    const plan = prepareAttack(board, normal, hazel(), [])!
    const ordinary: AttackCheck = { key: 'attack-zombie', plan, d20: [16],
      damage: { dice: [[6]], sneak: [] } }
    expect(applyAttackToBoard(board, ordinary, true, 'protect').enemies[0]?.hp).toBe(1)
    expect(applyAttackToBoard(board, ordinary, true, 'sunlight').enemies[0]?.hp).toBe(0)
    expect(applyAttackToBoard(board, ordinary, true).enemies[0]?.hp).toBe(0)
    expect(applyAttackToBoard(board, { ...ordinary, d20: [20] }, true, 'protect').enemies[0]?.hp).toBe(0)
  })

  it('resolves a favored critical with sneak attack and leaves the board untouched until confirmation', () => {
    const choices = hazel()
    const plan = prepareAttack(combat, { ...normal, spendLuck: true }, choices, [])!
    expect(plan).toMatchObject({ difficulty: 8, attribute: 6, crit: 19, sides: 6, modifier: 1, consumesAmmo: false, sneak: 1 })
    const attack: AttackCheck = { key: 'attack-one', plan, d20: [19], bonus: 2 }
    expect(isAttackCheck(attack)).toBe(true)
    const { steadyAim: _aim, fixed: _fixed, ...previousPlan } = plan
    expect(decodeCommand({ type: 'attackCheck', attack: { ...attack, plan: previousPlan } })).toMatchObject({
      type: 'attackCheck', attack: { key: attack.key, plan: { steadyAim: false, fixed: false } },
    })
    const pending: SoloState = { ...initialState(), party: ['hazel'], pending: { id: 'hunt', habitat: 'hill', game: 'hare', tactical: combat } }
    const started = advance(pending, { type: 'attackCheck', attack })!
    expect(started.pending?.tactical?.enemies[0]?.hp).toBe(10)
    expect(advance(started, { type: 'attackApply', key: attack.key, acted: true })).toBeUndefined()
    const damage = { dice: [[4]], sneak: [[3]], benefit: 'damage' as const }
    expect(validAttackDamage(attack, damage)).toBe(true)
    const rolling = advance(started, { type: 'attackDamage', key: attack.key, damage })!
    expect(rolling.pending?.tactical?.enemies[0]?.hp).toBe(10)
    expect(attackDamage(rolling.pending!.attack!)).toBe(12)
    const result = advance(rolling, { type: 'attackApply', key: attack.key, acted: true })!
    expect(result.pending?.tactical?.enemies[0]?.hp).toBe(0)
    expect(result.pending?.health).toEqual([{ name: 'Alvo', round: 1, before: 10, after: 0 }])
    expect(result.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(result.pending?.attacks?.[0]?.sneakActor).toBe(1)
    expect(prepareAttack(combat, { ...normal, spendLuck: true }, choices, result.pending!.attacks!)?.sneak).toBe(0)
    expect(advance(result, { type: 'attackApply', key: attack.key, acted: true })).toBeUndefined()
  })

  it('cancels close Ranged Hinder with Luck and preserves arrows on a miss', () => {
    const original = hazel()
    const choices = { ...original, stored: { ...original.stored, quiver: 1 },
      purchases: [...original.purchases, { id: 'arrow', quantity: 3 }] }
    const plan = prepareAttack(combat, { ...normal, skill: 'ranged', spendLuck: true }, choices, [])!
    expect(plan).toMatchObject({ modifier: 0, sneak: 0, consumesAmmo: false })
    const attack: AttackCheck = { key: 'attack-debit', plan, d20: [1] }
    expect(attackHits(attack)).toBe(false)
    expect(attackNextLuck(attack)).toBe(plan.luck - 1)
    const updated = applyAttackToSheet(choices, attack)!
    expect(deriveCharacter(updated).gear.lines.find(line => line.item.id === 'arrow')?.carried).toBe(3)
    expect(updated.tracking?.luck).toBe(plan.luck - 1)
    expect(applyAttackToSheet(updated, attack)).toBe(updated)
  })

  it('offers a carried dagger for a throw and hinders throwing beyond Near', () => {
    const source = hazel()
    const choices = { ...source, weapons: [], purchases: [...source.purchases, { id: 'dagger', quantity: 1 }] }
    const heroBoard = placeParticipant(combat, { type: 'hero', id: 1 }, 0, 0)
    const near = placeParticipant(heroBoard, { type: 'creature', id: 1 }, 6, 0)
    const far = placeParticipant(heroBoard, { type: 'creature', id: 1 }, 7, 0)
    const thrown: AttackSelection = { ...normal, weapon: 'dagger-1', ammo: undefined, thrown: true, close: false }
    expect(prepareAttack(near, thrown, choices, [])).toMatchObject({ sides: 4, thrown: true, modifier: 0, consumesAmmo: false })
    expect(prepareAttack(far, thrown, choices, [])?.modifier).toBe(-1)
    expect(prepareAttack(near, { ...thrown, thrown: undefined }, choices, [])).toBeUndefined()
  })

  it('carries a Hunter’s declared mark across attacks and adds Vicious to a Keen weapon', () => {
    const { choices } = createRecruit({ id: 'hunter', ancestry: 'human', names: [1, 1, 1], profile: 3, quirk: 1 })!
    const style: AttackSelection = { ...normal, skill: 'ranged', close: false, circumstance: 'favor' }
    const plan = prepareAttack(combat, { ...style, mark: true }, choices, [])!
    expect(plan).toMatchObject({ markedCrit: true, crit: 19, vicious: true })
    const critical: AttackCheck = { key: 'attack-mark', plan, d20: [14], bonus: 6 }
    expect(attackHits(critical)).toBe(true)
    const damage = { dice: [[4], [3]], sneak: [], benefit: 'luck' as const }
    expect(validAttackDamage(critical, damage)).toBe(true)
    expect(attackDamage({ ...critical, damage })).toBe(5)
    expect(prepareAttack(combat, style, choices, [{
      round: 1, text: ['Marcou', 'Marked'], mark: { actor: 1, target: 1 },
    }])).toMatchObject({ markedCrit: true, vicious: true })
  })

  it('checks size and applies Weakness to the combined damage rather than subtracting armor', () => {
    const choices = hazel()
    const plan = prepareAttack(combat, { ...normal, relation: 'weak' }, choices, [])!
    const attack: AttackCheck = { key: 'attack-weak', plan, d20: [12], damage: { dice: [[3], [4]], sneak: [] } }
    expect(attackDamage(attack)).toBe(7)
    expect(validAttackDamage(attack, { dice: [[6], [7]], sneak: [] })).toBe(false)
    expect(decodeCommand({ type: 'attackReroll', key: attack.key, face: 20 })).toBeDefined()
    expect(decodeCommand({ type: 'attackReroll', key: attack.key, face: 21 })).toBeUndefined()
    expect(replay([]).party).toEqual([])
    expect(append({ id: 'empty', name: 'Empty', archived: false, commands: [] }, { type: 'attackApply', key: attack.key, acted: true })).toBeUndefined()
  })
})

describe('hero grapples', () => {
  const closeBoard = (distance = 1) => placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 1, 1),
    { type: 'creature', id: 1 }, distance + 1, 1)
  const brawler = () => ({ ...advancedPlayClass('magus', 6), name: 'Iria', weapons: [], pack: 'knight', clothing: '',
    ancestry: 'human', trainings: { 0: 'brawl' as const, 1: 'finesse' as const } })
  const select: AttackSelection = { ...normal, weapon: 'unarmed', skill: 'brawl', grapple: 'grab' }
  const campaign = (board: typeof combat): SoloState => ({ ...initialState(), party: ['hazel'],
    pending: { id: 'event', target: 'encounter', face: 2, tactical: board } })
  const capture = (board = closeBoard()) => {
    const plan = prepareAttack(board, select, brawler(), [])!
    const attack: AttackCheck = { key: 'attack-grab', plan, d20: [20], ...(plan.modifier && { bonus: 1 }) }
    const start = advance(campaign(board), decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    return advance(start, { type: 'attackApply', key: attack.key, acted: false })!
  }

  it.each([
    ['unarmed', 'brawl', 1], ['caestus', 'brawl', 1], ['chain-whip', 'melee', 2], ['leather-whip', 'finesse', 2],
  ] as const)('uses the trained %s at the printed Grapple reach without dealing damage', (weapon, skill, reach) => {
    const choices = { ...brawler(), purchases: [{ id: weapon, quantity: 1 }],
      weapons: weapon === 'unarmed' ? [] : [{ item: weapon, copy: 1, grip: '1h' as const }] }
    const selection = { ...select, weapon: weapon === 'unarmed' ? weapon : weapon + '-1', skill, close: reach === 1 }
    const board = closeBoard(reach)
    const plan = prepareAttack(board, selection, choices, [])!
    expect(plan.grapple).toMatchObject({ kind: 'hero-grapple', size: 'medium', reach, weapon: selection.weapon, skill })
    const attempt: AttackCheck = { key: 'attack-weapon-grab', plan, d20: [20], ...(plan.modifier && { bonus: 1 }) }
    expect(isAttackCheck(attempt)).toBe(true)
    expect(attackNextLuck(attempt)).toBe(plan.luck + 1)
    expect(validAttackDamage(attempt, { dice: [[4]], sneak: [] })).toBe(false)
    expect(applyAttackToBoard(board, attempt, true).enemies[0]?.hp).toBe(10)
    expect(prepareAttack(closeBoard(reach + 1), { ...selection, close: false }, choices, [])).toBeUndefined()
  })

  it('disallows untrained use, a blocked line, occupied hands, and captures Orc size and Bully Favor', () => {
    const choices = brawler()
    const board = closeBoard()
    expect(prepareAttack(board, { ...select, weapon: 'longsword-1', skill: 'melee' }, {
      ...choices, weapons: [{ item: 'longsword', copy: 1, grip: '1h' }],
    }, [])).toBeUndefined()
    expect(prepareAttack(board, select, { ...choices, weapons: [{ item: 'longsword', copy: 1, grip: '2h' }] }, [])).toBeUndefined()
    const untrained = { ...choices, ancestry: 'human', heroClass: 'wizard', trainings: { 0: 'detect' as const, 1: 'survival' as const } }
    expect(prepareAttack(board, select, untrained, [])).toBeUndefined()
    const ranged = closeBoard(2)
    const wall = combatTerrain(ranged, undefined, { x: 2, y: 1 }, 'wall')
    expect(prepareAttack(ranged, { ...select, skill: 'melee', weapon: 'chain-whip-1', close: false }, {
      ...choices, purchases: [{ id: 'chain-whip', quantity: 1 }], weapons: [{ item: 'chain-whip', copy: 1, grip: '1h' }],
    }, [], wall)).toBeUndefined()
    const huge = { ...board, tokens: board.tokens.map(marker => marker.enemyId === 1 ? { ...marker, size: 'huge' as const } : marker) }
    const orc = { ...choices, ancestry: 'orc', perks: { ...choices.perks, 'ancestry-beefy': { id: 'bully' } } }
    expect(prepareAttack(huge, select, choices, [])).toBeUndefined()
    const immune = { ...board, enemies: [{ ...board.enemies[0]!, profileId: 'will-o-wisp' }] }
    expect(prepareAttack(immune, select, choices, [])).toBeUndefined()
    expect(prepareAttack(huge, select, orc, [])?.grapple?.size).toBe('large')
    expect(deriveCharacter(orc).countPerk('bully')).toBe(1)
    expect(prepareAttack(board, select, orc, [])?.modifier).toBe(1)
  })

  it('records a damage-free Action, moves the restrained target, and releases only the grapple when let go', () => {
    const caught = capture()
    const board = caught.pending!.tactical!
    const source = linkedToken(board, { id: 1, type: 'hero' })!
    const target = linkedToken(board, { id: 1, type: 'creature' })!
    expect(board.acted?.heroIds).toEqual([1])
    expect(board.enemies[0]).toMatchObject({ hp: 10, conditions: ['restrained'] })
    const movement = { type: 'combatMove' as const, step: { actor: 1, round: 1, dragGrip: true as const, from: { x: 1, y: 1 }, to: { x: 1, y: 2 },
      mode: 'walk' as const, rules: { speed: 30, footing: 'steady' as const, size: 1, weary: false, passBeings: false } } }
    const moved = advance(caught, decodeCommand(movement)!)!
    expect(moved.pending?.tactical?.tokens).toMatchObject([{ x: 1, y: 2 }, { x: 2, y: 2 }])
    expect(movementAllowance(moved.pending!.tactical!, moved.pending!.movement, 1, movement.step.rules).remaining).toBe(20)
    const release = decodeCommand({ type: 'releaseGrapple', actor: 1, target: target.id, round: 1 })!
    expect(source.grip?.kind).toBe('hero-grapple')
    const freed = advance(moved, release)!
    expect(freed.pending?.tactical?.enemies[0]?.conditions).toEqual([])
    expect(freed.pending?.tactical?.acted?.heroIds).toEqual([1])
  })

  it('clears the source’s grapple on a recorded gear release or when Burning reduces the source to 0 HP', () => {
    const caught = capture()
    const gear = decodeCommand({ type: 'gearSwap', actor: 1, actorName: 'Iria', round: 1, key: 'gear-grapple-release',
      cost: 'move', changes: [{ hand: 'left', choice: '' }], releaseGrip: true })!
    expect(advance(caught, gear)?.pending?.tactical?.enemies[0]?.conditions).toEqual([])
    const burning = { ...caught, pending: { ...caught.pending!, burnReview: { actor: 1, name: 'Iria', round: 1,
      key: 'burn-grapple', hp: 3, rolls: [{ source: 'test-flame', sides: 4 as const, face: 4 }] } } }
    const fallen = advance(burning, { type: 'burnHeroApply', key: 'burn-grapple' })!
    expect(fallen.pending?.tactical?.tokens.some(token => token.grip)).toBe(false)
    expect(fallen.pending?.tactical?.enemies[0]?.conditions).toEqual([])
  })

  it.each([true, false])('lets a foe challenge in its turn, with the hero %s for the repeat check', succeeds => {
    const caught = capture()
    const board = caught.pending!.tactical!
    const source = linkedToken(board, { id: 1, type: 'hero' })!
    const held = board.enemies[0]!
    expect(planEnemy(board, held, [])).toMatchObject({ kind: 'contest-grip', source: { id: source.id } })
    const selection = grappleContestSelection(board, source, held.id)!
    const plan = prepareAttack(board, selection, brawler(), [])!
    const attack: AttackCheck = { key: 'attack-contest', plan, d20: [succeeds ? 19 : 1], ...(plan.modifier && { bonus: 1 }) }
    expect(advance(caught, { type: 'attackCheck', attack })).toBeUndefined()
    const after = { ...caught, pending: { ...caught.pending!, opposition: { ...initialOpposition, turn: { round: 1, damage: 0 } } } }
    const checked = advance(after, { type: 'attackCheck', attack })!
    const result = advance(checked, { type: 'attackApply', key: attack.key, acted: false })!
    const tactical = result.pending!.tactical!
    expect(tactical.acted?.enemyIds).toEqual([1])
    expect(tactical.acted?.heroIds).toEqual([1])
    expect(tactical.enemies[0]).toMatchObject({ hp: 10, conditions: succeeds ? ['restrained'] : [] })
    expect(advance(result, { type: 'attackCheck', attack })).toBeUndefined()
    if (!succeeds) {
      const target = linkedToken(tactical, { id: 1, type: 'creature' })!
      const rules = tokenMovementRules(tactical, { ...target, movementSpeed: 30 })!
      expect(movementAllowance(tactical, result.pending?.movement, target.id, rules, true).remaining).toBe(15)
    }
  })
})

describe('Fisticuffs', () => {
  const brawler = (level = 1) => ({ ...advancedPlayClass('pugilist', level), name: 'Iria', pack: 'brawler', clothing: '',
    purchases: [{ id: 'caestus', quantity: 1 }], weapons: [{ item: 'caestus', copy: 1, grip: '1h' as const }] })
  const field = () => placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 1, 1),
    { type: 'creature', id: 1 }, 2, 1)
  const selection = { ...normal, weapon: 'caestus-1', skill: 'brawl' as const }
  const game = (board = field()): SoloState => ({ ...initialState(), party: ['iria'], pending: { id: 'event', target: 'encounter', face: 2, tactical: board } })

  it('resolves each critical weapon die in order, applies a larger die immediately and carries the increase through the turn', () => {
    const board = field()
    const plan = prepareAttack(board, selection, brawler(), [])!
    expect(plan).toMatchObject({ sides: 4, vicious: true, fisticuffs: { steps: 0, grip: { weapon: 'caestus-1' } } })
    const key = 'attack-fisticuffs'
    const ready = advance(game(), { type: 'attackCheck', attack: { key, plan, d20: [20] } })!
    expect(advance(ready, { type: 'attackDamage', key, damage: { dice: [[4], [4]], sneak: [], benefit: 'luck' } })).toBeUndefined()
    const first = decodeCommand(JSON.parse(JSON.stringify({ type: 'fisticuffsDie', key, faces: [2], benefit: 'luck' })))!
    const pending = advance(ready, first)!
    expect(advance(pending, { type: 'attackReroll', key, face: 1 })).toBeUndefined()
    expect(advance(pending, { type: 'fisticuffsDie', key, faces: [3] })).toBeUndefined()
    const grow = decodeCommand({ type: 'fisticuffsChoice', key, choice: { kind: 'grow' } })!
    const boosted = advance(pending, grow)!
    expect(fisticuffsDie(boosted.pending!.attack!)).toMatchObject({ sides: 6, overflow: 0 })
    expect(advance(boosted, { type: 'fisticuffsDie', key, faces: [7] })).toBeUndefined()
    const second = advance(boosted, { type: 'fisticuffsDie', key, faces: [5] })!
    const choice = { kind: 'grapple' as const }
    expect(fisticuffsChoices(board, second.pending!.attack!)).toContainEqual(choice)
    const valid = { type: 'fisticuffsChoice' as const, key, choice, damage: { dice: [[2], [5]], sneak: [], benefit: 'luck' as const } }
    expect(advance(second, { ...valid, damage: { ...valid.damage, dice: [[2], [6]] } })).toBeUndefined()
    const rolled = advance(second, decodeCommand(JSON.parse(JSON.stringify(valid)))!)!
    const done = advance(rolled, { type: 'attackApply', key, acted: true })!
    expect(done.pending?.tactical?.enemies[0]).toMatchObject({ hp: 5, conditions: ['restrained'] })
    expect(done.pending?.attacks?.[0]?.fisticuffs).toEqual({ actor: 1, steps: 1, opening: undefined })
    expect(prepareAttack(board, selection, brawler(), done.pending!.attacks!)?.fisticuffs?.steps).toBe(1)
    expect(prepareAttack({ ...board, time: { ...board.time, round: 2 } }, selection, brawler(), done.pending!.attacks!)?.fisticuffs?.steps).toBe(0)
    expect(fisticuffsSteps(done.pending!.attacks!, 2, 1)).toBe(0)
    const reflexes = [{ ...done.pending!.attacks![0]!, fisticuffs: { actor: 1, steps: 1, opening: true as const } }]
    expect(fisticuffsSteps(reflexes, 1, 1, true)).toBe(1)
    expect(fisticuffsSteps(reflexes, 1, 1)).toBe(0)
  })

  it.each([{ kind: 'prone' }, { kind: 'push', to: { x: 3, y: 1 } }] as const)(
    'offers $kind without another check and excludes blocked squares from the push', choice => {
    const board = field()
    const key = 'attack-fisticuffs-shove'
    const plan = prepareAttack(board, selection, brawler(), [])!
    const ready = advance(game(board), { type: 'attackCheck', attack: { key, plan, d20: [18] } })!
    const rolled = advance(ready, { type: 'fisticuffsDie', key, faces: [2] })!
    const blocked = combatTerrain(board, undefined, { x: 3, y: 0 }, 'wall')
    expect(fisticuffsChoices(board, rolled.pending!.attack!, blocked)).not.toContainEqual({ kind: 'push', to: { x: 3, y: 0 } })
    expect(advance(rolled, { type: 'fisticuffsChoice', key, choice: { kind: 'push', to: { x: 2, y: 1 } }, damage: { dice: [[2]], sneak: [] } })).toBeUndefined()
    const chosen = advance(rolled, { type: 'fisticuffsChoice', key, choice, damage: { dice: [[2]], sneak: [] } })!
    const done = advance(chosen, { type: 'attackApply', key, acted: true })!
    const after = done.pending!.tactical!
    expect(after.enemies[0]?.hp).toBe(10)
    if (choice.kind === 'prone') expect(after.enemies[0]?.conditions).toEqual(['prone'])
    else expect(linkedToken(after, { id: 1, type: 'creature' })).toMatchObject(choice.to)
  })

  it('does not present a maneuver against an oversized or immune enemy or a damage roll for fixed unarmed damage', () => {
    const board = field()
    const huge = { ...board, tokens: board.tokens.map(marker => marker.enemyId === 1 ? { ...marker, size: 'huge' as const } : marker) }
    const plan = prepareAttack(huge, selection, brawler(), [])!
    expect(fisticuffsChoices(huge, { key: 'attack-fists', d20: [15], plan })).toEqual([{ kind: 'grow' }])
    const immune = { ...board, enemies: [{ ...board.enemies[0]!, profileId: 'will-o-wisp' }] }
    const immunePlan = prepareAttack(immune, selection, brawler(), [])!
    expect(fisticuffsChoices(immune, { key: 'attack-fists', d20: [15], plan: immunePlan })).not.toContainEqual({ kind: 'grapple' })
    expect(prepareAttack(board, { ...selection, weapon: 'unarmed' }, { ...brawler(), weapons: [] }, [])?.fisticuffs).toBeUndefined()
    const dusted = prepareAttack(board, { ...selection, weapon: 'unarmed', alternate: true }, { ...brawler(), weapons: [] }, [])!
    expect(dusted).toMatchObject({ sides: 4, explosionFrom: 4, fisticuffs: { steps: 0 } })
  })

  it('moves Title Holder’s explosion threshold as the die grows and awards +1 beyond d12', () => {
    const board = field()
    const history = [{ round: 1, fisticuffs: { actor: 1, steps: 3 }, text: ['Aumentou', 'Increased'] as [string, string] }]
    const plan = prepareAttack(board, selection, brawler(10), history)!
    const key = 'attack-fists-title'
    const attempt = { key, plan, d20: [18] }
    expect(fisticuffsDie(attempt)).toEqual({ sides: 12, overflow: 1, explosionFrom: 11 })
    const initial = game()
    const ready = advance({ ...initial, pending: { ...initial.pending!, attacks: history } }, { type: 'attackCheck', attack: attempt })!
    expect(advance(ready, { type: 'fisticuffsDie', key, faces: [11] })).toBeUndefined()
    const rolled = advance(ready, { type: 'fisticuffsDie', key, faces: [11, 3] })!
    const candidate: AttackCheck = { ...rolled.pending!.attack!, fists: { dice: [{ faces: [11, 3], choice: { kind: 'grow' } }] } }
    const complete = advance(rolled, { type: 'fisticuffsChoice', key, choice: { kind: 'grow' }, damage: rollAttackDamage(candidate) })!
    expect(attackDamage(complete.pending!.attack!)).toBe(13)
  })
})

describe('Bully as a two-handed weapon', () => {
  const brawler = { ...advancedPlayClass('magus', 6), name: 'Iria', ancestry: 'orc', pack: 'knight', clothing: '', weapons: [],
    perks: { 'ancestry-beefy': { id: 'bully' } } }
  const holding = () => {
    const source = placeParticipant(combat, { type: 'hero', id: 1 }, 1, 1)
    const board = placeParticipant(placeParticipant({ ...source, enemies: [{ ...combat.enemies[0]!, name: 'Captive' },
      { ...combat.enemies[0]!, id: 2, name: 'Enemy', armor: 1 }] }, { type: 'creature', id: 1 }, 2, 1), { type: 'creature', id: 2 }, 1, 2)
    const model = prepareAttack(board, { ...normal, weapon: 'unarmed', skill: 'brawl', grapple: 'grab' }, brawler, [])!
    return syncCombatGrips(applyAttackToBoard(board, { key: 'attack-hold-bully', plan: model, d20: [20] }, false), undefined).tactical
  }
  const choose = (board: ReturnType<typeof holding>): AttackSelection => ({ ...normal, target: 2, skill: 'brawl',
    weapon: 'bully-' + linkedToken(board, { id: 1, type: 'creature' })?.id })

  it('uses the same die for both creatures and maintains the existing grip through command replay', () => {
    const board = holding()
    const plan = prepareAttack(board, choose(board), brawler, [])!
    expect(plan).toMatchObject({ sides: 4, skill: 'brawl', bully: { armor: 2, relation: 'ordinary' } })
    const key = 'attack-bully'
    const attack: AttackCheck = { key, plan, d20: [18] }
    expect(isAttackCheck(attack)).toBe(true)
    const state: SoloState = { ...initialState(), party: ['iria'], pending: { id: 'event', target: 'encounter', face: 2, tactical: board } }
    const checked = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(checked, { type: 'attackDamage', key, damage: { dice: [[4]], sneak: [] } })!
    const applied = advance(rolled, { type: 'attackApply', key, acted: false })!
    expect(applied.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([8, 7])
    expect(applied.pending?.tactical?.tokens.find(token => token.heroId === 1)?.grip?.kind).toBe('hero-grapple')
    expect(applied.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(applied.pending?.health?.map(entry => entry.after)).toEqual([8, 7])
    expect(advance(applied, { type: 'attackApply', key, acted: false })).toBeUndefined()
  })

  it('disallows a captive larger than the wielder, a self-target, an occupied hand or an absent talent', () => {
    const board = holding()
    expect(prepareAttack(board, { ...choose(board), target: 1 }, brawler, [])).toBeUndefined()
    const large = { ...board, tokens: board.tokens.map(marker => marker.enemyId === 1 ? { ...marker, size: 'large' as const } : marker) }
    expect(prepareAttack(large, choose(large), brawler, [])).toBeUndefined()
    const plan = prepareAttack(board, choose(board), brawler, [])!
    const state: SoloState = { ...initialState(), party: ['iria'], pending: { id: 'event', target: 'encounter', face: 2, tactical: large } }
    expect(advance(state, { type: 'attackCheck', attack: { key: 'attack-bully-size', plan, d20: [18] } })).toBeUndefined()
    expect(prepareAttack(board, choose(board), { ...brawler, weapons: [{ item: 'longsword', copy: 1, grip: '1h' }] }, [])).toBeUndefined()
    expect(prepareAttack(board, choose(board), { ...brawler, perks: { 'ancestry-beefy': { id: 'pack-mule' } } }, [])).toBeUndefined()
  })

  it('rolls even against an immune primary target and applies the captive’s own weakness and armor', () => {
    const base = holding()
    const board = { ...base, enemies: base.enemies.map(enemy => ({ ...enemy, profileId: enemy.id === 1 ? 'skeleton' : 'will-o-wisp' })) }
    const plan = prepareAttack(board, choose(board), brawler, [])!
    expect(plan).toMatchObject({ relation: 'immune', bully: { relation: 'weak' } })
    const attack: AttackCheck = { key: 'attack-bully-immunity', plan, d20: [18], damage: { dice: [[4]], sneak: [], bullyWeak: [3] } }
    expect(validAttackDamage(attack, attack.damage!)).toBe(true)
    expect(attackDamage(attack)).toBe(0)
    expect(attackDamage(bullyAttackOnCaptive(board, attack)!)).toBe(7)
    expect(applyAttackToBoard(board, attack, true).enemies.map(enemy => enemy.hp)).toEqual([3, 10])
    expect(validAttackDamage(attack, { ...attack.damage!, bullyWeak: [7] })).toBe(false)
    expect(decodeCommand({ type: 'attackDamage', key: attack.key, damage: attack.damage })).toBeDefined()
  })
})

describe('Shove as a Brawl action', () => {
  const adjacent = placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 1, 1), { type: 'creature', id: 1 }, 2, 1)
  const selection = { ...normal, shove: true as const }
  const stateFor = (board = adjacent): SoloState => ({ ...initialState(), party: ['hazel'], pending: { id: 'event', target: 'encounter', face: 2, tactical: board } })

  it('resolves an untrained Brawl check independently of the equipped weapon and spends an Action on a miss', () => {
    const sheet = hazel()
    const untrained = { ...sheet, trainings: Object.fromEntries(Object.entries(sheet.trainings).filter(([, id]) => id !== 'brawl')) }
    const plan = prepareAttack(adjacent, selection, untrained, [])!
    expect(plan).toMatchObject({ weapon: 'shove', skill: 'brawl', difficulty: deriveCharacter(untrained).skillList.find(skill => skill.id === 'brawl')?.difficulty })
    const key = 'attack-shove-miss'
    const ready = advance(stateFor(), { type: 'attackCheck', attack: { key, plan, d20: [1], ...(plan.modifier && { bonus: 1 }) } })!
    expect(advance(ready, { type: 'attackApply', key, acted: false, shove: { kind: 'prone' } })).toBeUndefined()
    const done = advance(ready, { type: 'attackApply', key, acted: false })!
    expect(done.pending?.tactical?.enemies[0]).toMatchObject({ hp: 10, conditions: [] })
    expect(done.pending?.tactical?.acted?.heroIds).toEqual([1])
  })

  it.each([{ kind: 'prone' }, { kind: 'push', to: { x: 3, y: 1 } }] as const)('applies $kind after a hit without changing HP', choice => {
    const key = 'attack-shove-hit'
    const plan = prepareAttack(adjacent, selection, hazel(), [])!
    const rolled: AttackCheck = { key, plan, d20: [20], ...(plan.modifier && { bonus: 1 }) }
    const checked = advance(stateFor(), decodeCommand({ type: 'attackCheck', attack: rolled })!)!
    expect(advance(checked, { type: 'attackApply', key, acted: false })).toBeUndefined()
    expect(advance(checked, { type: 'attackApply', key, acted: false, shove: { kind: 'push', to: { x: 4, y: 1 } } })).toBeUndefined()
    const applied = decodeCommand(JSON.parse(JSON.stringify({ type: 'attackApply', key, acted: true, shove: choice })))!
    const done = advance(checked, applied)!
    expect(done.pending?.tactical?.enemies[0]?.hp).toBe(10)
    expect(done.pending?.tactical?.acted?.heroIds).toEqual([1])
    if (choice.kind === 'prone') expect(done.pending?.tactical?.enemies[0]?.conditions).toEqual(['prone'])
    else expect(linkedToken(done.pending!.tactical!, { type: 'creature', id: 1 })).toMatchObject(choice.to)
    expect(advance(done, applied)).toBeUndefined()
  })

  it('limits size and reach, applies Bully and counts the Vanguard’s Wall and Armored Titan', () => {
    const brute = { ...advancedPlayClass('magus', 6), ancestry: 'orc', perks: { 'ancestry-beefy': { id: 'bully' } } }
    expect(prepareAttack(adjacent, selection, brute, [])).toMatchObject({ modifier: 1, shove: { size: 'large', bonus: 0 } })
    expect(prepareAttack(adjacent, selection, brute, [], undefined, [], 1)?.modifier).toBe(0)
    const gigantic = { ...adjacent, tokens: adjacent.tokens.map(token => token.enemyId ? { ...token, size: 'giant' as const } : token) }
    expect(prepareAttack(gigantic, selection, brute, [])).toBeUndefined()
    const vanguard = advancedPlayClass('vanguard', 6)
    expect(prepareAttack(gigantic, selection, vanguard, [])).toMatchObject({ shove: { size: 'huge', bonus: 0 } })
    expect(prepareAttack(adjacent, selection, vanguard, [])).toMatchObject({ shove: { size: 'huge', bonus: 2 } })
    const far = { ...adjacent, tokens: adjacent.tokens.map(token => token.enemyId ? { ...token, x: 5 } : token) }
    expect(prepareAttack(far, selection, vanguard, [])).toBeUndefined()
    const berserk = { ...brute, tracking: { ...brute.tracking, conditions: [{ id: 'berserk' as const, note: '' }] } }
    expect(prepareAttack(adjacent, selection, berserk, [])).toBeUndefined()
  })

  it('lets Force Unrelenting launch only up to the distance walked, then persists and rolls its Cd4', () => {
    const board = placeParticipant(placeParticipant(combat, { type: 'hero', id: 1 }, 1, 2), { type: 'creature', id: 1 }, 4, 2)
    const setup = { ...stateFor(board), pending: { ...stateFor(board).pending!, movement: combatTerrain(board, undefined, { x: 2, y: 2 }, 'difficult') } }
    const moved = advance(setup, { type: 'combatMove', step: { actor: 1, round: 1, from: { x: 1, y: 2 }, to: { x: 3, y: 2 },
      via: [{ x: 2, y: 2 }], mode: 'walk', geometry: 'euclidean',
      rules: { speed: 30, footing: 'steady', size: 1, weary: false, passBeings: false } } })!
    const { tactical, movement } = moved.pending!
    expect(movement?.spent[1]?.used).toBe(15)
    expect(combatDistanceMoved(tactical!, movement, 1)).toBe(10)
    const plan = prepareAttack(tactical!, selection, { ...advancedPlayClass('vanguard', 10), name: 'Iria' }, [], movement)!
    expect(plan.shove).toEqual({ size: 'giant', bonus: 3, forceUnrelenting: true, pushAhead: true })
    const pair = shoveTarget(tactical!, 1, 1)!
    const choices = heroShoveChoices(tactical!, pair, plan.shove!, movement)
    const launch = { kind: 'push' as const, to: { x: 6, y: 2 }, launch: true as const }
    expect(choices).toContainEqual(launch)
    expect(choices).not.toContainEqual({ ...launch, to: { x: 7, y: 2 } })
    const wall = combatTerrain(tactical!, movement, { x: 5, y: 2 }, 'wall')
    expect(heroShoveChoices(tactical!, pair, plan.shove!, wall)).not.toContainEqual(launch)
    const blocked = placeParticipant({ ...tactical!, enemies: [...tactical!.enemies, { ...tactical!.enemies[0]!, id: 2 }] }, { type: 'creature', id: 2 }, 5, 2)
    expect(heroShoveChoices(blocked, pair, plan.shove!, movement)).not.toContainEqual(launch)
    expect(heroShoveChoices(tactical!, pair, plan.shove!, undefined)).not.toContainEqual(launch)
    expect(heroShoveChoices(tactical!, pair, plan.shove!, movement, false)).not.toContainEqual(launch)

    const key = 'attack-vanguard-launch'
    const checked = advance(moved, { type: 'attackCheck', attack: { key, plan, d20: [20] } })!
    const completed = advance(checked, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackApply', key, acted: true, shove: launch })))!)!
    const launched = completed.pending!.tactical!
    expect(linkedToken(launched, { type: 'creature', id: 1 })).toMatchObject(launch.to)
    expect(launched.enemies[0]).toMatchObject({ hp: 10, conditions: ['dazed'], effects: [{ condition: 'dazed', die: 4, autoRound: true }] })
    const second = { ...launched, time: { ...launched.time, round: 2 }, acted: undefined }
    expect(advance(completed, { type: 'tactical', board: second })).toBeUndefined()
    expect(advance(completed, { type: 'tactical', board: second, roundCountdowns: [5] })).toBeUndefined()
    const continued = advance(completed, decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board: second, roundCountdowns: [4] })))!)!
    const active = continued.pending!.tactical!
    expect(active.enemies[0]).toMatchObject({ conditions: ['dazed'], effects: [{ die: 4, lastRoll: 4 }] })
    expect(combatDistanceMoved(active, continued.pending?.movement, 1)).toBe(0)
    const next = advance(continued, { type: 'tactical', board: { ...active, time: { ...active.time, round: 3 } }, roundCountdowns: [1] })!
    expect(next.pending?.tactical?.enemies[0]).toMatchObject({ conditions: [], effects: [] })
  })

  it('knocks the target Prone and applies Dazed with no movement, respecting immunity and other sources', () => {
    const marker = shoveTarget(adjacent, 1, 1)!.marker
    const prone = { kind: 'prone' as const }
    const ordinary = applyShove(adjacent, marker, 1, prone, true)
    expect(ordinary.enemies[0]?.conditions).toEqual(['prone', 'dazed'])
    const nativeDazed = { ...adjacent, enemies: [{ ...adjacent.enemies[0]!, conditions: ['dazed' as const] }] }
    const stillDazed = applyShove(nativeDazed, marker, 1, prone, true)
    const expired = applyBattleRoundCountdowns(stillDazed, { ...stillDazed, time: { ...stillDazed.time, round: 2 } }, [1])!
    expect(expired.enemies[0]).toMatchObject({ conditions: ['dazed', 'prone'], effects: [] })
    const immune = { ...adjacent, enemies: [{ ...adjacent.enemies[0]!, profileId: 'rimehorn' }] }
    expect(applyShove(immune, marker, 1, { kind: 'push', to: { x: 3, y: 1 } }, true).enemies[0]?.conditions).toEqual([])
  })
})

describe('Vanguard Crowd Control', () => {
  const choices = { ...advancedPlayClass('vanguard', 10), name: 'Iria', pack: 'knight', clothing: '',
    weapons: [{ item: 'shield', copy: 1, grip: '1h' as const }], tracking: { hp: 4, luck: 1, inventory: [{ id: 'shield', quantity: 1 }] } }
  const source = { actor: 1, target: 1, weapon: 'shield-1', skill: 'melee' as const, alternate: false, close: true,
    spendLuck: true, steadyAim: false, flanked: false, circumstance: 'normal' as const, relation: 'ordinary' as const }
  const free = { ...source, weapon: 'shove', skill: 'brawl' as const, shove: true as const, crowdControl: true as const, spendLuck: false }
  const hero: HeroLink = { id: 'iria', name: 'Iria', hp: 10, maxHp: 10, luck: 1, mana: null, level: 10, speed: 30,
    heroClass: 'vanguard', weapons: weaponOptions(deriveCharacter(choices)) }
  const setup = (x: number) => {
    const board = placeParticipant(placeParticipant({ ...combat, enemies: [{ ...combat.enemies[0]!, profileId: 'goblin' }] },
      { type: 'hero', id: 1 }, 1, 1), { type: 'creature', id: 1 }, x, 1)
    return { board, state: { ...initialState(), party: ['iria'], pending: { id: 'event', target: 'encounter', face: 2, tactical: board } } satisfies SoloState }
  }
  const check = (key: string, plan: NonNullable<ReturnType<typeof prepareAttack>>, face = 20) =>
    ({ key, plan, d20: [face], ...(plan.modifier ? { bonus: 1 } : {}) })

  it('keeps pushing during the same turn and resolves one collision against each target’s own Armor', () => {
    const { board, state } = setup(2)
    const obstacle = { ...board.enemies[0]!, id: 2, name: 'Outro', armor: 4 }
    const placed = placeParticipant({ ...board, enemies: [...board.enemies, obstacle] }, { type: 'creature', id: 2 }, 5, 1)
    const current = { ...state, pending: { ...state.pending, tactical: placed } }
    const shove = prepareAttack(placed, { ...free, crowdControl: undefined }, choices, [])!
    const attack = check('attack-crowd-forward', shove)
    const prepared = advance(current, { type: 'attackCheck', attack })!
    const pushed = advance(prepared, { type: 'attackApply', key: attack.key, acted: true, shove: { kind: 'push', to: { x: 3, y: 1 } } })!
    expect(pushed.pending?.crowdPushes).toEqual([{ actor: 1, target: 1, round: 1 }])
    const step = { actor: 1, round: 1, from: { x: 1, y: 1 }, to: { x: 5, y: 1 }, pushEnemy: 1,
      rules: { speed: 30, footing: 'steady' as const, size: 1, weary: false, passBeings: false }, mode: 'walk' as const, geometry: 'euclidean' as const }
    expect(advance(current, { type: 'combatMove', step })).toBeUndefined()
    const boardBefore = pushed.pending!.tactical!
    expect(combatStep(boardBefore, pushed.pending?.movement, { ...step, rules: { ...step.rules, speed: 10 } })).toBeUndefined()
    const preview = combatStep(boardBefore, pushed.pending?.movement, step)!
    expect(linkedToken(preview.board, { type: 'hero', id: 1 })).toMatchObject({ x: 3, y: 1 })
    expect(linkedToken(preview.board, { type: 'creature', id: 1 })).toMatchObject({ x: 4, y: 1 })
    expect(preview.movement.spent[1]).toMatchObject({ used: 15, distance: 10 })
    expect(preview.impact).toEqual([linkedToken(placed, { type: 'creature', id: 2 })!.id])
    expect(advance(pushed, { type: 'combatMove', step })).toBeUndefined()
    const impact: CrowdImpact = { key: 'attack-crowd-impact', id: 'shield-1', sides: 10, bonus: 0, perDie: 0, faces: [6], heroes: [] }
    const action = decodeCommand(JSON.parse(JSON.stringify({ type: 'combatMove', step, impact })))!
    const done = advance(pushed, action)!
    expect(done.pending?.tactical?.enemies.map(enemy => enemy.hp)).toEqual([6, 8])
    expect(done.pending?.crowdPushes).toEqual([])
    expect(done.pending?.health?.map(entry => entry.after)).toEqual([6, 8])
    expect(advance(done, action)).toBeUndefined()
  })

  it('stops at a wall and applies a collision to a protagonist instead of the wall when a token occupies the cell', () => {
    const { board } = setup(2)
    const placed = placeParticipant({ ...board, heroIds: [1, 2] }, { type: 'hero', id: 2 }, 3, 1)
    const step = { actor: 1, round: 1, from: { x: 1, y: 1 }, to: { x: 2, y: 1 }, pushEnemy: 1,
      rules: { speed: 30, footing: 'steady' as const, size: 1, weary: false, passBeings: false }, mode: 'walk' as const }
    expect(combatStep(board, combatTerrain(board, undefined, { x: 3, y: 1 }, 'wall'), step)).toBeUndefined()
    const moved = combatStep(placed, undefined, step)!
    const impact: CrowdImpact = { key: 'attack-crowd-ally', id: 'shield-1', sides: 10, bonus: 0, perDie: 0, faces: [5],
      heroes: [{ actor: 2, hp: 9, armor: 1 }] }
    expect(applyCrowdImpact(moved.board, 1, moved.impact!, impact)?.heroDamage).toEqual([{ actor: 2, hp: 9, armor: 1, after: 5 }])
    expect(applyCrowdImpact(moved.board, 1, moved.impact!, { ...impact, heroes: [] })).toBeUndefined()
  })

  it('suspends an equipped Defense attack, preserves reserved Luck, and restores the same roll after the free shove', () => {
    const { board, state } = setup(2)
    const original = check('attack-shield', prepareAttack(board, source, choices, [])!, 17)
    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack: original, crowdTargets: [1] })))!
    const offered = advance(state, command)!
    expect(offered.pending?.crowdControl).toEqual([{ actor: 1, source: 'weapon', targets: [1] }])
    expect(advance(offered, { type: 'attackReroll', key: original.key, face: 20 })).toBeUndefined()
    expect(advance(offered, { type: 'crowdSkip', actor: 1 })?.pending?.attack).toBe(offered.pending?.attack)
    const reaction = check('attack-free-shove', prepareAttack(board, free, choices, [])!)
    expect(advance(state, { type: 'attackCheck', attack: reaction })).toBeUndefined()
    const reacting = advance(offered, { type: 'attackCheck', attack: reaction })!
    expect(advance(reacting, { type: 'attackReroll', key: reaction.key, face: 4 })).toBeUndefined()
    const resumed = advance(reacting, { type: 'attackApply', key: reaction.key, acted: true, shove: { kind: 'prone' } })!
    expect(resumed.pending?.attack).toEqual({ ...original, plan: { ...original.plan, luck: 2 } })
    expect(resumed.pending?.tactical?.acted?.heroIds ?? []).toEqual([])
    expect(resumed.pending?.tactical?.enemies[0]?.conditions).toEqual(['prone', 'dazed'])
    expect(resumed.pending?.crowdControl).toBeUndefined()
  })

  it('offers the newly adjacent enemy and reopens its action from the new position after a successful shove', () => {
    const { board, state } = setup(4)
    const opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const enemy = board.enemies[0]!
    const targets = oppositionTargets(board, [hero])
    const result = actEnemy(board, opposition, enemy, planEnemy(board, enemy, targets), 'approach')
    const triggers = crowdTriggers(board, result.board, opposition, result.opposition)
    expect(triggers).toEqual([{ actor: 1, source: 'approach', targets: [1] }])
    const prior = { ...state, pending: { ...state.pending, opposition } }
    expect(advance(prior, { type: 'tactical', ...result, crowdControl: [{ ...triggers[0]!, targets: [2] }] })).toBeUndefined()
    const offered = advance(prior, { type: 'tactical', ...result, crowdControl: triggers })!
    expect(offered.pending?.opposition?.turn?.incoming?.enemy).toBe(1)
    const reaction = check('attack-free-approach', prepareAttack(result.board, free, choices, [])!)
    const reacting = advance(offered, { type: 'attackCheck', attack: reaction })!
    const done = advance(reacting, { type: 'attackApply', key: reaction.key, acted: false, shove: { kind: 'push', to: { x: 3, y: 1 } } })!
    expect(done.pending?.opposition?.turn?.incoming).toBeUndefined()
    expect(done.pending?.opposition?.turn?.positioned).toEqual([1])
    expect(linkedToken(done.pending!.tactical!, { type: 'creature', id: 1 })).toMatchObject({ x: 3, y: 1 })
    expect(done.pending?.tactical?.acted?.heroIds ?? []).toEqual([])
  })

  it.each(['square', 'hex'] as const)('interrupts a %s route that crosses and leaves Close range, then resumes with only the unused move', mode => {
    const terrain = { ...combat, heroIds: [1, 2], grid: { mode, hexKm: 3 },
      enemies: [{ ...combat.enemies[0]!, profileId: 'goblin' }] }
    const board = placeParticipant(placeParticipant(placeParticipant(terrain, { type: 'hero', id: 1 }, 4, 2),
      { type: 'hero', id: 2 }, 9, 3), { type: 'creature', id: 1 }, 2, 3)
    const opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const enemy = board.enemies[0]!
    const scout = { ...hero, id: 'scout', heroClass: 'rogue', luck: 0 }
    const targets = oppositionTargets(board, [hero, scout])
    const uninterrupted = planEnemy(board, enemy, targets.map(target => ({ ...target, hero: { ...target.hero, heroClass: 'rogue' } })),
      undefined, false, false, opposition)
    expect(uninterrupted).toMatchObject({ kind: 'strike', target: { id: 2 }, to: { x: 8, y: 3 } })
    const plan = planEnemy(board, enemy, targets, undefined, false, false, opposition)
    expect(plan).toMatchObject({ kind: 'intercept', to: { x: 3, y: 3 }, steps: 1 })
    const stopped = actEnemy(board, opposition, enemy, plan, 'approach')
    expect(stopped.opposition.turn).toMatchObject({ transit: { enemy: 1, spent: 5, stepsMoved: 1 } })
    expect(stopped.opposition.turn?.incoming).toBeUndefined()
    expect(stopped.board.acted?.enemyIds ?? []).toEqual([])

    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', ...stopped,
      crowdControl: crowdTriggers(board, stopped.board, opposition, stopped.opposition) })))!
    const state: SoloState = { ...initialState(), party: ['iria', 'scout'],
      pending: { id: 'event', target: 'encounter', face: 2, tactical: board, opposition } }
    const offered = advance(state, command)!
    expect(offered.pending?.crowdControl).toEqual([{ actor: 1, source: 'approach', targets: [1] }])
    const current = advance(offered, { type: 'crowdSkip', actor: 1 })!.pending!
    const next = planEnemy(current.tactical!, enemy, oppositionTargets(current.tactical!, [hero, scout]), undefined, false, false, current.opposition)
    expect(next).toMatchObject({ kind: 'strike', steps: 5, to: { x: 8, y: 3 }, target: { id: 2 } })
    const continued = actEnemy(current.tactical!, current.opposition!, enemy, next, 'continued')
    expect(continued.opposition.turn?.incoming?.hero).toBe(2)
    expect(continued.opposition.turn?.transit).toBeUndefined()
    expect(crowdTriggers(current.tactical!, continued.board, current.opposition, continued.opposition)).not.toContainEqual({ actor: 1, source: 'approach', targets: [1] })

    const initiator = { ...choices, progress: undefined }
    const reaction = check('attack-crowd-in-transit', prepareAttack(stopped.board, free, initiator, [], undefined, [], false, false, false)!)
    const reacting = advance(offered, { type: 'attackCheck', attack: reaction })!
    const shoved = advance(reacting, { type: 'attackApply', key: reaction.key, acted: false, shove: { kind: 'push', to: { x: 2, y: 3 } } })!.pending!
    expect(shoved.opposition?.turn?.transit?.spent).toBe(5)
    const replanned = planEnemy(shoved.tactical!, enemy, oppositionTargets(shoved.tactical!, [undefined, scout]),
      undefined, false, false, shoved.opposition)
    expect(replanned).toMatchObject({ kind: 'move', steps: 5 })
  })

  it('does not let a Dazed creature attack after it used its Action to move through a Vanguard’s reach', () => {
    const terrain = { ...combat, heroIds: [1, 2], enemies: [{ ...combat.enemies[0]!, profileId: 'goblin', conditions: ['dazed' as const] }] }
    const board = placeParticipant(placeParticipant(placeParticipant(terrain, { type: 'hero', id: 1 }, 4, 2),
      { type: 'hero', id: 2 }, 9, 3), { type: 'creature', id: 1 }, 2, 3)
    const opposition = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const enemy = board.enemies[0]!
    const scout = { ...hero, id: 'scout', heroClass: 'rogue', luck: 0 }
    const targets = oppositionTargets(board, [hero, scout])
    const plan = planEnemy(board, enemy, targets, undefined, false, false, opposition)
    expect(plan).toMatchObject({ kind: 'intercept', actionMove: true })
    const stopped = actEnemy(board, opposition, enemy, plan, 'dazed-approach')
    const continued = planEnemy(stopped.board, enemy, oppositionTargets(stopped.board, [hero, scout]), undefined, false, false, stopped.opposition)
    expect(continued).toMatchObject({ kind: 'move', steps: 5, to: { x: 8, y: 3 } })
    const done = actEnemy(stopped.board, stopped.opposition, enemy, continued, 'dazed-end')
    expect(done.opposition.turn?.incoming).toBeUndefined()
    expect(done.board.acted?.enemyIds).toEqual([1])
  })

  it('offers a guard Check once and preserves its dice after the free shove', () => {
    const { board, state } = setup(2)
    const turn = { ...initialOpposition, turn: { round: 1, damage: 0 } }
    const enemy = board.enemies[0]!
    const result = actEnemy(board, turn, enemy, planEnemy(board, enemy, oppositionTargets(board, [hero])), 'guard')
    const opposition = result.opposition!
    const incoming = opposition.turn!.incoming!
    const roll = rollDefense(incoming, hero, 'favor', true, guardChoices(hero)[0]!)
    const checked = { ...opposition, turn: { ...opposition.turn!, incoming: { ...incoming, roll } } }
    const offers = crowdTriggers(board, board, opposition, checked)
    expect(offers).toEqual([{ actor: 1, source: 'guard', targets: [1] }])
    expect(crowdTriggers(board, board, checked, checked)).toEqual([])
    const offered = advance({ ...state, pending: { ...state.pending, opposition } }, { type: 'tactical', board, opposition: checked, crowdControl: offers })!
    const reaction = check('attack-free-guard', prepareAttack(board, free, choices, [])!)
    const reacting = advance(offered, { type: 'attackCheck', attack: reaction })!
    const done = advance(reacting, { type: 'attackApply', key: reaction.key, acted: false, shove: { kind: 'push', to: { x: 3, y: 1 } } })!
    expect(done.pending?.opposition?.turn?.incoming?.roll).toEqual({ ...roll, luck: 2 })
    expect(done.pending?.tactical?.acted?.heroIds ?? []).toEqual([])
  })
})
