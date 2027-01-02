import { relicPowerGold } from '@vagabond/rulebook/relic-powers'
import type { RelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { alchemyItems, spells } from '@vagabond/rulebook/magic'
import { statusRules } from '@vagabond/rulebook/status'
import { creatureProfiles, isBeastType } from '@vagabond/rulebook/creature-profiles'
import type { Character } from './character'
import type { Purchase } from './choices'
import { isValuedSupply } from './gear'
import { hexLimit, hexTargetMaxLength } from './hex'
import { activeDruidForm } from './player-creatures'
import type { PolymorphEffect } from './player-creatures'
import { skillIds } from '@vagabond/rulebook/character-rules'
import { isPreparationDelivery } from './concentration'
import { isCustomGear } from './custom-gear'
import type { CustomGear } from './custom-gear'
import { readPlayLayout } from './play-layout'
import type { PlayLayout } from './play-layout'
import { creaturesAfterFocus, readPlayCreatures } from './play-creatures'
import type { PlayCreatures } from './play-creatures'
import type { ActiveHex, HexEffect } from './hex'
import { deliveryIds } from './spell-calculator'
import type { DeliveryId } from './spell-calculator'
import { enchantManaRequired, equipmentResources, namedRelicById, readStoredCasting, storedCastingKind } from './relic-equipment'
import type { StoredCasting } from './relic-equipment'
import { isRegenerationPotion, modifierPotionIds, potionBeastForms, potionModifiers } from './item-use'
import { gmCountdownFace } from './gm-tactical-events'
import type { GmCountdownFace } from './gm-table'
import { readCardDecks } from './card-draw'
import type { SavedCardDecks } from './card-draw'

export type SheetConditionId = Exclude<keyof typeof statusRules, 'fatigued'>
type SheetCondition = { id: SheetConditionId; note: string }

export const sheetConditionIds = (Object.keys(statusRules) as (keyof typeof statusRules)[])
  .filter((id): id is SheetConditionId => id !== 'fatigued')
const modifierKinds = ['armor', 'speed', 'endure', 'reflex', 'will', 'cast-max', 'note'] as const
type ModifierKind = typeof modifierKinds[number]
type SheetModifier = { kind: ModifierKind; amount: number; note: string }
type SheetPreparation = { delivery: 'glyph' | 'imbue'; spell: string; note: string }
export const imbueTargetMaxLength = 120
export type OwnedImbueTarget = { item: string; copy: number }
export const relicBondLimit = 3
export type ImbueTarget = OwnedImbueTarget | { description: string }
export const localSpellIds = ['bless', 'enchant', 'fade', 'ward', 'tempo'] as const
export type LocalSpellId = typeof localSpellIds[number]
export type LocalSpellTarget = 'self' | OwnedImbueTarget
export type LocalSpellEffect = { target: LocalSpellTarget; sustained?: true; speedFeet?: number; minute?: true; relicPowers?: RelicPowerValue[]; additionalItems?: OwnedImbueTarget[]; relicMana?: number; viaItem?: true }
export type ForgeDuration = { caster: number; round?: number }
export type EquipmentState = OwnedImbueTarget & { forged?: ForgeDuration; goldDie?: GmCountdownFace | 0; armorWear?: number; resources?: Record<string, number>; spell?: string; curseRank?: number; castings?: StoredCasting[]; worn?: true; provisions?: string[]; flight?: true; inscriptions?: string[] }
type WeaponOil = OwnedImbueTarget & { oil: string }
type OilRitual = OwnedImbueTarget & { oil: string; coated?: true }

const matchesItemCopy = (target: OwnedImbueTarget | undefined, item: string, copy: number) =>
  target?.item === item && target.copy === copy

export function clearWeaponOil(tracking: SheetTracking | undefined, item: string, copy: number): SheetTracking {
  const oilRitual = tracking?.oilRitual
  return { ...tracking,
    weaponOils: tracking?.weaponOils?.filter((oil) => !matchesItemCopy(oil, item, copy)),
    ...(oilRitual && matchesItemCopy(oilRitual, item, copy) && { oilRitual: { ...oilRitual, coated: undefined } }),
  }
}
export const virtuosoBenefits = ['inspiration', 'resolve', 'valor'] as const
export type VirtuosoBenefit = typeof virtuosoBenefits[number]

// Quantity is the change from the starting inventory. Changes in wealth are recorded separately.
type InventoryAdjustment = Purchase & { materialSpent?: number }
export type CustomInventoryItem = {
  id: number
  name: string
  quantity: number
  carried: number
  slots: number
  note: string
  profile?: CustomGear
}

export type SheetTracking = {
  hp?: number
  hpMaxOffset?: number
  castingHpSpent?: number
  mana?: number
  luck?: number
  fatigue?: number
  currency?: number
  conditions?: SheetCondition[]
  modifiers?: SheetModifier[]
  inventory?: InventoryAdjustment[]
  gearNotes?: Record<string, string>
  customInventory?: CustomInventoryItem[]
  nextCustomItemId?: number
  counters?: Record<string, number>
  details?: Record<string, string>
  concentration?: string[]
  concentrationDeliveries?: Partial<Record<string, DeliveryId>>
  concentrationImbueTargets?: Partial<Record<string, ImbueTarget>>
  localSpellEffects?: Partial<Record<LocalSpellId, LocalSpellEffect>>
  wildShape?: string
  polymorphEffect?: PolymorphEffect
  organicMaul?: true
  hex?: ActiveHex
  hiddenAttacks?: string[]
  cardDecks?: SavedCardDecks
  perkVisibility?: Partial<Record<string, boolean>>
  playLayout?: PlayLayout
  creatures?: PlayCreatures
  oilRitual?: OilRitual
  weaponOils?: WeaponOil[]
  activePotions?: string[]
  manaPotionLocked?: true
  invulnerabilityLocked?: true
  regenerationPotion?: { id: string; die: GmCountdownFace }
  potionForm?: string
  relicSlots?: Record<string, number>
  boundRelics?: OwnedImbueTarget[]
  equipmentState?: EquipmentState[]
  virtuoso?: VirtuosoBenefit
  temporarySpells?: string[]
  lastSupplementalCast?: { primary: string; extra: string }
  preparations?: SheetPreparation[]
  snarerootGlyph?: true
  soloReceipts?: string[]
  soloCombatReceipts?: string[]
  soloFatigue?: true
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value)
const natural = (value: unknown): value is number => integer(value) && value >= 0
const idString = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value)
const conditionId = (value: unknown): value is SheetConditionId =>
  sheetConditionIds.some((id) => id === value)
