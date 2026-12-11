import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import type { Text } from './catalog'
import { checkPassed } from './checks'
import type { CheckRoll } from './checks'

export type PickpocketAttempt = { check: CheckRoll; face: number; quantity?: number; bribe?: true; fallen?: true }
export type PickpocketReview = { key: string; bribe?: true; fatigue?: true }
export type Pickpocketing = { attempts: PickpocketAttempt[]; quantity?: number; review?: PickpocketReview }
export type UrbanHistory = Record<string, { stoppedDay?: number; banned?: string[]; wounds?: { key: string; nextAt: number } }>
export type BleedingDue = { key: string; hero: string; at: number; damage: number }
export const treatmentSupplies = ['bandage', 'leaf'] as const
export type TreatmentSupply = typeof treatmentSupplies[number]
export type WoundTreatment = { key: string; patient: string; healer: string; supply: TreatmentSupply }
export type Detention = { site: string; releaseAt: number; released?: true } | { site: string; bail: true; releaseAt?: undefined; released?: undefined }
export const bribeSilver = 20
const rootName = 'Raiz da Geada'
const rootNote = 'Icemark p. 458 · Uma ação em combate para recuperar d6 PV.'
const supplyNames: Record<TreatmentSupply, readonly string[]> = {
  bandage: ['bandagem', 'bandagens', 'atadura', 'ataduras', 'bandage', 'bandages'],
  leaf: ['folha de chama doce', 'folha da chama doce', 'sweetflame leaf'],
}
const normalized = (name: string) => name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()

export function woundSupplies(sheet: ReturnType<typeof deriveCharacter>, supply: TreatmentSupply) {
  return sheet.gear.customItems.filter(item => item.carried > 0 && supplyNames[supply].includes(normalized(item.name)))
}

export function addBandages(choices: Decisions, quantity: number, english: boolean) {
  const sheet = deriveCharacter(choices)
  const stock = sheet.gear.customItems.find(item => item.slots === 0 && supplyNames.bandage.includes(normalized(item.name)))
  const planned = planCustomInventoryChange(choices, sheet, { id: stock?.id, slots: 0, note: stock?.note ?? '',
    name: stock?.name ?? (english ? 'Bandage' : 'Bandagem'),
    quantity: (stock?.quantity ?? 0) + quantity, carried: (stock?.carried ?? 0) + quantity })
  if ('patch' in planned) return { ...choices, ...planned.patch }
}

export function useWoundSupply(choices: Decisions, treatment: Pick<WoundTreatment, 'key' | 'supply'>, critical = false): Decisions | undefined {
  if (choices.tracking?.soloCombatReceipts?.includes(treatment.key)) return choices
  const sheet = deriveCharacter(choices)
  const item = woundSupplies(sheet, treatment.supply)[0]
  const { hp, luck } = currentResources(sheet, choices.tracking)
  if (!item || !hp) return
  const planned = planCustomInventoryChange(choices, sheet, { ...item, quantity: item.quantity - 1, carried: item.carried - 1 })
  if (planned.error) return
  return { ...choices, ...planned.patch, tracking: { ...planned.patch.tracking,
    ...(critical && { luck: (luck ?? 0) + 1 }),
    soloCombatReceipts: [...(choices.tracking?.soloCombatReceipts ?? []), treatment.key].slice(-4096) } }
}

const findings = [
  ['Pratas', 'Silver'], ['Pratas', 'Silver'], ['Pratas', 'Silver'], ['Rações', 'Rations'],
  ['Raízes da Geada', 'Frostbite Roots'], ['Bolsa de pratas', 'Purse of silver'],
] as const satisfies readonly Text[]
const setbacks = [
  ['Guardas alertados', 'Guards alerted'], ['Surpresa dolorosa', 'Painful surprise'], ['Perseguição', 'Chased'],
  ['Espancamento', 'Beaten'], ['Identidade exposta', 'Exposed'], ['Prisão', 'Arrested'],
] as const satisfies readonly Text[]

export const urbanDay = (minute: number) => Math.floor(minute / 1440)
export const morningAfter = (minute: number, days = 1) => (urbanDay(minute) + days) * 1440 + 360
export const detentionRelease = (capturedAt: number) => morningAfter(capturedAt, 3)

export function pickpocketQuantityDie(check: CheckRoll, face: number): 6 | 10 | undefined {
  return checkPassed(check) ? face === 6 ? 10 : 6 : face === 2 || face === 4 ? 6 : undefined
}

