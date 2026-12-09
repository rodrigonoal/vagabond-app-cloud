import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { planCustomInventoryChange, planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { Text } from './catalog'
import { rollPercentile } from './icemark-missions'

export const huntTerrainNames = {
  plains: ['Planície', 'Plains'], mountain: ['Montanha', 'Mountains'], hill: ['Colina', 'Hills'], forest: ['Floresta', 'Forest'],
} as const satisfies Record<string, Text>
export type HuntTerrain = keyof typeof huntTerrainNames

export const wildGame = {
  hare: { name: ['Lebre', 'Hare'], profile: 'rabbit', prey: true },
  fowl: { name: ['Ave de caça', 'Game bird'], profile: 'chicken', prey: true },
  deer: { name: ['Cervo', 'Deer'], profile: 'deer', prey: true },
  boar: { name: ['Javali', 'Boar'], profile: 'boar', prey: true },
  rabbit: { name: ['Coelho', 'Rabbit'], profile: 'rabbit', prey: true },
  goat: { name: ['Cabra selvagem', 'Wild goat'], profile: 'deer', prey: true },
  snake: { name: ['Serpente', 'Snake'], profile: 'snake-pit-viper', prey: false },
  squirrel: { name: ['Esquilo', 'Squirrel'], profile: 'rat', prey: true },
  bear: { name: ['Urso', 'Bear'], profile: 'bear', prey: false },
} as const satisfies Record<string, { name: Text; profile: string; prey: boolean }>
export type WildGame = keyof typeof wildGame

const habitat: Record<HuntTerrain, readonly WildGame[]> = {
  plains: ['hare', 'fowl', 'deer', 'boar', 'rabbit', 'deer'],
  mountain: ['hare', 'fowl', 'goat', 'goat', 'snake', 'snake'],
  hill: ['hare', 'fowl', 'goat', 'boar', 'deer', 'deer'],
  forest: ['squirrel', 'fowl', 'deer', 'boar', 'bear', 'deer'],
}
const huntThresholds = [20, 35, 50, 69, 85, 100]

export const isHuntTerrain = (terrain: unknown): terrain is HuntTerrain =>
  typeof terrain === 'string' && Object.hasOwn(huntTerrainNames, terrain)
export const isWildGame = (game: unknown): game is WildGame =>
  typeof game === 'string' && Object.hasOwn(wildGame, game)
export const gameIn = (terrain: HuntTerrain) => [...new Set(habitat[terrain])]
export const gameFromRoll = (terrain: HuntTerrain, faces: number[]) =>
  habitat[terrain][huntThresholds.findIndex(max => rollPercentile(faces) <= max)]

export type HarvestKind = 'rations' | 'materials' | 'meat'
export type Harvest = { key: string; hero: string; kind: HarvestKind; quantity?: number; face?: number; dust?: number }
export const meatQuota = 20
const meatName = 'Carne de caça'
const meatNote = 'Icemark SM13 · Carne colhida na caçada. Dez peças por espaço de carga.'
export const isHuntingBow = (id: string) => /^(?:shortbow|longbow)(?:-|$)/.test(id)
export type MeatShare = { hero: string; quantity: number }
export type MeatDelivery = { key: string; shares: MeatShare[] }

const meatLots = (sheet: ReturnType<typeof deriveCharacter>) => sheet.gear.customItems
  .filter(item => item.name === meatName && item.note === meatNote && item.slots === 0)

export const carriedMeat = (sheet: ReturnType<typeof deriveCharacter>) => meatLots(sheet).reduce((sum, item) => sum + item.carried, 0)

export function harvestYield(game: WildGame, kind: HarvestKind, abundant = false) {
  const beast = wildGame[game]
  const hp = gmCreatureById.get(beast.profile)?.hp
  const maxHp = Number(hp)
  return kind === 'materials' ? maxHp * 5 : maxHp * (beast.prey ? 3 : 1) * (abundant ? 2 : 1)
}

export function applyHarvest(choices: Decisions, game: WildGame, harvest: Harvest, abundant = false) {
  if (choices.tracking?.soloCombatReceipts?.includes(harvest.key)) return choices
  const maximum = harvestYield(game, harvest.kind, abundant)
  const amount = harvest.quantity ?? maximum
  if (harvest.kind === 'meat') {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > maximum) return
    const sheet = deriveCharacter(choices)
    const stock = meatLots(sheet)[0]
    const inventory = planCustomInventoryChange(choices, sheet, { id: stock?.id, name: meatName, note: meatNote, slots: 0,
      quantity: (stock?.quantity ?? 0) + amount, carried: (stock?.carried ?? 0) + amount })
    return 'patch' in inventory ? withHarvestReceipt({ ...choices, ...inventory.patch }, harvest.key) : undefined
  }
  return applyGatheredSupplies(choices, harvest.kind, amount, harvest.key)
}

export function applyGatheredSupplies(choices: Decisions, kind: Exclude<HarvestKind, 'meat'>, amount: number, key: string) {
  if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
  const sheet = deriveCharacter(choices)
  const stock = sheet.gear.lines.find(line => line.item.id === kind
    && (line.materialValue === undefined || line.materialValue === coin.gold))
  const remainingValue = kind === 'materials' ? (stock?.materialsRemaining ?? 0) + amount * coin.silver : undefined
  const quantity = remainingValue === undefined ? (stock?.quantity ?? 0) + amount : Math.ceil(remainingValue / coin.gold)
  const carried = quantity - ((stock?.quantity ?? 0) - (stock?.carried ?? 0))
  const inventory = planInventoryChange(choices, sheet, { id: kind, materialValue: stock?.materialValue,
    quantity, carried, remainingValue,
  })
  if (inventory.error) return
  return withHarvestReceipt({ ...choices, ...inventory.patch }, key)
}

function withHarvestReceipt(choices: Decisions, key: string): Decisions {
  return { ...choices, tracking: { ...choices.tracking,
    soloCombatReceipts: [...(choices.tracking?.soloCombatReceipts ?? []), key].slice(-4096),
  } }
}

export function giveMeat(choices: Decisions, quantity: number, key: string) {
  if (choices.tracking?.soloCombatReceipts?.includes(key)) return choices
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > meatQuota) return
  const sheet = deriveCharacter(choices)
  if (carriedMeat(sheet) < quantity) return
  let updated = choices
  let remaining = quantity
  for (const lot of meatLots(sheet)) {
    if (!remaining) break
    const used = Math.min(lot.carried, remaining)
    if (!used) continue
    const plan = planCustomInventoryChange(updated, deriveCharacter(updated), { ...lot, quantity: lot.quantity - used, carried: lot.carried - used })
    if ('error' in plan) return
    updated = { ...updated, ...plan.patch }
    remaining -= used
  }
  return withHarvestReceipt(updated, key)
}
