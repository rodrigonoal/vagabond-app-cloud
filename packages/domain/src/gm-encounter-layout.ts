import { gmFootprintCells } from './gm-grid'
import type { GmSceneryId } from './gm-scenery'
import type { GmPoint } from './gm-grid'
import type { GmEncounterHabitat } from './gm-enemy-composition'
import { recipeFor, recipeIds } from './gm-environment-recipes'
import type { RecipeId, LandscapeVariant } from './gm-environment-recipes'
import { composeEnvironment, connectFloor } from './gm-environment-builder'
import { furnishTavern } from './gm-tavern-layout'
import { gmSeededRandom } from './gm-generation-random'
import { gmLimits } from './gm-table'
import type { GmToken } from './gm-table'

export const gmEnvironments = ['room', 'hall', 'corridor', 'irregularRoom', 'columns', 'connectedRooms',
  'field', 'clearing', 'woods', 'road', 'rocky', 'ruins',
  'cave', 'tunnel', 'naturalChamber', 'choke', 'connectedCaves',
  'partialFlood', 'flooded', 'bank', 'crossing', 'islands', 'tavern', ...recipeIds] as const
export const gmMapShapes = ['auto', 'rectangle', 'square', 'long', 'l', 't', 'u', 'cross', 'octagon', 'irregular', 'alcoves', 'connected', 'open'] as const
export const gmDensity = ['auto', 'none', 'few', 'moderate', 'many'] as const
export const gmEntrySides = ['auto', 'west', 'east', 'north', 'south'] as const
export const gmFormations = ['auto', 'cluster', 'spread', 'defense', 'patrol', 'leader', 'entry', 'ambush'] as const
export const gmBarrierDistributions = ['auto', 'scattered', 'edges', 'lanes'] as const
export type GmEnvironment = typeof gmEnvironments[number]
export type GmLayoutControls = {
  environment: GmEnvironment
  ambient?: import('./gm-relief').GmConditionLight
  variant?: LandscapeVariant
  furnishing?: 'sparse'|'normal'|'dense'
  activity?: 'empty'|'opening'|'peak'|'closing'
  atmosphere?: 'still'|'calm'|'lively'
  occasion?: 'ordinary'|'performance'|'interrupted'
  columns?:number
  rows?:number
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
type Preset = {
  habitat: GmEncounterHabitat; shape: Shape[]; aspect: number; walls?: true
  obstacle?: GmToken['mapRole']; surface?: Exclude<Terrain, 'wall'>; wet?: 'region' | 'all' | 'edge' | 'river' | 'islands'
}
export const gmEnvironmentPresets: Record<GmEnvironment, Preset> = {
  ...Object.fromEntries(recipeIds.map(id=>{
    const {habitat,aspect} = recipeFor(id)!
    return [id,{habitat,aspect,shape:['rectangle']}]
  })) as Record<RecipeId,Preset>,
  tavern: { habitat: 'interior', shape: ['rectangle'], aspect: .74, walls: true },
  room: { habitat: 'interior', shape: ['rectangle', 'square', 'rectangle'], aspect: .8, walls: true },
  hall: { habitat: 'interior', shape: ['rectangle', 'long', 'alcoves'], aspect: .68, walls: true },
  corridor: { habitat: 'interior', shape: ['long', 'l', 't'], aspect: .44, walls: true, obstacle: 'barrier' },
  irregularRoom: { habitat: 'interior', shape: ['l', 'u', 't', 'octagon', 'irregular'], aspect: .82, walls: true },
  columns: { habitat: 'interior', shape: ['rectangle', 'square', 'cross'], aspect: .74, walls: true, obstacle: 'obstacle' },
  connectedRooms: { habitat: 'interior', shape: ['connected', 'alcoves', 'cross'], aspect: .8, walls: true, obstacle: 'barrier' },
  field: { habitat: 'outdoor', shape: ['open', 'rectangle', 'square'], aspect: .83 },
  clearing: { habitat: 'outdoor', shape: ['open', 'open', 'octagon'], aspect: .92, obstacle: 'obstacle', surface: 'difficult' },
  woods: { habitat: 'outdoor', shape: ['open', 'rectangle'], aspect: .88, obstacle: 'obstacle', surface: 'difficult' },
  road: { habitat: 'outdoor', shape: ['open', 'long'], aspect: .55, obstacle: 'barrier', surface: 'difficult' },
  rocky: { habitat: 'outdoor', shape: ['open', 'irregular'], aspect: .81, obstacle: 'obstacle', surface: 'difficult' },
  ruins: { habitat: 'outdoor', shape: ['open'], aspect: .76, obstacle: 'barrier', surface: 'difficult' },
  cave: { habitat: 'underground', shape: ['octagon', 'irregular', 'l'], aspect: .83, walls: true, surface: 'difficult' },
  tunnel: { habitat: 'underground', shape: ['long', 'l', 't'], aspect: .50, walls: true, surface: 'difficult' },
  naturalChamber: { habitat: 'underground', shape: ['octagon', 'irregular', 'cross'], aspect: .96, walls: true, obstacle: 'obstacle', surface: 'difficult' },
  choke: { habitat: 'underground', shape: ['connected', 'long'], aspect: .65, walls: true, obstacle: 'barrier' },
  connectedCaves: { habitat: 'underground', shape: ['connected', 'cross', 'alcoves'], aspect: .84, walls: true, surface: 'difficult' },
  partialFlood: { habitat: 'aquatic', shape: ['rectangle', 'l', 'octagon'], aspect: .75, wet: 'region' },
  flooded: { habitat: 'aquatic', shape: ['open'], aspect: .82, wet: 'all' },
  bank: { habitat: 'aquatic', shape: ['open', 'rectangle'], aspect: .76, wet: 'edge' },
  crossing: { habitat: 'aquatic', shape: ['open', 'long'], aspect: .66, wet: 'river' },
  islands: { habitat: 'aquatic', shape: ['open'], aspect: .94, wet: 'islands' },
}

type Dimensions = { columns: number; rows: number }
type Rect = GmPoint & { width: number; height: number }
type Tile = { terrain?: Terrain; mapRole?: GmToken['mapRole']; scenery?: GmSceneryId }
const cap = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

export function gmLayoutDimensions(control: GmLayoutControls, length: number, widthFloor: number, heightFloor: number, seed: number) {
  const preset = gmEnvironmentPresets[control.environment]
  const random = gmSeededRandom(seed)
  const recipe = recipeFor(control.environment,control.variant)
  if (recipe) {
    const [w,h] = recipe.min
    const columns = cap(Math.ceil(Math.max(w,widthFloor,10+length*.44)) + Math.floor(random()*3),w,gmLimits.maxGrid)
    const rows = cap(Math.max(Math.ceil(heightFloor),Math.round(columns*(recipe.aspect+random()*.08))),h,gmLimits.maxGrid)
    return {columns:cap(control.columns??columns,w,gmLimits.maxGrid),rows:cap(control.rows??rows,h,gmLimits.maxGrid),shape:'rectangle' as const,mirrored:false,rotated:false,reverse:false}
  }
  if (control.environment === 'tavern') {
    // All room dimensions are in world coordinates. Furniture stays against
    // the back wall regardless of which side the party arrives from.
    const columns = cap(Math.ceil(Math.max(14, widthFloor, 10 + length * .4)) + Math.floor(random()*3), 14, gmLimits.maxGrid)
    const rows = cap(Math.max(11, Math.ceil(heightFloor), Math.round(columns * (.63 + random() * .4))), 11, gmLimits.maxGrid)
    return {columns:cap(control.columns??columns,14,gmLimits.maxGrid),rows:cap(control.rows??rows,11,gmLimits.maxGrid),shape:'rectangle' as const, mirrored: false, rotated: false, reverse: false }
  }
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
      if (tile.terrain) {
        const key = [x, end, tile.terrain, tile.mapRole,tile.scenery].join(':')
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
  difficult: { terrain: 'difficult' }, water: { terrain: 'water' }, magical: { terrain: 'magical' }, climb: { terrain: 'climb' },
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
  seed: number, obstacleSeed: number, terrainSeed: number, passage: number,
  placement: 'composed' | 'rolled' = 'composed') {
  // League rolls cover and retries disconnected rooms itself. Moving, splitting
  // or pruning those obstacles would change sightlines and numbered exits.
  const composeCover = placement === 'composed'
  const { columns, rows } = dimensions
  const recipe = recipeFor(control.environment,control.variant)
  if (recipe) return composeEnvironment(recipe,columns,rows,seed,obstacleSeed,passage,control.furnishing)
  if (control.environment === 'tavern')
    return furnishTavern(columns, rows, seed, obstacleSeed, control.arrival, passage,control.furnishing,control.occasion)
  const preset = gmEnvironmentPresets[control.environment]
  const random = gmSeededRandom(seed)
  const obstacles = gmSeededRandom(obstacleSeed)
  const terrain = gmSeededRandom(terrainSeed)
  const sections = control.sections ?? (shape === 'connected' ? 2 + Math.floor(random() * 2) : 1)
  const exterior = control.outerWalls === 'yes' || control.outerWalls !== 'no' && shape !== 'open' && !!preset.walls
  const cavern = preset.habitat === 'underground' || control.environment === 'partialFlood'
  const erosion = cavern && control.outerWalls !== 'no' && (!control.shape || control.shape === 'auto')
  const phase = random()*Math.PI*2
  const chambers = control.sections ?? (control.environment === 'connectedCaves' ? 2 + Number(columns >= 20) : 1)
  // Give the two banks different profiles. A continuous neck stays passable
  // even where a long chamber narrows to admit a large base.
  const neck = Math.max(1, Math.min(rows - 2, passage + Number(control.environment !== 'choke')))
  const mid = Math.floor((rows - neck) / 2)
  const throat = control.environment === 'choke' || control.environment === 'tunnel'
  const trail = (x:number) => Math.round((rows-1)/2 + Math.min(rows*.13,2.4)*Math.sin(phase + x*6/columns))
  const cells: Tile[] = Array.from({ length: columns * rows }, (_, i) => {
    const x = i % columns
    const y = Math.floor(i / columns)
    const u = (x + .5) / columns
    const v = (y + .5) / rows
    if (erosion) {
      const lobe = Math.abs(Math.sin(u * chambers * Math.PI))
      const bend = Math.sin(phase + 7*u) * .1
      const span = (throat ? .16 : control.environment==='naturalChamber' ? .36 : .3) * Math.sqrt(lobe)
      const north = Math.round(rows * (.41 - span + bend + .069*Math.cos(phase+20*u)))
      const south = Math.round(rows * (.59 + span + bend + .068*Math.cos(phase+14*u)))
      return x===0 || x===columns-1 || y < cap(north,1,mid) || y >= cap(south,mid+neck,rows-1) ? concrete : blank
    }
    if (!shapeFloor(shape, u, v, x, columns, sections) ||
      exterior && (x === 0 || y === 0 || x === columns - 1 || y === rows - 1)) return concrete
    if (sections > 1 && shape !== 'connected' && x > 1 && x < columns - 2 &&
      Math.abs(x - Math.round(x / (columns / sections)) * columns / sections) < .5 &&
      (y < (rows - passage) / 2 || y >= (rows + passage) / 2)) return concrete
    return blank
  })
  // Carry the dividing walls through to a shared interior passage.
  if(control.environment==='connectedRooms'&&(!control.shape||control.shape==='auto')){
    const bays = control.sections ?? Math.min(3,Math.max(2,Math.floor(columns/6)))
    for(let i=1;i<bays;i++) {
      const x=Math.floor(i*columns/bays)
      const door=cap(mid+Math.round(Math.sin(phase+i)*rows*.12),1,rows-neck-1)
      for(let y=1;y<rows-1;y++)cells[y*columns+x]=y>=door&&y<door+neck?blank:concrete
    }
  }
  const openings = exterior || erosion || control.entrances !== undefined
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

  const automatic=!control.obstacles||control.obstacles==='auto'
  const wild=preset.habitat!=='interior'
  const sparse=control.environment==='room'||control.environment==='field'
  const density=Math.max(automatic&&!sparse?1:0,minDensity(control.obstacles,obstacles))
  const obstacleCount = [0, 2, 5, 9][density] * Math.max(1,Math.round(columns*rows/(wild?100:170)))
  const location = control.barriers && control.barriers !== 'auto' ? control.barriers :
    control.environment === 'road' || control.environment === 'clearing' ? 'edges'
      : control.environment === 'columns' ? 'lanes' : 'scattered'
  const solid = preset.obstacle === 'barrier' ? barrier : decor
  const grove=control.environment==='woods'||control.environment==='clearing'
  const wooded=control.environment==='woods'
  const simpleClearing = !density && (control.environment === 'room' || control.environment === 'field') &&
    (!control.terrainDensity || control.terrainDensity === 'auto')
  const surfaceDensity = simpleClearing ? 0 : minDensity(control.terrainDensity, terrain)
  const wet = preset.wet
  const salt = terrain()
  const bankWidth = cap((passage + 1) / columns, .37, .68)
  // Lay the channel down first. Skipping occupied cells while painting water
  // used to leave a tiny dry island under each terrestrial obstacle.
  if (wet && (control.terrainDensity !== 'none' || wet === 'all')) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const u = (x + .5) / columns
        const v = (y + .5) / rows
        const curve = Math.sin(v * 7 + salt * 5) * .1 + .034 * Math.sin(v*18 + salt*9)
        const water = wet === 'all' || wet === 'region' && u > .48 + curve && v > .12 && v < .89
          || wet === 'edge' && u > 1 - bankWidth + curve || wet === 'river' && Math.abs(u - .51 - curve) < .17 + .032 * Math.cos(v * 13 + salt * 4)
          || wet === 'islands' && (passage >= 3 && v < .23 || !([.18, .51, .82].some((center, i) =>
            Math.hypot((u - center) * 1.32, (v - .5 - .13*Math.sin(phase+i*2.7))*.84) < .184 + .018*Math.sin(i+salt*13+v*16))))
        if (water && !cells[index({ x, y })].terrain) cells[index({ x, y })] = surfaces.water
      }
    }
  }
  const bank = (x:number,y:number) => [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>
    x+dx>=0 && x+dx<columns && cells[(y+dy)*columns+x+dx]===surfaces.water)
  const banks = wet && wet!=='all' ? cells.flatMap((cell,i)=>{
    const x=i%columns,y=Math.floor(i/columns)
    return cell===blank&&bank(x,y)&&!allEntrances.has(i)&&Math.abs(y-rows/2)>1?[{x,y}]:[]
  }):[]
  if(wet==='all' && density && columns>=9 && rows>=7){
    // These are floating plates with water underneath, including after
    // rotation. An eddy remains completely traversable by swimmers.
    const x=1+Math.floor((columns-5)*salt)
    const y=salt<.5?1:rows-5
    const current:Tile={terrain:'water',scenery:'eddy'}
    const patch=Array.from({length:16},(_,i)=>(y+Math.floor(i/4))*columns+x+i%4)
    if(patch.every(k=>cells[k]===surfaces.water&&!allEntrances.has(k)))
      for (const k of patch)cells[k]=current
  }
  const ruin = control.environment==='ruins'&&location==='scattered'
  const bay = cap(Math.round(columns*(.5+.15*Math.sin(phase))),2,columns-3)
  if(ruin&&density) {
    // Break the colonnade where its return has collapsed and leave a
    // processional path through the middle bay.
    const flank = Math.cos(phase)>0 ? 1 : -1
    const place = (x:number,y:number,scenery:GmSceneryId,width=1) => {
      if(x<0||x+width>columns||y<0||y>=rows)return
      const start=index({x,y})
      for(let i=start;i<start+width;i++)if(cells[i]!==blank||allEntrances.has(i))return
      cells.fill({...decor,scenery},start,start+width)
    }
    for (const dir of [-1,1]) {
      const x=bay+dir*2
      place(x,1,dir===flank?'statue':'pillar')
      if(x>=3&&x<columns-3)place(x+(dir<0?-3:1),1,dir===flank?'breachWall':'footing',3)
      else place(x+dir,1,'broken')
      place(x+dir*2,2,dir===flank?'rubble':'bush')
      if(rows>7)place(x,rows-2,dir===flank?'snappedPillar':'pillar')
      for(let y=3;y<rows-3;y+=3){
        if(Math.abs(y-rows/2)<passage||obstacles()>.38*density)continue
        if(dir===flank&&y>rows/2)place(x-Number(dir<0),y,'fallenPillar',2)
        else place(x,y,dir===flank?'snappedPillar':'pillar')
      }
    }
  }
  for (let i = 0; !ruin && i < obstacleCount * (wooded ? 2 : 1); i++) {
    let x = location === 'lanes' ? cap(Math.floor((i % 4 + 1) * columns / 5), 1, columns - 2)
      : 1 + Math.floor(obstacles() * (columns - 2))
    let y = location === 'edges' ? (i % 2 ? 1 : rows - 2)
      : location === 'lanes' ? cap(Math.floor((i % 2 ? .72 : .28) * rows), 1, rows - 2)
        : 1 + Math.floor(obstacles() * (rows - 2))
    if (wooded && location==='scattered' && i<Math.ceil(columns/2)) {
      // Group the first stands along alternating shoulders of the trail.
      // Their trunks frame the clearing even at low automatic density.
      const shoulder = i%2 ? -1 : 1
      x = 1+Math.floor((i%3+obstacles())*(columns-2)/3)
      const limit = trail(x) + shoulder*(2+Math.floor(passage/2))
      y = cap(shoulder<0 ? Math.min(y,limit) : Math.max(y,limit),1,rows-2)
    } else if (banks.length && location==='scattered' && i%2===0) {
      const point=banks[Math.floor(obstacles()*banks.length)]
      x=point.x
      y=point.y
    } else if (erosion && location==='scattered') {
      y = i%2 ? 1 : rows-2
      while ((i%2 ? y<mid : y>=mid+neck) && cells[y*columns+x]===concrete) y += i%2 ? 1 : -1
      if (y>=mid && y<mid+neck) continue
    } else if(composeCover&&location==='scattered'&&(control.environment==='room'||control.environment==='connectedRooms')){
      // Stack goods in a corner. Keep the centre and the door landings free.
      x=(Math.cos(phase+i*.21)>0)?columns-2-i%2:1+i%2
      y=(Math.sin(phase+i*.27)>0)?1+Math.floor(i/2)%2:rows-2-Math.floor(i/2)%2
    }
    if(grove){
      for(const [a,b] of [[x,y],[x+1,y],[x,y+(i%2?1:-1)]]){
        const cell=b*columns+a
        if(a<columns&&b<rows&&Math.abs(b-trail(a))>Math.max(1,passage/2)&&cells[cell]===blank&&!allEntrances.has(cell))cells[cell]=decor
      }
      continue
    }
    const length = solid === barrier && obstacles() < .65 && !erosion ? 2 : 1
    for (let step = 0; step < length && y + step < rows - 1; step++) {
      const cell = index({ x, y: y + step })
      if (cells[cell] === blank && !allEntrances.has(cell)) cells[cell] = solid
    }
  }

  const surface = control.terrainType && control.terrainType !== 'auto' ? control.terrainType :
    wet ? 'water' : preset.surface ?? 'difficult'
  if (surface !== 'climb' && (!wet || surface !== 'water')) {
    for (let i = 0; i < [0, 1, 3, 5][surfaceDensity]; i++) {
      const dx = 1 + Math.floor(terrain() * Math.max(1, columns - 3))
      const dy = 1 + Math.floor(terrain() * Math.max(1, rows - 3))
      const length = 1 + Math.floor(terrain() * Math.min(4, columns / 3))
      const height = 1 + Math.floor(terrain() * Math.min(3, rows / 3))
      for (let y = dy; y < Math.min(rows, dy + height); y++) {
        for (let x = dx; x < Math.min(columns, dx + length); x++) {
          const at = index({ x, y })
          if (cells[at] === blank && !allEntrances.has(at)) cells[at] = surfaces[surface]
        }
      }
    }
  }
  const rectanglesAndEntrances = [...rectangles(cells, dimensions).flatMap(rect=>{
    if(!composeCover||rect.mapRole!=='obstacle'||!['room','connectedRooms','field','bank','islands','crossing'].includes(control.environment))return [rect]
    return gmFootprintCells(rect).map(p=>({...rect,...p,width:1,height:1}))
  }), ...openings.map((rect) => ({ ...rect, mapRole: 'opening' as const }))]
  // Keep the simple geometry controls and their mechanical rectangles. Dress
  // individual pieces in world coordinates so upright props never get spun.
  const accents:Partial<Record<GmEnvironment, GmSceneryId[]>>={
    room:['crate','barrel'],hall:['pennant','pillar'],columns:['pillar'],connectedRooms:['crate','chest'],
    irregularRoom:['statue','pillar'],field:['stump','bush'],clearing:['bush','oak'],woods:['pine','oak'],
    rocky:['boulder','rubble'],ruins:['broken','pillar'],road:['boulder','stump'],
    cave:['spires','dripstone'],tunnel:['spires'],naturalChamber:['dripstone','amethyst'],
    connectedCaves:['spires','dripstone'],choke:['spires'],bank:['boulder'],partialFlood:['spires'],crossing:['boulder'],islands:['boulder']
  }
  const palette=accents[control.environment]
  const tokens=rectanglesAndEntrances.map((rect,i)=>{
    const token=gmTerrainToken(rect,i+1)
    if(token.scenery)return token
    if(token.terrain==='water')return {...token,surface:wet==='all'?'sea' as const:'water' as const}
    if(wild&&token.mapRole==='opening')return {...token,surface:cavern?'stone' as const:'dirt' as const}
    if(cavern&&token.terrain==='wall'&&!rect.mapRole)return {...token,scenery:'basalt' as const}
    if(wet&&token.terrain==='wall'&&token.mapRole==='obstacle'&&rect.width===1&&rect.height===1&&bank(rect.x,rect.y))
      return {...token,scenery:'reeds' as const}
    if(grove&&token.terrain==='wall')return {...token,scenery:obstacles()<.55?'oak' as const:'pine' as const}
    if(cavern&&token.terrain==='wall'&&(rect.width>1||rect.height>1))return {...token,scenery:'talus' as const}
    if(wild&&token.terrain==='wall'&&(token.mapRole!=='obstacle'||rect.width>1||rect.height>1))
      return {...token,scenery:control.environment==='ruins'?'broken' as const:'boulder' as const}
    if(token.mapRole==='opening'&&preset.habitat==='interior')return {...token,door:'open' as const,doorway:'arch' as const}
    if(!palette||!token.mapRole||token.terrain!=='wall'||rect.width!==1||rect.height!==1)return token
    const scenery=palette[Math.floor(obstacles()*palette.length)]
    return {...token,scenery}
  })
  if((control.environment==='road'||wooded||ruin)&&rows>=5){
    const onPath=(x:number,y:number)=>{
      if(cells[y*columns+x]!==blank||allEntrances.has(y*columns+x))return false
      if(ruin)return Math.abs(x-bay)<2+.67*Math.cos(phase+y*1.6)
      return Math.abs(y-trail(x))<=(wooded?Number(x%5!==2):1)
    }
    for(let k=0;k<rows;k++)for(let x=0;x<columns;){
      const start=x
      while(x<columns&&onPath(x,k))x++
      if(x>start)tokens.push({id:tokens.length+1,x:start,y:k,width:x-start,height:1,symbol:'box',name:'',kind:'object',color:'ink',surface:ruin?'stone':'dirt'})
      else x++
    }
  }
  if (!composeCover) return { tokens, tiles: cells }
  // Dense groves can close a pocket. Thin only optional clusters without
  // cutting a route through a structural wall or changing the water mask.
  const walkable=cells.map(t=>t.terrain==='water'?blank:t)
  connectFloor({tokens,tiles:walkable,columns,rows},[],t=>t.mapRole==='obstacle'||t.mapRole==='barrier')
  walkable.forEach((tile,i)=>{if(cells[i].terrain==='wall'&&!tile.terrain)cells[i]=blank})
  return {tokens,tiles:cells}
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