const saturate = (value: number) => Math.max(Number.MIN_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, value))
const notes = (value: unknown) => typeof value === 'string' && value.length <= 16_000
const gearKey = /^[a-z][a-z0-9-]*(?:@[a-z][a-z0-9-]*)?(?::\d+)?$/
const ownedTarget = (value: unknown): value is OwnedImbueTarget =>
  isRecord(value) && typeof value.item === 'string' && gearKey.test(value.item) && natural(value.copy) && value.copy > 0

export function endLocalSpell(tracking: SheetTracking | undefined, id: LocalSpellId): SheetTracking {
  if (tracking?.localSpellEffects?.[id]?.sustained) {
    return trackConcentration(tracking, (tracking.concentration ?? []).filter((entry) => entry !== id))
  }
  const effects = { ...tracking?.localSpellEffects }
  delete effects[id]
  return { ...tracking, localSpellEffects: Object.keys(effects).length ? effects : undefined }
}

// An attack or Cast ends only the actor’s own Fade. Other sources of
// invisibility (and Fade maintained on someone else) remain independent.
export function endSelfFade(tracking: SheetTracking | undefined) {
  return tracking?.localSpellEffects?.fade?.target === 'self' ? endLocalSpell(tracking, 'fade') : tracking
}

const nonnegativeFields = ['hp', 'mana', 'luck', 'fatigue', 'currency'] as const

function activeDeliveries(active: readonly string[], value: unknown): SheetTracking['concentrationDeliveries'] {
  if (!isRecord(value)) return
  const entries = Object.entries(value).flatMap(([id, raw]) => {
    const delivery = deliveryIds.find((entry) => entry === raw)
    return delivery && active.includes(id) && !id.startsWith('ability-') ? [[id, delivery] as const] : []
  })
  return entries.length ? Object.fromEntries(entries) : undefined
}

function activeImbueTargets(deliveries: SheetTracking['concentrationDeliveries'], value: unknown): SheetTracking['concentrationImbueTargets'] {
  if (!isRecord(value)) return
  const entries = Object.entries(value).flatMap(([id, target]): [string, ImbueTarget][] => {
    if (deliveries?.[id] !== 'imbue' || !isRecord(target)) return []
    if (typeof target.description === 'string') {
      const description = target.description.trim()
      return description && description.length <= imbueTargetMaxLength ? [[id, { description }]] : []
    }
    return typeof target.item === 'string' && gearKey.test(target.item) && natural(target.copy) && target.copy > 0
      ? [[id, { item: target.item, copy: target.copy }]] : []
  })
  return entries.length ? Object.fromEntries(entries) : undefined
}

export function trackConcentration(tracking: SheetTracking | undefined, active: readonly string[], cast?: {
  spellId: string; delivery: DeliveryId; imbueTarget?: ImbueTarget
}) {
  const prior = activeDeliveries(tracking?.concentration ?? [], tracking?.concentrationDeliveries)
  const concentrationDeliveries = activeDeliveries(active, cast ? { ...prior, [cast.spellId]: cast.delivery } : prior)
  const { wildShape, polymorphEffect, concentrationImbueTargets: priorTargets, creatures: priorCreatures,
    localSpellEffects: priorEffects, ...rest } = tracking ?? {}
  const concentrationImbueTargets = activeImbueTargets(concentrationDeliveries,
    cast ? { ...priorTargets, [cast.spellId]: cast.imbueTarget } : priorTargets)
  const ongoing = active.filter((id) => !isPreparationDelivery(concentrationDeliveries?.[id]))
  const creatures = creaturesAfterFocus(priorCreatures, ongoing)
  const localSpellEffects = Object.fromEntries(localSpellIds.flatMap((id) => {
    const effect = priorEffects?.[id]
    return effect && (!effect.sustained || ongoing.includes(id) && cast?.spellId !== id) ? [[id, effect]] : []
  }))
  return { ...rest, concentration: [...active], concentrationDeliveries, ...(concentrationImbueTargets && { concentrationImbueTargets }),
    ...(creatures && { creatures }),
    ...(Object.keys(localSpellEffects).length && { localSpellEffects }),
    ...(wildShape && ((polymorphEffect && polymorphEffect.duration !== 'focus') || ongoing.includes('polymorph'))
      && { wildShape, ...(polymorphEffect && { polymorphEffect }) }) }
}

