import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { gmMapCells as cells } from './gm-map-geometry'
import type { masonryLayout } from './GmMasonry'

import type { GmToken } from '@vagabond/domain/gm-table'
import { gmFootprintHasCell } from '@vagabond/domain/gm-grid'

// Derive orientation from the actual neighbours after edits and drags.
// Width and ground contact are independent of the mechanical rectangle.
type Furniture = Pick<GmToken,'scenery'|'x'|'y'|'height'|'width'|'mirrored'|'footprint'>
export function furnishing(token: Furniture, furniture: Furniture[]) {
  const { x, y, scenery, width = 1, height = 1 } = token
  const near = (dx: number, dy: number, id: GmSceneryId) =>
    furniture.some(other => other.scenery === id && gmFootprintHasCell(other,{ x:x+dx,y:y+dy }))
  const plate = (name: string, width: number, ratio: number, mirrored = !!token.mirrored, offset = 0, clutter = false) =>
    ({ name, width, height: width*ratio, mirrored, offset, clutter })
  // Adjacent outcrops and stands share a palette but vary in crown
  // height. Keep the trunk and the surveyed footprint fixed.
  if (scenery && ['pine','snow-pine','oak','ridge','butte','mangrove'].includes(scenery)) {
    const art=gmScenery[scenery]
    const scale=.86+.035*((x*7+y*11+x*y)%5)
    return plate(scenery,art.width*scale,art.height/art.width,!!token.mirrored)
  }
  if (scenery==='ledge'&&height>1)return plate(width===3?'crag':'ledge',width+.55,.46)
  if ((scenery==='glacier'||scenery==='grotto'||scenery==='serac')&&width>=2)
    return plate(scenery,width+.40,gmScenery[scenery].height/gmScenery[scenery].width)
  if (scenery === 'chair') {
    const ring=furniture.find(t=>t.scenery==='circusRing'&&y>=t.y&&y<=t.y+(t.height??1))
    if(ring)return plate('seat-side',.62,40/31,x>ring.x)
    if (near(1,0,'table')) return plate('seat-side',.51,40/31,false,.35)
    if (near(-1,0,'table')) return plate('seat-side',.51,40/31,true,-.35)
    if (near(0,-1,'counter') || near(0,-1,'table') || near(0,-1,'ledger') || near(0,-1,'toolBench')) return plate('seat-back',.45,40/28)
  }
  if (scenery === 'table') return height > width ? plate('feast-end',.94,74/53) :
    (x*3+y*5+x*y)%7<4 ? plate('feast',1.79,39/76,(x+y)%2===0) : plate('table',1.57,43/60)
  if (scenery === 'counter') {
    if (height > width) return plate('bar-end',.96,76/46)
    const joined = near(-1,0,'counter') || near(width,0,'counter')
    return plate('counter',joined ? 2.045 : 1.94,48/88,!!token.mirrored,0,joined && !near(-1,0,'counter'))
  }
  if (scenery === 'barrel') return plate('barrel',.63,58/53)
}

type Props = {
  woodland: boolean
  pitch: number
  focus: { x:number; y:number }[]
  lift: number
  variant?: ReturnType<typeof furnishing>
  id: GmSceneryId; mirrored?: boolean; faded?: boolean
  point: { id: number; x: number; y: number; width?: number; height?: number }
  layout: ReturnType<typeof masonryLayout>
}

