import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmEncounterHabitat } from './gm-enemy-composition'
import { gmSeededRandom } from './gm-generation-random'
import { gmLimits } from './gm-table'
import { sceneryDraft } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import type { GmSurface, GmToken } from './gm-table'

export const gmEnvironments = ['room', 'hall', 'corridor', 'irregularRoom', 'columns', 'connectedRooms',
  'field', 'clearing', 'woods', 'road', 'rocky', 'ruins',
  'cave', 'tunnel', 'naturalChamber', 'choke', 'connectedCaves',
  'partialFlood', 'flooded', 'bank', 'crossing', 'islands',
  'dungeon', 'crypt', 'forest', 'camp', 'tavern', 'warehouse', 'market'] as const
export const gmDecoration = ['none', 'light', 'normal', 'dense'] as const
export const gmMapShapes = ['auto', 'rectangle', 'square', 'long', 'l', 't', 'u', 'cross', 'octagon', 'irregular', 'alcoves', 'connected', 'open'] as const
export const gmDensity = ['auto', 'none', 'few', 'moderate', 'many'] as const
export const gmEntrySides = ['auto', 'west', 'east', 'north', 'south'] as const
export const gmFormations = ['auto', 'cluster', 'spread', 'defense', 'patrol', 'leader', 'entry', 'ambush'] as const
export const gmBarrierDistributions = ['auto', 'scattered', 'edges', 'lanes'] as const
export type GmEnvironment = typeof gmEnvironments[number]
export type GmLayoutControls = {
  environment: GmEnvironment
  decoration?: typeof gmDecoration[number]
  shape?: typeof gmMapShapes[number]
  sections?: number
  obstacles?: typeof gmDensity[number]
  terrainDensity?: typeof gmDensity[number]
  terrainType?: 'auto' | 'water' | 'difficult' | 'magical' | 'climb'
  outerWalls?: 'auto' | 'yes' | 'no'
  entrances?: number
  barriers?: typeof gmBarrierDistributions[number]
  formation?: typeof gmFormations[number]
  arrival?: typeof gmEntrySides[number]
}
type Shape = Exclude<typeof gmMapShapes[number], 'auto'>
type Terrain = NonNullable<GmToken['terrain']>
type Dressing = {
  ground: GmSurface
  cover: GmSceneryId[]
  props: GmSceneryId[]
  rate: number
  density?: typeof gmDensity[number]
  distribution?: typeof gmBarrierDistributions[number]
  path?: boolean
}
const stone: Dressing = { ground: 'stone', cover: ['pillar'], props: ['barrel', 'crate', 'chest'], rate: .04, density: 'few', distribution: 'lanes' }
const grove: Dressing = { ground: 'grass', cover: ['oak', 'pine', 'boulder'], props: ['bush', 'stump', 'log'], rate: .09, density: 'moderate', distribution: 'edges' }
const rocks: Dressing = { ground: 'stone', cover: ['boulder'], props: ['rubble', 'boulder'], rate: .05, density: 'few' }
const shore: Dressing = { ground: 'sand', cover: ['boulder'], props: ['reeds', 'boulder', 'bush'], rate: .045, density: 'none' }
const indoors: Dressing = { ground: 'wood', cover: ['crate', 'barrel'], props: ['sacks', 'barrel', 'crate'], rate: .10, density: 'none' }
const empty: Dressing = { ...stone, rate: 0, density: 'none' }
type Preset = {
  dressing: Dressing
  habitat: GmEncounterHabitat; shape: Shape[]; aspect: number; walls?: true
  obstacle?: GmToken['mapRole']; surface?: Exclude<Terrain, 'wall'>; wet?: 'region' | 'all' | 'edge' | 'river' | 'islands'
}
export const gmEnvironmentPresets: Record<GmEnvironment, Preset> = {
  dungeon: { dressing: stone, habitat: 'interior', shape: ['rectangle', 'alcoves', 'octagon'], aspect: .8, walls: true },
  crypt: { dressing: { ...stone, rate: .07, density: 'moderate' }, habitat: 'interior', shape: ['rectangle', 'cross'], aspect: .87, walls: true },
  forest: { dressing: { ...grove, density: 'many', path: true, rate: .12 }, habitat: 'outdoor', shape: ['open', 'rectangle'], aspect: .84 },
  camp: { dressing: { ...grove, density: 'none', rate: .07 }, habitat: 'outdoor', shape: ['open', 'square'], aspect: .87 },
  tavern: { dressing: { ...indoors, rate: .13 }, habitat: 'interior', shape: ['rectangle', 'square'], aspect: .83, walls: true },
  warehouse: { dressing: { ...indoors, density: 'few', distribution: 'lanes', rate: .15 }, habitat: 'interior', shape: ['rectangle', 'long'], aspect: .76, walls: true },
  market: { dressing: { ...indoors, ground: 'cobblestone' }, habitat: 'outdoor', shape: ['open', 'rectangle'], aspect: .78 },
  room: { dressing: empty, habitat: 'interior', shape: ['rectangle', 'square', 'rectangle'], aspect: .8 },
  hall: { dressing: stone, habitat: 'interior', shape: ['rectangle', 'long', 'alcoves'], aspect: .68, walls: true },
  corridor: { dressing: stone, habitat: 'interior', shape: ['long', 'l', 't'], aspect: .44, walls: true, obstacle: 'barrier' },
  irregularRoom: { dressing: stone, habitat: 'interior', shape: ['l', 'u', 't', 'octagon', 'irregular'], aspect: .82, walls: true },
  columns: { dressing: { ...stone, density: 'moderate' }, habitat: 'interior', shape: ['rectangle', 'square', 'cross'], aspect: .74, walls: true, obstacle: 'obstacle' },
  connectedRooms: { dressing: stone, habitat: 'interior', shape: ['connected', 'alcoves', 'cross'], aspect: .8, walls: true, obstacle: 'barrier' },
  field: { dressing: { ...grove, density: 'none', rate: .02 }, habitat: 'outdoor', shape: ['open', 'rectangle', 'square'], aspect: .83 },
  clearing: { dressing: { ...grove, cover: ['oak', 'pine'] }, habitat: 'outdoor', shape: ['open', 'open', 'octagon'], aspect: .92, obstacle: 'obstacle', surface: 'difficult' },
  woods: { dressing: { ...grove, density: 'few', rate: .045 }, habitat: 'outdoor', shape: ['open', 'rectangle'], aspect: .88, obstacle: 'obstacle', surface: 'difficult' },
  road: { dressing: { ...grove, path: true, density: 'few', rate: .06 }, habitat: 'outdoor', shape: ['open', 'long'], aspect: .55, obstacle: 'barrier', surface: 'difficult' },
  rocky: { dressing: { ...rocks, ground: 'dirt' }, habitat: 'outdoor', shape: ['open', 'irregular'], aspect: .81, obstacle: 'obstacle', surface: 'climb' },
  ruins: { dressing: { ...stone, ground: 'cobblestone', cover: ['broken'], props: ['rubble', 'bush', 'stump'], distribution: 'scattered', density: 'moderate', rate: .07 }, habitat: 'outdoor', shape: ['open', 'l', 'alcoves'], aspect: .76, obstacle: 'barrier', surface: 'difficult' },
  cave: { dressing: rocks, habitat: 'underground', shape: ['octagon', 'irregular', 'l'], aspect: .83, walls: true, surface: 'difficult' },
  tunnel: { dressing: rocks, habitat: 'underground', shape: ['long', 'l', 't'], aspect: .50, walls: true, surface: 'climb' },
  naturalChamber: { dressing: rocks, habitat: 'underground', shape: ['octagon', 'irregular', 'cross'], aspect: .96, walls: true, obstacle: 'obstacle', surface: 'difficult' },
  choke: { dressing: rocks, habitat: 'underground', shape: ['connected', 'long'], aspect: .65, obstacle: 'barrier' },
  connectedCaves: { dressing: rocks, habitat: 'underground', shape: ['connected', 'cross', 'alcoves'], aspect: .84, walls: true, surface: 'difficult' },
  partialFlood: { dressing: { ...shore, ground: 'stone' }, habitat: 'aquatic', shape: ['rectangle', 'l', 'octagon'], aspect: .75, wet: 'region' },
  flooded: { dressing: { ...shore, ground: 'water' }, habitat: 'aquatic', shape: ['open', 'rectangle', 'octagon'], aspect: .82, wet: 'all' },
  bank: { dressing: shore, habitat: 'aquatic', shape: ['open', 'rectangle'], aspect: .76, wet: 'edge' },
  crossing: { dressing: { ...shore, ground: 'grass' }, habitat: 'aquatic', shape: ['open', 'long'], aspect: .66, wet: 'river' },
  islands: { dressing: shore, habitat: 'aquatic', shape: ['open', 'octagon'], aspect: .94, wet: 'islands' },
}

