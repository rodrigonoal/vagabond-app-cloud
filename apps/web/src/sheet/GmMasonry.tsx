import { memo, type CSSProperties } from 'react'
import { GmEmission } from './GmEmission'
import type { Emission } from './gm-emission'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSurface } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'
import { gmMapCells as cells } from './gm-map-geometry'
import { GmLandscape, landscape } from './GmLandscape'
import { sceneDepth } from './gm-environment'

// Join across marker boundaries. A continuous occupied run shows its top
// plane until the last cell, which exposes the painted vertical face.
type MasonryToken = Pick<GmToken, 'id' | 'scenery' | 'surface' | 'spellIce' | 'terrain' | 'symbol' | 'mapRole'
  | 'doorway' | 'x' | 'y' | 'width' | 'height' | 'footprint'> & { kind: string }

export function masonryLayout(tokens: MasonryToken[], moving?: Map<number, GmPoint>, stoneHall = false, joinKarst = true) {
  const rails = new Map<string, 'fence' | 'palisade'>()
  const contacts: (GmPoint & { scenery: NonNullable<MasonryToken['scenery']>; width: number; height: number })[] = []
  const props=new Map<NonNullable<MasonryToken['scenery']>,GmPoint>()
  let cutaway=false
  const materials = new Map<string,GmSurface>()
  const karst = new Set<string>()
  const decks = new Map<string, number>()
  const openings = new Set<string>()
  const owners = new Map<string,number>()
  const occupied = new Set<string>()
  const pieces = new Map<number, { doorway?:GmToken['doorway']; type: 'wall' | 'arch' | 'door'; points: GmPoint[] }>()
  for (const token of tokens) {
    const position = moving?.get(token.id) ?? token
    const key = position.x + ',' + position.y
    if(token.scenery==='ledge'&&(token.height??1)>1)cutaway=true
    if (token.scenery) {
      props.set(token.scenery,position)
      contacts.push({ scenery:token.scenery,x:position.x,y:position.y,width:token.width??1,height:token.height??1 })
    }
    const material = token.surface ?? (token.scenery && gmScenery[token.scenery].bed)
    if (material) for (const {x,y} of gmFootprintCells({...token,...position})) {
      materials.set(x+','+y,material)
      if(joinKarst&&token.scenery==='basalt'&&token.terrain==='wall')karst.add(x+','+y)
    }
    if (token.scenery === 'fence' || token.scenery === 'palisade') rails.set(key, token.scenery)
    if (token.scenery === 'bridge' || token.scenery === 'footbridge' || token.scenery === 'deck') {
      for (const cell of gmFootprintCells({ ...token, ...position })) decks.set(cell.x + ',' + cell.y, token.id)
    }
    if (token.kind !== 'object' || token.scenery || token.surface || token.spellIce) continue
    const solid = token.terrain === 'wall' || !token.terrain && token.symbol === 'wall'
    const gate = token.symbol === 'door' || token.mapRole === 'opening'
    if (!gate && (!solid || token.mapRole === 'obstacle')) continue
    const points = gmFootprintCells({ ...token, x: 0, y: 0 })
    pieces.set(token.id, { doorway:token.doorway, type: gate ? solid ? 'door' : 'arch' : 'wall', points })
    for (const {x,y} of points) {
      const cell=(position.x+x)+','+(position.y+y)
      if(!gate)owners.set(cell,token.id)
      ;(gate ? openings : occupied).add(cell)
    }
  }
  const masonry = stoneHall||props.has('cellBars')||props.has('pennant')||props.has('statue')||props.has('riverOne')||props.has('starOwl')||props.has('fiveLintel')
  return { contacts, pieces, owners, occupied, openings, rails, decks, materials, props, cutaway:cutaway||karst.size>0, karst, masonry, stoneHall }
}

