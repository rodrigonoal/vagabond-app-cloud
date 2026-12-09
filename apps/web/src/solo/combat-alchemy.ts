import type { Character } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'
import { alchemyItems } from '@vagabond/rulebook/magic'
import type { Text } from './catalog'
import { merchantLot } from './icemark-commerce'

const alchemyById = new Map(alchemyItems.map(item => [item.id, item]))
const formulaCost = 5 * coin.silver
const primaMateriaLimit = 10 * coin.gold

export const thrownAlchemy = {
  'alchemists-fire': { element: 'Fogo', burning: true },
  'acid-basic': { element: 'Ácido', burning: true },
} as const

export function alchemicalThrow(id: string) {
  return Object.hasOwn(thrownAlchemy, id) ? thrownAlchemy[id as keyof typeof thrownAlchemy] : undefined
}

export const alchemicalPotency = (sheet: Character) => sheet.heroClass?.id === 'alchemist' ? Math.floor(sheet.level / 4) : 0
export const eurekaMargin = (sheet: Character) => sheet.heroClass?.id === 'alchemist' && sheet.level >= 2
  ? 10 - Math.floor((sheet.level - 2) / 4) : undefined
export const knowsPrimaMateria = (sheet: Character) => sheet.heroClass?.id === 'alchemist' && sheet.level >= 10

export function gainStudiedDie(choices: Decisions) {
  const tracking = choices.tracking
  const study = tracking?.counters?.study ?? 0
  if (study >= Number.MAX_SAFE_INTEGER) return choices
  return { ...choices, tracking: { ...tracking, counters: { ...tracking?.counters, study: study + 1 } } }
}

const remedies: Readonly<Record<string, { count: number; sides: 6 | 10; bonus: number; mana?: true }>> = {
  'potion-healing-i': { count: 1, sides: 6, bonus: 1 },
  'potion-healing-ii': { count: 2, sides: 6, bonus: 2 },
  'potion-healing-iii': { count: 3, sides: 6, bonus: 3 },
  'potion-mana-i': { count: 1, sides: 6, bonus: 1, mana: true },
  'potion-mana-ii': { count: 2, sides: 6, bonus: 2, mana: true },
  'potion-mana-iii': { count: 3, sides: 6, bonus: 3, mana: true },
  't26-1': { count: 1, sides: 6, bonus: 0 },
  't26-2': { count: 1, sides: 10, bonus: 0 },
  't26-9': { count: 0, sides: 6, bonus: 0 },
}

const regenerationDice = { 'potion-regeneration-i': 4, 'potion-regeneration-ii': 6, 'potion-regeneration-iii': 8 } as const
type RegenerationDie = 4 | 6 | 8
type Potency = 0 | 1 | 2
export type CombatRegeneration = { source: string; actor: number; actorName: string; die: RegenerationDie; potency: Potency }
export type RegenerationRoll = { source: string; faces: number[]; healed: number }
export const regenerationDie = (item: string) => Object.hasOwn(regenerationDice, item)
  ? regenerationDice[item as keyof typeof regenerationDice] : undefined

export type CombatUse = { type: 'combatUse'; key: string; actor: number; round: number; cost: 'action' | 'move'; item: string }
  & { use: 'craft' | 'drink' | 'extinguish'; primaMateria?: true }
export type CombatUseResult = CombatUse & { actorName: string; subject: Text; dice?: number[][]; potency?: number; healed?: number; restoredMana?: number }
export type CombatUseCommand = CombatUse & Partial<Pick<CombatUseResult, 'actorName' | 'subject' | 'dice' | 'potency' | 'healed' | 'restoredMana'>>

function remedyFor(item: string) {
  return Object.hasOwn(remedies, item) ? remedies[item] : undefined
}

export function manaPotionNeedsRest(sheet: Character, choices: Decisions) {
  return choices.tracking?.manaPotionUsed === true
    && sheet.gear.lines.some(line => line.carried > 0 && remedyFor(line.item.id)?.mana)
}

