import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources, luckAfterRest } from '@vagabond/domain/sheet-tracking'
import type { ProcedureId } from './catalog'
import { checkPassed } from './checks'
import { settlementHospitality } from './icemark-settlement-events'
import { hasTowerBlessing } from './icemark-towers'
import { tunnelFatigue } from './engine'
import type { SoloState, TensionEffect } from './engine'

export const shiftMinutes = 360
export type JourneyStatus = { shifts: number; fedDay?: number; breatherShift?: number; inn?: { site: string; day: number } }
export type JourneyEffect = {
  hero: string
  result: 'travel' | 'hungry' | 'recover' | 'fatigue' | 'fallen' | 'vigil'
  food?: 'ration' | 'earlier' | 'lodging' | 'tower'
  rationFrom?: string
  fatigue: -1 | 0 | 1 | 2
}
export type InnService = 'meal' | 'room'
export type InnPurchase = { service: InnService; payer: string; total: number }
export type JourneyReview = { key: string; lodging?: true; inn?: InnPurchase; effects: JourneyEffect[] }
export type BreatherChoice = { hero: string; rationFrom: string }
type BreatherEffect = BreatherChoice & { hp: number; nextHp: number }
export type BreatherReview = { key: string; water: true; effects: BreatherEffect[] }

export const isDungeonRest = (id?: ProcedureId) => id === 'dungeonRest' || id === 'dungeonCamp'
export const untilNightfall = (minute: number) => Math.max(0, 3 * shiftMinutes - minute % (4 * shiftMinutes))
export const untilNextDawn = (minute: number) => {
  const fullDay = 4 * shiftMinutes
  return (shiftMinutes - minute % fullDay + fullDay) % fullDay || fullDay
}
export const failedDungeonCamp = (pending: SoloState['pending']) =>
  (pending?.id === 'dungeonCamp' || pending?.id === 'tunnelCamp') && !!pending.check && checkPassed(pending.check) === false

export const journeyDay = (state: SoloState) =>
  Math.floor((state.pending?.id === 'tunnelCamp' && state.tunnel?.campDue ? state.minute - shiftMinutes : state.minute) / 1440)
export const journeyStatus = (state: SoloState, hero: string): JourneyStatus =>
  state.journey?.[hero] ?? { shifts: state.travelShifts }

export function atLodging(state: SoloState) {
  return !state.inside && !state.travel && state.locations.some(place => place.id === state.current && place.kind === 'settlement'
    && (!state.urbanSettlements || !place.settlementType || place.settlement?.establishments.includes('tavern')))
}

// Vagabond, pp. 10 and 80. The settlement seeds both prices so that reopening the panel keeps the quote.
export function innPrices(state: SoloState) {
  if (settlementHospitality(state)) return { room: 0, meal: 0 }
  if (!atLodging(state)) return
  const place = state.locations.find(place => place.id === state.current)!
  const lodging = [1, 2, 10, 20, 40, 100]
  const meals = [1, 5, 10, 20, 50, 100]
  const quality = place.settlementType === 'city' ? [1, 2, 2, 3, 4, 5]
    : place.settlementType === 'fortress' ? [0, 1, 1, 2, 2, 3] : [0, 0, 1, 1, 2, 3]
  const seed = place.id + ':' + place.name[0]
  const face = (salt: string) => Array.from(seed + salt).reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261) % 6
  return { room: lodging[quality[face('room')]!]! * coin.silver, meal: meals[quality[face('meal')]!]! * coin.silver }
}

export function innTotal(state: SoloState, effects: readonly JourneyEffect[], service: InnService) {
  const prices = innPrices(state)
  if (!prices) return
  const day = journeyDay(state)
  return effects.reduce((total, effect) => {
    if (effect.result === 'fallen') return total
    const status = journeyStatus(state, effect.hero)
    const meal = status.fedDay === day ? 0 : prices.meal
    const room = service === 'room' && (status.inn?.site !== state.current || status.inn?.day !== day) ? prices.room : 0
    return total + meal + room
  }, 0)
}

export const carriedRations = (choices: Decisions, sheet = deriveCharacter(choices)) =>
  sheet.gear.lines.find(line => line.item.id === 'rations')?.carried ?? 0

