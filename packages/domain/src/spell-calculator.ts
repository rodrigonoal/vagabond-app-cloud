import { deliveries, spells } from '@vagabond/rulebook/magic'
import type { Character } from './character'
import { isMusicalInstrument } from './gear'
import type { SheetConditionId } from './sheet-tracking'

export const deliveryIds = ['aura', 'cone', 'cube', 'imbue', 'glyph', 'line', 'remote', 'sphere', 'touch'] as const
export type DeliveryId = typeof deliveryIds[number]
export type SpellMode = 'effect' | 'damage' | 'both'
type EffectUpcast = 'linear' | 'push' | 'enchant' | 'ward'

const spellById = new Map(spells.map((spell) => [spell.id, spell]))
// Alpha 6 pp. 93–98. These effects charge even for willing targets after the first.
export const extraTargetFocus = (spell: string) => ['bless', 'cure', 'fade', 'hymn', 'tempo', 'ward'].includes(spell)

export function focusCost(spell: string, targets: number, unwilling = false, discount = 0) {
  const extra = extraTargetFocus(spell) ? Math.max(0, targets - 1) : 0
  return Math.max(0, extra + Number(unwilling || spell === 'polymorph') - discount)
}

export const paragonDiscount = (classId: string | undefined, level: number) =>
  classId === 'revelator' ? Math.floor(level / 4) : 0

const deliveryById = new Map(deliveries.map((delivery) => [delivery.id, delivery]))

// Each increment is a geometric or target-count change, not a Mana amount.
export const deliveryIncrement = {
  aura: { base: 10, step: 5, cost: 1 },
  cone: { base: 15, step: 5, cost: 2 },
  cube: { base: 1, step: 1, cost: 1 },
  imbue: undefined,
  glyph: undefined,
  line: { base: 30, step: 10, cost: 1 },
  remote: { base: 1, step: 1, cost: 1 },
  sphere: { base: 5, step: 5, cost: 1 },
  touch: undefined,
} satisfies Record<DeliveryId, { base: number; step: number; cost: number } | undefined>

export function spellDeliveryDimensions(delivery: DeliveryId, deliverySteps: number, lineWidthSteps: number, lineHeightSteps: number) {
  const increment = deliveryIncrement[delivery]
  return {
    size: increment && increment.base + increment.step * deliverySteps,
    width: delivery === 'line' ? 5 + 5 * lineWidthSteps : undefined,
    height: delivery === 'line' ? 10 + 5 * lineHeightSteps : undefined,
  }
}

export type SpellEstimate = {
  spellId: string
  delivery: DeliveryId
  mode: SpellMode
  deliverySteps?: number
  lineWidthSteps?: number
  lineHeightSteps?: number
  imbueTargets?: number
  damageSteps?: number
  effectSteps?: number
  pushDistanceSteps?: number
  enchantedItems?: readonly [number, number, number]
  elvenDiscount?: boolean
  snareroot?: boolean
  arcaneSurge?: boolean
  quickening?: boolean
  hpPayment?: number
  prepHpPayment?: number
  wardReaction?: number
}

export type CastingResources = {
  currentMana?: number | null
  maximumMana?: number | null
  currentHp?: number | null
  castMaxModifier?: number
  conditionIds?: readonly SheetConditionId[]
}

type CastingCost = {
  base: number
  deliveryUpcast: number
  discount: number
  damage: number
  effect: number
  both: number
  limit: number
  maximumMana: number
  currentMana: number
  currentHp: number
  hp: number
}

const nonnegativeInteger = (value: number) => Number.isSafeInteger(value) && value >= 0

export function spellForCalculator(sheet: Character, id: string) {
  const known = sheet.spells.find(({ entry }) => entry.id === id)
  if (known) return { entry: known.entry, casts: known.casts, archwizard: false, temporary: known.temporary, ancestryDeliveryDiscount: known.ancestryDeliveryDiscount }
  const entry = sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? spellById.get(id) : undefined
  if (entry) return { entry, casts: [], archwizard: true, temporary: false, ancestryDeliveryDiscount: undefined }
}

// The table holds a combat snapshot, never the owner's sheet or its decisions.
export type TableCaster = {
  heroClass?: { id?: string }
  level: number
  castMax: number | null
  mana: number | null
  hp: number | null
  countPerk: Character['countPerk']
  gear: { castingEquipment?: { ready: boolean }; relicSpellDamage?: number }
  instrument: boolean
  known: { id: string; discount?: number; elven?: boolean; archwizard?: boolean }[]
}

