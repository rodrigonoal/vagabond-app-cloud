import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { checkPassed } from './checks'
import type { CheckRoll } from './checks'

export type BloodTrail = { aid?: { key: string; payer: string }; medicine?: CheckRoll; face?: number }
export type BloodTrailCommand =
  | { type: 'followBloodTrail' }
  | { type: 'bloodTrailMedicine'; roll: CheckRoll; payer: string; key?: string }
  | { type: 'recordBloodTrail' }
  | { type: 'bloodTrailDie'; face: number }

export const isBloodTrail = (event?: number) => event === 58 || event === 71 || event === 93

export const feyCharmName: Text = ['Amuleto Feérico', 'Fey Charm']
const feyCharmMarker = 'Icemark T16 · #93 · '

export function carriesFeyCharm(sheet: Character) {
  return sheet.gear.customItems.some(item => item.carried > 0 && item.note.startsWith(feyCharmMarker))
}

export function collectFeyCharm(choices: Decisions, english: boolean) {
  const sheet = deriveCharacter(choices)
  const stock = sheet.gear.customItems.find(item => item.note.startsWith(feyCharmMarker))
  const item = planCustomInventoryChange(choices, sheet, { id: stock?.id, slots: 0, name: feyCharmName[english ? 1 : 0],
    note: feyCharmMarker + (english ? 'While carried, Sneak and covert Finesse Check difficulty in Solo decreases by 1.'
      : 'Na carga, reduz em 1 a dificuldade de Furtividade e dos testes de Acuidade de subterfúgio na Mesa Solo.'),
    quantity: (stock?.quantity ?? 0) + 1, carried: (stock?.carried ?? 0) + 1 })
  if (!item.error) return { ...choices, ...item.patch }
}

export function bloodTrailNeedsDie(event: number | undefined, trail?: BloodTrail) {
  if (!trail?.medicine || trail.face !== undefined) return
  const rescued = checkPassed(trail.medicine)
  if (event === 58 && !rescued) return 'crows'
  if (event === 71 && rescued) return 'silver'
}

export function bloodTrailSilver(event: number | undefined, check?: CheckRoll, face?: number) {
  if (!check || !checkPassed(check)) return
  if (event === 58) return 10
  if (event === 71) return face
}