export function useItemChange(choices: Decisions, sheet: Character, id: string, delta: -1 | 1) {
  const line = sheet.gear.lines.find(entry => entry.item.id === id)
  const inventory = planInventoryChange(choices, sheet, { id,
    quantity: (line?.quantity ?? 0) + delta, carried: (line?.carried ?? 0) + delta })
  if (!inventory.error) return { ...choices, ...inventory.patch }
}

function regionalRemedy(item: string, sheet: Character) {
  const face = /^t26-([129])$/.exec(item)?.[1]
  if (!face) return
  const lot = merchantLot({ kind: 'alchemist', face: Number(face) })
  const line = lot && sheet.gear.customItems.find(entry => entry.carried > 0 && entry.note.startsWith('Icemark ' + lot.key + ' · '))
  if (lot && line) return { name: lot.name, line }
}

export function usableRemedies(sheet: Character, choices: Decisions) {
  const { hp, maxHp, mana, maxMana } = currentResources(sheet, choices.tracking)
  if (hp == null || hp <= 0 || sheet.gear.hands >= 2) return []
  const ids = Object.entries(remedies).flatMap(([item, rule]) => (rule.mana
    ? mana !== null && maxMana !== null && mana < maxMana && !choices.tracking?.manaPotionUsed
    : maxHp !== null && hp < maxHp) ? [item] : [])
  if (choices.tracking?.conditions?.some(condition => condition.id === 'sickened')) ids.push('antitoxin')
  ids.push(...Object.keys(regenerationDice))
  return ids.flatMap(item => {
    const stock = sheet.gear.lines.find(line => line.item.id === item && line.carried > 0)
    const regional = regionalRemedy(item, sheet)
    const name: Text | undefined = stock ? [stock.item.name, stock.item.original] : regional?.name
    return name ? [{ item, name }] : []
  })
}

function spendFormulaMaterials(choices: Decisions, sheet: Character) {
  let spent = 0
  let updated = choices
  for (const line of sheet.gear.lines) {
    if (!line.carriedMaterials || line.materialsRemaining === undefined) continue
    const cost = Math.min(line.carriedMaterials, formulaCost - spent)
    const remainingValue = line.materialsRemaining - cost
    const quantity = Math.ceil(remainingValue / (line.materialValue ?? coin.gold))
    const materials = planInventoryChange(updated, sheet, { id: 'materials', materialValue: line.materialValue,
      quantity, carried: quantity - (line.quantity - line.carried), remainingValue })
    if (materials.error) return
    updated = { ...updated, ...materials.patch }
    spent += cost
    if (spent === formulaCost) return updated
  }
}

export function craftFormula(choices: Decisions, sheet: Character, id: string, primaMateria = false) {
  if (sheet.heroClass?.id !== 'alchemist' || sheet.gear.hands >= 2
    || !sheet.gear.lines.some(line => line.item.id === 'alchemy-tools' && line.carried > 0)) return
  if (primaMateria) {
    const formula = alchemyById.get(id)
    const study = choices.tracking?.counters?.study ?? 0
    if (!knowsPrimaMateria(sheet) || study < 1 || !formula || formula.price > primaMateriaLimit) return
    const updated = useItemChange(choices, sheet, id, 1)
    if (updated) return { ...updated, tracking: { ...updated.tracking, counters: { ...updated.tracking?.counters, study: study - 1 } } }
    return
  }
  if (!sheet.formulas.some(formula => formula.id === id)) return
  const spent = spendFormulaMaterials(choices, sheet)
  if (spent) return useItemChange(spent, sheet, id, 1)
}

export function craftableFormulas(sheet: Character, choices: Decisions, primaMateria = false) {
  const formulas = primaMateria ? alchemyItems.filter(item => item.price <= primaMateriaLimit) : sheet.formulas
  return formulas.map(formula => ({ item: formula.id, name: [formula.name, formula.original] as Text,
    available: !!craftFormula(choices, sheet, formula.id, primaMateria) }))
}