type Dimensions = { columns: number; rows: number }
type Rect = GmPoint & { width: number; height: number }
type Tile = { surface?: GmSurface; terrain?: Terrain; mapRole?: GmToken['mapRole'] }
const cap = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

export function gmLayoutDimensions(control: GmLayoutControls, length: number, widthFloor: number, heightFloor: number, seed: number) {
  const preset = gmEnvironmentPresets[control.environment]
  const random = gmSeededRandom(seed)
  const shape = control.shape && control.shape !== 'auto' ? control.shape : preset.shape[Math.floor(random() * preset.shape.length)]
  const columns = cap(Math.round(Math.max(widthFloor, length)), gmLimits.minGrid, gmLimits.maxGrid)
  const aspect = shape === 'square' ? 1 : shape === 'long' ? Math.min(.51, preset.aspect) : preset.aspect + (random() - .5) * .17
  const rows = shape === 'square' ? columns : cap(Math.round(Math.max(heightFloor, columns * aspect)), gmLimits.minGrid, gmLimits.maxGrid)
  const mirrored = random() >= .5
  const rotated = control.arrival === 'north' || control.arrival === 'south' ||
    (!control.arrival || control.arrival === 'auto') && random() < .28
  const reverse = control.arrival === 'east' || control.arrival === 'south' ||
    (!control.arrival || control.arrival === 'auto') && random() > .5
  return { columns, rows, shape, mirrored, rotated, reverse }
}