export function sheetConditionEffects(sheet: Pick<Character, 'gear' | 'immunities'>, tracking?: SheetTracking, shape?: { stats: { 'Status Immunities'?: string } }) {
  const immune = new Set<SheetConditionId>(shape
    ? sheetConditionIds.filter((id) => shape.stats['Status Immunities']?.split(/[,;]/).some(
      (name) => name.trim().toLowerCase() === statusRules[id].en.name.toLowerCase()))
    : sheet.immunities)
  const recorded = tracking?.conditions ?? []
  const active = new Set<SheetConditionId>()
  const add = (id: SheetConditionId) => {
    if (immune.has(id) || active.has(id)) return
    active.add(id)
    if (id === 'unconscious') {
      add('blinded')
      add('incapacitated')
      add('prone')
    }
    if (id === 'paralyzed') add('incapacitated')
    if (id === 'blinded' || id === 'incapacitated' || id === 'restrained') add('vulnerable')
  }
  for (const { id } of recorded) add(id)
  if (tracking?.localSpellEffects?.fade?.target === 'self') add('invisible')
  if (!shape && sheet.gear.restrained) add('restrained')
  if (active.has('incapacitated')) active.delete('berserk')
  if (active.has('berserk')) {
    immune.add('frightened')
    active.delete('frightened')
  }
  const focusBlocker = (['incapacitated', 'berserk', 'dazed'] as const).find((id) => active.has(id))
  return { active, immune, focusBlocker,
    movementBlocked: active.has('incapacitated') || active.has('paralyzed') || active.has('restrained') }
}

export function addSheetConditions(sheet: Character, tracking: SheetTracking | undefined, additions: readonly SheetCondition[]) {
  const shape = activeDruidForm(sheet, tracking)
  const recorded = tracking?.conditions ?? []
  const { immune } = sheetConditionEffects(sheet, { ...tracking, conditions: [...recorded, ...additions] }, shape)
  return reconcileSheetConditions(sheet, { ...tracking,
    conditions: [...recorded, ...additions.filter(({ id }) => !immune.has(id))],
  })
}

export function reconcileSheetConditions(sheet: Character, tracking: SheetTracking) {
  const shape = activeDruidForm(sheet, tracking)
  const effects = sheetConditionEffects(sheet, tracking, shape)
  // A form's immunities suppress prior conditions without erasing them.
  const conditions = tracking.conditions?.filter(({ id }) =>
    (shape || !sheet.immunities.some((immune) => immune === id))
    && !(id === 'berserk' && effects.active.has('incapacitated'))
    && !(id === 'frightened' && effects.active.has('berserk')))
  let next = conditions?.length !== tracking.conditions?.length ? { ...tracking, conditions } : tracking
  if (next.snarerootGlyph && !sheet.countPerk('snareroot-trapper')) next = { ...next, snarerootGlyph: undefined }
  if (next.wildShape && !shape) next = { ...next, wildShape: undefined, polymorphEffect: undefined }
  if (sheet.heroClass?.id !== 'wizard' || sheet.level < 10) {
    for (const id of ['ward', 'tempo'] as const) {
      if (next.localSpellEffects?.[id] && !next.localSpellEffects[id].viaItem && !sheet.spells.some(({ entry }) => entry.id === id)) next = endLocalSpell(next, id)
    }
  }
  if (next.organicMaul && (!sheet.gear.organicMaul || effects.active.has('incapacitated'))) next = { ...next, organicMaul: undefined }
  return effects.focusBlocker && (next.concentration?.length || next.wildShape || next.concentrationDeliveries)
    ? trackConcentration(next, []) : next
}

function isInventoryAdjustment(value: unknown): value is InventoryAdjustment {
  return isRecord(value) && idString(value.id) && integer(value.quantity)
    && (value.metal === undefined || idString(value.metal))
    && (value.materialValue === undefined || isValuedSupply(value.id) && natural(value.materialValue) && value.materialValue > 0)
    && (value.materialSpent === undefined || isValuedSupply(value.id) && natural(value.materialSpent))
}

export function isCustomInventoryItem(value: unknown): value is CustomInventoryItem {
  return isRecord(value) && natural(value.id) && value.id > 0
    && typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 120
    && natural(value.quantity) && value.quantity > 0
    && natural(value.carried) && value.carried <= value.quantity
    && natural(value.slots) && Number.isSafeInteger(value.slots * value.carried)
    && notes(value.note) && (value.profile === undefined || isCustomGear(value.profile))
}

