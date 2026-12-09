import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { checkPassed } from './checks'
export { assistedDifficulty as miningDifficulty } from './checks'
import type { CheckRoll } from './checks'
import { rollPercentile } from './icemark-missions'

export type Mining = {
  assistants: string[]
  extra?: number
  save?: CheckRoll
  openingCheck?: CheckRoll
  review?: { key: string; dust?: number; survive?: true; leaveFind?: true }
}

const metals = [
  [55, 'iron', ['Ferro', 'Iron']],
  [75, 'bronze', ['Bronze', 'Bronze']],
  [90, 'silver', ['Prata', 'Silver']],
  [95, 'mithril', ['Mithril', 'Mithril']],
  [97, 'adamant', ['Adamante', 'Adamant']],
  [100, 'gold', ['Ouro', 'Gold']],
] as const satisfies readonly (readonly [number, string, Text])[]

export type Ore = (typeof metals)[number]
export const miningOre = (faces: number[]) => metals.find(([max]) => rollPercentile(faces) <= max)

const incident = {
  ambush: { title: ['Criaturas subterrâneas', 'Underground creatures'],
    detail: ['No 1 ou 2 do d6, uma aranha por integrante da companhia ataca.', 'On a 1 or 2 on d6, one spider per company member attacks.'] },
  vapour: { title: ['Vapores tóxicos', 'Toxic vapours'],
    detail: ['Teste Vontade. Em caso de falha, os vapores impõem Desvantagem em perícias até o fim da Jornada em que surgiram.',
      'Make a Will Save. On failure, fumes impose Hinder on Skill Checks until the end of the Shift in which they appeared.'] },
  pickaxe: { title: ['Picareta quebrada', 'Broken pickaxe'],
    detail: ['A picareta usada na escavação quebrou e sai da carga.', 'The pickaxe used to mine broke and is removed from the load.'] },
  collapse: { title: ['Desabamento', 'Collapsing rock'],
    detail: ['A rocha desaba. Reflexos evita d6−1 de dano, com mínimo de 1 antes da Armadura.',
      'Rock collapses. Reflex avoids d6−1 damage, with a minimum of 1 before Armor.'] },
  mica: { title: ['Brilho falso', 'False glitter'],
    detail: ['Era mica sem valor. A companhia ganha 2 Fadiga.', 'It was worthless mica. The company gains 2 Fatigue.'] },
  crevice: { title: ['Fenda oculta', 'Hidden crevice'],
    detail: ['O chão cede. Reflexos evita d6−2 de dano, com mínimo de 1 antes da Armadura.',
      'The ground gives way. Reflex avoids d6−2 damage, with a minimum of 1 before Armor.'] },
  cave: { title: ['Caverna oculta', 'Hidden cave'],
    detail: ['A escavação abriu uma passagem. Confirme para registrar a entrada no mapa e explore quando quiser.',
      'The excavation opened a passage. Confirm to mark the entrance on the map and explore when you choose.'] },
  shards: { title: ['Fragmentos cortantes', 'Hidden shards'],
    detail: ['As lascas causam d3 de dano antes da Armadura.', 'The shards deal d3 damage before Armor.'] },
  lost: { title: ['Horas perdidas', 'Lost time'],
    detail: ['A companhia se perde nas galerias e ganha 4 Fadiga.', 'The company loses its way in the galleries and gains 4 Fatigue.'] },
} as const satisfies Record<string, { title: Text; detail: Text }>

const troubleOrder = ['ambush', 'vapour', 'pickaxe', 'collapse', 'mica', 'crevice', 'cave', 'shards', 'lost', 'lost'] as const
export function miningTrouble(face?: number) {
  const kind = troubleOrder[(face ?? 0) - 1]
  return kind ? { kind, ...incident[kind] } : undefined
}

export function miningSaveKind(face?: number) {
  if (face === 2) return 'miningWill'
  if (face === 4 || face === 6) return 'miningReflex'
}

export const miningDamage = (face: number, extra: number) => Math.max(1, extra - (face === 4 ? 1 : face === 6 ? 2 : 0))
export const miningSpiders = (face?: number, extra?: number) => face === 1 && extra !== undefined && extra <= 2
export const miningYield = (mining: Mining, check: CheckRoll, rich: boolean) =>
  checkPassed(check) ? (mining.extra ?? 0) * (check.d20 === 20 ? 2 : 1) * (rich ? 2 : 1) : 0

type Sheet = ReturnType<typeof deriveCharacter>
const tradePickaxe = (item: { note: string }) => /^Icemark T(?:11|19)-pickaxe · /.test(item.note)
export const carriesPickaxe = (sheet: Sheet) => sheet.gear.lines.some(item => item.item.id === 'pickaxe' && item.carried > 0) ||
  sheet.gear.customItems.some(item => tradePickaxe(item) && item.carried > 0)

export function breakPickaxe(choices: Decisions) {
  const sheet = deriveCharacter(choices)
  const item = sheet.gear.lines.find(item => item.item.id === 'pickaxe' && item.carried > 0)
  const lot = sheet.gear.customItems.find(item => tradePickaxe(item) && item.carried > 0)
  const plan = item ? planInventoryChange(choices, sheet, { id: 'pickaxe', quantity: item.quantity - 1, carried: item.carried - 1 })
    : lot ? planCustomInventoryChange(choices, sheet, { ...lot, quantity: lot.quantity - 1, carried: lot.carried - 1 }) : undefined
  return plan?.patch ? { ...choices, ...plan.patch } : undefined
}

export function addOre(choices: Decisions, [, id, name]: Ore, amount: number, english: boolean) {
  const sheet = deriveCharacter(choices)
  const note = 'Icemark · Mineração / Mining · ' + id
  const line = sheet.gear.customItems.find(item => item.note === note)
  const plan = planCustomInventoryChange(choices, sheet, { id: line?.id, name: name[english ? 1 : 0], note,
    slots: 0, quantity: (line?.quantity ?? 0) + amount, carried: (line?.carried ?? 0) + amount })
  return plan.patch ? { ...choices, ...plan.patch } : undefined
}
