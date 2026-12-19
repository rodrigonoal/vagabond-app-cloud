import { gmSeededRandom as rng } from './gm-generation-random'
import { ancestries } from '@vagabond/rulebook/people'
import { catalog, normalizeAppearance, randomAppearance, type Origin, type Appearance } from './appearance'
import { givenNames } from './gm-given-names'
import { specialNames, type Civilian, type Named, type Job } from './gm-civilian'
import { gmLimits, nextGmId, type GmEncounter, type GmEnemy, type GmToken } from './gm-table'
import { gmFootprintCells, type GmPoint } from './gm-grid'
import { boardLevels, reliefNeighbours, reliefIndex } from './gm-relief'
import type { Portrait, Prop } from './sprite'

type Locale = keyof typeof givenNames
export const cultures = {
  human: ['pt_PT', 'pt_BR', 'es', 'it', 'fr', 'en'],
  elf: ['celtic'],
  dwarf: ['norse', 'nb_NO', 'de'],
  halfling: ['en', 'nl'],
  orc: ['mongol', 'tr'],
  goblin: ['pl', 'lv'],
  kobold: ['de', 'hu'],
  draken: ['persian'],
  centaur: ['hellenic'],
  harpy: ['hellenic', 'it'],
  fiend: ['latin'],
  grimalkin: ['egypt', 'persian'],
  lepus: ['japan', 'korea'],
  golem: ['hebrew'],
  changeling: Object.keys(givenNames) as Locale[],
  'flame-kindled': ['arabic', 'persian'],
  'frost-kindled': ['fi', 'norse'],
  'water-kindled': ['ocean', 'pt_PT'],
  'air-kindled': ['celtic', 'hellenic'],
  'spark-kindled': ['japan'],
  'acid-kindled': ['short'],
  ratman: ['pt_PT', 'nl', 'fr'],
} satisfies Record<Origin, Locale[]>
export const groups = {
  fishers: ['Pescadores de Rixa', 'fisher'],
  porters: ['Estivadores da Enseada', 'porter'],
  faithful: ['Seguidores de Delfim', 'resident priest resident'],
  salty: ['Frequentadores do Marinheiro Salgado', 'sailor porter fisher resident host'],
  kiss: ['Frequentadores do Beijo da Donzela', 'merchant host resident explorer noble'],
  locals: ['Moradores da Enseada de Delfim', 'resident farmer artisan child merchant'],
  kids: ['Crianças da vila', 'child'],
} as const
const places = {
  tavern: ['Taverna', 'Tavern', 'resident resident host explorer merchant sailor'],
  market: ['Mercado', 'Market', 'merchant resident artisan merchant farmer'],
  port: ['Porto', 'Harbor', 'fisher sailor porter'],
  temple: ['Templo', 'Temple', 'resident priest resident'],
  village: ['Vila', 'Village', 'resident artisan farmer child merchant'],
  fort: ['Fortaleza', 'Fortress', 'guard soldier soldier'],
  ship: ['Navio', 'Ship', 'sailor sailor guard'],
} as const
export function suggestedPlace(b: GmEncounter) {
  const words = [b.name, ...b.tokens.map((t) => t.scenery)].join(' ').toLowerCase()
  const key = /templ|shrine|altar|igreja/.test(words)
    ? 'temple'
    : /tavern|estalagem|barrelbeer|innkeeper|barcounter|beijo da donzela|marinheiro salgado/.test(words)
      ? 'tavern'
      : /mercado|market|stall|feira/.test(words)
        ? 'market'
        : /porto|harbor|pier|cais|dock/.test(words)
          ? 'port'
          : /navio|convés|ship|mast|deck/.test(words)
            ? 'ship'
            : /fort|castel|castle|battlement/.test(words)
              ? 'fort'
              : 'village'
  return places[key]
}
export type Population = {
  seed: number
  ancestry?: Origin
  gender?: 'masculine' | 'feminine'
  job?: Job | 'local'
  culture?: Origin
  count: number
  preset?: Named | keyof typeof groups
  name?: string
  namesSeed?: number
  neutral?: boolean
}
export type Area = { start: GmPoint; end: GmPoint }
export function randomSeed() {
  return Math.floor(Math.random() * 4294967296)
}
const pick = <T>(values: readonly T[], roll: () => number) => values[Math.floor(roll() * values.length)]
const collections = Object.fromEntries(
  Object.entries(givenNames).map(([k, v]) => [k, v.map((list) => list.split(' ').filter(Boolean))])
) as Record<Locale, string[][]>
export function namePool(key: Origin) {
  return new Set(cultures[key].flatMap((k) => collections[k].slice(1, 4).flat()))
}
export function chooseName(
  key: Origin,
  gender: 'masculine' | 'feminine' | 'neutral',
  seed: number,
  taken: Set<string>
) {
  const roll = rng(seed)
  const col = gender === 'neutral' ? 3 : gender === 'masculine' ? 1 : 2
  const pool = cultures[key].filter((k) => collections[k][col].length)
  let name = ''
  for (let i = 0; i < 160; i++) {
    const k = pick(pool, roll),
      lists = collections[k]
    const first = pick(lists[col], roll),
      last = pick(lists[4], roll)
    name = last ? (k === 'japan' || k === 'korea' || k === 'hu' ? last + ' ' + first : first + ' ' + last) : first
    if (!taken.has(name.toLowerCase())) return name
  }
  for (const locale of pool)
    for (const first of collections[locale][col]) {
      if (!taken.has(first.toLowerCase())) return first
    }
  let copy = 2
  while (taken.has((name + ' ' + copy).toLowerCase())) copy++
  return name + ' ' + copy
}
// Garment preferences fall back to ordinary clothes from the same body.
const wardrobe: Record<Job, [string, string, Prop[]]> = {
  resident: ['tunic vest coat scarf robe waistcoat traveler', '', []],
  farmer: ['tunic vest scarf hide', 'umber moss copper', ['staff']],
  merchant: ['court silk waistcoat coat', 'rose azure plum sun', ['cards', 'bottle']],
  fisher: ['vest tunic scarf', 'teal azure moss', ['knife', 'lantern']],
  sailor: ['coat vest scarf', 'azure indigo pearl', ['lantern', 'knife']],
  porter: ['vest tunic hide', 'umber coal copper', ['hammer']],
  guard: ['light-armor medium-armor', 'indigo azure', ['spear', 'sword']],
  soldier: ['medium-armor heavy-armor', 'coal indigo', ['sword', 'axe']],
  priest: ['habit robe mantle silk', 'azure pearl', ['staff', 'focus']],
  noble: ['court silk mantle', 'sun plum rose', ['focus']],
  artisan: ['vest waistcoat tunic', 'copper teal umber', ['hammer']],
  host: ['waistcoat vest tunic', 'moss rose copper', ['bottle']],
  explorer: ['traveler coat light-armor hide', '', ['torch', 'sword', 'staff']],
  beggar: ['scarf tunic hide', 'umber coal moss', ['staff']],
  child: ['tunic vest scarf robe', '', []],
}
export function civilianLook(ancestry: Origin, gender: 'masculine' | 'feminine', job: Job, seed: number): Portrait {
  const id = { ancestry, gender }
  const look = randomAppearance(id, seed)
  const { options: o } = catalog(id),
    roll = rng(seed ^ 87321)
  const [styles, colors, tools] = wardrobe[job]
  const fits = o.outfit.filter((v) => styles.split(' ').includes(v))
  const plain = o.outfit.filter((v) => !v.includes('armor') && v !== 'laurewind')
  const outfit = pick(fits.length ? fits : plain.length ? plain : o.outfit, roll)
  const dyes = o.fabric.filter((v) => colors.split(' ').includes(v) && v !== look.skin && v !== look.dye)
  const edits: Partial<Appearance> = { outfit, fabric: pick(dyes, roll) ?? look.fabric }
  if (job === 'child')
    Object.assign(edits, {
      beard: 'none',
      detail: 'plain',
      hair:
        pick(
          o.hair.filter((h) => h !== 'bare'),
          roll
        ) ?? look.hair,
    })
  const armed = job === 'guard' || job === 'soldier'
  return {
    ...id,
    appearance: normalizeAppearance(id, { ...look, ...edits }),
    ...(tools.length && (armed || roll() < 0.56) && { right: pick(tools, roll) }),
    ...(armed && roll() < 0.65 && { left: 'shield' }),
  }
}
export type Citizen = { name: string; civilian: Civilian }
export function citizens(b: GmEncounter, options: Population, extra: string[] = []): Citizen[] {
  const { preset, seed } = options
  const named = preset && Object.hasOwn(specialNames, preset) ? (preset as Named) : undefined
  const mixture =
    preset && !named
      ? groups[preset as keyof typeof groups][1]
      : options.job === 'local'
        ? suggestedPlace(b)[2]
        : options.job || 'resident'
  const taken = new Set(
    [...extra, ...b.enemies.map((e) => e.name), ...b.tokens.map((t) => t.name)].map((v) => v.trim().toLowerCase())
  )
  const roll = rng(seed)
  return Array.from({ length: named ? 1 : Math.min(gmLimits.enemies, options.count) }, (_, i) => {
    const job: Job = named === 'captain' ? 'sailor' : (named ?? pick(mixture.split(' ') as Job[], roll))
    const ancestry: Origin = named
      ? ({ captain: 'human', priest: 'elf', host: 'halfling' } as const)[named]
      : (options.ancestry ?? (pick(ancestries, roll).id as Origin))
    const gender = named ? 'masculine' : (options.gender ?? (roll() < 0.5 ? 'masculine' : 'feminine'))
    const key = Math.floor(roll() * 4294967296)
    const name = named
      ? specialNames[named]
      : (!i && options.name?.trim()) ||
        chooseName(
          options.culture ?? (preset ? 'human' : ancestry),
          options.neutral ? 'neutral' : gender,
          (options.namesSeed ?? seed) + i * 1021,
          taken
        )
    taken.add(name.toLowerCase())
    return {
      name,
      civilian: { seed: key, job, portrait: civilianLook(ancestry, gender, job, key), ...(named && { named }) },
    }
  })
}
const index = (p: GmPoint) => p.y * 64 + p.x
const wet = (material?: string) => material === 'water' || material === 'sea'
function populationPlan(b: GmEncounter, area?: Area) {
  const levels = boardLevels(b) ?? reliefIndex()
  const obstacles = new Set<number>(),
    reserved = new Set<number>(),
    crowd = new Set<number>()
  const surface = new Map<number, string>(),
    doors: GmPoint[] = []
  for (const t of b.tokens)
    for (const p of gmFootprintCells(t, b.grid?.mode === 'hex')) {
      const k = index(p)
      if (t.kind !== 'object') crowd.add(k)
      else if (
        t.scenery === 'gangway' ||
        t.scenery === 'bridge' ||
        t.scenery === 'footbridge' ||
        t.scenery === 'stairs' ||
        t.scenery === 'stoneSteps'
      )
        reserved.add(k)
      else if (t.door || t.doorway || t.symbol === 'door' || t.mapRole === 'opening' || t.mapRole === 'start') {
        doors.push(p)
        reserved.add(k)
      } else if (t.terrain === 'wall' || t.mapRole === 'barrier' || t.mapRole === 'obstacle' || t.symbol === 'wall')
        obstacles.add(k)
      else if (t.terrain === 'difficult' && !t.surface) reserved.add(k)
      else if (t.terrain === 'water' || t.surface) surface.set(k, t.terrain === 'water' ? 'water' : t.surface!)
      else obstacles.add(k)
    }
  for (const zone of b.spellZones ?? []) for (const p of zone.cells) obstacles.add(index(p))
  const cells = new Map<number, GmPoint>()
  for (let y = 0; y < b.rows; y++)
    for (let x = 0; x < b.columns; x++) {
      const p = { x, y },
        k = index(p),
        ground = levels(x, y)
      if (obstacles.has(k) || ground?.walkable === false || ground?.material === 'gap') continue
      if (ground?.material !== 'bridge' && wet(surface.get(k) ?? b.surface)) continue
      if (ground?.rim === 'stairs' || ground?.rim === 'ladder' || ground?.rim === 'ramp') reserved.add(k)
      cells.set(k, p)
    }
  const adjacent = (p: GmPoint) =>
    reliefNeighbours(levels, p, b.columns, b.rows).filter(
      (q) => cells.has(index(q)) && ['flat', 'stairs', 'ramp'].includes(q.via)
    )
  // Keep the doorway apron and connecting routes free. Flood-fill through
  // usable edges so an isolated roof or a sealed pocket never attracts a group.
  const entries = [...doors, ...b.tokens.filter((t) => t.kind !== 'object')].filter((p) => cells.has(index(p)))
  const reachable = new Set<number>()
  const seen = new Set<number>()
  let largest: number[] = []
  for (const [k, p] of [...doors, ...cells.values()].flatMap((p) =>
    cells.has(index(p)) ? [[index(p), p] as const] : []
  )) {
    if (seen.has(k)) continue
    const queue = [p],
      previous = new Map<number, number>()
    seen.add(k)
    for (let i = 0; i < queue.length; i++)
      for (const q of adjacent(queue[i])) {
        if (seen.has(index(q))) continue
        seen.add(index(q))
        previous.set(index(q), index(queue[i]))
        queue.push(q)
      }
    if (doors.includes(p))
      for (const door of doors) {
        let step = previous.get(index(door))
        while (step !== undefined) {
          reserved.add(step)
          step = previous.get(step)
        }
      }
    const ids = queue.map(index)
    if (ids.length > largest.length) largest = ids
    if (entries.some((p) => ids.includes(index(p)))) for (const i of ids) reachable.add(i)
  }
  if (!reachable.size) for (const i of largest) reachable.add(i)
  for (const p of doors) {
    for (const q of adjacent(p)) reserved.add(index(q))
  }
  const available = [...cells.values()].filter((p) => {
    const k = index(p)
    if (!reachable.has(k) || crowd.has(k) || reserved.has(k)) return false
    const open = adjacent(p)
    if (!open.length || (open.length === 2 && (open[0].x === open[1].x || open[0].y === open[1].y))) return false
    return !area || ((p.x - area.start.x) * (p.x - area.end.x) <= 0 && (p.y - area.start.y) * (p.y - area.end.y) <= 0)
  })
  const occupied = new Set(b.tokens.filter(token=>token.kind==='npc').map(index))
  const preservesRoutes = (point:GmPoint) => {
    const blocked = index(point)
    const open = adjacent(point).filter(cell=>!occupied.has(index(cell)))
    if (!open.length) return false
    const queue = [open[0]]
    const visited = new Set([index(open[0])])
    for (let cursor=0;cursor<queue.length;cursor++) {
      if (open.every(cell=>visited.has(index(cell)))) return true
      for (const cell of adjacent(queue[cursor])) {
        const key=index(cell)
        if (key===blocked || visited.has(key) || occupied.has(key)) continue
        visited.add(key)
        queue.push(cell)
      }
    }
    return false
  }
  return { available, occupied, preservesRoutes }
}
export function populationCells(b: GmEncounter, area?: Area) {
  return populationPlan(b,area).available
}
export function canReserveFloor(board:GmEncounter, points:GmPoint[]) {
  const {available,occupied,preservesRoutes}=populationPlan(board)
  const floor=new Set(available.map(index))
  return points.every(point=>{
    const key=index(point)
    if (!floor.has(key) || !preservesRoutes(point)) return false
    occupied.add(key)
    return true
  })
}
export function populate(b: GmEncounter, people: Citizen[], area?: Area,
  choose?: (person: Citizen, available: GmPoint[], placed: GmToken[], preservesRoutes:(point:GmPoint)=>boolean) => GmPoint | undefined) {
  const {available:cells,occupied,preservesRoutes} = populationPlan(b,area)
  const roll = rng(people[0]?.civilian.seed ?? 0)
  const tokens = b.tokens.slice(),
    enemies = b.enemies.slice()
  const placed: GmToken[] = []
  for (const person of people) {
    const { name, civilian } = person
    if (!cells.length || tokens.length >= gmLimits.tokens || enemies.length >= gmLimits.enemies) break
    const last = placed.at(-1)
    const spaced = cells.filter((p) => !placed.some((q) => q.x === p.x && Math.abs(q.y - p.y) === 1))
    const pool = spaced.length ? spaced : cells
    const pair =
      last && placed.length % 2 === 1 && roll() < 0.62
        ? pool.filter((p) => p.y === last.y && Math.abs(last.x - p.x) === 1)
        : []
    const p = choose ? choose(person, cells, placed, preservesRoutes) : pick(pair.length ? pair : pool, roll)
    if (!p || !cells.includes(p)) continue
    occupied.add(index(p))
    cells.splice(cells.indexOf(p), 1)
    const id = nextGmId(enemies)
    const enemy: GmEnemy = {
      id,
      name,
      kind: 'npc',
      civilian,
      hp: 4,
      maxHp: 4,
      armor: null,
      morale: null,
      attacks: '',
      conditions: [],
    }
    enemies.push(enemy)
    const t: GmToken = {
      ...p,
      id: nextGmId(tokens),
      enemyId: id,
      kind: 'npc',
      name,
      side: 'neutral',
      symbol: 'person',
      color: 'green',
      publication: { visible: true, showName: false, showHealth: false, showConditions: true },
    }
    tokens.push(t)
    placed.push(t)
  }
  for (const t of placed) {
    const dist = (q: GmPoint) => Math.abs(q.x - t.x) + Math.abs(q.y - t.y) * 1.25
    const near = tokens
      .filter((q) => q !== t && q.kind !== 'object' && q.x !== t.x)
      .sort((a, b) => dist(a) - dist(b))[0]
    t.facing = (near?.x ?? b.columns / 2) > t.x ? 'east' : 'west'
  }
  return placed.length ? { ...b, tokens, enemies } : b
}
