import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells, gmFootprintsOverlap } from './gm-grid'
import { sceneryDraft } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import type { GmToken } from './gm-table'
import type { GmLayoutControls } from './gm-encounter-layout'

export const tavernVersion = 1

// Reserve a clear route from the door before placing any furniture. Local x
// measures distance from the serving wall, so the whole bar can change ends.
export function furnishTavern(columns: number, rows: number, seed: number, decor: number,
  arrival: GmLayoutControls['arrival'], passage: number) {
  const random = gmSeededRandom(seed ^ tavernVersion)
  const detail = gmSeededRandom(decor)
  const tokens: GmToken[] = []
  const right = random() < .5
  const side = !arrival || arrival === 'auto' ? (['south','west','south','east'] as const)[Math.floor(random()*4)] : arrival
  const span = Math.min(Math.max(2, passage), Math.min(columns, rows) - 6)
  const horizontal = side === 'north' || side === 'south'
  const start = Math.max(horizontal ? 3 : 4, Math.floor(((horizontal ? columns : rows) - span) / 2) + Math.floor(random()*3) - 1)
  const door = { x: horizontal ? start : side === 'east' ? columns - 1 : 0,
    y: horizontal ? side === 'south' ? rows - 1 : 0 : start, width: horizontal ? span : 1, height: horizontal ? 1 : span }
  const route = horizontal ? { ...door, y: side === 'north' ? 0 : rows - 4, height: 4 }
    : { ...door, x: side === 'west' ? 0 : columns - 4, width: 4 }
  const wall = (x: number, y: number, width: number, height: number) => {
    if (width && height) tokens.push({ id: tokens.length + 1, kind: 'object', name: '', symbol: 'wall',
      terrain: 'wall', color: 'steel', x, y, width, height })
  }
  for (const y of [0, rows - 1]) {
    if (horizontal && y === door.y) {
      wall(0,y,start,1)
      wall(start+span,y,columns-start-span,1)
    } else wall(0,y,columns,1)
  }
  for (const x of [0, columns - 1]) {
    if (!horizontal && x === door.x) {
      wall(x,1,1,start-1)
      wall(x,start+span,1,rows-start-span-1)
    } else wall(x,1,1,rows-2)
  }
  tokens.push({ id: tokens.length + 1, kind: 'object', symbol: 'door', name: '', color: 'ink',
    mapRole: 'opening', door: 'open', ...door })

  function prop(id: GmSceneryId, x: number, y: number, vertical = false) {
    const draft = sceneryDraft(id)
    const [width,height] = vertical ? [draft.height,draft.width] : [draft.width,draft.height]
    const solid = id !== 'chair' && id !== 'bench'
    return { ...draft, x: right ? columns-x-width : x, y, width, height, mirrored: right,
      ...(solid && { terrain: 'wall', mapRole: 'obstacle' } as const) }
  }
  // An arrangement travels as a unit. Never leave orphan chairs beside a
  // rejected table or a detached return in the middle of a passage.
  function group(...items: ReturnType<typeof prop>[]) {
    if (items.some(item => gmFootprintsOverlap(item,route) || tokens.some(other => gmFootprintsOverlap(item,other)))) return false
    for (const item of items) tokens.push({ ...item, id: tokens.length + 1 })
    return true
  }
  const barY = rows > 12 && detail() < .55 ? 4 : 3
  const barX = detail() < .5 ? 2 : 1
  const runs = columns >= 18 && detail() < .5 ? 3 : 2
  // A return at the outer end leaves service access on the aisle side.
  for (let i=0; i<runs; i++) {
    if (!group(prop('counter',barX+i*2,barY))) break
    if (i === 0 && detail() < .8) group(prop('counter',barX,barY+1,true))
  }
  if (!tokens.some(token => token.scenery === 'counter')) {
    group(prop('counter',2,3))
    group(prop('counter',4,3))
  }
  group(prop('cabinet',1,1))
  group(prop('barrel',2,1))
  if (detail() < .6) group(prop('barrel',3,1))
  // A projecting book nook on the wall opposite the bar changes the rear
  // silhouette. Its entire depth belongs to ordinary wall geometry.
  const inset = side !== 'north' && rows >= 12 && random() < .6 ? 1 : 0
  if (inset) wall(right ? 1 : columns-5,1,4,1)
  group(prop('bookshelf',columns-3,1+inset))
  const hearth = Math.floor(columns/2) - 1 + Math.floor(detail()*3) - 1
  for (const x of [hearth,columns-5,4,columns-3,2]) {
    if (group(prop('fireplace',x,1))) break
  }
  function dining(x: number, y: number, vertical: boolean) {
    return vertical
      ? group(prop('table',x,y,true),prop('chair',x,y-1),prop('chair',x,y+2))
      : group(prop('table',x,y),prop('chair',x-1,y),prop('chair',x+2,y))
  }
  const far = columns-4
  const first = 3 + inset + Math.floor(detail()*2)
  const nook = columns > 15 && detail() < .5 ? far-1 : far
  if (!dining(nook,first,detail() < .5)) dining(far,3+inset,false)
  const near = rows-3
  const forward = rows >= 12 && detail() < .65 ? near-2 : near-1
  if (!dining(3,forward,detail() < .55)) dining(2,near,false)
  if (rows >= 12 || detail() < .6) {
    if (dining(far,near,false)) group(prop('bench',far,near+1))
  }
  if (columns >= 19 && rows >= 14) dining(columns-8,near-1,true)
  // Low dividing wall shields the fireside booth. Keep the centre clear.
  const length = 2 + Math.floor(detail()*2)
  const screen = { x: right ? 1 : columns-length-1, y: 6, width: length, height: 1 }
  const fits = (rect: typeof screen) =>
    !gmFootprintsOverlap(rect,route) && !tokens.some(t=>gmFootprintsOverlap(t,rect))
  if (fits(screen)) wall(screen.x, screen.y, length, 1)
  // Shelter the stockroom with a short return from the front wall. The
  // open end still has to pass the generator's shared connectivity check.
  const divider = { x: right ? columns-6 : 5, y: near, width: 1, height: 2 }
  if (rows >= 12 && fits(divider) && (!horizontal || Math.abs(door.x - divider.x) > span)) wall(divider.x,divider.y,1,2)
  const store = detail() < .5 ? 1 : columns-2
  group(prop('crate',store,rows-2))
  group(prop('barrel',store,near))
  if (detail() < .75) group(prop('barrel',store === 1 ? 2 : store-1,rows-2))
  const tiles = Array.from({ length: columns * rows }, (): Pick<GmToken,'terrain'|'mapRole'> => ({}))
  for (const token of tokens) for (const {x,y} of gmFootprintCells(token)) {
    tiles[y * columns + x] = { terrain: token.terrain, mapRole: token.mapRole }
  }
  return { tokens, tiles }
}