// Join a pair of materials along their exposed runs, including after a drag.
// The strips are paint only. They never add a movement or sight blocker.
const seams = [
  { land:'wood', water:'sea', side:'oak-side', back:'gunwale' },
  { land:'planks', water:'sea', side:'oak-side', back:'wharf' },
] as const
export function materialBorders(layout:ReturnType<typeof masonryLayout>,board:{columns:number;rows:number;surface?:GmSurface}){
  const seam = seams.find(s=>s.land===board.surface)
  if (!seam || !layout.materials.size) return []
  const wet = (x:number,y:number) => layout.materials.get(x+','+y)===seam.water
  const images = []
  for (let x=1;x<board.columns;x++) for(let y=0;y<board.rows;) {
    const left = wet(x-1,y)
    if (left===wet(x,y)) {y++;continue}
    const start = y
    while(y<board.rows && left===wet(x-1,y) && left!==wet(x,y)) y++
    images.push({art:seam.side,x:x-.1,y:start-.04,w:.20,h:y-start+.1})
  }
  for(let y=1;y<board.rows;y++) for(let x=0;x<board.columns;) {
    if(!wet(x,y-1)||wet(x,y)) {x++;continue}
    const start=x
    while(x<board.columns && wet(x,y-1) && !wet(x,y) && x-start<2) x++
    images.push({art:seam.back,x:start-.04,y:y-.82,w:x-start+.08,h:.96})
  }
  return images
}
export const GmMaterialEdges = memo(function GmMaterialEdges({layout,board,pitch=1}:{
  layout:ReturnType<typeof masonryLayout>
  board:{columns:number;rows:number;surface?:GmSurface;extended?:boolean}
  pitch?:number
}) {
  const plan=landscape(layout,board)
  if(plan?.rail)return <GmLandscape plan={plan} board={board} layout={layout}/>
  const ground=plan&&<GmLandscape plan={plan} board={board} layout={layout} pitch={pitch}/>
  const edges=materialBorders(layout,board)
  if(!edges.length)return ground??null
  const images=edges.map(({art,x,y,w,h},i)=><img key={i} alt="" draggable={false} src={'/environment/'+art+'.png'}
    style={{left:cells(x),top:cells(y*pitch),width:cells(w),height:cells(h*pitch)}}/>)
  return <>{ground}<div className="gm-material-edges" aria-hidden="true">{images}</div></>
}, (before,after) => {
  const {layout:a,board:b}=before
  const {layout:c,board:d}=after
  if(before.pitch!==after.pitch || b.columns!==d.columns || b.rows!==d.rows ||
    b.surface!==d.surface || b.extended!==d.extended || a.cutaway!==c.cutaway ||
    a.materials.size!==c.materials.size || a.props.size!==c.props.size || a.karst.size!==c.karst.size)return false
  if(a.contacts.length!==c.contacts.length || a.contacts.some((v,i)=>{
    const u=c.contacts[i]
    return v.scenery!==u.scenery||v.x!==u.x||v.y!==u.y||v.width!==u.width||v.height!==u.height
  }))return false
  for(const set of ['occupied','openings'] as const)if(a[set].size!==c[set].size||[...a[set]].some(k=>!c[set].has(k)))return false
  // The paint order follows insertion order, including overlapping materials.
  const next=c.materials.entries()
  for(const [key,value] of a.materials) {
    const entry=next.next().value
    if(!entry || key!==entry[0] || value!==entry[1])return false
  }
  for(const key of a.karst)if(!c.karst.has(key))return false
  for(const [key,p] of a.props){
    const other=c.props.get(key)
    if(!other || other.x!==p.x || other.y!==p.y)return false
  }
  return true
})

// The painter and the light film share exactly the same panel positions,
// including inset walls, joined markers and the bay occupied by the sign.
export function wallSection(layout:ReturnType<typeof masonryLayout>,col:number,row:number) {
  const {occupied,openings}=layout
    const wall = (dx: number, dy: number) => occupied.has(`${col+dx},${row+dy}`)
    const joins = (dx: number, dy: number) => wall(dx,dy) || openings.has(`${col+dx},${row+dy}`)
    const across = joins(-1,0) || joins(1,0)
    const along = joins(0,-1) || joins(0,1)
    const inset = row === 1 && wall(0,-1) && (wall(-1,0) || wall(1,0))
    const rear = across && (row === 0 || inset || row === 1 && !joins(0,-1))
    const exposed = (dx: number) => wall(dx,0) &&
      !(row === 0 && wall(dx,1) && (wall(dx-1,1) || wall(dx+1,1)))
    const deep = (dx:number) => row>1 && wall(dx,1) && (wall(dx-1,1)||wall(dx+1,1)) &&
      (wall(dx-1,0)||wall(dx+1,0))
    return {wall,joins,across,along,inset,rear,exposed,deep}
}
export function wallBays(layout:ReturnType<typeof masonryLayout>,col:number,row:number,bar?:GmPoint,first=true) {
    const {exposed,deep,rear}=wallSection(layout,col,row)
    let length=1
    if(first)while(exposed(length)&&!deep(length))length++
    const count = Math.max(1,Math.round(length / (layout.masonry?2:3)))
    const sign = rear && bar && bar.x >= col && bar.x < col + length
      ? Math.min(count-1,Math.floor((bar.x-col+.5) * count/length)) : -1
    const span = length / count
    const image=(i:number)=>layout.masonry ? rear ? i%3 ? 'rampart':'lancet' : 'cap' : rear ? i%2 && i!==sign ? 'oak-window' : 'oak-bay' : 'oak-sill'
    return {count,sign,span,image}
}
export function wallWindows(layout:ReturnType<typeof masonryLayout>,tokens:MasonryToken[],bar?:GmPoint){
  const sections=new Map<string,number>()
  for(const token of tokens){
    const piece=layout.pieces.get(token.id)
    if(piece?.type!=='wall'||token.y>1)continue
    for(const {x,y} of piece.points)if(y+token.y<=1)sections.set((x+token.x)+','+(y+token.y),token.id)
  }
  const windows:{id:number;x:number;y:number;fixture?:'sconce'|'lantern'}[]=[]
  for(const key of sections.keys()){
    const [col,row]=key.split(',').map(Number)
    const {rear,exposed}=wallSection(layout,col,row)
    if(!rear||!exposed(0))continue
    const {joins,along}=wallSection(layout,col,row)
    const post=(dy:number)=>joins(0,dy)&&!joins(-1,dy)&&!joins(1,dy)
    if((bar||layout.stoneHall)&&along&&(!joins(-1,0)||!joins(1,0)||post(-1)||post(1)))
      windows.push({id:sections.get(key)!,x:col+.45,y:row+.78,fixture:'sconce'})
    if(exposed(-1))continue
    const {count,span,image}=wallBays(layout,col,row,bar)
    for(let i=0;i<count;i++){
      if(image(i)!=='oak-window'&&image(i)!=='lancet')continue
      const x=col+(i+.5)*span
      const id=sections.get(Math.floor(x)+','+row)
      if(id!==undefined)windows.push({id,x,y:row+.78})
    }
  }
  return windows
}


