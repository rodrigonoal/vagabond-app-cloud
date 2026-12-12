import { alchemyHealing } from '@vagabond/rulebook/alchemy-effects'
import { gmRandomTableById } from '@vagabond/rulebook/gm-random-tables'
import { creatureProfiles, isBeastType } from '@vagabond/rulebook/creature-profiles'
import type { Character } from './character'
import type { Decisions } from './choices'
import type { DamageRoll } from './attack-dice'
import { quickDiceExplosionLimit } from './quick-roll'
import { potencyBonus, printedDamageRoll } from './attack-dice'
import { alchemicalWeapon } from './gear'
import { gmCountdownFace, gmStepCountdown } from './gm-tactical-events'
import { playCreatureProfiles } from './play-creatures'
import { planInventoryChange } from './sheet-inventory'
import { currentResources } from './sheet-tracking'
import type { SheetTracking } from './sheet-tracking'

const potionRanks = ['i', 'ii', 'iii'] as const
const ranked = (name: string) => potionRanks.map((rank) => 'potion-' + name + '-' + rank)
const speed = ranked('speed')
const invulnerability = ranked('invulnerability')
const healing = ranked('healing')
const mana = ranked('mana')
const regeneration = ranked('regeneration')
export const modifierPotionIds = new Set([...speed, ...invulnerability,
  'potion-diminution', 'potion-growth', 'potion-flying', 'potion-giant-strength'])
export const functionalConsumableIds = new Set([...modifierPotionIds, ...healing, ...mana, ...regeneration,
  'potion-polymorph', 'homunculus-soup'])
export const potionBeastForms = creatureProfiles.filter(isBeastType)
export function randomPotionEntry(roll: number) {
  return gmRandomTableById.get('pocao-metamorfose')?.rows.find(({ first }) => first === roll)
}

const potionProfileAliases: Readonly<Record<string, string>> = {
  Bull: 'cattle',
  Cow: 'cattle',
  'Giant Spider': 'spider-giant',
  Tyrannosaurus: 'tyrannosaurus-rex',
}

export function randomPotionForm(roll: number) {
  const name = randomPotionEntry(roll)?.result[1]
  if (!name) return
  const alias = potionProfileAliases[name]
  const normalized = name.toLowerCase()
  return potionBeastForms.find(({ id, original }) => id === alias
    || original.toLowerCase().split('/').some((variant) => variant.trim() === normalized))
}
const potionRank = (id: string, name: string) => ranked(name).indexOf(id) + 1
export const isRegenerationPotion = (id: string) => regeneration.includes(id)
export function recoveryPotion(id: string, sheet: Character) {
  if (mana.includes(id)) {
    const rank = potionRank(id, 'mana')
    return { resource: 'mana' as const, roll: { base: 6, die: true, count: rank, bonus: rank } }
  }
  if (healing.includes(id)) {
    const roll = printedDamageRoll(alchemyHealing[id])
    const potency = potencyBonus(sheet.heroClass?.id, sheet.level)
    if (roll) return { resource: 'hp' as const, roll: { ...roll, bonus: (roll.bonus ?? 0) + potency, exploding: potency > 0 } }
  }
}

export function potionModifiers(tracking: SheetTracking | undefined) {
  const potions = new Set(tracking?.activePotions)
  return {
    armor: Math.max(0, ...invulnerability.filter((id) => potions.has(id)).map((id) => potionRank(id, 'invulnerability'))),
    speed: Math.max(0, ...speed.filter((id) => potions.has(id)).map((id) => 5 * potionRank(id, 'speed'))),
    fly: potions.has('potion-flying') ? 120 : 0,
    size: Number(potions.has('potion-growth')) - Number(potions.has('potion-diminution')),
    damageSteps: -Number(potions.has('potion-diminution')),
    damageDice: Number(potions.has('potion-growth')),
    meleeSteps: Number(potions.has('potion-giant-strength')),
  }
}