// Contiguous rectangles use standard editable terrain tokens, including whole regions.
function rectangles(tiles: Tile[], { columns, rows }: Dimensions) {
  const merged: (Rect & Tile)[] = []
  const open = new Map<string, Rect & Tile>()
  for (let y = 0; y < rows; y++) {
    const next = new Map<string, Rect & Tile>()
    for (let x = 0; x < columns;) {
      const tile = tiles[y * columns + x]
      let end = x + 1
      while (end < columns && tiles[y * columns + end] === tile) end++
      if (tile.terrain || tile.surface) {
        const key = [x, end, tile.terrain, tile.mapRole, tile.surface].join(':')
        const previous = open.get(key)
        const rectangle = previous ?? { ...tile, x, y, width: end - x, height: 0 }
        rectangle.height++
        if (!previous) merged.push(rectangle)
        next.set(key, rectangle)
      }
      x = end
    }
    open.clear()
    next.forEach((rect, key) => open.set(key, rect))
  }
  return merged
}

const blank: Tile = {}
const concrete: Tile = { terrain: 'wall' }
const decor: Tile = { terrain: 'wall', mapRole: 'obstacle' }
const barrier: Tile = { terrain: 'wall', mapRole: 'barrier' }
const surfaces: Record<Exclude<Terrain, 'wall'>, Tile> = {
  difficult: { terrain: 'difficult' }, water: { terrain: 'water', surface: 'water' }, magical: { terrain: 'magical' }, climb: { terrain: 'climb' },
}

export function gmTerrainToken(spec: Rect & Tile, id: number): GmToken {
  const { terrain, mapRole } = spec
  return { ...spec, id, name: '', kind: 'object', shape: 'square',
    symbol: mapRole === 'opening' ? 'door' : terrain === 'water' ? 'waves' : terrain === 'magical' ? 'sparkles'
      : terrain !== 'wall' ? 'mountain' : mapRole === 'obstacle' ? 'box' : 'wall',
    color: terrain === 'water' ? 'blue' : terrain === 'magical' ? 'purple' : terrain === 'wall' ? 'steel' : 'amber' }
}