export function GmMasonry({ panels, emission, layout, id, point, pitch = 1, focus = [], bar }: {
  panels?: ReadonlyMap<string, string>
  emission?:ReadonlyMap<number,Emission>
  layout: ReturnType<typeof masonryLayout>; id: number; point: GmPoint; pitch?: number; focus?: (GmPoint & { selected?:boolean })[]; bar?: GmPoint
}) {
  const panel = (x: number, y: number) => ({
    '--gm-shade': panels?.get(Math.floor(x) + ',' + Math.floor(y)),
  } as CSSProperties)
  const piece = layout.pieces.get(id)
  if (!piece) return null
  const { occupied } = layout
  if (pitch < 1) return <>{piece.points.map(({ x, y }) => {
    const col = point.x + x, row = point.y + y
    const {wall,joins,across,along,inset,rear,exposed,deep}=wallSection(layout,col,row)
    // A post terminates a run or braces a narrow return. Interior
    // cells of a thick wing are continuous sills, not junctions.
    const returnAt = (dy:number) => joins(0,dy) && !joins(-1,dy) && !joins(1,dy)
    const corner = across && along && (!joins(-1,0) || !joins(1,0) || returnAt(-1) || returnAt(1))
    const side = piece.type!=='wall' && piece.points.length>1 ? piece.points.some(p=>p.y>0) : along && !across
    const style = { left: cells(x), top: cells(y*pitch), zIndex: sceneDepth(row, 1, 'object') }
    const obscures = (width: number, rows: number, offset = 0) => {
      const covered = focus.filter(p => p.x + 1 > col + offset && p.x < col + offset + width && p.y < row && row-p.y <= rows)
      return covered.length ? covered.some(p => p.selected) ? 'selected' : true : undefined
    }
    if (piece.type !== 'wall') {
      if (x || y) return null
      const length = piece.points.length
      const open = piece.type === 'arch'
      const facing=side ? col===0?'west':'east' : rear?'north':'south'
      const asset = open && piece.doorway ? side?'sideLeaf':piece.doorway==='gate'?'ironGate':rear?'archNorth':'cutSouth'
        : side || open && !rear ? 'door-side' : open ? 'arch' : 'oak-door'
      return <span key="gate" aria-hidden="true" className="gm-doorway" data-facing={facing} data-side={side || undefined}
        data-open={open || undefined} data-obscures={obscures(side ? 1 : length,3) || (open && focus.some(p =>
          p.x >= col && p.x < col + (side ? 1 : length) && p.y >= row && p.y < row + (side ? length : 1))) || undefined}
        style={{ ...style, zIndex: style.zIndex + (side ? 2*length : 0), width: cells(side ? 1 : length), height: cells(pitch * (side ? length : 1)) }}>
        <img alt="" src={`/environment/${asset}.png`} />
        {open && !piece.doorway && !rear && <>
          <img alt="" className="gm-jamb" src="/environment/oak-post.png" />
          <img alt="" className="gm-jamb" src="/environment/oak-post.png" />
        </>}
      </span>
    }
    // A continuous run owns one series of bays, even across token boundaries.
    // The marker buttons underneath still follow individual tactical footprints.
    const vertical = (dy: number) => wall(0,dy) && !joins(-1,dy) && !joins(1,dy)
    const startRail = side && !vertical(-1)
    let rail = 1
    if (startRail) while (vertical(rail)) rail++
    const sections = Math.max(1, Math.round(rail / 5))
    // Keep only exposed panels where a deeper wing projects into the room.
    if (!exposed(0)) return null
    // Fill the top of solid wings with their continuous material.
    // Only the last exposed course needs a sill or end posts.
    if (deep(0)) return <span key={x+','+y} className="gm-wall-core" aria-hidden="true"
      style={{...style,...panel(col,row),backgroundImage:'url("/environment/'+(layout.masonry?'cap':'wood')+'.png")',
        ...(layout.masonry&&{backgroundColor:'#cad1dd',backgroundSize:cells(1)+' '+cells(pitch)}),
        backgroundPosition:cells(-col)+' '+cells(-row*pitch)}}/>
    const first = !side && (!exposed(-1)||deep(-1))
    if (!first && !startRail && !corner) return null
    const {count,sign,span,image}=wallBays(layout,col,row,bar,first)
    return <span key={x+','+y} aria-hidden="true" className="gm-timber"
      data-section={side ? 'side' : rear ? 'rear' : 'low'}
      data-corner={corner || undefined} data-inset={inset || undefined} data-east={inset && !joins(1,0) || undefined}
      data-junction={corner && joins(0,-1) && joins(0,1) || undefined}
      style={{ ...style, ...panel(col,row), zIndex: style.zIndex + (inset && !first ? 1 : 0) }}>
      {side && Array.from({length:sections}, (_,i) =>
        <img key={i} alt="" data-obscures={obscures(1,1)} src={layout.masonry?'/environment/cap.png':'/environment/oak-side.png'}
          style={{ ...panel(col, row+(i+.5)*rail/sections), top: cells((i*rail/sections - .04)*pitch), height: cells((rail/sections + .2)*pitch) }} />)}
      {first && Array.from({length:count}, (_,i) => {
        const owner=layout.owners.get(Math.floor(col+(i+.5)*span)+','+row)??id
        const paneStyle={ ...panel(col+(i+.5)*span, row), left: cells(i*span), width: `calc(${cells(span)} + 1px)` }
        const faded=obscures(span,rear ? 3 : 1,i*span)
        return [
          <img key={i} alt="" data-obscures={faded} src={`/environment/${image(i)}.png`} style={paneStyle} />,
          (image(i)==='lancet'||image(i)==='oak-window')&&
            <GmEmission key={'mask'+i} name={image(i)} style={paneStyle} obscures={!!faded} emission={emission?.get(owner)}/>
        ]
      })}
      {first && sign >= 0 &&
        <img className="gm-ale-sign" style={{ left: cells((sign+.5)*span) }}
          alt="" src="/environment/ale-sign.png" />}
      {corner && !layout.masonry && <img alt="" className="gm-end-post" data-obscures={obscures(1,rear ? 3 : 2)} src="/environment/oak-post.png" />}
      {(bar || layout.stoneHall) && rear && corner && <><img className="gm-sconce" alt="" src="/environment/sconce.png" /><GmEmission name="sconce" emission={emission?.get(id)}/></>}
    </span>
  })}</>
  return <>{piece.points.map(({ x, y }) => {
    const col = point.x + x, row = point.y + y
    const connected = (dx: number, dy: number) => occupied.has(`${col+dx},${row+dy}`)
    // A wide entrance has no internal posts. A side passage exposes the
    // stone sill at its northern edge, leaving its whole lane unobstructed.
    if (piece.type === 'arch' && piece.points.length > 1 && y > 0) return null
    const side = piece.type === 'arch' && (connected(0,-1) || piece.points.some(p => p.y > 0))
    const tile = piece.type === 'wall' && connected(0, 1) ? 'cap' : piece.type
    const joins = piece.type === 'wall' ? [
      connected(-1, 0) && 'west', connected(1, 0) && 'east',
      connected(0, -1) && 'north', connected(0, 1) && 'south',
    ].filter(Boolean).join(' ') : undefined
    return <span key={x + ',' + y} aria-hidden="true" className="gm-masonry" data-piece={tile} data-side={side || undefined}
      data-wide={tile === 'arch' && piece.points.some(p => p.x > 0) || undefined} data-joins={joins}
      style={{ ...panel(col,row), left: cells(x), top: cells(y * pitch), zIndex: sceneDepth(row, 1, 'object') }}>
      <img alt="" draggable={false} src={`/environment/${tile}.png`} />
    </span>
  })}</>
}
