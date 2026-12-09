import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { craftableFormulas, craftFormula, eurekaMargin, planCombatUse, usableRemedies, validRemedyDice } from '../apps/web/src/solo/combat-alchemy'
import type { CombatUse } from '../apps/web/src/solo/combat-alchemy'
import { advance, initialState } from '../apps/web/src/solo/engine'
import { applyAttackToBoard, applyAttackToSheet, attackDamage, attackEarnsStudy, prepareAttack, validAttackDamage } from '../apps/web/src/solo/hero-attack'
import type { AttackCheck, AttackSelection } from '../apps/web/src/solo/hero-attack'
import { decodeCommand } from '../apps/web/src/solo/library'
import { applyJourneyEffect, journeyEffect } from '../apps/web/src/solo/journey'
import { advancedPlayClass } from './fixtures/class-play'

const alchemist: Decisions = { ...advancedPlayClass('alchemist', 4), name: 'Iria', pack: 'alchemist', armor: 'light-armor',
  tracking: { hp: 1, luck: 4, inventory: [{ id: 'potion-healing-i', quantity: 1 }] } }
const count = (choices: Decisions, item: string) => deriveCharacter(choices).gear.lines.find(({ key }) => key === item)?.carried ?? 0
const initial = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 },
  enemies: [{ id: 1, name: 'Alvo', armor: 1, hp: 20, maxHp: 20, morale: 6, attacks: '', conditions: [] }] }
const board = placeParticipant(placeParticipant(initial, { id: 1, type: 'hero' }, 1, 1), { id: 1, type: 'creature' }, 3, 1)
const craft: CombatUse = { type: 'combatUse', key: 'use-test', actor: 1, round: 1, cost: 'move', use: 'craft', item: 'alchemists-fire' }
const battle = { ...initialState(), party: ['iria'], pending: { id: 'event' as const, face: 1, target: 'encounter', tactical: board } }
const toss: AttackSelection = { actor: 1, target: 1, weapon: 'alchemists-fire', alternate: false, thrown: true, skill: 'craft',
  circumstance: 'normal', spendLuck: false, close: false, relation: 'ordinary', flanked: false, steadyAim: false }
const wizard: Decisions = { ...advancedPlayClass('wizard', 10), name: 'Iria', tracking: { hp: 4, mana: 1, luck: 4,
  inventory: ['potion-mana-i', 'potion-mana-ii', 'potion-mana-iii'].map(id => ({ id, quantity: 1 })) } }
const drinkMana: CombatUse = { ...craft, key: 'use-test-mana', use: 'drink', cost: 'action', item: 'potion-mana-i' }

