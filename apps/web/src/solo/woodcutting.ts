import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { rollPercentile } from './icemark-missions'

export const woodMissionTitle: Text = ['Madeira para o assentamento', 'Wood supplies needed']
export const woodQuota = 20
export const lumberAxe: Text = ['Machado de lenhador', 'Lumber Axe']
export const lumberAxePrice = 20
const axeNote = 'Icemark T18 · Machado de lenhador / Lumber Axe'
const woodNote = 'Icemark p. 112 · Madeira / Wood'
const dustNote = 'Icemark p. 113 · Pó de Runa / Rune Dust'

const woods = [
  [49, 'Carvalho', 'Oak'], [59, 'Pinheiro', 'Pine'], [69, 'Teixo', 'Yew'],
  [79, 'Olmo', 'Elm'], [89, 'Madeira-ferro', 'Ironwood'], [100, 'Madeira Anciã', 'Elderwood'],
] as const
export const woodAt = (faces: number[]): Text => {
  const [, pt, en] = woods.find(([limit]) => rollPercentile(faces) <= limit)!
  return [pt, en]
}

const runeDust: readonly (readonly Text[])[] = [
  [['Vínculo', 'Binding']], [['Vontade', 'Will']], [['Pavor', 'Dread']],
  [['Discernimento', 'Insight'], ['Lentidão', 'Slowness']], [['Destino', 'Fate'], ['Precisão', 'Precision']],
  [['Restauração', 'Restoration'], ['Égide', 'Aegis']], [['Agilidade', 'Swiftness'], ['Fúria', 'Fury']],
  [['Espinhos', 'Thorns'], ['Perfuração', 'Piercing']], [['Vitalidade', 'Vitality'], ['Permanência', 'Permanence']],
  [['Proteção contra Geada', 'Frostward'], ['Ímpeto', 'Momentum']],
]
export const dustAt = (faces?: number[]) => faces?.length === 2 && faces[0] === faces[1] ? runeDust[faces[0]! - 1]! : []

export const woodTrouble: readonly { label: Text; guide: Text }[] = [
  { label: ['Entes despertam', 'Treant uprising'], guide: ['Ao cortar as raízes, a companhia desperta os entes da floresta.', 'Cutting the roots awakens the treants of the forest.'] },
  { label: ['Queda de galho', 'Falling branch'], guide: ['O lenhador sofre d6−2 de dano, com mínimo de 1 antes da Armadura.', 'The woodcutter takes d6−2 damage, at least 1 before Armor.'] },
  { label: ['Colmeia escondida', 'Hidden hive'], guide: ['Quem cortava madeira testa Reflexos. Cada falha causa d6−2 de dano e a companhia sofre Fadiga.', 'Each woodcutter makes a Reflex Save. A failure deals d6−2 damage and causes company Fatigue.'] },
  { label: ['Árvore sussurrante', 'Whispering tree'], guide: ['O lenhador testa Vontade. Na falha, fica abalado e fora dos combates na floresta até o fim do dia.', 'The woodcutter makes a Will Save. On a failure, they are unnerved and sit out forest combat for the rest of the day.'] },
  { label: ['A floresta observa', 'The forest watches'], guide: ['O silêncio da floresta causa 3 de Fadiga à companhia.', 'The forest falls silent and the company takes 3 Fatigue.'] },
  { label: ['Machado quebrado', 'Shattered axe'], guide: ['O cabo se parte. Retire o machado usado da carga.', 'The haft snaps. Remove the axe that was used from the load.'] },
]

type Sheet = ReturnType<typeof deriveCharacter>
const toolLots = (sheet: Sheet) => sheet.gear.customItems.filter(item => item.name === lumberAxe[0] || item.name === lumberAxe[1])
const woodLots = (sheet: Sheet) => sheet.gear.customItems.filter(item => item.note === woodNote)
export const carriedAxes = (sheet: Sheet) => toolLots(sheet).reduce((sum, item) => sum + item.carried, 0)
export const carriedWood = (sheet: Sheet) => woodLots(sheet).reduce((sum, item) => sum + item.carried, 0)

function addSupply(choices: Decisions, name: string, note: string, slots: number, amount: number) {
  const sheet = deriveCharacter(choices)
  const lot = sheet.gear.customItems.find(item => item.name === name && item.note === note && item.slots === slots)
  const change = planCustomInventoryChange(choices, sheet, { id: lot?.id, name, note, slots,
    quantity: (lot?.quantity ?? 0) + amount, carried: (lot?.carried ?? 0) + amount })
  return 'patch' in change ? { ...choices, ...change.patch } : undefined
}

export const addLumberAxe = (choices: Decisions, amount = 1) => addSupply(choices, lumberAxe[0], axeNote, 1, amount)

export const breakLumberAxe = (choices: Decisions) => removeLumberAxes(choices, 1)

export function removeLumberAxes(choices: Decisions, amount: number) {
  const sheet = deriveCharacter(choices)
  if (!Number.isInteger(amount) || amount < 1 || carriedAxes(sheet) < amount) return
  let updated = choices
  let remaining = amount
  for (const lot of toolLots(sheet)) {
    if (!remaining) break
    const used = Math.min(remaining, lot.carried)
    if (!used) continue
    const change = planCustomInventoryChange(updated, deriveCharacter(updated), { ...lot,
      quantity: lot.quantity - used, carried: lot.carried - used })
    if ('error' in change) return
    updated = { ...updated, ...change.patch }
    remaining -= used
  }
  return updated
}

export function addWood(choices: Decisions, faces: number[], quantity: number, dustChoice: number) {
  const wood = addSupply(choices, woodAt(faces)[0], woodNote, 0, quantity)
  return wood && addRuneDust(wood, faces, dustChoice)
}

export function addRuneDust(choices: Decisions, faces: number[], dustChoice: number) {
  const dust = dustAt(faces)[dustChoice]
  return dust ? addSupply(choices, 'Pó de Runa de ' + dust[0], dustNote, 0, 1) : choices
}

export function giveWood(choices: Decisions, quantity: number, key: string) {
  if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
  const sheet = deriveCharacter(choices)
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > woodQuota || carriedWood(sheet) < quantity) return
  let updated = choices
  let remaining = quantity
  for (const lot of woodLots(sheet)) {
    const used = Math.min(lot.carried, remaining)
    if (!used) continue
    const change = planCustomInventoryChange(updated, deriveCharacter(updated), { ...lot, quantity: lot.quantity - used, carried: lot.carried - used })
    if (!('patch' in change)) return
    updated = { ...updated, ...change.patch }
    remaining -= used
  }
  return { ...updated, tracking: { ...updated.tracking,
    soloCombatReceipts: [...updated.tracking?.soloCombatReceipts ?? [], key].slice(-4096) } }
}
