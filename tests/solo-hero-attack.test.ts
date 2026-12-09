import { describe, expect, it } from 'vitest'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { advance, initialState } from '../apps/web/src/solo/engine'
import type { SoloState } from '../apps/web/src/solo/engine'
import { append, decodeCommand, replay } from '../apps/web/src/solo/library'
import { applyAttackToBoard, applyAttackToSheet, attackDamage, attackHits, attackNextLuck, fortifiedBlocks, isAttackCheck, prepareAttack, validAttackDamage } from '../apps/web/src/solo/hero-attack'
import { createRecruit } from '../apps/web/src/solo/recruits'
import type { AttackCheck, AttackSelection } from '../apps/web/src/solo/hero-attack'
import { combatTerrain } from '../apps/web/src/solo/combat-movement'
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
