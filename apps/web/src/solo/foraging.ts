import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { planCustomInventoryChange } from '@vagabond/domain/sheet-inventory'
import type { Text } from './catalog'
import { icemarkHexOnRay } from './icemark-geometry'
import { icemarkAdjacent, icemarkLocationHex, icemarkLocationId } from './icemark-world'

export const herbMissionTitle: Text = ['Ervas para a alquimia', 'Herbs for the Alchemist']
export const aleTitle: Text = ['Frutas do Gelo para a taverna', 'Frostberries for the tavern']
export const frostberryQuota = 10
export const sicklePrice = 20
export const sickleName: Text = ['Foice de coleta', 'Foraging Sickle']
const sickleNote = 'Icemark T19 · Foice de coleta / Foraging Sickle'
const isSickle = (item: { note: string }) => item.note === sickleNote || /^Icemark T(?:11|19)-forage-sickle · /.test(item.note)

type Sheet = ReturnType<typeof deriveCharacter>
export const carriesSickle = (sheet: Sheet) => sheet.gear.customItems.some(item => isSickle(item) && item.carried > 0)

export function changeSickle(choices: Decisions, buy: boolean, english: boolean) {
  const sheet = deriveCharacter(choices)
  const line = sheet.gear.customItems.find(item => isSickle(item) && (buy || item.carried > 0))
  if (!buy && !line) return
  const difference = buy ? 1 : -1
  const update = planCustomInventoryChange(choices, sheet, { id: line?.id, name: sickleName[english ? 1 : 0],
    note: line?.note ?? sickleNote, quantity: (line?.quantity ?? 0) + difference, carried: (line?.carried ?? 0) + difference, slots: 1 })
  if (update.patch) return { ...choices, ...update.patch }
}

export const forageKinds = ['rations', 'materials', 'herbs'] as const
export type ForageKind = typeof forageKinds[number]
export const isForageKind = (value: unknown): value is ForageKind => forageKinds.some(kind => kind === value)

const herbs = [
  [10, 'venomthorn', 'Folha de Espinho Venenoso', 'Venomthorn Leaf'],
  [30, 'sweetflame', 'Folha de Chama Doce', 'Sweetflame Leaf'],
  [45, 'frostberry', 'Fruta do Gelo', 'Frostberry'],
  [50, 'ironbloom', 'Flor de Ferro', 'Ironbloom'],
  [60, 'glowroot', 'Raiz Luminosa', 'Glowroot'],
  [70, 'carrot', 'Cenoura Silvestre', 'Wild Carrot'],
  [80, 'onion', 'Cebola Silvestre', 'Wild Onion'],
  [90, 'cabbage', 'Repolho do Gelo', 'Frost Cabbage'],
  [95, 'frostbite', 'Raiz da Geada', 'Frostbite Root'],
  [97, 'frostleaf', 'Folha do Gelo', 'Frostleaf'],
  [99, 'yew', 'Raiz de Teixo', 'Yew Root'],
  [100, 'moonpetal', 'Pétala Lunar', 'Moonpetal'],
] as const

export type Herb = typeof herbs[number][1]
export const herbRequirements = { frostbite: 5, yew: 3, moonpetal: 1 } as const
export type QuestHerb = keyof typeof herbRequirements
export type HerbStock = Partial<Record<QuestHerb, number>>
export const questHerbs = Object.keys(herbRequirements) as QuestHerb[]

export const herbName = (id: Herb): Text => {
  const [, , pt, en] = herbs.find(entry => entry[1] === id)!
  return [pt, en]
}

export function addForagedHerb(choices: Decisions, herb: Herb, amount: number, english: boolean) {
  const sheet = deriveCharacter(choices)
  const note = 'Icemark T17 · ' + herb
  const stock = sheet.gear.customItems.find(item => item.note === note)
  const result = planCustomInventoryChange(choices, sheet, { id: stock?.id, name: herbName(herb)[english ? 1 : 0],
    note, slots: 0, quantity: (stock?.quantity ?? 0) + amount, carried: (stock?.carried ?? 0) + amount })
  if (result.patch) return { ...choices, ...result.patch }
}
export function herbAtRoll(result: number, minute: number): Herb | undefined {
  const hour = Math.floor(minute / 60) % 24
  if (result === 100 && (hour >= 6 && hour < 12 || hour >= 18)) return
  return herbs.find(entry => result <= entry[0])?.[1]
}

export function herbDestination(issuer: string | undefined, distance: number, direction: number) {
  const origin = icemarkLocationHex(issuer)
  const hex = origin && icemarkHexOnRay(origin, direction, Math.max(2, distance))
  return hex && icemarkLocationId(hex)
}

export const herbArea = (site: string) => [site, ...icemarkAdjacent(site)]
export const hasAllHerbs = (stock: HerbStock) => questHerbs.every(id => (stock[id] ?? 0) >= herbRequirements[id])

export function reservedHerbQuantity(stock: HerbStock, herb: Herb, quantity: number) {
  const id = questHerbs.find(id => id === herb)
  return id === undefined ? 0 : Math.min(quantity, herbRequirements[id] - (stock[id] ?? 0))
}

export function addQuestHerbs(stock: HerbStock, herb: Herb, quantity: number) {
  const reserved = reservedHerbQuantity(stock, herb, quantity)
  if (!reserved) return stock
  const id = herb as QuestHerb
  return { ...stock, [id]: (stock[id] ?? 0) + reserved }
}

export const forageTrouble: readonly Text[] = [
  ['Área perigosa. Role d6. Em 1–2, consulte o encontro de território da T2.',
    'Dangerous ground. Roll d6. On 1–2, use the T2 territorial encounter.'],
  ['Deslizamento. Teste Reflexos. Na falha, sofra d6−2 de dano de queda, mínimo 1.',
    'Slope collapse. Make a Reflex Save. On a failure, take d6−2 fall damage, minimum 1.'],
  ['Ninho de serpentes. Teste Reflexos. Na falha, role d6. Em 1–2, sofra d6−2 de dano, mínimo 1, e aplique Enjoado.',
    'Snake pit. Make a Reflex Save. On a failure, roll d6. On 1–2 take d6−2 damage, minimum 1, and apply Sickened.'],
  ['Falso achado. As plantas são inúteis e a Jornada foi perdida.', 'False find. The plants are useless and the Shift is lost.'],
  ['Abelhas. A pessoa que coletou sofre d6−2 de dano, mínimo 1.', 'Angry bees. The forager takes d6−2 damage, minimum 1.'],
  ['Espinhos escondidos. A pessoa que coletou sofre d6−2 de dano, mínimo 1.', 'Hidden thorns. The forager takes d6−2 damage, minimum 1.'],
  ['Ferramenta quebrada. Se foi usada uma ferramenta de coleta, retire-a da carga.',
    'Broken tool. If the forager used a harvesting tool, remove it from their load.'],
  ['Equipamento perdido. Confira a mochila de quem coletou.',
    'Lost equipment. Check the forager’s pack.'],
  ['Armadilha de caçador. A pessoa que coletou sofre d6−2 de dano, mínimo 1, e fica com Sangramento.',
    'Hunter’s trap. The forager takes d6−2 damage, minimum 1, and starts Bleeding.'],
  ['A companhia se perde. Cada integrante que se perdeu recebe 1 Fadiga da busca prolongada.',
    'The company gets lost. Each member who became lost takes 1 Fatigue from the prolonged search.'],
]