export function readSheetTracking(value: unknown): SheetTracking | undefined {
  if (!isRecord(value)) return
  const parsed: SheetTracking = {}
  const cardDecks = readCardDecks(value.cardDecks)
  if (cardDecks) parsed.cardDecks = cardDecks
  const virtuoso = virtuosoBenefits.find((benefit) => benefit === value.virtuoso)
  if (virtuoso) parsed.virtuoso = virtuoso
  for (const field of nonnegativeFields) {
    const amount = value[field]
    if (natural(amount) && (field !== 'fatigue' || amount <= 5)) parsed[field] = amount
  }
  if (integer(value.hpMaxOffset)) parsed.hpMaxOffset = value.hpMaxOffset
  if (natural(value.castingHpSpent)) parsed.castingHpSpent = value.castingHpSpent
  if (Array.isArray(value.conditions)) {
    parsed.conditions = value.conditions.filter((row): row is SheetCondition => isRecord(row) && conditionId(row.id) && notes(row.note))
  }
  if (Array.isArray(value.modifiers)) {
    parsed.modifiers = value.modifiers.filter((row): row is SheetModifier =>
      isRecord(row) && modifierKinds.some((kind) => kind === row.kind) && integer(row.amount) && notes(row.note))
  }
  if (Array.isArray(value.inventory)) parsed.inventory = value.inventory.filter(isInventoryAdjustment)
  if (isRecord(value.gearNotes)) {
    parsed.gearNotes = Object.fromEntries(Object.entries(value.gearNotes)
      .filter((row): row is [string, string] => gearKey.test(row[0]) && typeof row[1] === 'string' && notes(row[1])))
  }
  if (Array.isArray(value.customInventory)) {
    const seen = new Set<number>()
    parsed.customInventory = value.customInventory.filter((entry): entry is CustomInventoryItem => {
      if (!isCustomInventoryItem(entry) || seen.has(entry.id)) return false
      seen.add(entry.id)
      return true
    })
  }
  if (natural(value.nextCustomItemId) && value.nextCustomItemId > 0) parsed.nextCustomItemId = value.nextCustomItemId
  if (Array.isArray(value.preparations)) {
    parsed.preparations = value.preparations.filter((row): row is SheetPreparation => isRecord(row)
      && (row.delivery === 'glyph' || row.delivery === 'imbue') && idString(row.spell) && notes(row.note))
  }
  if (isRecord(value.counters)) {
    parsed.counters = Object.fromEntries(Object.entries(value.counters)
      .filter((row): row is [string, number] => idString(row[0]) && natural(row[1])))
  }
  if (isRecord(value.details)) {
    parsed.details = Object.fromEntries(Object.entries(value.details)
      .filter((row): row is [string, string] => idString(row[0]) && typeof row[1] === 'string' && notes(row[1])))
  }
  for (const field of ['concentration', 'temporarySpells'] as const) {
    const selections = value[field]
    if (Array.isArray(selections)) parsed[field] = [...new Set(selections.filter(idString))]
  }
  if (isRecord(value.lastSupplementalCast) && idString(value.lastSupplementalCast.primary) && idString(value.lastSupplementalCast.extra)
    && value.lastSupplementalCast.primary !== value.lastSupplementalCast.extra) {
    parsed.lastSupplementalCast = { primary: value.lastSupplementalCast.primary, extra: value.lastSupplementalCast.extra }
  }
  if (value.snarerootGlyph === true) parsed.snarerootGlyph = true
  const concentrationDeliveries = activeDeliveries(parsed.concentration ?? [], value.concentrationDeliveries)
  if (concentrationDeliveries) parsed.concentrationDeliveries = concentrationDeliveries
  const concentrationImbueTargets = activeImbueTargets(concentrationDeliveries, value.concentrationImbueTargets)
  if (concentrationImbueTargets) parsed.concentrationImbueTargets = concentrationImbueTargets
  const localEffects = value.localSpellEffects
  if (isRecord(localEffects)) {
    const effects = localSpellIds.flatMap((id) => {
      const row = localEffects[id]
      if (!isRecord(row) || row.sustained === true && (!parsed.concentration?.includes(id)
        || isPreparationDelivery(concentrationDeliveries?.[id]))) return []
      const valid = row.target === 'self' ? id !== 'enchant' : (id === 'bless' || id === 'enchant') && ownedTarget(row.target)
      if (!valid) return []
      const target = row.target === 'self' ? 'self' : row.target as OwnedImbueTarget
      const speedFeet = row.speedFeet
      if (id === 'tempo' && (!integer(speedFeet) || !speedFeet || speedFeet % 5 !== 0)) return []
      const relicPowers = id === 'enchant' && Array.isArray(row.relicPowers) ? row.relicPowers.flatMap((entry) => {
        if (!isRecord(entry) || typeof entry.id !== 'string' || !integer(entry.value)) return []
        const power = { id: entry.id, value: entry.value }
        return relicPowerGold(power) === undefined ? [] : [power]
      }) : []
      const additionalItems = id === 'enchant' && Array.isArray(row.additionalItems) ? row.additionalItems.filter(ownedTarget) : []
      const relicMana = natural(row.relicMana) ? row.relicMana : undefined
      const validPowers = relicMana === undefined ? relicPowers : enchantManaRequired(relicPowers) <= relicMana ? relicPowers : []
      return [[id, { target, ...(validPowers.length > 0 && { relicPowers: validPowers, relicMana }),
        ...(row.viaItem === true && { viaItem: true as const }),
        ...(additionalItems.length > 0 && { additionalItems }), ...(row.sustained === true && { sustained: true }),
        ...(id === 'tempo' && { speedFeet, ...(row.minute === true && row.sustained !== true && { minute: true }) }),
      }] as const]
    })
    if (effects.length) parsed.localSpellEffects = Object.fromEntries(effects)
  }
  if (isRecord(value.relicSlots)) {
    const slots = Object.fromEntries(Object.entries(value.relicSlots).flatMap(([id, value]) =>
      namedRelicById.has(id) && natural(value) && value <= 100 ? [[id, value] as const] : []))
    if (Object.keys(slots).length) parsed.relicSlots = slots
  }
  if (Array.isArray(value.activePotions)) parsed.activePotions = [...new Set(value.activePotions.filter((id) => typeof id === 'string' && modifierPotionIds.has(id)))]
  if (value.manaPotionLocked === true) parsed.manaPotionLocked = true
  if (value.invulnerabilityLocked === true) parsed.invulnerabilityLocked = true
  if (typeof value.potionForm === 'string' && potionBeastForms.some(({ id }) => id === value.potionForm)) parsed.potionForm = value.potionForm
  if (isRecord(value.regenerationPotion) && typeof value.regenerationPotion.id === 'string' && isRegenerationPotion(value.regenerationPotion.id)
    && typeof value.regenerationPotion.die === 'number') {
    const die = gmCountdownFace(value.regenerationPotion.die)
    if (die && die <= 8) parsed.regenerationPotion = { id: value.regenerationPotion.id, die }
  }
  if (Array.isArray(value.equipmentState)) {
    const records = new Map<string, EquipmentState>()
    for (const row of value.equipmentState) {
      if (!isRecord(row)) continue
      const { goldDie: rawDie, armorWear: rawWear, resources: rawResources, spell: rawSpell, curseRank: rawCurse, castings: rawCastings, worn: rawWorn, provisions: rawProvisions, flight: rawFlight, inscriptions: rawInscriptions, forged: rawForge } = row
      if (!ownedTarget(row)) continue
      const goldDie = rawDie === 0 ? 0 : typeof rawDie === 'number' ? gmCountdownFace(rawDie) : undefined
      const armorWear = natural(rawWear) && rawWear > 0 ? rawWear : undefined
      const resources = isRecord(rawResources) ? Object.fromEntries((equipmentResources[row.item] ?? []).flatMap((resource) => {
        const amount = rawResources[resource.id]
        return natural(amount) && amount <= resource.max ? [[resource.id, amount]] : []
      })) : {}
      const spell = typeof rawSpell === 'string' && idString(rawSpell) ? rawSpell : undefined
      const curseRank = natural(rawCurse) && rawCurse >= 1 && rawCurse <= 3 ? rawCurse : undefined
      const castings = Array.isArray(rawCastings) ? rawCastings.slice(0, 20).flatMap((raw) => readStoredCasting(raw) ?? []) : []
      const inscriptions = Array.isArray(rawInscriptions) ? [...new Set(rawInscriptions.filter((id) =>
        typeof id === 'string' && spells.some((spell) => spell.id === id)))] : []
      const provisions = Array.isArray(rawProvisions) ? [...new Set(rawProvisions.filter((id) =>
        typeof id === 'string' && alchemyItems.some((item) => item.id === id)))].slice(0, 3) : []
      const forged = isRecord(rawForge) && natural(rawForge.caster) && rawForge.caster > 0
        && (rawForge.round === undefined || natural(rawForge.round) && rawForge.round > 0)
        ? { caster: rawForge.caster, round: rawForge.round } : undefined
      if (forged || goldDie !== undefined || armorWear !== undefined || Object.keys(resources).length || spell || curseRank || castings.length || rawWorn === true || rawFlight === true || provisions.length || inscriptions.length)
        records.set(row.item + '-' + row.copy, { item: row.item, copy: row.copy, ...(forged && { forged }), goldDie, armorWear,
          resources: Object.keys(resources).length ? resources : undefined, spell, curseRank, castings: castings.length ? castings : undefined, worn: rawWorn === true ? true : undefined, flight: rawFlight === true ? true : undefined,
          provisions: provisions.length ? provisions : undefined, inscriptions: inscriptions.length ? inscriptions : undefined })
    }
    if (records.size) parsed.equipmentState = [...records.values()]
  }
  if (Array.isArray(value.weaponOils)) {
    const coatings = new Map<string, WeaponOil>()
    for (const row of value.weaponOils) {
      const oil = isRecord(row) ? row.oil : undefined
      if (!idString(oil) || !ownedTarget(row)) continue
      coatings.set(`${row.item}-${row.copy}`, { item: row.item, copy: row.copy, oil })
    }
    if (coatings.size) parsed.weaponOils = [...coatings.values()]
  }
  if (typeof value.wildShape === 'string' && creatureProfiles.some((profile) => profile.id === value.wildShape && isBeastType(profile))) {
    const focused = parsed.concentration?.includes('polymorph') && !isPreparationDelivery(concentrationDeliveries?.polymorph)
    const form = value.polymorphEffect
    if (isRecord(form) && natural(form.upcast) && (form.duration === 'round' || form.duration === 'continual' || form.duration === 'focus' && focused)) {
      const skill = skillIds.find((id) => id === form.skill)
      parsed.polymorphEffect = { upcast: form.upcast, duration: form.duration, ...(skill && { skill }) }
      parsed.wildShape = value.wildShape
    } else if (focused && form === undefined) parsed.wildShape = value.wildShape
  }
  if (value.organicMaul === true) parsed.organicMaul = true
  if (Array.isArray(value.hiddenAttacks)) parsed.hiddenAttacks = [...new Set(value.hiddenAttacks.filter(
    (id): id is string => typeof id === 'string' && gearKey.test(id),
  ))]
  if (isRecord(value.perkVisibility)) {
    const entries = Object.entries(value.perkVisibility).filter((entry): entry is [string, boolean] =>
      /^(trait|feature|perk):[a-z0-9][a-z0-9:-]{0,149}$/.test(entry[0]) && typeof entry[1] === 'boolean')
    if (entries.length) parsed.perkVisibility = Object.fromEntries(entries)
  }
  const playLayout = readPlayLayout(value.playLayout)
  if (playLayout) parsed.playLayout = playLayout
  const creatures = readPlayCreatures(value.creatures, parsed.concentration?.filter((id) => !isPreparationDelivery(concentrationDeliveries?.[id])) ?? [])
  if (creatures) parsed.creatures = creatures
  if (Array.isArray(value.boundRelics)) {
    const seen = new Set<string>()
    const bindings = value.boundRelics.flatMap((entry) => {
      if (!isRecord(entry) || typeof entry.item !== 'string' || !gearKey.test(entry.item) || !natural(entry.copy) || entry.copy < 1) return []
      const key = `${entry.item}|${entry.copy}`
      if (seen.has(key)) return []
      seen.add(key)
      return [{ item: entry.item, copy: entry.copy }]
    })
    if (bindings.length) parsed.boundRelics = bindings
  }
  const oilRitual = value.oilRitual
  if (isRecord(oilRitual) && typeof oilRitual.item === 'string' && gearKey.test(oilRitual.item)
    && natural(oilRitual.copy) && oilRitual.copy > 0 && idString(oilRitual.oil)) {
    parsed.oilRitual = { item: oilRitual.item, copy: oilRitual.copy, oil: oilRitual.oil, ...(oilRitual.coated === true && { coated: true }) }
  }
  const hex = value.hex
  if (isRecord(hex) && typeof hex.target === 'string' && Array.isArray(hex.effects)) {
    const target = hex.target.trim()
    const effects = hex.effects.filter((effect): effect is HexEffect => isRecord(effect) && idString(effect.spellId)
      && (effect.delivery === undefined || deliveryIds.some((id) => id === effect.delivery)))
    if (target && target.length <= hexTargetMaxLength && effects.length > 0 && effects.length <= hexLimit(10)
      && new Set(effects.map(({ spellId }) => spellId)).size === effects.length) parsed.hex = { target, effects }
  }
  if (Array.isArray(value.soloReceipts)) {
    const receipts = value.soloReceipts.filter((entry): entry is string => typeof entry === 'string'
      && /^(xp|silver|hire):[a-z0-9-]+(?::[a-z0-9-]+)?$/i.test(entry) && entry.length <= 135)
    parsed.soloReceipts = [...new Set(receipts)].slice(0, 2048)
  }
  if (value.soloFatigue === true) parsed.soloFatigue = true
  if (Array.isArray(value.soloCombatReceipts)) {
    const receipts = value.soloCombatReceipts.filter((entry): entry is string => typeof entry === 'string'
      && /^[a-z0-9-]{1,60}$/i.test(entry))
    parsed.soloCombatReceipts = [...new Set(receipts)].slice(-4096)
  }
  return Object.keys(parsed).length ? parsed : undefined
}

