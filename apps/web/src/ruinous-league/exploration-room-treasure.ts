import { coin } from '@vagabond/domain/choices'
import type { Purchase } from '@vagabond/domain/choices'
import { expeditionTrinketId } from '@vagabond/domain/gear'
import { stockItemKey } from './expedition-stock'
import type { leagueDice } from './league-dice'

type Dice = ReturnType<typeof leagueDice>
type Treasure = { items: Purchase[]; coins?: number; unresolved?: string[] }

const item = (id: string, quantity = 1): Purchase => ({ id, quantity })
export const sumTreasureDice = (dice: Dice, sides: 4 | 6 | 8 | 10 | 20, count = 1) =>
  dice.roll([{ sides, count }]).groups[0].dice.reduce((total, [face]) => total + face, 0)

const legacyTreasure = new Map([
  ['Halberd', 'league-halberd'], ['Hand crossbow', 'league-hand-crossbow'], ['Goblet', 'league-goblet'],
])

export function restoreLeagueTreasure(treasure: Treasure): Treasure {
  if (!treasure.unresolved?.some((label) => legacyTreasure.has(label))) return treasure
  const recovered: Purchase[] = []
  const unresolved = treasure.unresolved.filter((label) => {
    const id = legacyTreasure.get(label)
    if (id) recovered.push(item(id))
    return !id
  })
  return { ...treasure, items: combineLeagueTreasure(treasure, { items: recovered }).items,
    unresolved: unresolved.length ? unresolved : undefined }
}

type Loot = string | string[]
const subtables: Record<number, { sides: 4 | 6 | 8 | 10; rows: Loot[] }> = {
  11: { sides: 6, rows: ['handaxe', 'handaxe', 'battleaxe', 'battleaxe', 'league-halberd', 'greataxe'] },
  12: { sides: 4, rows: ['shortbow', 'shortbow', 'shortbow', 'longbow'] },
  13: { sides: 4, rows: ['caestus', 'caestus', 'caestus', 'katar'] },
  21: { sides: 4, rows: ['league-hand-crossbow', 'league-hand-crossbow', 'light-crossbow', 'light-crossbow'] },
  22: { sides: 6, rows: ['handgun', 'handgun', 'handgun', 'rifle', 'shotgun', 'shotgun'] },
  23: { sides: 10, rows: ['club', 'club', 'club', 'flail', 'greatclub', 'light-hammer', 'mace', 'maul', 'morningstar', 'warhammer'] },
  24: { sides: 4, rows: ['poison-basic', 'glass-bottle', 'glass-bottle', 'potion-healing-i'] },
  31: { sides: 10, rows: ['javelin', 'javelin', 'javelin', 'spear', 'spear', 'spear', 'staff', 'staff', 'poleblade', 'poleblade'] },
  32: { sides: 4, rows: ['shield', 'shield', 'shield', 'greatshield'] },
  33: { sides: 8, rows: ['dagger', 'dagger', 'dagger', 'shortsword', 'shortsword', 'longsword', 'longsword', 'greatsword'] },
  41: { sides: 10, rows: ['accordion', 'bagpipes', 'drum', 'flute', 'harp', 'lute', 'lyre', 'sacbut', 'shawm', 'trumpet'] },
  42: { sides: 10, rows: [
    ...Array.from({ length: 7 }, () => ['blank-book', 'writing-ink']), 'sheet-music-book', 'sheet-music-book', ['spellbook', 'enchanted-ink'],
  ] },
  43: { sides: 10, rows: [
    ...Array.from({ length: 7 }, () => ['beer-gallon', 'tankard']), 'common-wine-bottle', 'common-wine-bottle', ['fine-wine-bottle', 'league-goblet'],
  ] },
  51: { sides: 6, rows: ['casual-clothes', 'casual-clothes', 'casual-clothes', 'casual-clothes', 'casual-clothes', 'formal-clothes'] },
  52: { sides: 10, rows: ['playing-cards', 'tarot-cards', 'dice', 'doll', 'marbles', 'juggling-balls', 'kicksack', 'noisemaker', 'basic-toy', 'firecracker'] },
  62: { sides: 6, rows: ['brass-circlet', 'brass-circlet', 'brass-circlet', 'silver-circlet', 'silver-circlet', 'gold-circlet'] },
  65: { sides: 4, rows: ['basic-ring', 'basic-ring', 'basic-ring', 'signet-ring'] },
}
const fixedItems: Record<number, string> = {
  14: 'light-armor', 25: 'medium-armor', 46: 'heavy-armor', 53: 'grappling-hook', 61: 'league-enchantment-scroll-plus-one', 63: 'torch-basic',
}
const trinketColumns: Record<number, number> = { 34: 0, 35: 1, 54: 2, 55: 3 }

export function rollLeagueTreasure(dice: Dice): Treasure {
  const [[tens, ones]] = dice.roll([{ sides: 66, count: 1 }]).groups[0].dice
  const entry = 10 * tens + ones
  if ([15, 16, 26].includes(entry)) {
    const [[first], [second]] = dice.roll([{ sides: 10, count: 2 }]).groups[0].dice
    return { items: [], coins: ((first - 1) * 10 + second) * coin.silver }
  }
  if ([36, 56, 64, 66].includes(entry)) {
    return { items: [], coins: sumTreasureDice(dice, 10, entry === 66 ? 5 : entry === 56 ? 2 : 1) * coin.gold }
  }
  const column = trinketColumns[entry]
  if (column !== undefined) {
    return { items: [item(expeditionTrinketId(column, sumTreasureDice(dice, 20)))] }
  }
  if (entry === 44) {
    const face = sumTreasureDice(dice, 10)
    return { items: [face <= 7 ? item('rations', sumTreasureDice(dice, 6)) : item(face <= 9 ? 'salt' : 'exotic-spices')] }
  }
  if (entry === 45) return { items: [item(sumTreasureDice(dice, 6) <= 3 ? 'spyglass' : 'compass')] }
  const table = subtables[entry]
  const result = table ? table.rows[sumTreasureDice(dice, table.sides) - 1] : fixedItems[entry]
  const ids = typeof result === 'string' ? [result] : result
  const items = ids.map((id) =>
    item(id, id === 'torch-basic' ? sumTreasureDice(dice, 4) : id === 'firecracker' ? sumTreasureDice(dice, 6) : 1))
  return { items }
}

export function combineLeagueTreasure(first: Treasure, next: Treasure): Treasure {
  const stock = new Map<string, Purchase>()
  for (const purchase of [...first.items, ...next.items]) {
    const key = stockItemKey(purchase)
    stock.set(key, { ...purchase, quantity: (stock.get(key)?.quantity ?? 0) + purchase.quantity })
  }
  const coins = (first.coins ?? 0) + (next.coins ?? 0)
  const unresolved = [...first.unresolved ?? [], ...next.unresolved ?? []]
  return { items: [...stock.values()], ...(coins > 0 && { coins }), ...(unresolved.length > 0 && { unresolved }) }
}