export function castingOptions(sheet: Character | TableCaster, spellId: string, delivery: DeliveryId, mode: SpellMode) {
  const snapshot = 'known' in sheet && sheet.known.find(item => item.id === spellId)
  const entry = snapshot && spellById.get(snapshot.id)
  const spell = 'known' in sheet ? entry && snapshot ? { entry, casts: [], archwizard: !!snapshot.archwizard,
    temporary: false, ancestryDeliveryDiscount: snapshot.discount } : undefined : spellForCalculator(sheet, spellId)
  const delayed = delivery === 'imbue' || delivery === 'glyph'
  const damage = !!spell?.entry.damageBase && mode !== 'effect'
  const { level, heroClass } = sheet
  const isWizard = heroClass?.id === 'wizard'
  const isRevelator = heroClass?.id === 'revelator'
  const isMagus = heroClass?.id === 'magus'
  const isSorcerer = heroClass?.id === 'sorcerer'
  const canUpcast = Boolean(spell && !spell.archwizard)
  const effect: EffectUpcast | undefined = mode === 'damage' ? undefined
    : spellId === 'ward' && spell ? 'ward'
    : canUpcast && spell?.entry.upcast
      ? spellId === 'aqua' ? 'push' : spellId === 'enchant' ? 'enchant' : 'linear'
      : undefined
  const focus = 'instrument' in sheet ? undefined : sheet.gear.castingEquipment?.focus?.item
  return {
    spell,
    delayed,
    damage,
    // Damage amplification is a separate purchase from enlarging a delivery or adding targets (Alpha 6, p. 91).
    damageUpcast: damage && canUpcast,
    deliveryUpcast: canUpcast ? deliveryIncrement[delivery] : undefined,
    effect,
    isSorcerer,
    ancestryDeliveryDiscount: spell?.ancestryDeliveryDiscount ?? 0,
    elven: snapshot ? !!snapshot.elven : spell?.casts.some(({ discount }) => Boolean(discount)) ?? false,
    sculpt: isWizard ? Math.floor(level / 4) : 0,
    aura: isRevelator && delivery === 'aura' ? 1 + Math.floor(level / 4) : 0,
    auraFocus: delivery === 'aura' ? paragonDiscount(heroClass?.id, level) : 0,
    resonance: sheet.countPerk('harmonic-resonance') > 0 && ('instrument' in sheet ? sheet.instrument : !!focus && isMusicalInstrument(focus))
      && (delivery === 'aura' || delivery === 'cone') && mode === 'effect',
    snareroot: delivery === 'glyph' && spellId === 'sprout' && sheet.countPerk('snareroot-trapper') > 0,
    surge: isMagus && delivery === 'imbue' ? Math.floor(level / 4) : 0,
    quickening: isSorcerer && level >= 2 ? Math.floor((level - 2) / 4) : undefined,
    imbueContinuously: delivery === 'imbue' && (isMagus || isRevelator),
    extracurricular: isWizard && level >= 6,
  }
}

function price({ base, deliveryUpcast, discount, damage, effect, both, limit, maximumMana, currentMana, currentHp, hp }: CastingCost) {
  const total = base + deliveryUpcast + damage + effect + both - discount
  if (!nonnegativeInteger(total) || hp > total) return
  const mana = total - hp
  return {
    base, deliveryUpcast, discount, damage, effect, both, total, mana, hp, limit,
    exceedsLimit: total > limit,
    exceedsPool: mana > maximumMana,
    missingMana: Math.max(0, mana - currentMana),
    missingHp: Math.max(0, hp - currentHp),
  }
}

export const tempoSpeedFeet = (upcast: number) => 5 * (1 + upcast)

export function spellDamageExplodesOnOne(sheet: Pick<Character, 'countPerk'>) {
  return sheet.countPerk('vehement-magic') > 0
}

/** Base spell damage die before upcasting: Sorcerers roll d8 from level 4. */
export function spellDamageSides(sheet: Pick<Character, 'heroClass' | 'level'> | TableCaster) {
  return sheet.heroClass?.id === 'sorcerer' && sheet.level >= 4 ? 8 : 6
}