export function currentResources(sheet: Pick<Character, 'hp' | 'mana' | 'luck' | 'gear'>, tracking?: SheetTracking) {
  const fatigue = tracking?.fatigue ?? 0
  const maxHp = sheet.hp === null ? null : fatigue >= 5 ? 0
    : Math.max(0, saturate(sheet.hp + (tracking?.hpMaxOffset ?? 0) - (tracking?.castingHpSpent ?? 0)))
  const hp = maxHp === null ? null : Math.min(tracking?.hp ?? sheet.hp ?? maxHp, maxHp)
  const reserved = (tracking?.equipmentState ?? []).reduce((total, record) => {
    const line = sheet.gear.lines.find(({ key, quantity }) => key === record.item && record.copy <= quantity)
    const kind = line && storedCastingKind(line.item)
    if (kind !== 'staff' && kind !== 'reserve') return total
    return total + (record.castings?.[0]?.cost ?? 0)
  }, 0)
  const maxMana = sheet.mana === null ? null : Math.max(0, sheet.mana - reserved)
  const mana = maxMana === null ? null : Math.min(tracking?.mana ?? maxMana, maxMana)
  return {
    hp, maxHp, mana, maxMana, luck: tracking?.luck ?? sheet.luck,
    fatigue, currency: tracking?.currency ?? Math.max(0, sheet.gear.balance),
  }
}

