import { gmRandomTableById } from '@vagabond/rulebook/gm-random-tables'
import { eligibleFormulas } from '@vagabond/rulebook/magic'
import { rollDice } from '@vagabond/rulebook/roll-dice'
import type { DiceExpression } from '@vagabond/rulebook/roll-dice'
import { itemById } from './gear'
import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmEnvironment } from './gm-encounter-layout'
import { rollGmTable, resolveGmResult } from './gm-table-rolls'
import { trapTable } from './gm-discovery-state'
import type { GmDiscovery } from './gm-discovery-state'
import type { GmEncounter } from './gm-table'

export const discoveryLevels = ['none', 'low', 'normal', 'high'] as const
export type DiscoveryLevel = (typeof discoveryLevels)[number]
export type DiscoverySettings = { loot: DiscoveryLevel; traps: DiscoveryLevel }
export const normalDiscoveries: DiscoverySettings = { loot: 'normal', traps: 'normal' }

// Local placement weights, not book tables. Numbers in hazards reference the
// existing p.17 list. A repeated entry is a weight, not an extra roll.
const contexts = {
  lab: {
    risk: 1,
    items: [
      'potion-healing-i',
      'materials',
      'glass-vial',
      'potion-healing-i',
      'alchemy-tools',
      'formula',
      'formula',
      'mortar-and-pestle',
    ],
    hazards: [7, 7, 6, 5],
    hosts: 'retort reagents washstand cabinet ledger bookshelf',
  },
  inn: {
    risk: 0.3,
    items: ['bread', 'beer-mug', 'common-wine-bottle', 'dice', 'playing-cards', 'pouch', 'good-meal', 'silver'],
    hazards: [9],
    hosts: 'counter table bench barrel pantry cabinet bed',
  },
  sacred: {
    risk: 0.5,
    items: ['incense', 'candle', 'censer', 'trinket', 'vestments', 'silver', 'incense', 'protection-scroll'],
    hazards: [4, 8],
    hosts: 'altar lectern riverFont grainHearth trailCairn orrery fiveLintel',
  },
  store: {
    risk: 0.8,
    items: ['fine-fabric', 'rope', 'merchant-scale', 'copper-ingot', 'common-spices', 'iron-nails', 'hammer'],
    hazards: [9, 3],
    hosts: 'crate cargo sacks barrel trolley',
  },
  camp: {
    risk: 0.55,
    items: ['rations', 'rope', 'bedroll', 'flint-and-steel', 'mess-kit', 'rations', 'blanket', 'pouch'],
    hazards: [9, 9, 10],
    hosts: 'tent bedroll vardo firewood sacks',
  },
  ship: {
    risk: 0.65,
    items: ['rope', 'rations', 'fishing-tackle', 'common-spices', 'silver', 'compass', 'spyglass', 'rope'],
    hazards: [9, 3],
    hosts: 'hatch cargo barrel creel openTrunk bunks',
  },
  library: {
    risk: 0.45,
    items: ['book', 'quill', 'parchment', 'blank-scroll', 'writing-ink', 'spell-scroll', 'blank-book', 'paper'],
    hazards: [4, 8],
    hosts: 'bookshelf cabinet lectern ledger',
  },
  dungeon: {
    risk: 1,
    items: ['torch-basic', 'lockpick', 'crowbar', 'rope', 'chain', 'manacles', 'lamp', 'shield'],
    hazards: [1, 2, 3, 7, 9, 10],
    hosts: 'chest sarcophagus openTrunk crate cellBars rubble',
  },
  graves: {
    risk: 0.9,
    items: ['incense', 'candle', 'pendant', 'locket', 'silver', 'trinket', 'amulet-of-health'],
    hazards: [2, 4, 8],
    hosts: 'headstone crypt sarcophagus',
  },
  wild: {
    risk: 0.55,
    items: ['materials', 'herbalism-tools', 'materials', 'waterskin', 'rations', 'flint-and-steel', 'pouch'],
    hazards: [9, 9, 10],
    hosts: 'stump bush log mangrove reeds windfall',
  },
  shop: {
    risk: 0.65,
    items: ['tinker-tools', 'iron-nails', 'chisel', 'copper-ingot', 'hand-drill', 'tongs', 'hammer', 'hooded-lantern'],
    hazards: [5, 6, 9],
    hosts: 'toolBench gearbox cabinet counter cart',
  },
  rail: {
    risk: 0.4,
    items: ['map-case', 'pouch', 'common-spices', 'fine-fabric', 'blank-book', 'spectacles', 'silver'],
    hazards: [9, 5],
    hosts: 'luggage cargo openTrunk station bench plushSeat',
  },
  ruins: {
    risk: 1,
    items: ['trinket', 'common-gem', 'signet-ring', 'silver', 'pendant', 'spell-scroll', 'pearl-mox', 'silver'],
    hazards: [2, 3, 4, 8, 10],
    hosts: 'monolith colossus stormShard sevenRing broken rubble statue',
  },
  cave: {
    risk: 0.9,
    items: ['rope', 'pickaxe', 'torch-basic', 'common-gem', 'piton', 'lamp'],
    hazards: [2, 2, 10],
    hosts: 'crystal amethyst boulder ledge scree stalagmite',
  },
  shore: {
    risk: 0.45,
    items: ['net', 'rope', 'fishing-tackle', 'fishing-rod', 'compass', 'flask'],
    hazards: [9, 10],
    hosts: 'skiff flotsam catch creel ropeway',
  },
  stage: {
    risk: 0.3,
    items: ['costume', 'juggling-balls', 'makeup-kit', 'sheet-music-book', 'dice', 'rope'],
    hazards: [9],
    hosts: 'tent hoops stage vardo harp',
  },
  home: {
    risk: 0.5,
    items: ['blanket', 'pouch', 'candle', 'bread', 'rations', 'rope', 'lamp'],
    hazards: [9, 3],
    hosts: 'bed cabinet crate barrel chest table',
  },
} as const
type Context = keyof typeof contexts
const environmentContexts: Partial<Record<GmEnvironment, Context>> = {
  alchemyLab: 'lab',
  tavern: 'inn',
  unicornSpring: 'inn',
  warehouseHall: 'store',
  emberMarket: 'store',
  snowStreet: 'store',
  woodlandCamp: 'camp',
  caravan: 'camp',
  circus: 'stage',
  sailingShip: 'ship',
  frozenDocks: 'ship',
  university: 'library',
  dungeon: 'dungeon',
  cemetery: 'graves',
  forest: 'wild',
  clearing: 'wild',
  woods: 'wild',
  field: 'wild',
  swamp: 'wild',
  road: 'wild',
  stormRoad: 'wild',
  industrialWorks: 'shop',
  shopWorkshop: 'shop',
  sweetWorkshop: 'shop',
  railStation: 'rail',
  railCarriage: 'rail',
  ruins: 'ruins',
  ruinedKeep: 'ruins',
  magicalRuins: 'ruins',
  continentalRuins: 'ruins',
  desert: 'ruins',
  lostTemple: 'ruins',
  lostShrine: 'ruins',
  sevenTemple: 'ruins',
  sevenShrine: 'ruins',
  cave: 'cave',
  tunnel: 'cave',
  connectedCaves: 'cave',
  choke: 'cave',
  naturalChamber: 'cave',
  mountainPass: 'cave',
  iceCave: 'cave',
  rocky: 'cave',
  seaCave: 'shore',
  crossing: 'shore',
  frozenCoast: 'shore',
  bank: 'shore',
  islands: 'shore',
  partialFlood: 'shore',
  flooded: 'shore',
}
const contextOf = (id: GmEnvironment) => environmentContexts[id] ?? (/temple|shrine/i.test(id) ? 'sacred' : 'home')
export function discoveryOdds(id: GmEnvironment, settings: DiscoverySettings) {
  const risk = contexts[contextOf(id)].risk
  return {
    loot: [0, 20, 50, 80][discoveryLevels.indexOf(settings.loot)],
    traps: Math.round([0, 5, 15, 35][discoveryLevels.indexOf(settings.traps)] * risk),
  }
}

