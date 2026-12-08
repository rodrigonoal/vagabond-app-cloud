import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { checkPassed } from './checks'
import type { CheckRoll } from './checks'
import { nearestMappedCity, nearestMappedSite } from './icemark-missions'
import { icemarkTemples, knownIcemarkPlaces } from './icemark-world'

export const mediationTitle: Text = ['Mediar uma disputa', 'Mediate a dispute']
export const forbiddenRelicTitle: Text = ['Destruir uma relíquia proibida', 'Destroy a forbidden relic']
export const plunderName: Text = ['Saque recuperado', 'Recovered plunder']
export const forbiddenRelicName: Text = ['Relíquia proibida', 'Forbidden relic']
export const weaponBlessingTitle: Text = ['Consagrar um saco de armas', 'Consecrate a sack of weapons']
export const weaponSackName: Text = ['Saco de armas', 'Sack of weapons']
export const blessedSackName: Text = ['Saco de armas consagradas', 'Sack of consecrated weapons']
export const weaponSackSlots = 2
export const tradeConcession = 5

export const xryCity = nearestMappedCity

const fortresses = knownIcemarkPlaces.filter(place => place.settlementType === 'fortress').map(place => place.id)
export const mediationFortress = (issuer?: string) => nearestMappedSite(fortresses.filter(id => id !== issuer), issuer)
export const forbiddenTemple = (issuer?: string) => nearestMappedSite(icemarkTemples, issuer)

export const mediationRoles: readonly Text[] = [
  ['Mestre de guilda com rotas comerciais nas terras disputadas', 'Guildmaster with trade routes across the disputed land'],
  ['Capitão militar responsável pela fronteira', 'Military captain guarding the border'],
  ['Comandante veterano marcado por antigas traições', 'Veteran commander scarred by past betrayals'],
  ['Magistrado da fortaleza apegado ao protocolo', 'Fortress magistrate devoted to protocol'],
  ['Senhor da guerra que toma concessões por fraqueza', 'Warlord who takes concessions for weakness'],
  ['Nobre que negocia em nome do conselho', 'Noble negotiating for the council'],
]
export const mediatorSkill = (face: number) => 45 + 5 * face

export const mediationApproaches = {
  trade: ['Concessão comercial', 'Trade concession'],
  history: ['Argumento histórico', 'Historical argument'],
  intimidate: ['Intimidação', 'Intimidation'],
} as const satisfies Record<string, Text>
export type MediationApproach = keyof typeof mediationApproaches
export const isMediationApproach = (value: unknown): value is MediationApproach =>
  typeof value === 'string' && Object.hasOwn(mediationApproaches, value)
export const mediationSkill = (approach?: MediationApproach) => approach === 'intimidate' ? 'leadership' : 'influence'

export function mediationModifier(skillFace: number, opening?: CheckRoll, approach?: MediationApproach) {
  const opposition = skillFace >= 4 ? -1 : 0
  const momentum = opening ? checkPassed(opening) ? 1 : -1 : 0
  return Math.sign(opposition + momentum + Number(approach === 'trade'))
}

const relicPrefix = 'Relíquia de Icemark · '
export const relicNote = (key: string) => relicPrefix + key

export function applyForbiddenRelic(choices: Decisions, key: string, take: boolean, english: boolean) {
  return applyMarkedCargo(choices, forbiddenRelicName[english ? 1 : 0], relicNote(key), take)
}

export function applyPlunder(choices: Decisions, key: string, take: boolean, english: boolean) {
  return applyMarkedCargo(choices, plunderName[english ? 1 : 0], 'Saque de Icemark · ' + key, take)
}

function applyMarkedCargo(choices: Decisions, name: string, note: string, take: boolean) {
  const sheet = deriveCharacter(choices)
  const item = sheet.gear.customItems.find(line => line.note === note)
  if (take && item?.carried === 1) return choices
  if (!take && item?.carried !== 1) return
  const update = planCustomInventoryChange(choices, sheet, take
    ? { id: item?.id, name, note, quantity: 1, carried: 1, slots: 1 }
    : { ...item!, quantity: 0, carried: 0 })
  if (update.patch) return { ...choices, ...update.patch }
}

export function applyWeaponSack(choices: Decisions, key: string, operation: 'take' | 'bless' | 'return', english: boolean) {
  const sheet = deriveCharacter(choices)
  const note = 'Armas de Icemark · ' + key
  const blessedNote = note + ' · consagradas'
  const item = sheet.gear.customItems.find(line => line.note === note || line.note === blessedNote)
  const carried = item?.carried === 1 && item.quantity === 1
  if (operation === 'take' && carried || operation === 'bless' && carried && item?.note === blessedNote) return choices
  if (operation !== 'take' && (!carried || operation === 'return' && item?.note !== blessedNote)) return
  const change = operation === 'return' && item ? { ...item, quantity: 0, carried: 0 }
    : { id: item?.id, name: (operation === 'bless' ? blessedSackName : weaponSackName)[english ? 1 : 0],
      note: operation === 'bless' ? blessedNote : note, quantity: 1, carried: 1, slots: weaponSackSlots }
  const update = planCustomInventoryChange(choices, sheet, change)
  if (update.patch) return { ...choices, ...update.patch }
}