export const fatiguePreventsRush = (fatigue = 0, ignoresFatigue = false) => fatigue >= 3 && !ignoresFatigue

export function tapResourcePatch(currentHp: number, tracking: SheetTracking | undefined, cost: number) {
  return { hp: currentHp - cost, castingHpSpent: (tracking?.castingHpSpent ?? 0) + cost }
}

export function luckAfterRest(sheet: Pick<Character, 'luck' | 'ancestry' | 'heroClass' | 'level'>) {
  if (sheet.luck === null) return null
  const extra = sheet.heroClass?.id === 'rogue' ? Math.floor(sheet.level / 4)
    : sheet.heroClass?.id === 'merchant' ? Math.floor((sheet.level + 2) / 4) : 0
  return sheet.luck + extra + Number(sheet.ancestry?.id === 'halfling')
}

// The League resolves a full Shift. The standalone sheet only applies explicitly declared benefits.
export type ManualRecovery = { stamina?: boolean; awake?: boolean; meal?: number; candle?: boolean; moxie?: boolean }
export function planSheetRecovery(sheet: Character, tracking: SheetTracking | undefined, action: 'breather' | 'rest', manual?: ManualRecovery): SheetTracking | undefined {
  const { hp, maxHp, luck, fatigue, mana, maxMana } = currentResources(sheet, tracking)
  if (fatigue >= 5) return
  if (action === 'rest') {
    const restored = currentResources(sheet, { ...tracking, castingHpSpent: undefined })
    // Tap reduces the cap until this Rest. Reaching that reduced cap alone does not remove Fatigue.
    const full = hp !== null && hp === restored.maxHp
    const counters = { ...tracking?.counters }
    delete counters['esoteric-recall']
    if (manual) {
      if (hp === 0 && !(sheet.heroClass?.id === 'barbarian' && sheet.level >= 10 &&
        sheetConditionEffects(sheet, tracking).active.has('berserk'))) return
      const awake = manual.awake && sheet.countPerk('vigilance')
      return { ...tracking, counters, castingHpSpent: undefined,
        ...(mana !== null && maxMana !== null && mana < maxMana && { manaPotionLocked: undefined }),
        hp: restored.maxHp ?? undefined, mana: restored.maxMana ?? undefined, luck: luckAfterRest(sheet) ?? undefined,
        fatigue: !awake && full ? Math.max(0, fatigue - 1) : fatigue }
    }
    const afterShift = tracking?.temporarySpells?.length ? endTemporarySpells(tracking) : { ...tracking }
    const rested = localSpellIds.reduce((next, id) => next.localSpellEffects?.[id] ? endLocalSpell(next, id) : next, afterShift)
    return { ...rested, ...(tracking?.counters?.['esoteric-recall'] && { counters }), castingHpSpent: undefined, virtuoso: undefined, weaponOils: rested.weaponOils?.filter(({ oil }) => oil.startsWith('poison-')),
      ...(mana !== null && maxMana !== null && mana < maxMana && { manaPotionLocked: undefined }),
      ...(rested.polymorphEffect?.duration === 'round' && { wildShape: undefined, polymorphEffect: undefined }),
      ...(rested.oilRitual && { oilRitual: { ...rested.oilRitual, coated: undefined } }),
      hp: restored.maxHp ?? undefined, mana: restored.maxMana ?? undefined,
      luck: luckAfterRest(sheet) ?? undefined, fatigue: full ? Math.max(0, fatigue - 1) : fatigue }
  }
  const might = sheet.attributes.might
  const atZero = manual && ((sheet.heroClass?.id === 'pugilist' && sheet.level >= 4 && manual.moxie)
    || (sheet.heroClass?.id === 'barbarian' && sheet.level >= 10 && sheetConditionEffects(sheet, tracking).active.has('berserk')))
  if (hp === null || (!hp && !atZero) || maxHp === null || might === undefined
    || sheetConditionEffects(sheet, tracking, activeDruidForm(sheet, tracking)).active.has('incapacitated')) return
  const heroClass = sheet.heroClass?.id
  const gainsLuck = heroClass === 'merchant' && sheet.level >= 2 || heroClass === 'rogue' && sheet.level >= 4
    || heroClass === 'jester' && sheet.level >= 4 && luck === 0
  const roll = manual?.meal ?? 0
  if (!Number.isInteger(roll) || roll < 0 || roll > 6) return
  const sickened = roll && sheetConditionEffects(sheet, tracking, activeDruidForm(sheet, tracking)).active.has('sickened')
  const bonus = Math.max(0, roll - (sickened ? 2 : 0))
  return { ...tracking,
    ...(manual?.stamina && sheet.countPerk('endless-stamina') > 0 && { fatigue: Math.max(0, fatigue - 1) }),
    ...(manual?.candle && { counters: { ...tracking?.counters, 'candle-restful': 1 } }),
    hp: Math.min(maxHp, hp + might + bonus), ...(gainsLuck && luck !== null && { luck: luck + 1 }) }
}