type Content = Pick<GmDiscovery, 'title' | 'kind' | 'itemId' | 'rule' | 'source' | 'roll'>
function pick<T>(items: readonly T[], random: () => number) {
  return items[Math.floor(random() * items.length)]
}
export function rollDiscoveryTreasure(random: () => number, english = false): Content {
  const language = english ? 1 : 0
  const trail: string[] = []
  let table = gmRandomTableById.get('tesouro')!
  let title = ''
  while (table) {
    const value = rollGmTable(table, undefined, random)!.value
    trail.push(table.title[language] + ' ' + table.dice + ' → ' + value)
    const result = resolveGmResult(table, String(value))
    if (result.kind !== 'resolved') {
      title =
        table.title[language] +
        ' · ' +
        (english ? 'Unlisted result, GM decides' : 'Resultado em aberto, decisão do Mestre')
      break
    }
    const sub = result.entry.links?.[0]
    if (sub) {
      table = gmRandomTableById.get(sub)!
      continue
    }
    const label = result.entry.result[language]
    title =
      (table.id === 'tesouro' ? '' : table.title[language] + ' · ') +
      label.replace(/\b(\d*d\d+)\b/g, (dice) => {
        const n = rollDice(dice as DiceExpression, {}, random).value
        trail.push(dice + ' → ' + n)
        return String(n)
      })
    break
  }
  return { title, kind: 'treasure', source: 'table', roll: trail.join(' · ') }
}