const minDensity = (value: typeof gmDensity[number] | undefined, random: () => number) => {
  if (value && value !== 'auto') return gmDensity.indexOf(value) - 1
  const draw = random()
  return draw < .25 ? 0 : draw < .7 ? 1 : draw < .95 ? 2 : 3
}

function shapeFloor(shape: Shape, u: number, v: number, x: number, columns: number, sections: number) {
  switch (shape) {
    case 'l': return u < .56 || v > .34
    case 't': return v < .52 || u > .27 && u < .73
    case 'u': return v > .5 || u < .35 || u > .65
    case 'cross': return u > .22 && u < .79 || v > .23 && v < .78
    case 'octagon': return Math.abs(u - .5) + Math.abs(v - .5) <= .74
    case 'irregular': return v >= .08 + .14 * Math.sin(u * 8) &&
      v <= .94 - .13 * Math.cos(u * 11)
    case 'alcoves': return v > .2 && v < .8 || (u % .33) > .10 && (u % .33) < .24
    case 'connected': {
      const segment = columns / sections
      return x < 2 || x > columns - 3 || Math.round(x / segment) === 0 || Math.round(x / segment) === sections ||
        Math.abs(x - Math.round(x / segment) * segment) > .7 || v > .27 && v < .73
    }
    default: return true
  }
}

function edgeOpenings(dimensions: Dimensions, count: number, span: number) {
  const { columns, rows } = dimensions
  const near = Math.max(0, Math.floor((rows - span) / 2))
  const end = Math.max(0, Math.floor((columns - span) / 2))
  return [
    { x: 0, y: near, width: 1, height: span },
    { x: columns - 1, y: near, width: 1, height: span },
    { x: end, y: 0, width: span, height: 1 },
    { x: end, y: rows - 1, width: span, height: 1 },
    { x: Math.floor(columns / 4), y: 0, width: 1, height: 1 },
    { x: Math.floor(columns * .75), y: rows - 1, width: 1, height: 1 },
  ].slice(0, count)
}