export function pickpocketLabel(check: CheckRoll, face: number): Text {
  return (checkPassed(check) ? findings : setbacks)[face - 1]!
}

export function pickpocketEnds(attempt: PickpocketAttempt) {
  return !!attempt.fallen || !checkPassed(attempt.check) && [1, 3, 5, 6].includes(attempt.face)
}

export function pickpocketBlocked(history: UrbanHistory[string] | undefined, site: string, minute: number) {
  return history?.banned?.includes(site) || history?.stoppedDay === urbanDay(minute)
}

export function arrestResult(attempt: PickpocketAttempt) {
  return !checkPassed(attempt.check) && attempt.face === 6
}

export function pickpocketDamage(armor: number | null | undefined, attempt: PickpocketAttempt) {
  return !checkPassed(attempt.check) && (attempt.face === 2 || attempt.face === 4)
    ? Math.max(0, (attempt.quantity ?? 0) - (armor ?? 0)) : 0
}

export function applyBleedingDue(choices: Decisions, due: BleedingDue): { choices: Decisions; lost: number; after: number } | undefined {
  const tracking = choices.tracking
  const prefix = due.key + '-'
  const recorded = tracking?.soloCombatReceipts?.find(receipt => receipt.startsWith(prefix))
  if (recorded) {
    const [lost, after] = recorded.slice(prefix.length).split('-').map(Number)
    if (Number.isInteger(lost) && Number.isInteger(after) && lost! >= 0 && lost! <= due.damage && after! >= 0) {
      return { choices, lost: lost!, after: after! }
    }
  }
  const { hp } = currentResources(deriveCharacter(choices), tracking)
  if (hp === null) return
  const lost = Math.min(hp, due.damage)
  const after = hp - lost
  const receipt = prefix + lost + '-' + after
  return { lost, after, choices: { ...choices, tracking: { ...tracking, hp: after,
    ...(hp > 0 && { concentration: [], concentrationDeliveries: undefined }), soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), receipt].slice(-4096) } } }
}

export function applyPickpocketAttempt(choices: Decisions, attempt: PickpocketAttempt, key: string, nativeBeating = false): Decisions | undefined {
  if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
  const sheet = deriveCharacter(choices)
  const { hp, currency, fatigue } = currentResources(sheet, choices.tracking)
  if (!hp) return
  const success = checkPassed(attempt.check)
  const quantity = attempt.quantity ?? 0
  let updated = choices
  if (success && attempt.face === 4) {
    const ration = sheet.gear.lines.find(({ item }) => item.id === 'rations')
    const found = { id: 'rations', quantity: (ration?.quantity ?? 0) + quantity, carried: (ration?.carried ?? 0) + quantity }
    let planned = planInventoryChange(choices, sheet, found)
    if (planned.error === 'capacity') planned = planInventoryChange(choices, sheet, { ...found, carried: ration?.carried ?? 0 })
    if (planned.error) return
    updated = { ...choices, ...planned.patch }
  } else if (success && attempt.face === 5) {
    const existing = sheet.gear.customItems.find(item => item.name === rootName && item.note === rootNote)
    const found = { id: existing?.id, name: rootName, note: rootNote, slots: 1,
      quantity: (existing?.quantity ?? 0) + quantity, carried: (existing?.carried ?? 0) + quantity }
    let planned = planCustomInventoryChange(choices, sheet, found)
    if (planned.error === 'capacity') planned = planCustomInventoryChange(choices, sheet, { ...found, carried: existing?.carried ?? 0 })
    if (planned.error) return
    updated = { ...choices, ...planned.patch }
  }
  if (attempt.bribe && (!arrestResult(attempt) || currency < bribeSilver * coin.silver)) return
  const silver = attempt.bribe ? -bribeSilver : success && (attempt.face <= 3 || attempt.face === 6) ? quantity : 0
  const damage = pickpocketDamage(trackedStatistics(sheet, choices.tracking).armor, attempt)
  const tracking = updated.tracking
  const hurt = nativeBeating && !success && attempt.face === 4 && hp > damage && fatigue < 5
  return { ...updated, tracking: { ...tracking,
    ...(silver !== 0 && { currency: currency + silver * coin.silver }),
    ...(damage > 0 && { hp: Math.max(0, hp - damage), ...(!nativeBeating && { concentration: [], concentrationDeliveries: undefined }) }),
    ...(hurt && { fatigue: fatigue + 1, soloFatigue: true as const }),
    soloCombatReceipts: [...(tracking?.soloCombatReceipts ?? []), key].slice(-4096),
  } }
}