export function GmSceneryArt({ id, mirrored, faded, point, layout, variant, focus, lift, woodland, pitch }: Props) {
  const { x, y, width = 1, height = 1 } = point
  const key = (dx: number, dy: number) => (x + dx) + ',' + (y + dy)
  // Natural cut edges occupy a whole run, with only the exposed face upright.
  if((id==='boulder'||id==='broken')&&(width>1||height>1)){
    // Stagger the existing plates over the rock bed. A vertical return
    // needs exposed stone up its length, not only at the south end.
    const courses = id === 'broken' ? 1 : Math.ceil(height / (width === 1 ? 1.25 : 2))
    const count = Math.ceil(width / 2)
    return <span aria-hidden="true" className="gm-rock-bed" data-shallow={height<=2||undefined}>
      {Array.from({ length: courses * count }, (_,i) => {
        const col = i % count, row = Math.floor(i / count)
        const phase = (x*23 + 31*y + width*13 + row*5 + col*7 + i*i*3) % 17
        const rear = row===0&&y===0
        const plate = id === 'broken' ? id : woodland ? (phase%3?'boulder':'bush') : rear && phase < 8 ? 'ridge' :
          width===1 ? (phase%3?'stalagmite':'boulder') :
          phase%7<3?'boulder':phase%7===4?'stalagmite':'crag'
        // Abut consecutive spans at the same uneven seam. Low rock on
        // the near bank exposes the playable floor behind it.
        const seam=(k:number)=> k===0||k===count?k:k+.10*Math.sin(x*5+y+row+k*9)
        const center = (seam(col)+seam(col+1))/2 * width/count
        const span = (seam(col+1)-seam(col))*width/count
        const wide = Math.min(plate==='ridge'?2.04:plate==='stalagmite'?1.68:woodland?1.82:2.86,span*1.23)
        const base = (row+1)*height/courses
        const rise = Math.min(rear?2.08:1.75,wide*(plate==='crag'?.47:plate==='boulder'?.72:plate==='bush'?.76:.98))
        const front = y+base-lift
        const obscures = focus.some(p=>p.x+1>x+center-wide/2&&p.x<x+center+wide/2&&p.y+1<front&&p.y+1>front-rise/pitch-.15)
        return <img key={i} alt="" draggable={false} src={'/environment/'+plate+'.png'}
          style={{width:cells(wide), left: cells(center-wide/2),height:cells(rise),opacity:obscures?.27:1,
            filter:plate==='crag'||plate==='stalagmite'?'brightness(.79) saturate(.72)':undefined,
            bottom: 100*(height-base)/height+'%', transform: phase%2?'scaleX(-1)':undefined}}/>
      })}
    </span>
  }
  if (id==='tracks'||id==='engine'){
    const rail=<span className="gm-deck" aria-hidden="true" style={{
      backgroundImage:'url("/environment/tracks.png")',backgroundSize:cells(3)+' 100%',backgroundRepeat:'repeat-x',
    }} />
    if(id==='tracks')return rail
    return <>{rail}<img alt="" className="gm-prop-art" draggable={false} src="/environment/engine.png"
      style={{width:cells(gmScenery.engine.width),opacity:faded?.3:undefined,
        transform:'translate(-50%, -100%) scaleX('+(mirrored?-1:1)+')'}}/></>
  }
  const deck = (dx: number, dy: number) => layout.decks.has(key(dx, dy))
  if (id === 'deck' || ((id === 'bridge' || id === 'footbridge') &&
    (deck(-1,0) || deck(width,0) || deck(0,-1) || deck(0,height)))) {
    return <span aria-hidden="true" className="gm-deck" style={{
      backgroundImage: 'url("/environment/deck.png")', opacity: faded ? .3 : undefined,
    }} />
  }
  if (id === 'fence' || id === 'palisade') {
    const near = (dx: number, dy: number) => layout.rails.has(key(dx,dy))
    const west = near(-1,0), east = near(1,0), north = near(0,-1), south = near(0,1)
    if (west || east || north || south) return <span className="gm-rails" aria-hidden="true"
      style={{ opacity: faded ? .3 : undefined }}>
      {(north || south) && <img alt="" src="/environment/palisade.png" draggable={false}
        style={{ height: '132%', top: north && south ? '-4%' : north ? '-48%' : '15%' }} />}
      {(west || east) && <img alt="" src="/environment/fence.png" draggable={false}
        style={{ width: '122%', left: west && east ? '-1%' : west ? '-37%' : '15%' }} />}
    </span>
  }
  const prop = gmScenery[id]
  const bed = prop.bed && <span aria-hidden="true" className="gm-prop-bed" data-rock={prop.bed==='stone' || undefined} style={{
    backgroundImage:`url("/environment/${prop.bed}.png")`,
    backgroundPosition:`${cells(-x)} calc(${cells(-y)} * var(--gm-pitch, 1))`,
  }} />
  if (prop.layer === 'span') return <img alt="" className="gm-edge-face" draggable={false}
    src={`/environment/${id}.png`} style={{top:'19%',height:'82%',transform:mirrored?'scaleX(-1)':undefined}} />
  if (prop.layer === 'face') return <>{bed}<img alt="" className="gm-edge-face" draggable={false}
    src={`/environment/${id}.png`} style={{transform:mirrored?'scaleX(-1)':undefined}} /></>
  if (prop.layer === 'floor') return <>{bed}<img alt="" className="gm-ground-detail" draggable={false}
    src={`/environment/${id}.png`} style={{ width: cells(id==='grate'?Math.min(width,height):Math.min(width,prop.width)), transform: `translate(-50%, -50%) scaleY(var(--gm-pitch, 1)) scaleX(${mirrored ? -1 : 1})` }} /></>
  const left = variant?.offset ? `calc(50% + ${cells(variant.offset)})` : undefined
  const flip = variant?.mirrored ?? mirrored
  const legs = ['table','bench','chair','toolBench','ledger','plushSeat','stall'].includes(id)
  const trunk = ['oak','pine','snow-pine','mangrove','streetlamp','pierLamp'].includes(id)
  const plinth = ['counter','bookshelf','cabinet','fireplace','altar','pillar','statue','crate','bed','stage'].includes(id)
  const contact = trunk ? prop.contact*.6 : variant ? variant.width*.91 : prop.contact
  const sill = id==='ledge'&&height>1 ? 'calc(100% / '+height+' - var(--gm-cell) * .1)' : undefined
  return <>
    {bed}
    {variant?.clutter && <img className="gm-bar-detail" alt="" draggable={false} src="/environment/lantern.png"
      style={{ opacity: faded ? .3 : undefined }} />}
    <span className="gm-prop-contact" aria-hidden="true" data-base={legs?'legs':plinth?'plinth':undefined}
      style={{ left, top:sill, width:cells(contact), opacity:faded?.24:undefined }} />
    <img className="gm-prop-art" alt="" draggable={false} src={`/environment/${variant?.name ?? id}.png`}
      style={{ left, top:sill, width: cells(variant?.width ?? (prop.bed ? Math.max(width+.25,prop.width) : prop.width)), opacity: faded ? .3 : undefined,
        transform: `translate(-${prop.anchor[0] * 100}%, -${prop.anchor[1] * 100}%) scaleX(${flip ? -1 : 1})` }} />
  </>
}