describe('alchemical items on the Solo board', () => {
  it.each([[1, undefined], [2, 10], [5, 10], [6, 9], [9, 9], [10, 8]] as const)('usa a margem de Eureca no nível %i', (level, margin) => {
    expect(eurekaMargin(deriveCharacter(advancedPlayClass('alchemist', level)))).toBe(margin)
  })

  it('credita Eureca pela margem final de Ofício e conserva o crédito num único recibo', () => {
    const choices: Decisions = { ...alchemist, base: { ...alchemist.base, awareness: 3, reason: 6 },
      tracking: { ...alchemist.tracking, inventory: [{ id: 'alchemists-fire', quantity: 1 }] } }
    const plan = prepareAttack(board, toss, choices, [])!
    expect(plan.eureka).toBe(10)
    const face = plan.difficulty + 10 - 6
    expect(face).toBeLessThan(20)
    const attack: AttackCheck = { key: 'attack-eureka', plan: { ...plan, modifier: 1 }, d20: [face], bonus: 6 }
    expect(attackEarnsStudy(attack)).toBe(true)
    expect(attackEarnsStudy({ ...attack, bonus: 5 })).toBe(false)
    expect(attackEarnsStudy({ ...attack, d20: [face, face - 1] })).toBe(false)
    expect(prepareAttack(board, { ...toss, skill: 'ranged' }, choices, [])?.eureka).toBeUndefined()
    const paid = applyAttackToSheet(choices, attack)!
    expect(paid.tracking?.counters?.study).toBe(1)
    expect(count(paid, 'alchemists-fire')).toBe(0)
    expect(applyAttackToSheet(paid, attack)).toBe(paid)
  })

  it('fabrica com Matéria-prima no limite de 10 ouros sem conhecer a fórmula nem carregar materiais', () => {
    const expert: Decisions = { ...advancedPlayClass('alchemist', 10), name: 'Iria', pack: 'alchemist',
      tracking: { hp: 4, luck: 4, counters: { study: 1 } }, stored: { 'materials:10000': 1 } }
    const sheet = deriveCharacter(expert)
    const item = 'potion-regeneration-ii'
    const action: CombatUse = { ...craft, key: 'use-prima-materia', item, primaMateria: true }
    expect(sheet.formulas.some(formula => formula.id === item)).toBe(false)
    expect(craftableFormulas(sheet, expert, true).some(formula => formula.item === 'potion-regeneration-iii')).toBe(false)
    expect(planCombatUse(expert, sheet, { ...action, primaMateria: undefined })).toBeUndefined()
    expect(planCombatUse(expert, sheet, { ...action, item: 'potion-regeneration-iii' })).toBeUndefined()
    const withoutTools = { ...expert, stored: { ...expert.stored, 'alchemy-tools': 1 } }
    expect(planCombatUse(withoutTools, deriveCharacter(withoutTools), action)).toBeUndefined()
    const lowerLevel = { ...alchemist, tracking: { ...alchemist.tracking, counters: { study: 1 } } }
    expect(planCombatUse(lowerLevel, deriveCharacter(lowerLevel), action)).toBeUndefined()
    const plan = planCombatUse(expert, sheet, action)!
    expect(plan.updated.tracking?.counters?.study).toBe(0)
    expect(plan.updated.stored).toEqual(expert.stored)
    expect(count(plan.updated, item)).toBe(1)
    expect(planCombatUse(plan.updated, deriveCharacter(plan.updated), action)).toBeUndefined()
    const recorded = decodeCommand(JSON.parse(JSON.stringify(plan.result)))!
    expect(recorded).toMatchObject({ primaMateria: true })
    expect(decodeCommand({ ...plan.result, item: 'potion-regeneration-iii' })).toBeUndefined()
    const stage = advance(battle, recorded)!
    const finished = advance(stage, { type: 'combatUseApply', key: action.key })!
    expect(finished.pending?.attacks?.at(-1)?.text[0]).toContain('Matéria-prima · 1 dado de Estudo')
    expect(finished.pending?.movement?.spent[1]?.skippedMove).toBe(true)
  })

  it('uses carried materials and a known formula, and spends the Move once after applying the staged craft', () => {
    const sheet = deriveCharacter(alchemist)
    const plan = planCombatUse(alchemist, sheet, craft)!
    expect(count(plan.updated, 'alchemists-fire')).toBe(1)
    expect(deriveCharacter(plan.updated).gear.lines.find(({ item }) => item.id === 'materials')?.carriedMaterials).toBe(9500)
    expect(craftFormula(alchemist, sheet, 'potion-healing-i')).toBeUndefined()
    const withoutTools = { ...alchemist, stored: { 'alchemy-tools': 1 } }
    expect(craftFormula(withoutTools, deriveCharacter(withoutTools), craft.item)).toBeUndefined()
    const storedMaterials = { ...alchemist, stored: { 'materials:10000': 1 } }
    expect(craftFormula(storedMaterials, deriveCharacter(storedMaterials), craft.item)).toBeUndefined()
    const saved = decodeCommand(JSON.parse(JSON.stringify(plan.result)))!
    const pending = advance(battle, saved)!
    expect(pending.pending?.itemUse?.key).toBe(craft.key)
    expect(advance(pending, saved)).toBeUndefined()
    const applied = advance(pending, { type: 'combatUseApply', key: craft.key })!
    expect(applied.pending?.movement?.spent[1]?.skippedMove).toBe(true)
    expect(applied.pending?.tactical?.acted?.heroIds ?? []).toEqual([])
    expect(advance(applied, { type: 'combatUseApply', key: craft.key })).toBeUndefined()
  })

  it('does not throw through a wall or without stock, and consumes the flask on either result', () => {
    expect(prepareAttack(board, toss, alchemist, [])).toBeUndefined()
    const choices = craftFormula(alchemist, deriveCharacter(alchemist), craft.item)!
    expect(prepareAttack(board, toss, choices, [], { round: 1, spent: {}, terrain: { '2,1': 'wall' } })).toBeUndefined()
    const plan = prepareAttack(board, toss, choices, [])!
    expect(plan).toMatchObject({ perDie: 1, explosionFrom: 6 })
    const hit: AttackCheck = { key: 'attack-flask', plan, d20: [19], damage: { dice: [[6, 3]], sneak: [] } }
    expect(validAttackDamage(hit, hit.damage!)).toBe(true)
    expect(attackDamage(hit)).toBe(10)
    expect(applyAttackToBoard(board, hit, true).enemies[0]).toMatchObject({ hp: 10, conditions: ['burning'], counters: [{ value: 4 }] })
    const missed: AttackCheck = { key: 'attack-missed', plan, d20: [1] }
    const spent = applyAttackToSheet(choices, missed)!
    expect(count(spent, craft.item)).toBe(0)
    expect(applyAttackToSheet(spent, missed)).toBe(spent)
    const spentHit = applyAttackToSheet(choices, hit)!
    expect(count(spentHit, craft.item)).toBe(0)
    const hitPending = advance(battle, { type: 'attackCheck', attack: { ...hit, damage: undefined } })!
    const rolled = advance(hitPending, { type: 'attackDamage', key: hit.key, damage: hit.damage! })!
    const resolved = advance(rolled, { type: 'attackApply', key: hit.key, acted: false })!
    expect(resolved.pending?.tactical?.acted?.heroIds).toEqual([1])
  })

  it('replays the recorded potion dice with Potency, never rolling again on confirmation', () => {
    const drink: CombatUse = { ...craft, use: 'drink', cost: 'action', item: 'potion-healing-i' }
    const sheet = deriveCharacter(alchemist)
    const plan = planCombatUse(alchemist, sheet, drink, [[6, 2]])!
    expect(plan.result).toMatchObject({ dice: [[6, 2]], healed: 11, potency: 1 })
    expect(plan.updated.tracking?.hp).toBe(12)
    expect(count(plan.updated, drink.item)).toBe(0)
    expect(validRemedyDice(drink.item, [[6]], 1)).toBe(false)
    expect(validRemedyDice(drink.item, [[4, 2]], 1)).toBe(false)
    expect(decodeCommand({ ...plan.result, healed: 12 })).toBeUndefined()
    const other = { ...alchemist, heroClass: 'vanguard' }
    expect(planCombatUse(other, deriveCharacter(other), { ...drink, cost: 'move' })).toBeUndefined()
  })

  it.each([['i', 1], ['ii', 2], ['iii', 3]] as const)('restaura Mana %s e bloqueia todas as três poções até o Descanso', (tier, countDice) => {
    const sheet = deriveCharacter(wizard)
    const item = 'potion-mana-' + tier
    const dice = Array.from({ length: countDice }, () => [3])
    const plan = planCombatUse(wizard, sheet, { ...drinkMana, item }, dice)!
    expect(plan.result).toMatchObject({ dice, potency: 0, restoredMana: countDice * 4 })
    expect(plan.updated.tracking).toMatchObject({ hp: 4, mana: 1 + countDice * 4, manaPotionUsed: true })
    expect(count(plan.updated, item)).toBe(0)
    expect(usableRemedies(deriveCharacter(plan.updated), plan.updated)).toEqual([])
    const command = decodeCommand(JSON.parse(JSON.stringify(plan.result)))!
    expect(command).toMatchObject({ type: 'combatUse', restoredMana: countDice * 4 })
    expect(decodeCommand({ ...plan.result, restoredMana: 4 * countDice + 1 })).toBeUndefined()
    expect(decodeCommand({ ...plan.result, healed: 1 })).toBeUndefined()
    expect(decodeCommand({ ...plan.result, potency: 1 })).toBeUndefined()
    expect(decodeCommand({ ...plan.result, dice: [[6, 3], ...dice.slice(1)] })).toBeUndefined()
    const prepared = advance(battle, command)!
    const resolved = advance(prepared, { type: 'combatUseApply', key: drinkMana.key })!
    expect(resolved.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(resolved.pending?.attacks?.at(-1)?.text[0]).toContain(`+${countDice * 4} Mana`)
  })

  it('limita a cura de Mana ao máximo e reabilita poções apenas se o Descanso recuperar Mana', () => {
    const sheet = deriveCharacter(wizard)
    const maxMana = sheet.mana!
    const low = { ...wizard, tracking: { ...wizard.tracking, mana: maxMana - 1 } }
    const full = planCombatUse(low, sheet, drinkMana, [[6]])!
    expect(full.result.restoredMana).toBe(1)
    expect(full.updated.tracking?.mana).toBe(maxMana)
    const resting = { ...initialState(), pending: { id: 'rest' as const, managedJourney: true as const } }
    const rest = (choices: Decisions, fed: boolean) => {
      const effect = journeyEffect(resting, choices, 'iria', fed)
      return applyJourneyEffect(resting, choices, effect, { key: 'rest-test-mana', lodging: fed ? true : undefined, effects: [effect] })!
    }
    expect(rest(full.updated, true).tracking?.manaPotionUsed).toBe(true)
    const spentAgain = { ...full.updated, tracking: { ...full.updated.tracking, mana: maxMana - 2 } }
    expect(rest(spentAgain, false).tracking).toMatchObject({ mana: maxMana - 2, manaPotionUsed: true })
    const rested = rest(spentAgain, true)
    expect(rested.tracking?.mana).toBe(maxMana)
    expect(rested.tracking?.manaPotionUsed).toBeUndefined()
    const afterCast = { ...rested, tracking: { ...rested.tracking, mana: maxMana - 3 } }
    expect(planCombatUse(afterCast, sheet, { ...drinkMana, item: 'potion-mana-ii' }, [[1], [1]])?.result.restoredMana).toBe(3)
  })

  it('usa Antitoxina com PV cheios e remove somente Enjoado', () => {
    const sheet = deriveCharacter(alchemist)
    const action: CombatUse = { ...drinkMana, item: 'antitoxin' }
    const fresh: Decisions = { ...alchemist, tracking: { ...alchemist.tracking, hp: sheet.hp!,
      conditions: [{ id: 'blinded', note: '' }, { id: 'sickened', note: 'Veneno' }, { id: 'sickened', note: 'Outra fonte' }],
      inventory: [{ id: action.item, quantity: 2 }] } }
    const plan = planCombatUse(fresh, deriveCharacter(fresh), action)!
    expect(plan.result.dice).toBeUndefined()
    expect(count(plan.updated, action.item)).toBe(1)
    expect(plan.updated.tracking).toMatchObject({ hp: sheet.hp, conditions: [{ id: 'blinded', note: '' }] })
    expect(planCombatUse(plan.updated, deriveCharacter(plan.updated), action)).toBeUndefined()
    expect(decodeCommand(plan.result)).toMatchObject({ item: 'antitoxin' })
    expect(decodeCommand({ ...plan.result, dice: [[4]] })).toBeUndefined()
  })
})
