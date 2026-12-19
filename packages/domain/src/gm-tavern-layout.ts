import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells, gmFootprintsOverlap } from './gm-grid'
import { sceneryDraft } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import type { GmToken } from './gm-table'
import type { GmLayoutControls } from './gm-encounter-layout'

import { connectFloor } from './gm-environment-builder'

export const tavernVersion = 3

// Reserve a clear route from the door before placing any furniture. Local x
// measures distance from the serving wall, so the whole bar can change ends.
export function furnishTavern(columns: number, rows: number, seed: number, decor: number,
  arrival: GmLayoutControls['arrival'], passage: number, furnishing?:GmLayoutControls['furnishing'], occasion?:GmLayoutControls['occasion']) {
  const random = gmSeededRandom(seed ^ 2)
  const detail = gmSeededRandom(decor)
  const tokens: GmToken[] = []
  const crowd=furnishing==='sparse'?.22:furnishing==='dense'?1:furnishing==='normal'?.7:.4+detail()*.6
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
    mapRole: 'opening', door: 'open', doorway:'timber', ...door })

  // Opposite the serving wall, step the footprint back or enclose a private dining room.
  const extent=Math.max(4,Math.floor(columns*.32))
  const depth=rows>=14?2+Math.floor(random()*(rows*.22)):1
  const corner=right?1:columns-extent-1
  const back={x:corner,y:1,width:extent,height:depth}
  const setback=rows>=13 && random()<.45 && !gmFootprintsOverlap({...back,height:depth+1},route)?depth:0
  if(setback)wall(corner,1,extent,setback)
  const privateRoom=!setback&&columns>=19&&rows>=14&&random()<.58&&side!=='north'&&(horizontal||start>=7)
  const split=right?1+extent:columns-2-extent
  if(privateRoom){
    wall(split,1,1,2)
    wall(split,5,1,2)
    wall(corner,6,extent,1)
    tokens.push({id:tokens.length+1,kind:'object',name:'',symbol:'door',color:'ink',doorway:'timber',mapRole:'opening',door:'open',x:split,y:3,width:1,height:2})
  }

  function prop(id: GmSceneryId, x: number, y: number, vertical = false) {
    const draft = sceneryDraft(id)
    const [width,height] = vertical ? [draft.height,draft.width] : [draft.width,draft.height]
    const solid = id !== 'chair' && id !== 'bench'
    return { ...draft, x: right ? columns-x-width : x, y, width, height, mirrored: right,
      ...(solid && { terrain: 'wall', mapRole: 'obstacle' } as const) }
  }
  // An arrangement travels as a unit. Never leave orphan chairs beside a
  // rejected table or a detached return in the middle of a passage.
  let service: ReturnType<typeof prop> | undefined
  function group(...items: ReturnType<typeof prop>[]) {
    if (items.some(item => (service && gmFootprintsOverlap(service,item)) || gmFootprintsOverlap(item,route) || tokens.some(other => gmFootprintsOverlap(item,other)))) return false
    for (const item of items) tokens.push({ ...item, id: tokens.length + 1 })
    return true
  }
  const barY = rows > 12 && detail() < .55 ? 4 : 3
  const preferred = columns>=17 && !privateRoom && side!=='north' && random()<.45?Math.floor(columns/2)-3:detail() < .5 ? 2 : 1
  // Keep the service lane open behind the whole continuous counter.
  for (const x of [preferred, 1, 2]) {
    if (!group(prop('counter',x,barY), prop('counter',x+2,barY))) continue
    const extend = columns >= 18 && detail() < .5 && group(prop('counter',x+4,barY))
    const span = extend ? 6 : 4
    service = { ...prop('counter',x,barY-1), x:right?columns-x-span:x, width:span }
    if (detail()<.7) group(prop('counter',x,barY+1,true))
    for (let i=1;i<span;i+=2) if(detail()<crowd) group(prop('chair',x+i,barY+1))
    break
  }
  if (!tokens.some(token => token.scenery === 'counter')) group(prop('counter',1,3))
  group(prop('cabinet',1,1))
  group(prop('barrel',2,1))
  if (detail() < .6) group(prop('barrel',3,1))
  // A projecting book nook on the wall opposite the bar changes the rear
  // silhouette. Its entire depth belongs to ordinary wall geometry.
  const inset = setback
  if(!group(prop('bookshelf',columns-3,1+inset)))group(prop('bookshelf',columns-5,1+inset))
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
  const stageRow=privateRoom ? 8 : first
  const recital=occasion==='performance' && [stageRow,stageRow+1,stageRow-1].some(row=>
    [far,far-1,far-2].some(column=>group(prop('harp',column,row))))
  if (!recital && !dining(nook,first,detail() < .5)) dining(far,3+inset,false)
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
  // Scale complete settings with floor area. Keep an unbroken service run.
  const maximum=Math.floor(columns*rows*crowd/36)+2
  for(let y=rows-4;y>=5 && tokens.length<135;y-=3){
    for(let x=2;x<columns-3;x+=5){
      if(recital && x>=far-4 && y<=stageRow+3) continue
      if(tokens.filter(t=>t.scenery==='table').length>=maximum)break
      if(detail()<crowd && !dining(x,y,false))dining(x+1,y-1,true)
    }
  }
  if(privateRoom)group(prop('bed',columns-5,1))
  if(crowd>.55)group(prop('coatStand',columns-2,2+inset))
  const tiles = Array.from({ length: columns * rows }, (): Pick<GmToken,'terrain'|'mapRole'> => ({}))
  for (const token of tokens) for (const {x,y} of gmFootprintCells(token)) {
    tiles[y * columns + x] = { terrain: token.terrain, mapRole: token.mapRole }
  }
  connectFloor({tokens,tiles,columns,rows},['table','counter','bookshelf','fireplace','barrel'])
  // A connectivity repair can remove a table. Remove only its detached seats.
  for (let i=tokens.length-1;i>=0;i--) {
    const t=tokens[i]
    if (t.scenery==='chair' && !tokens.some(other =>
      (other.scenery==='table'||other.scenery==='counter') &&
      (gmFootprintsOverlap({...t,x:t.x-1,width:3},other)||gmFootprintsOverlap({...t,y:t.y-1,height:3},other)))) {
      tokens.splice(i,1)
      tiles[t.y*columns+t.x]={}
    }
  }
  return { tokens, tiles }
}