export function estimateSpell(sheet: Character | TableCaster, draft: SpellEstimate, resources: CastingResources = {}) {
  const {
    spellId, delivery, mode, deliverySteps = 0, lineWidthSteps = 0, lineHeightSteps = 0, imbueTargets = 1,
    damageSteps = 0, effectSteps = 0, pushDistanceSteps = 0, enchantedItems = [0, 0, 0],
    hpPayment = 0, prepHpPayment = 0, wardReaction = 0,
  } = draft
  const deliveryRule = deliveryById.get(delivery)
  const choices = castingOptions(sheet, spellId, delivery, mode)
  const { spell, delayed, damage, effect, isSorcerer } = choices
  if (!spell || !deliveryRule || !['effect', 'damage', 'both'].includes(mode)
    || ![deliverySteps, lineWidthSteps, lineHeightSteps, imbueTargets, damageSteps, effectSteps, pushDistanceSteps,
      ...enchantedItems, hpPayment, prepHpPayment, wardReaction].every(nonnegativeInteger)
    || enchantedItems.length !== 3 || imbueTargets !== 1
    || spellId === 'missile' && mode === 'effect'
    || mode !== 'effect' && !damage
    || deliverySteps > 0 && !choices.deliveryUpcast
    || (lineWidthSteps > 0 || lineHeightSteps > 0) && (delivery !== 'line' || !choices.deliveryUpcast)
    || damageSteps > 0 && !choices.damageUpcast
    || effectSteps > 0 && effect !== 'linear' && effect !== 'push' && effect !== 'enchant'
    || pushDistanceSteps > 0 && effect !== 'push'
    || enchantedItems.some((count) => count > 0)
    || wardReaction > 0 && effect !== 'ward'
    || (hpPayment > 0 || prepHpPayment > 0) && !isSorcerer
    || prepHpPayment > 0 && !delayed
    || draft.elvenDiscount && !choices.elven || draft.snareroot && !choices.snareroot
    || draft.arcaneSurge && (!choices.surge || imbueTargets !== 1) || draft.quickening && choices.quickening === undefined) return

  const modifier = resources.castMaxModifier ?? 0
  const limits = {
    normal: Math.max(0, (sheet.castMax ?? 0) + modifier),
    // Quickening has its own feature-specific cap. The player supplies any table-confirmed modifier.
    firstCast: draft.quickening ? Math.max(0, (choices.quickening ?? 0) + modifier) : Math.max(0, (sheet.castMax ?? 0) + modifier),
  }
  const maximumMana = resources.maximumMana ?? sheet.mana ?? 0
  const currentMana = resources.currentMana ?? maximumMana
  const currentHp = resources.currentHp ?? sheet.hp ?? 0
  if (![limits.normal, limits.firstCast, maximumMana, currentMana, currentHp].every(nonnegativeInteger)) return

  const rawDelivery = (deliveryRule.cost + deliverySteps * (choices.deliveryUpcast?.cost ?? 0)) * 2 ** (lineWidthSteps + lineHeightSteps)
  if (!nonnegativeInteger(rawDelivery)) return
  const expandedDelivery = rawDelivery - deliveryRule.cost
  const sculpt = Math.min(expandedDelivery, choices.sculpt)
  const minusElven = Number(Boolean(draft.elvenDiscount))
  const deliveryDiscount = Math.min(rawDelivery, sculpt + choices.aura - choices.auraFocus + Number(choices.resonance) + minusElven + choices.ancestryDeliveryDiscount)
  const payment = { maximumMana, currentMana, currentHp }
  const prep = delayed ? price({
    ...payment, base: deliveryRule.cost, deliveryUpcast: 0, damage: 0, effect: 0, both: 0,
    discount: Math.min(deliveryRule.cost, draft.snareroot ? deliveryRule.cost : minusElven + choices.ancestryDeliveryDiscount),
    hp: prepHpPayment, limit: limits.firstCast,
  }) : undefined
  const effectCost = effectSteps + pushDistanceSteps
  const castBase = delivery === 'imbue' ? 1 : delayed ? 0 : deliveryRule.cost
  const both = Number(mode === 'both')
  const cast = price({
    ...payment, base: castBase, deliveryUpcast: delayed ? 0 : expandedDelivery,
    discount: delayed
      ? Math.min(castBase + damageSteps + effectCost + both, draft.arcaneSurge ? choices.surge : 0)
      : Math.min(rawDelivery + damageSteps + effectCost + both, deliveryDiscount + choices.auraFocus),
    damage: damageSteps, effect: effectCost, both, hp: hpPayment, limit: delayed ? limits.normal : limits.firstCast,
  })
  if (!cast || delayed && !prep) return

  const { size, width, height } = spellDeliveryDimensions(delivery, deliverySteps, lineWidthSteps, lineHeightSteps)
  if (![size, width, height].every((value) => value === undefined || nonnegativeInteger(value))
    || damage && !nonnegativeInteger(1 + damageSteps)) return
  const prohibitingConditions = (['berserk', 'incapacitated', 'paralyzed', 'unconscious'] as const)
    .filter((id) => resources.conditionIds?.includes(id))
  const baseDamageSides = spellDamageSides(sheet)
  const damageSides = spellId === 'missile' && mode !== 'damage' ? baseDamageSides - 2 : baseDamageSides
  return {
    prep, cast, maximumMana, currentMana, size, width, height,
    handsReady: sheet.gear.castingEquipment?.ready !== false,
    prohibitingConditions,
    damageDice: damage ? {
      count: 1 + damageSteps,
      sides: damageSides,
      ...(sheet.gear.relicSpellDamage && { bonus: sheet.gear.relicSpellDamage }),
      explodesOnOne: spellDamageExplodesOnOne(sheet),
    } : undefined,
    wardReaction: wardReaction ? { mana: wardReaction, missingMana: Math.max(0, wardReaction - currentMana) } : undefined,
  }
}