export function validRemedyDice(item: string, dice: unknown, potency: number): dice is number[][] {
  const regeneration = regenerationDie(item)
  const rule = regeneration ? { count: 1, sides: regeneration, mana: false } : remedyFor(item)
  return !!rule && (!rule.mana || potency === 0) && Array.isArray(dice) && dice.length === rule.count && dice.every(chain => Array.isArray(chain)
    && chain.length >= 1 && chain.length <= (potency ? quickDiceExplosionLimit + 1 : 1)
    && chain.every((face, index) => Number.isInteger(face) && face >= 1 && face <= rule.sides
      && (index === chain.length - 1 ? !potency || face < rule.sides || index === quickDiceExplosionLimit : face === rule.sides)))
}

function regenerationAfterRoll(die: RegenerationDie, face: number) {
  const next = gmStepCountdown(die, face)
  return next === 4 || next === 6 || next === 8 ? next : undefined
}

export function startCombatRegeneration(action: CombatUseResult): CombatRegeneration | undefined {
  const die = action.use === 'drink' && regenerationDie(action.item)
  const face = action.dice?.[0]?.[0]
  const potency = action.potency
  if (!die || face === undefined || potency !== 0 && potency !== 1 && potency !== 2) return
  const next = regenerationAfterRoll(die, face)
  if (next) return { die: next, source: action.key, actor: action.actor, actorName: action.actorName, potency }
}

export function roundRegeneration(effects: readonly CombatRegeneration[] | undefined, before: GmEncounter | undefined, after: GmEncounter) {
  return before && after.time.round > before.time.round ? effects?.filter(effect => after.heroIds.includes(effect.actor)) ?? [] : []
}

export function regenerationHealing(faces: readonly number[], potency: number) {
  return faces.reduce((total, face) => total + face + potency, 0)
}

export function rollRegeneration(die: RegenerationDie, potency: number) {
  return rollQuickDice([{ sides: die, count: 1, ...(potency && { explosion: { from: die, to: die } }) }]).groups[0]!.dice[0]!
}

export function stepCombatRegeneration(effects: CombatRegeneration[] | undefined, due: readonly CombatRegeneration[], rolls: readonly RegenerationRoll[]) {
  if (due.length !== rolls.length) return
  if (!due.length) return { effects }
  const next: CombatRegeneration[] = []
  for (const [index, effect] of due.entries()) {
    const roll = rolls[index]!
    const item = effect.die === 4 ? 'potion-regeneration-i' : effect.die === 6 ? 'potion-regeneration-ii' : 'potion-regeneration-iii'
    if (roll.source !== effect.source || !validRemedyDice(item, [roll.faces], effect.potency)
      || !Number.isSafeInteger(roll.healed) || roll.healed < 0 || roll.healed > regenerationHealing(roll.faces, effect.potency)) return
    const die = regenerationAfterRoll(effect.die, roll.faces[0]!)
    if (die) next.push({ ...effect, die })
  }
  return { effects: next.length ? next : undefined }
}

export function validCombatUseResult(action: CombatUseCommand): action is CombatUseResult {
  if (!/^use-[a-z0-9-]{1,53}$/i.test(action.key) || !action.actorName?.trim() || !action.subject?.length) return false
  const noRoll = action.dice === undefined && action.potency === undefined && action.healed === undefined && action.restoredMana === undefined
  if (action.use === 'craft') {
    const formula = alchemyById.get(action.item)
    return !!formula && (action.primaMateria === undefined || action.primaMateria === true && formula.price <= primaMateriaLimit)
      && noRoll
  }
  if (action.primaMateria !== undefined) return false
  if (action.use === 'extinguish') return action.item === 'burning' && action.cost === 'action' && noRoll
  if (action.item === 'antitoxin') return noRoll
  const regeneration = regenerationDie(action.item)
  if (regeneration) {
    const { dice, potency, healed } = action
    return action.restoredMana === undefined && (potency === 0 || potency === 1 || potency === 2)
      && validRemedyDice(action.item, dice, potency) && healed !== undefined && Number.isSafeInteger(healed)
      && healed >= 0 && healed <= regenerationHealing(dice[0]!, potency)
  }
  const remedy = remedyFor(action.item)
  const { dice, potency, healed, restoredMana } = action
  if (!remedy || potency === undefined || ![0, 1, 2].includes(potency) || !validRemedyDice(action.item, dice, potency)) return false
  const amount = remedy.mana ? restoredMana : healed
  return (remedy.mana ? healed === undefined : restoredMana === undefined)
    && amount !== undefined && Number.isSafeInteger(amount) && amount >= 1
    && (!remedy.count || amount <= remedy.bonus + dice.flat().reduce((sum, face) => sum + face + potency, 0))
}

