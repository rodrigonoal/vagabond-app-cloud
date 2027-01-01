import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { shedEquipment } from './gaseous-form'
import { placeRecovery } from './recovery-pile'
import { gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import { mistDose, needsProfile, rolledProfile, polymorphPotion, angerDie, potionRounds, potionTimers, timedDrink } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { modifierPotionIds, isRegenerationPotion, planItemUse, progressRegeneration, recoveryPotion, regenerationDamageRoll } from '@vagabond/domain/item-use'
import { contextualDamageTotal, damageDicePool } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { addSheetConditions, currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { leagueDice } from './league-dice'
import { sickenedHealingPenalty } from './combat-dice'
import type { PartyHero, PartySave } from './party-save'

export type RecoveryReceipt = {
  inTown?: true; hero: number; item: string; resource: 'hp' | 'mana'; restored: number; penalty: number; roll: QuickDiceResult
}

function recoveryStock(hero: PartyHero, doomed = false) {
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const resources = currentResources(sheet, choices.tracking)
  const conditions = [...sheetConditionEffects(sheet, choices.tracking).active]
  const available = !hero.fallen && !!resources.hp && !gmImmobile(conditions) && !conditions.includes('berserk')
  const options = available ? sheet.gear.lines.flatMap((line) => {
    if (line.carried <= 0) return []
    const potion = recoveryPotion(line.item.id, sheet)
    const useful = !!angerDie(line.item.id) || timedDrink(line.item.id) || (!potion ? isRegenerationPotion(line.item.id) && !choices.tracking?.regenerationPotion
      : potion.resource === 'hp' ? !doomed && resources.hp! < resources.maxHp!
      : resources.mana !== null && resources.maxMana !== null && resources.mana < resources.maxMana && !choices.tracking?.manaPotionLocked)
    return useful ? [{ line, potion }] : []
  }) : []
  return { sheet, resources, conditions, options }
}

export const availableLeagueRecovery = (hero: PartyHero, doomed = false) => recoveryStock(hero, doomed).options

export type PotionShape = { form: string; variant?: number } | { roll: true }

type PotionUse = { drops?: NonNullable<ReturnType<typeof shedEquipment>>['drops']; hero: PartyHero; random: number; receipt?: RecoveryReceipt }

export function drinkLeagueRecovery(hero: PartyHero, key: string, seed: number, inspiration = false, doomed = false, shape?: PotionShape, inRoom = false): PotionUse | undefined {
  const { sheet, resources, conditions, options } = recoveryStock(hero, doomed)
  const option = options.find(({ line }) => line.key === key)
  if (!option || !!shape !== (option.line.item.id === polymorphPotion)) return
  const { line, potion } = option
  if (!potion) {
    const id = line.item.id
    if (shape) {
      if (hero.choices.tracking?.potionForm || hero.choices.tracking?.wildShape || hero.potions?.some(p => p.id === id)) return
      const dice = leagueDice(seed)
      const [a, b] = 'roll' in shape ? dice.roll([{ sides: 6, count: 2 }]).groups[0].dice.flat() : []
      const face = a && a * 10 + b
      const variant = 'form' in shape ? shape.variant : undefined
      if (variant !== undefined && variant !== 0 && !(variant === 1 && 'form' in shape && shape.form === 'dog')) return
      const form = face ? rolledProfile(face) : 'form' in shape ? shape.form : undefined
      const used = planItemUse(hero.choices, sheet, { key, local: true, form, randomFace: form ? undefined : face })
      if (!used.patch) return
      const potions = [...potionTimers(hero), { id, rounds: potionRounds(id), face, variant: variant || undefined }]
      return { hero: { ...hero, potions, choices: { ...hero.choices, ...used.patch } }, random: dice.state }
    }
    const die = angerDie(id)
    const result = die || timedDrink(id) && !modifierPotionIds.has(id)
      ? planInventoryChange(hero.choices, sheet, { id, quantity: line.quantity - 1, carried: line.carried - 1 })
      : planItemUse(hero.choices, sheet, { key, local: true })
    if (!result.patch) return
    if (timedDrink(id) && potionTimers(hero).some(p => p.id === id)) return
    const potions = timedDrink(id) ? [...potionTimers(hero), { id, rounds: potionRounds(id) }] : hero.potions
    const choices = { ...hero.choices, ...result.patch }
    if (die) {
      const tracking = addSheetConditions(sheet, choices.tracking, [{ id: 'berserk', note: id }])
      if (!tracking.conditions?.some(c => c.id === 'berserk' && c.note === id)) return
      return { hero: { ...hero, anger: { id, die }, choices: { ...choices, tracking } }, random: seed }
    }
    if (id === mistDose) {
      const shed = shedEquipment(choices, inRoom)
      return shed && { hero: { ...hero, choices: shed.choices, potions }, drops: shed.drops, random: seed }
    }
    if (id === 'potion-freedom' && choices.tracking?.conditions) {
      choices.tracking = { ...choices.tracking, conditions: choices.tracking.conditions.filter(c => c.id !== 'restrained' && c.id !== 'paralyzed') }
    }
    return { hero: { ...hero, potions, choices }, random: seed }
  }
  const dice = leagueDice(seed)
  const pool = damageDicePool(potion.roll)
  const baseGroups = pool.length
  if (inspiration && potion.resource === 'hp') pool.push({ sides: 6, count: 1, damage: { fixed: 0, perDie: 0, healing: true } })
  const roll = dice.roll(pool)
  const total = contextualDamageTotal(roll)
  const baseTotal = contextualDamageTotal({ ...roll, groups: roll.groups.slice(0, baseGroups) })
  if (total === undefined || baseTotal === undefined) return
  const result = planItemUse(hero.choices, sheet, { key, local: true, total: baseTotal })
  if (!result.patch) return
  const penalty = potion.resource === 'hp' && conditions.includes('sickened') ? sickenedHealingPenalty(roll) : 0
  const { resource } = potion
  const before = resources[resource]!
  const cap = resource === 'hp' ? resources.maxHp! : resources.maxMana!
  const restored = Math.min(cap - before, Math.max(0, total - penalty))
  const receipt: RecoveryReceipt = { hero: hero.id, item: line.item.id, resource, restored, penalty, roll }
  return { hero: { ...hero, choices: { ...hero.choices, ...result.patch,
    tracking: { ...result.patch.tracking, [resource]: before + restored } } }, random: dice.state, receipt }
}

export function tickLeagueRegeneration(hero: PartyHero, dice: ReturnType<typeof leagueDice>, inspiration = false, doomed = false): (PotionUse & { receipt: RecoveryReceipt }) | undefined {
  const { choices } = hero
  const tracking = choices.tracking
  const potion = tracking?.regenerationPotion
  if (!tracking || !potion || hero.fallen) return
  const sheet = deriveCharacter(choices)
  const { hp, maxHp } = currentResources(sheet, tracking)
  if (!hp || maxHp === null) return
  const pool = damageDicePool(regenerationDamageRoll(sheet, potion.die))
  if (inspiration) pool.push({ sides: 6, count: 1, damage: { fixed: 0, perDie: 0, healing: true } })
  const roll = dice.roll(pool)
  const chain = roll.groups[0].dice[0]
  const stepped = progressRegeneration(sheet, tracking, chain)
  if (!stepped) return
  const penalty = sheetConditionEffects(sheet, tracking).active.has('sickened') ? sickenedHealingPenalty(roll) : 0
  const restored = doomed ? 0 : Math.min(maxHp - hp, Math.max(0, (contextualDamageTotal(roll) ?? 0) - penalty))
  return { hero: { ...hero, choices: { ...choices, tracking: { ...stepped, hp: hp + restored } } }, random: dice.state,
    receipt: { hero: hero.id, item: potion.id, resource: 'hp', restored, penalty, roll } }
}

export function usePartyRecovery(party: PartySave, heroId: number, key: string, seed: number, shape?: PotionShape): PartySave | undefined {
  if (party.battle || party.road?.pending || party.heroes.some(needsProfile)) return
  const hero = party.heroes.find(({ id }) => id === heroId)
  let exploration = party.exploration
  const room = exploration && !exploration.outside && exploration.rooms.find(r => r.id === exploration?.current)
  const recovered = hero && drinkLeagueRecovery(hero, key, party.recoveryRandom ?? seed, false, false, shape, !!room)
  if (!recovered) return
  if (recovered.drops?.length) {
    if (!room || !exploration || room.tokens.length >= gmLimits.tokens) return
    const token = linkedToken(room, { type: 'hero', id: heroId })
    if (!token) return
    const pile = placeRecovery(exploration, room, recovered.drops.map(drop => ({ ...drop, x: token.x, y: token.y, shed: true })))
    exploration = { ...exploration, containers: pile.containers, rooms: exploration.rooms.map(r => r === room ? pile.encounter : r) }
  }
  return { ...party, exploration, recoveryRandom: recovered.random || 1, lastRecovery: recovered.receipt && !party.distanceFromTown
      ? { ...recovered.receipt, inTown: true } : recovered.receipt,
    ...(recovered.hero.choices.tracking?.regenerationPotion && !recovered.receipt && { sicknessRandom: party.sicknessRandom ?? (recovered.random || 1) }),
    heroes: party.heroes.map((entry) => entry.id === heroId ? recovered.hero : entry) }
}