function content(context: Context, random: () => number, english: boolean): Content {
  // Full d66 caches belong in places where arbitrary adventuring gear makes sense.
  if (
    ['dungeon', 'ruins', 'store', 'cave', 'ship'].includes(context) &&
    random() < (context === 'dungeon' ? 0.65 : 0.25)
  )
    return rollDiscoveryTreasure(random, english)
  const id = pick<string>(contexts[context].items, random)
  if (id === 'silver') {
    const n = rollDice('d100', {}, random).value
    return { title: n + (english ? ' silver' : ' pratas'), kind: 'treasure', source: 'table', roll: '15 · d100 → ' + n }
  }
  const formula = id === 'formula'
  const item = itemById.get(formula ? pick(eligibleFormulas, random).id : id)!
  const title = (formula ? (english ? 'Formula · ' : 'Fórmula · ') : '') + (english ? item.original : item.name)
  return {
    title,
    itemId: item.id,
    kind: item.relic ? 'treasure' : 'item',
    source: formula ? 'formula' : item.relic ? 'relic' : 'catalog',
  }
}
type Spot = GmPoint & { host?: number; weight: number }
function eligible(board: GmEncounter, context: Context) {
  const { columns: w, rows: h } = board
  const blocked = new Set<number>(),
    occupied = new Set<number>(),
    actors = new Set<number>(),
    wet = new Set<number>(),
    doors = new Set<number>()
  const hosts: Spot[] = [],
    passages: Spot[] = [],
    caches: Spot[] = []
  const key = (x: number, y: number) => x + w * y
  const preferred = contexts[context].hosts.split(' ')
  for (const t of board.tokens) {
    const cells = gmFootprintCells(t)
    for (const { x, y } of cells) {
      const k = key(x, y)
      if (t.kind !== 'object' || t.mapRole === 'start') actors.add(k)
      if (actors.has(k) || t.scenery) occupied.add(k)
      if (t.terrain === 'wall' || t.door === 'locked' || t.door === 'closed') blocked.add(k)
      if (t.terrain === 'water') wet.add(k)
      if (t.door || t.mapRole === 'opening') doors.add(k)
    }
  }
  const open = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && !blocked.has(key(x, y))
  const neighbors = (x: number, y: number) => [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ]
  const containers = 'chest cargo crate openTrunk cabinet sacks barrel backpack pantry luggage flotsam bedroll'.split(
    ' ',
  )
  for (const t of board.tokens) {
    if (t.kind !== 'object' || !t.scenery || (!preferred.includes(t.scenery) && !containers.includes(t.scenery)))
      continue
    if (gmFootprintCells(t).some(({ x, y }) => actors.has(key(x, y)))) continue
    if (!gmFootprintCells(t).some(({ x, y }) => neighbors(x, y).some(([a, b]) => open(a, b)))) continue
    hosts.push({ x: t.x, y: t.y, host: t.id, weight: preferred.includes(t.scenery) ? 5 : 2 })
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = key(x, y)
      if (!open(x, y) || occupied.has(k)) continue
      const near = neighbors(x, y)
      const edge = near.some(([a, b]) => !open(a, b))
      const entry = doors.has(k) || near.some(([a, b]) => open(a, b) && doors.has(key(a, b)))
      if (wet.has(k)) {
        if (context === 'shore') caches.push({ x, y, weight: 1 })
        continue
      }
      if (!entry) caches.push({ x, y, weight: edge ? 5 : 1 })
      if (near.filter(([a, b]) => open(a, b)).length >= 2)
        passages.push({
          x,
          y,
          weight: entry ? 8 : edge || near.some(([a, b]) => hosts.some((p) => p.x === a && p.y === b)) ? 4 : 1,
        })
    }
  // With no containers, reserve separate pockets for ground caches. Trap and
  // treasure rolls remain independent even when both succeed.
  const loot = hosts.length ? hosts : caches.filter((p) => (p.x + p.y) % 2 === 0)
  return { loot, traps: hosts.length ? passages : passages.filter((p) => (p.x + p.y) % 2 !== 0) }
}
function drawSpot(spots: Spot[], random: () => number) {
  let choice = random() * spots.reduce((sum, s) => sum + s.weight, 0)
  const index = spots.findIndex((s) => (choice -= s.weight) < 0)
  return spots.splice(index, 1)[0]
}
export function generateDiscoveries(
  board: GmEncounter,
  environment: GmEnvironment,
  settings: DiscoverySettings,
  lootSeed: number,
  trapSeed: number,
  english = false,
): GmDiscovery[] {
  if (board.grid?.mode === 'hex' || (settings.loot === 'none' && settings.traps === 'none')) return []
  const context = contextOf(environment)
  const spots = eligible(board, context)
  const odds = discoveryOdds(environment, settings)
  const found: GmDiscovery[] = []
  for (const kind of ['loot', 'traps'] as const) {
    const trap = kind === 'traps'
    const random = gmSeededRandom(trap ? trapSeed : lootSeed)
    if (random() * 100 >= odds[kind]) continue
    const bonus = settings[kind] === 'high' ? 0.3 : board.columns * board.rows >= 400 ? 0.18 : 0
    const count = Math.min(spots[kind].length, bonus && random() < bonus ? 2 : 1)
    for (let i = 0; i < count; i++) {
      const { x, y, host } = drawSpot(spots[kind], random)
      const slot = { x, y, host, width: 1, height: 1, id: 2 * i + (trap ? 2 : 1), state: 'hidden' as const }
      if (trap) {
        const rule = pick<number>(contexts[context].hazards, random)
        const row = trapTable.rows.find((r) => r.first === rule)!
        found.push({
          ...slot,
          kind: 'trap',
          rule,
          title: row.result[english ? 1 : 0].split(' · ')[0],
          source: 'hazard',
        })
      } else found.push({ ...slot, ...content(context, random, english) })
    }
  }
  return found
}