export function buildGmGeometry(dimensions: Dimensions, shape: Shape, control: GmLayoutControls,
  seed: number, obstacleSeed: number, terrainSeed: number, passage: number) {
  const { columns, rows } = dimensions
  const preset = gmEnvironmentPresets[control.environment]
  const random = gmSeededRandom(seed)
  const obstacles = gmSeededRandom(obstacleSeed)
  const terrain = gmSeededRandom(terrainSeed)
  const sections = control.sections ?? (shape === 'connected' ? 2 + Math.floor(random() * 2) : 1)
  const exterior = control.outerWalls === 'yes' || control.outerWalls !== 'no' && shape !== 'open' && !!preset.walls
  const cells: Tile[] = Array.from({ length: columns * rows }, (_, i) => {
    const x = i % columns
    const y = Math.floor(i / columns)
    const u = (x + .5) / columns
    const v = (y + .5) / rows
    if (!shapeFloor(shape, u, v, x, columns, sections) ||
      exterior && (x === 0 || y === 0 || x === columns - 1 || y === rows - 1)) return concrete
    if (sections > 1 && shape !== 'connected' && x > 1 && x < columns - 2 &&
      Math.abs(x - Math.round(x / (columns / sections)) * columns / sections) < .5 &&
      (y < (rows - passage) / 2 || y >= (rows + passage) / 2)) return concrete
    return blank
  })
  const openings = exterior || control.entrances !== undefined
    ? edgeOpenings(dimensions, control.entrances ?? 2, Math.min(rows - 1, columns - 1, Math.max(1, passage))) : []
  const index = ({ x, y }: GmPoint) => y * columns + x
  const allEntrances = new Set<number>()
  for (const rect of openings) {
    for (const point of gmFootprintCells(rect)) {
      // Continue inward through clipped corners or a thick edge until the entrance reaches the room.
      const dx = rect.x === 0 ? 1 : rect.x === columns - 1 ? -1 : 0
      const dy = dx ? 0 : rect.y === 0 ? 1 : -1
      let x = point.x
      let y = point.y
      while (x >= 0 && y >= 0 && x < columns && y < rows) {
        const at = index({ x, y })
        const alreadyOpen = !cells[at].terrain
        cells[at] = blank
        allEntrances.add(at)
        if (alreadyOpen) break
        x += dx
        y += dy
      }
    }
  }
  if (control.environment === 'choke') {
    const x = Math.floor(columns / 2)
    const start = Math.max(1, Math.floor((rows - passage) / 2))
    for (let y = 0; y < rows; y++) if (y < start || y >= start + passage) cells[index({ x, y })] = concrete
  }

  const { dressing } = preset
  const auto = (value: string | undefined) => !value || value === 'auto'
  const density = minDensity(auto(control.obstacles) ? dressing.density : control.obstacles, obstacles)
  // Reserve a continuous lane before assigning blockers and special terrain.
  const span = Math.min(rows - 2, Math.max(passage, control.environment === 'road' ? 2 : 1))
  const lane = Math.floor((rows - span) / 2)
  const river = Math.floor((columns - 2) / 2)
  const route = (x: number, y: number) => y >= lane && y < lane + span ||
    control.environment === 'clearing' && Math.hypot((x + .5) / columns - .5, (y + .5) / rows - .5) < .32
  if (dressing.path || preset.wet === 'river') {
    for (let x = exterior ? 1 : 0; x < columns - Number(exterior); x++) {
      for (let y = lane; y < lane + span; y++) cells[index({ x, y })] = blank
    }
  }
  const obstacleCount = [0, 2, 5, 9][density] * (columns * rows >= 230 ? 2 : 1)
  const location = control.barriers && control.barriers !== 'auto' ? control.barriers :
    dressing.distribution ?? 'scattered'
  const solid = preset.obstacle === 'barrier' ? barrier : decor
  for (let i = 0; i < obstacleCount; i++) {
    const x = location === 'lanes' ? cap(Math.floor((Math.floor(i / 2) % 4 + 1) * columns / 5), 1, columns - 2)
      : 1 + Math.floor(obstacles() * (columns - 2))
    const y = location === 'edges' ? (i % 2 ? 1 : rows - 2)
      : location === 'lanes' ? cap(Math.floor((i % 2 ? .72 : .28) * rows), 1, rows - 2)
        : 1 + Math.floor(obstacles() * (rows - 2))
    const length = solid === barrier && !dressing.path && obstacles() < .65 ? 2 : 1
    for (let step = 0; step < length && y + step < rows - 1; step++) {
      const cell = index({ x, y: y + step })
      if (cells[cell] === blank && !allEntrances.has(cell) && !route(x, y + step) &&
        !(preset.wet === 'river' && x >= river && x < river + 2)) cells[cell] = solid
    }
  }

  const simpleClearing = auto(control.terrainDensity) && auto(control.terrainType) && !preset.surface
  const surfaceDensity = simpleClearing ? 0 : minDensity(control.terrainDensity, terrain)
  const wet = preset.wet
  const surface = control.terrainType && control.terrainType !== 'auto' ? control.terrainType :
    wet ? 'water' : preset.surface ?? 'difficult'
  const salt = terrain()
  const bankWidth = cap((passage + 1) / columns, .37, .68)
  if (wet && (control.terrainDensity !== 'none' || wet === 'all')) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const u = (x + .5) / columns
        const v = (y + .5) / rows
        const curve = Math.sin(v * 7 + salt * 5) * .08
        const water = wet === 'all' || wet === 'region' && u > .48 + curve && v > .12 && v < .89
          || wet === 'edge' && u > 1 - bankWidth + curve || wet === 'river' && x >= river && x < river + 2 && !route(x,y)
          || wet === 'islands' && (passage >= 3 && v < .23 || !([.20, .52, .81].some((center, i) =>
            Math.hypot((u - center) * 1.15, v - (i % 2 === 0 ? .50 : .57)) < .21)))
        if (water && !cells[index({ x, y })].terrain && (wet === 'all' || !allEntrances.has(index({x,y})))) cells[index({ x, y })] = surfaces.water
      }
    }
  }
  if (!wet || surface !== 'water') {
    for (let i = 0; i < [0, 1, 3, 5][surfaceDensity]; i++) {
      const dx = 1 + Math.floor(terrain() * Math.max(1, columns - 3))
      const dy = 1 + Math.floor(terrain() * Math.max(1, rows - 3))
      const length = 1 + Math.floor(terrain() * Math.min(4, columns / 3))
      const height = 1 + Math.floor(terrain() * Math.min(3, rows / 3))
      for (let y = dy; y < Math.min(rows, dy + height); y++) {
        for (let x = dx; x < Math.min(columns, dx + length); x++) {
          const at = index({ x, y })
          if (cells[at] === blank && !allEntrances.has(at) && !route(x,y)) cells[at] = surfaces[surface]
        }
      }
    }
  }
  if (dressing.path) {
    const trail: Tile = { surface: 'dirt' }
    for (let x = 0; x < columns; x++) for (let y = lane; y < lane + span; y++) {
      const at = index({x,y})
      if (cells[at] === blank && !allEntrances.has(at)) cells[at] = trail
    }
  }
  const rectanglesAndEntrances = [...rectangles(cells, dimensions), ...openings.map((rect) => ({ ...rect, mapRole: 'opening' as const }))]
  // A solid still uses exactly its original wall cells. Each trunk, column
  // or damaged block has its own editable marker even when two touch.
  const tokens: GmToken[] = []
  const variants = gmSeededRandom(obstacleSeed ^ 0x7f4a7c15)
  for (const rect of rectanglesAndEntrances) {
    if (rect.mapRole !== 'obstacle' && rect.mapRole !== 'barrier') {
      tokens.push(gmTerrainToken(rect, tokens.length + 1))
      continue
    }
    for (const point of gmFootprintCells(rect)) {
      const scenery = dressing.cover[Math.floor(variants() * dressing.cover.length)]
      tokens.push({ ...gmTerrainToken({ ...rect, ...point, width: 1, height: 1 }, tokens.length + 1),
        scenery, mirrored: variants() < .5 })
    }
  }
  if (wet === 'river' && control.terrainDensity !== 'none') {
    for (let y = lane; y < lane + span; y++) {
      if ([river, river + 1].every(x => cells[index({ x, y })] === blank && !allEntrances.has(index({x,y})))) {
        tokens.push({ ...sceneryDraft('bridge'), x: river, y, id: tokens.length + 1 })
      }
    }
  }
  return { tokens, tiles: cells }
}