export const currentShift = (state: Pick<SoloState, 'minute'>) => Math.floor(state.minute / shiftMinutes)

export const breatherUsed = (state: SoloState, hero: string) => journeyStatus(state, hero).breatherShift === currentShift(state)

export function breatherVitals(choices: Decisions, sheet = deriveCharacter(choices)) {
  const { hp, maxHp } = currentResources(sheet, choices.tracking)
  const might = sheet.attributes.might
  if (!hp || maxHp == null || might == null
    || choices.tracking?.conditions?.some(condition => condition.id === 'unconscious' || condition.id === 'paralyzed')) return
  return { hp, nextHp: Math.min(maxHp, hp + might) }
}

export function consumeRations(choices: Decisions, sheet: Character, amount: number) {
  if (!amount) return choices
  const ration = sheet.gear.lines.find(line => line.item.id === 'rations')
  if (!ration || ration.carried < amount) return
  const inventory = planInventoryChange(choices, sheet, { id: 'rations', quantity: ration.quantity - amount, carried: ration.carried - amount })
  if (!inventory.error) return { ...choices, ...inventory.patch }
}

export function applyBreatherEffect(choices: Decisions, hero: string, review: BreatherReview) {
  if (choices.tracking?.soloCombatReceipts?.includes(review.key)) return choices
  const effect = review.effects.find(entry => entry.hero === hero)
  const portions = review.effects.filter(entry => entry.rationFrom === hero).length
  if (!effect && !portions) return choices
  const sheet = deriveCharacter(choices)
  if (effect) {
    const now = breatherVitals(choices, sheet)
    if (!now || now.hp !== effect.hp || now.nextHp !== effect.nextHp) return
  }
  const fed = consumeRations(choices, sheet, portions)
  if (!fed) return
  const tracking = fed.tracking
  return { ...fed, tracking: { ...tracking,
    ...(effect && { hp: effect.nextHp }),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), review.key].slice(-4096),
  } }
}

export function advanceBreather(state: SoloState, review: BreatherReview) {
  const journey = { ...state.journey }
  for (const { hero } of review.effects) {
    journey[hero] = { ...journeyStatus(state, hero), fedDay: journeyDay(state), breatherShift: currentShift(state) }
  }
  return journey
}

export function towerFeedsCamp(state: SoloState, hero: string) {
  const procedure = state.pending?.id
  const camp = procedure === 'dungeonCamp' || procedure === 'tunnelCamp' || procedure === 'rest'
    && !state.locations.some(site => site.id === state.current && site.kind === 'settlement')
  return camp && journeyStatus(state, hero).fedDay !== journeyDay(state) && hasTowerBlessing(state, 'sustenance')
}

export function journeyEffect(state: SoloState, choices: Decisions, hero: string, lodging = false, rationFrom?: string): JourneyEffect {
  const sheet = deriveCharacter(choices)
  const { hp, maxHp, fatigue } = currentResources(sheet, choices.tracking)
  const status = journeyStatus(state, hero)
  if (hp === 0) return { hero, result: 'fallen', fatigue: 0 }
  if (state.pending?.id === 'travel' || state.pending?.id === 'tunnelTravel') {
    const wear = Number(status.shifts >= 2) + (state.pending.id === 'tunnelTravel' ? tunnelFatigue(state) : 0)
    return { hero, result: 'travel', fatigue: Math.max(-fatigue, Math.min(5 - fatigue, wear)) as JourneyEffect['fatigue'] }
  }
  const food = lodging ? 'lodging' : status.fedDay === journeyDay(state) ? 'earlier'
    : towerFeedsCamp(state, hero) ? 'tower'
      : rationFrom || sheet.gear.lines.some(line => line.item.id === 'rations' && line.carried > 0) ? 'ration' : undefined
  const nightWear = state.pending?.id === 'tunnelCamp' && fatigue < 5 ? Math.max(0, tunnelFatigue(state)) as 0 | 1 : 0
  if (!food) return { hero, result: 'hungry', fatigue: nightWear }
  const supply: Pick<JourneyEffect, 'hero' | 'food' | 'rationFrom'> = { hero, food, ...(food === 'ration' && rationFrom && { rationFrom }) }
  if (failedDungeonCamp(state.pending)) return { ...supply, result: 'vigil', fatigue: nightWear }
  return hp !== null && hp === maxHp && !choices.tracking?.castingHpSpent
    ? { ...supply, result: 'fatigue', fatigue: fatigue > 0 ? -1 : 0 }
    : { ...supply, result: 'recover', fatigue: 0 }
}