export function spendStudiedDie(tracking: SheetTracking | undefined): SheetTracking | undefined {
  const study = tracking?.counters?.study ?? 0
  if (study <= 0) return
  return { ...tracking, counters: { ...tracking?.counters, study: study - 1 } }
}

export function endTemporarySpells(tracking: SheetTracking) {
  const temporary = new Set(tracking.temporarySpells)
  const remaining = trackConcentration(tracking, (tracking.concentration ?? []).filter((id) => !temporary.has(id)))
  const withoutEffects = localSpellIds.reduce<SheetTracking>((next, id) => temporary.has(id) && next.localSpellEffects?.[id]
    ? endLocalSpell(next, id) : next, remaining)
  return { ...withoutEffects, temporarySpells: undefined,
    ...(temporary.has('polymorph') && { wildShape: undefined, polymorphEffect: undefined }),
  }
}

export function modifierTotal(tracking: SheetTracking | undefined, kind: ModifierKind) {
  const effect = kind === 'armor' && tracking?.localSpellEffects?.ward?.target === 'self' ? 1
    : kind === 'speed' ? tracking?.localSpellEffects?.tempo?.speedFeet ?? 0 : 0
  const potion = potionModifiers(tracking)
  const fromPotion = kind === 'speed' ? potion.speed : kind === 'armor' || kind === 'endure' || kind === 'reflex' || kind === 'will' ? potion.armor : 0
  return saturate((tracking?.modifiers ?? []).reduce((total, modifier) =>
    total + (modifier.kind === kind ? modifier.amount : 0), effect + fromPotion))
}