export function judgeGmEnvironment(dimensions: Dimensions, tiles: readonly Tile[], environment: GmEnvironment) {
  const { columns, rows } = dimensions
  const floor = tiles.flatMap((tile, index) => tile.terrain !== 'wall' ? [index] : [])
  const seen = new Set<number>()
  const pending = floor.length ? [floor[0]] : []
  if (pending.length) seen.add(pending[0])
  for (let i = 0; i < pending.length; i++) {
    const key = pending[i]
    const x = key % columns
    const y = Math.floor(key / columns)
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx
      const ny = y + dy
      const next = ny * columns + nx
      if (nx < 0 || nx >= columns || ny < 0 || ny >= rows || seen.has(next) || tiles[next].terrain === 'wall') continue
      seen.add(next)
      pending.push(next)
    }
  }
  const water = floor.filter((key) => tiles[key].terrain === 'water').length
  const ratio = floor.length ? water / floor.length : 0
  return { connected: floor.length > 0 && seen.size === floor.length, floors: floor.length, waterRatio: ratio,
    obstacles: tiles.filter((tile) => tile.mapRole === 'barrier' || tile.mapRole === 'obstacle').length,
    suitable: environment === 'flooded' ? ratio === 1 : !gmEnvironmentPresets[environment].wet || ratio > 0 && ratio < 1 }
}