export function applyJourneyEffect(state: SoloState, choices: Decisions, effect: JourneyEffect, review: JourneyReview) {
  if (choices.tracking?.soloCombatReceipts?.includes(review.key)) return choices
  const proposed = journeyEffect(state, choices, effect.hero, review.lodging, effect.rationFrom)
  if (proposed.result !== effect.result || proposed.food !== effect.food || proposed.fatigue !== effect.fatigue) return
  const sheet = deriveCharacter(choices)
  const restCaps = effect.food && effect.result !== 'vigil' && choices.tracking?.castingHpSpent
    ? { ...choices.tracking, castingHpSpent: undefined } : choices.tracking
  const { maxHp, mana, maxMana, fatigue, luck, currency } = currentResources(sheet, restCaps)
  const payment = review.inn?.payer === effect.hero ? review.inn.total : 0
  if (payment > currency) return
  const guard = state.pending?.check
  const guardLuck = (guard?.kind === 'dungeonRest' || guard?.kind === 'tunnelCamp')
    && guard.actor === effect.hero && guard.d20 === 20 && luck != null ? luck + 1 : undefined
  const provisions = review.effects.filter(entry => entry.food === 'ration' && (entry.rationFrom ?? entry.hero) === effect.hero).length
  const updated = consumeRations(choices, sheet, provisions)
  if (!updated) return
  if (effect.fatigue === 0 && !effect.food && provisions === 0 && guardLuck === undefined && payment === 0) return choices
  const tracking = updated.tracking
  return { ...updated, tracking: { ...tracking,
    ...(payment > 0 && { currency: currency - payment }),
    ...(effect.fatigue !== 0 && { fatigue: fatigue + effect.fatigue, soloFatigue: true as const }),
    ...(effect.result === 'recover' && { hp: maxHp ?? undefined }),
    ...(guardLuck !== undefined && { luck: guardLuck }),
    ...(effect.food && effect.result !== 'vigil' && {
      mana: maxMana ?? undefined,
      ...(mana !== null && maxMana !== null && mana < maxMana && { manaPotionUsed: undefined }),
      castingHpSpent: undefined,
      luck: luckAfterRest(sheet) ?? undefined,
    }),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), review.key].slice(-4096),
  } }
}

export function applyTensionFatigue(choices: Decisions, effect: TensionEffect, key: string): Decisions | undefined {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const { fatigue, hp } = currentResources(deriveCharacter(choices), tracking)
  if (!hp || fatigue !== effect.fatigue) return
  return saveSoloFatigue(choices, fatigue + 1, key)
}

export function applyFlightFatigue(choices: Decisions, key: string) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(key)) return choices
  const { fatigue, hp } = currentResources(deriveCharacter(choices), tracking)
  return hp && fatigue < 5 ? saveSoloFatigue(choices, fatigue + 4, key) : choices
}

function saveSoloFatigue(choices: Decisions, fatigue: number, key: string): Decisions {
  const tracking = choices.tracking
  return { ...choices, tracking: { ...tracking, fatigue: Math.min(5, fatigue), soloFatigue: true,
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096) } }
}

export function advanceJourney(state: SoloState, effects: JourneyEffect[], inn?: InnPurchase) {
  const journey = { ...state.journey }
  for (const effect of effects) {
    const status = journeyStatus(state, effect.hero)
    journey[effect.hero] = effect.result === 'travel' ? { ...status, shifts: status.shifts + 1 }
      : effect.food ? { ...status, shifts: effect.result === 'vigil' ? status.shifts : 0, fedDay: journeyDay(state),
        ...(inn?.service === 'room' && state.current && { inn: { site: state.current, day: journeyDay(state) } }) } : status
  }
  return journey
}