function migrateInventory(play: Record<string, unknown>): InventoryAdjustment[] {
  const stock = isRecord(play.supplies) ? play.supplies : {}
  const materialSpent = isRecord(play.alchemy) && isRecord(play.alchemy.materialSpent) ? play.alchemy.materialSpent : {}
  return [...new Set([...Object.keys(stock), ...Object.keys(materialSpent)])].flatMap((key) => {
    const match = /^([a-z][a-z0-9-]*)(?:@([a-z][a-z0-9-]*))?(?::(\d+))?$/.exec(key)
    if (!match) return []
    const [, id, metal, value] = match
    const old = stock[key]
    const materialValue = value === undefined ? undefined : Number(value)
    const spent = materialSpent[key]
    const quantity = isRecord(old) && natural(old.received) && natural(old.usedReceived) && old.usedReceived <= old.received
      && natural(old.usedStarting) ? old.received - old.usedReceived - old.usedStarting : 0
    const row = { id, metal, materialValue, quantity, materialSpent: natural(spent) ? spent : undefined }
    return isInventoryAdjustment(row) ? [row] : []
  })
}

export function migrateLegacyTracking(value: unknown, baseHp?: number | null): SheetTracking | undefined {
  if (!isRecord(value)) return
  const counters: Record<string, number> = {}
  const details: Record<string, string> = {}
  const conditions: SheetCondition[] = []
  const modifiers: SheetModifier[] = []
  if (Array.isArray(value.conditions)) for (const id of value.conditions.filter(conditionId)) conditions.push({ id, note: '' })
  if (Array.isArray(value.effects)) for (const effect of value.effects) {
    if (!isRecord(effect) || !conditionId(effect.id)) continue
    const duration = isRecord(effect.duration) && effect.duration.kind === 'countdown' && natural(effect.duration.sides)
      ? `Cd${effect.duration.sides}` : ''
    const note = [effect.source, effect.detail, duration].filter((part) => typeof part === 'string' && part).join(' · ')
    conditions.push({ id: effect.id, note: note.slice(0, 1_000) })
  }
  if (value.rage && !conditions.some(({ id }) => id === 'berserk')) conditions.push({ id: 'berserk', note: '' })
  if (Array.isArray(value.studyDice) && value.studyDice.every(natural)) {
    const studied = value.studyDice.reduce((sum, amount) => sum + amount, 0)
    if (natural(studied)) counters.study = studied
  }
  if (isRecord(value.gunslinger) && natural(value.gunslinger.deadeye) && value.gunslinger.deadeye <= 3) {
    counters.deadeye = value.gunslinger.deadeye
  }
  if (value.revivifyUsed) counters.revivify = 1
  if (value.forceUsed) counters['force-of-nature'] = 1
  if (value.paragonUsed) counters.paragon = 1
  if (isRecord(value.moxie) && (value.moxie.sides === 4 || value.moxie.sides === 6)) details.moxie = `Cd${value.moxie.sides}`
  if (isRecord(value.beastForm) && idString(value.beastForm.beast)) details['beast-form'] = value.beastForm.beast
  if (isRecord(value.beastForm) && isRecord(value.beastForm.choice)) {
    const choice = value.beastForm.choice
    const label = isRecord(choice.profile) && typeof choice.profile.name === 'string' ? choice.profile.name
      : idString(choice.beast) ? choice.beast : natural(choice.roll) ? `d66 · ${choice.roll}` : ''
    if (label) details.transformation = label.slice(0, 1_000)
  }
  const preparations = isRecord(value.preparedSpells) && Array.isArray(value.preparedSpells.entries)
    ? value.preparedSpells.entries.flatMap((entry) => {
      if (!isRecord(entry) || (entry.delivery !== 'glyph' && entry.delivery !== 'imbue') || !idString(entry.spell)) return []
      if (entry.duration === 'nimbus') details['imbued-spell'] = entry.spell
      return [{ delivery: entry.delivery, spell: entry.spell, note: typeof entry.label === 'string' ? entry.label.slice(0, 1_000) : '' }]
    }) : undefined
  const sorcery = isRecord(value.sorcery) ? value.sorcery : undefined
  if (natural(sorcery?.burst) && sorcery.burst > 0) modifiers.push({ kind: 'cast-max', amount: sorcery.burst, note: '' })
  let hpMaxOffset = natural(sorcery?.spentHp) ? -sorcery.spentHp : undefined
  if (natural(baseHp) && (value.fatigue === 5 || sorcery?.vaporized === true)) {
    const exhaustedMax = value.fatigue === 5 && natural(sorcery?.exhaustedMax) ? sorcery.exhaustedMax : 0
    hpMaxOffset = Math.min(Math.max(0, baseHp + (hpMaxOffset ?? 0)), exhaustedMax) - baseHp
  }
  return readSheetTracking({
    hp: value.hp, mana: value.mana, luck: value.luck, fatigue: value.fatigue,
    hpMaxOffset,
    conditions: conditions.length ? conditions : undefined,
    modifiers: modifiers.length ? modifiers : undefined,
    counters: Object.keys(counters).length ? counters : undefined,
    details: Object.keys(details).length ? details : undefined,
    inventory: isRecord(value.supplies) || isRecord(value.alchemy) ? migrateInventory(value) : undefined,
    concentration: Array.isArray(value.focuses) ? value.focuses : value.focus ? [value.focus] : undefined,
    temporarySpells: isRecord(value.wizard) ? value.wizard.learned : undefined,
    preparations,
  })
}
