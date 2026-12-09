import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'

type RuneUse = 'weapon' | 'armor' | 'either'
type IcemarkRune = { id: string; title: Text; use: Text }

// Icemark v1.4, T27 p. 468 and Runecrafting pp. 218–221.
const runes = [
  [6, 'bloodbinding', ['Runa do Vínculo de Sangue', 'Rune of Bloodbinding'], 'either'],
  [12, 'iron-will', ['Runa da Vontade de Ferro', 'Rune of Iron Will'], 'either'],
  [18, 'dreadbane', ['Runa da Quebra do Medo', 'Rune of Dreadbane'], 'either'],
  [24, 'nightwatch', ['Runa da Vigília Noturna', 'Rune of Nightwatch'], 'either'],
  [30, 'fateweaving', ['Runa da Trama do Destino', 'Rune of Fateweaving'], 'weapon'],
  [33, 'restoration', ['Runa da Restauração', 'Rune of Restoration'], 'either'],
  [36, 'slowness', ['Runa da Lentidão', 'Rune of Slowness'], 'weapon'],
  [42, 'swiftrun', ['Runa da Corrida Veloz', 'Rune of Swiftrun'], 'either'],
  [48, 'thornshield', ['Runa do Escudo de Espinhos', 'Rune of Thornshield'], 'armor'],
  [54, 'vital-core', ['Runa do Núcleo Vital', 'Rune of Vital Core'], 'either'],
  [60, 'frostward', ['Runa de Proteção contra a Geada', 'Rune of Frostward'], 'armor'],
  [66, 'eversteel', ['Runa do Aço Eterno', 'Rune of Eversteel'], 'either'],
  [72, 'first-step', ['Runa do Primeiro Passo', 'Rune of the First Step'], 'either'],
  [79, 'relentless-fury', ['Runa da Fúria Implacável', 'Rune of Relentless Fury'], 'weapon'],
  [86, 'piercing-truth', ['Runa da Verdade Perfurante', 'Rune of Piercing Truth'], 'weapon'],
  [93, 'last-aegis', ['Runa da Última Égide', 'Rune of Last Aegis'], 'armor'],
  [100, 'true-strike', ['Runa do Golpe Certeiro', 'Rune of True Strike'], 'weapon'],
] as const satisfies readonly (readonly [number, string, Text, RuneUse])[]

const useLabel: Record<RuneUse, Text> = {
  weapon: ['Aplicação na fabricação de armas', 'Applied during weapon crafting'],
  armor: ['Aplicação na fabricação de armaduras', 'Applied during armor crafting'],
  either: ['Aplicação na fabricação de armas ou armaduras', 'Applied during weapon or armor crafting'],
}

export function runeAt(result: number): IcemarkRune | undefined {
  if (!Number.isInteger(result) || result < 1 || result > 100) return
  const [, id, title, use] = runes.find(([last]) => result <= last)!
  return { id, title, use: useLabel[use] }
}

export function secretRoomRune(face: number) {
  return face <= 6 ? runeAt(runes[face - 1]?.[0] ?? 0) : undefined
}

export function addIcemarkRune(choices: Decisions, rune: IcemarkRune, english: boolean) {
  const sheet = deriveCharacter(choices)
  const tag = 'Icemark T27 · ' + rune.id + ' · '
  const existing = sheet.gear.customItems.find(item => item.note.startsWith(tag))
  const index = english ? 1 : 0
  const plan = planCustomInventoryChange(choices, sheet, {
    id: existing?.id, name: existing?.name ?? rune.title[index], slots: 0,
    note: existing?.note ?? tag + rune.use[index],
    quantity: (existing?.quantity ?? 0) + 1, carried: (existing?.carried ?? 0) + 1,
  })
  return plan.error ? undefined : { ...choices, ...plan.patch }
}