export function planCombatUse(choices: Decisions, sheet: Character, action: CombatUse, savedDice?: number[][]) {
  if (action.cost === 'move' && !sheet.countPerk('deft-hands')) return
  if (action.primaMateria && action.use !== 'craft') return
  const { hp, maxHp, mana, maxMana } = currentResources(sheet, choices.tracking)
  if (!hp || choices.tracking?.conditions?.some(({ id }) => ['incapacitated', 'unconscious', 'paralyzed'].includes(id))) return
  const actorName = choices.name
  if (action.use === 'extinguish') {
    if (action.cost !== 'action' || action.item !== 'burning' || !choices.tracking?.conditions?.some(entry => entry.id === 'burning')) return
    const result: CombatUseResult = { ...action, actorName, subject: ['Apagar chamas', 'Put out the flames'] }
    return { result, updated: { ...choices, tracking: { ...choices.tracking,
      conditions: choices.tracking.conditions.filter(condition => condition.id !== 'burning') } } }
  }
  if (action.use === 'craft') {
    const formula = alchemyById.get(action.item)
    const updated = formula && craftFormula(choices, sheet, action.item, action.primaMateria)
    if (!formula || !updated) return
    const result: CombatUseResult = { ...action, actorName, subject: [formula.name, formula.original] }
    return { result, updated }
  }
  const subject = usableRemedies(sheet, choices).find(entry => entry.item === action.item)?.name
  if (!subject) return
  const custom = regionalRemedy(action.item, sheet)?.line
  const reduced = custom && planCustomInventoryChange(choices, sheet, { ...custom, quantity: custom.quantity - 1, carried: custom.carried - 1 })
  const updated = custom ? reduced && !reduced.error && { ...choices, ...reduced.patch } : useItemChange(choices, sheet, action.item, -1)
  if (!updated) return
  if (action.item === 'antitoxin') {
    const result: CombatUseResult = { ...action, actorName, subject }
    return { result, updated: { ...updated, tracking: { ...updated.tracking,
      conditions: updated.tracking?.conditions?.filter(condition => condition.id !== 'sickened') } } }
  }
  const regeneration = regenerationDie(action.item)
  if (regeneration) {
    const potency = alchemicalPotency(sheet)
    if (maxHp === null || savedDice && !validRemedyDice(action.item, savedDice, potency)) return
    const dice = savedDice ?? [rollRegeneration(regeneration, potency)]
    const healed = Math.min(maxHp - hp, regenerationHealing(dice[0]!, potency))
    const result: CombatUseResult = { ...action, actorName, subject, dice, potency, healed }
    return { result, updated: { ...updated, tracking: { ...updated.tracking, hp: hp + healed } } }
  }
  const remedy = remedyFor(action.item)!
  const current = remedy.mana ? mana : hp
  const cap = remedy.mana ? maxMana : maxHp
  if (current === null || cap === null) return
  const potency = remedy.mana ? 0 : alchemicalPotency(sheet)
  if (savedDice && !validRemedyDice(action.item, savedDice, potency)) return
  const dice = savedDice ?? (remedy.count ? rollQuickDice([{ sides: remedy.sides, count: remedy.count,
    ...(potency && { explosion: { from: remedy.sides, to: remedy.sides } }) }]).groups[0]!.dice : [])
  const amount = remedy.count ? remedy.bonus + dice.flat().reduce((sum, face) => sum + face + potency, 0) : cap
  const restored = Math.min(cap - current, amount)
  const result: CombatUseResult = { ...action, actorName, subject, dice, potency,
    healed: remedy.mana ? undefined : restored, restoredMana: remedy.mana ? restored : undefined }
  const recovery = remedy.mana ? { mana: current + restored, manaPotionUsed: true as const } : { hp: current + restored }
  return { result, updated: { ...updated, tracking: { ...updated.tracking, ...recovery } } }
}