export function planItemUse(state: Decisions, sheet: Character, use: {
  key: string; local: boolean; total?: number; form?: string; randomFace?: number; adopt?: boolean
}) {
  const line = sheet.gear.lines.find(({ key, carried }) => key === use.key && carried > 0)
  if (!line || !(functionalConsumableIds.has(line.item.id) || alchemicalWeapon(line.item) || line.item.consumable))
    return { error: 'invalid' } as const
  const id = line.item.id
  const resources = currentResources(sheet, state.tracking)
  const recovery = recoveryPotion(id, sheet)
  const regen = isRegenerationPotion(id) && gmCountdownFace(alchemyHealing[id])
  const minimum = recovery ? (recovery.roll.count ?? 1) + (recovery.roll.bonus ?? 0) : 0
  const maximum = recovery && 'exploding' in recovery.roll && recovery.roll.exploding ? Infinity
    : recovery ? (recovery.roll.count ?? 1) * recovery.roll.base + (recovery.roll.bonus ?? 0) : 0
  if (use.local && recovery && (!Number.isSafeInteger(use.total) || use.total! < minimum || use.total! > maximum
    || recovery.resource === 'mana' && (resources.mana === null || state.tracking?.manaPotionLocked)
    || recovery.resource === 'hp' && resources.hp === null)) return { error: 'invalid' } as const
  if (use.local && (regen && state.tracking?.regenerationPotion || invulnerability.includes(id) && state.tracking?.invulnerabilityLocked))
    return { error: 'invalid' } as const
  const polymorph = use.local && id === 'potion-polymorph'
  const result = polymorph && use.randomFace !== undefined ? randomPotionEntry(use.randomFace) : undefined
  const form = !polymorph ? undefined : use.randomFace === undefined
    ? potionBeastForms.find(({ id }) => id === use.form) : randomPotionForm(use.randomFace)
  if (polymorph && !form && !result) return { error: 'invalid' } as const
  const homunculus = id === 'homunculus-soup' && use.adopt ? playCreatureProfiles.get('homunculus') : undefined
  const removed = planInventoryChange(state, sheet, { id, metal: line.metal?.id, quantity: line.quantity - 1, carried: line.carried - 1 })
  if (removed.error) return removed
  const tracking: SheetTracking = { ...removed.patch.tracking }
  if (use.local && recovery?.resource === 'hp') tracking.hp = Math.min(resources.maxHp!, resources.hp! + use.total!)
  if (use.local && recovery?.resource === 'mana') {
    tracking.mana = Math.min(resources.maxMana!, resources.mana! + use.total!)
    tracking.manaPotionLocked = true
  }
  if (use.local && regen) tracking.regenerationPotion = { id, die: regen }
  if (use.local && modifierPotionIds.has(id)) {
    tracking.activePotions = [...new Set([...(tracking.activePotions ?? []), id])]
    if (invulnerability.includes(id)) tracking.invulnerabilityLocked = true
  }
  if (form) tracking.potionForm = form.id
  if (homunculus) tracking.creatures = { ...tracking.creatures,
    homunculus: { profileId: homunculus.id, name: '', hp: homunculus.hp } }
  return { patch: { ...removed.patch, tracking }, error: undefined } as const
}

export function regenerationDamageRoll(sheet: Character, die: number): DamageRoll {
  const bonus = potencyBonus(sheet.heroClass?.id, sheet.level)
  return { base: die, die: true, countdown: true, bonus, exploding: bonus > 0 }
}

export function progressRegeneration(sheet: Character, tracking: SheetTracking, roll: number | readonly number[]) {
  const current = tracking.regenerationPotion
  const { hp, maxHp } = currentResources(sheet, tracking)
  if (!current || hp === null || maxHp === null) return
  const chain = typeof roll === 'number' ? [roll] : roll
  const { bonus = 0, exploding } = regenerationDamageRoll(sheet, current.die)
  if (!chain.length || chain.length > quickDiceExplosionLimit + 1
    || chain.some((face) => !Number.isSafeInteger(face) || face < 1 || face > current.die)
    || (!exploding && chain.length > 1)
    || chain.slice(0, -1).some((face) => face !== current.die)
    || (exploding && chain.at(-1) === current.die && chain.length <= quickDiceExplosionLimit)) return
  const next = gmStepCountdown(current.die, chain[0])
  return { ...tracking, hp: Math.min(maxHp, hp + chain.reduce((total, face) => total + face, bonus)),
    regenerationPotion: next ? { ...current, die: next } : undefined }
}

export function potionAttackDamage(base: DamageRoll, tracking: SheetTracking | undefined, ranged: boolean): DamageRoll {
  if (!base.die) return base
  const potion = potionModifiers(tracking)
  if (!potion.damageSteps && !potion.meleeSteps && !potion.damageDice) return base
  return { ...base, steps: (base.steps ?? 0) + potion.damageSteps + (ranged ? 0 : potion.meleeSteps),
    count: (base.count ?? 1) + potion.damageDice }
}
