import type { Emission } from './gm-emission'
import { GmEmission } from './GmEmission'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import { gmMapCells as cells } from './gm-map-geometry'
import type { masonryLayout } from './GmMasonry'

import type { furnishing } from './gm-furnishing'

type Props = {
  emission?: Emission
  woodland: boolean
  pitch: number
  focus: { x:number; y:number }[]
  lift: number
  variant?: ReturnType<typeof furnishing>
  id: GmSceneryId; mirrored?: boolean; faded?: boolean
  point: { id: number; x: number; y: number; width?: number; height?: number }
  layout: ReturnType<typeof masonryLayout>
}

// Place a soft aperture over the overlapping head and shoulders.
// Coordinates belong to the upright plate, after projection of its foot.
function cutout(focus: Props['focus'], cx:number, foot:number, w:number, h:number, pitch:number, mirrored?:boolean, canopy=false) {
  const holes:string[]=[]
  for(const p of focus){
    const dx=p.x+.5-cx, dy=(foot-p.y-.91)*pitch
    if(Math.abs(dx)>w/2+.24 || dy<0 || dy>h+.12)continue
    const x=50+(mirrored?-1:1)*100*dx/w, y=100*(1-(dy+.33)/h)
    holes.push('radial-gradient(ellipse '+(70/w)+'% '+(81/h)+'% at '+x+'% '+y+'%, #0003 32%, #0009 67%, black)')
    // With overlapping crowns, a second shallow opening reveals the
    // patch of ground around the boots while retaining the trunk below.
    if(canopy) holes.push('radial-gradient(ellipse '+(92/w)+'% '+(45/h)+'% at '+x+'% '+(100*(1-dy/h))+'%, transparent 44%, #0006 75%, black)')
  }
  return holes.length ? {maskImage:holes.join(','),maskComposite:'intersect'} : undefined
}

export function naturalCourses(id:GmSceneryId,x:number,y:number,width:number,height:number,lift:number,woodland:boolean){
  // Natural cut edges occupy a whole run, with only the exposed face upright.
  if((id==='boulder'||id==='broken'||id==='talus'||id==='oak'||id==='pine')&&(width>1||height>1)){
    // Stagger the existing plates over the rock bed. A vertical return
    // needs exposed stone up its length, not only at the south end.
    const grove = id==='oak'||id==='pine'
    const courses = Math.ceil(height / (width === 1 ? 1.25 : 2))
    const count = Math.ceil(width / 2)
    return Array.from({ length: courses * count }, (_,i) => {
        const col = i % count, row = Math.floor(i / count)
        const phase = (x*23 + 31*y + width*13 + row*5 + col*7 + i*i*3) % 17
        const plate = grove ? i===0 ? id : phase%4===0 ? 'bush' : phase%2 ? 'oak':'pine'
          : id==='broken' ? 'broken' : id==='talus' ? width===1 ? 'spires' : 'talus'
          : width===1 ? 'boulder' : woodland || phase%3===0 ? 'mossSlab':'talus'
        // Abut consecutive spans at the same uneven seam. Low rock on
        // the near bank exposes the playable floor behind it.
        const seam=(k:number)=> k===0||k===count?k:k+.10*Math.sin(x*5+y+row+k*9)
        const center = (seam(col)+seam(col+1))/2 * width/count
        const art=gmScenery[plate]
        const crown = grove && y<1 && row===0
        const wide = art.width*(crown ? .84 : .94+.01*(phase%14))
        const base = (row+1)*height/courses
        const rise = wide*art.height/art.width
        const front = y+base-lift
        return {plate:plate as GmSceneryId,center,wide,rise,front,phase,grove,base}
      })
  }
}

export function GmSceneryArt({ id, emission, mirrored, faded, point, layout, variant, focus, lift, woodland, pitch }: Props) {
  const { x, y, width = 1, height = 1 } = point
  const key = (dx: number, dy: number) => (x + dx) + ',' + (y + dy)
  // The cutaway joins the exposed edges of every visible wall marker.
  if (id==='basalt' && layout.karst.has(key(0,0))) return null
  const courses=naturalCourses(id,x,y,width,height,lift,woodland)
  if(courses)return <span aria-hidden="true" className="gm-rock-bed" style={{background:'none'}}>
    {courses.map(({plate,center,wide,rise,front,phase,grove,base},i)=>
      <img key={i} alt="" draggable={false} src={'/environment/'+plate+'.png'}
          style={{width:cells(wide), left: cells(center-wide/2),height:cells(rise),
            ...cutout(focus,x+center,front,wide,rise,pitch,!!(phase%2),grove),
            bottom: 100*(height-base)/height+'%', transform: phase%2?'scaleX(-1)':undefined}}/>
    )}
  </span>
  if (id==='tracks'||id==='engine'){
    const rail=<span className="gm-deck" aria-hidden="true" style={{
      backgroundImage:'url("/environment/tracks.png")',backgroundSize:cells(3)+' 100%',backgroundRepeat:'repeat-x',
    }} />
    if(id==='tracks')return rail
    const engineStyle={width:cells(gmScenery.engine.width),opacity:faded?.3:undefined,
      transform:'translate(-50%, -100%) scaleX('+(mirrored?-1:1)+')'}
    return <>{rail}<img alt="" className="gm-prop-art" draggable={false} src="/environment/engine.png" style={engineStyle}/>
      <GmEmission name="engine" emission={emission} style={engineStyle}/></>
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
  // Steps already include their tread depth and the upright risers.
  if(pitch!==1&&(id==='stairs'||id==='stoneSteps')){
    const name=variant?.name??id
    const ratio=variant?variant.height/variant.width:prop.height/prop.width
    const span=Math.min(width,(height*pitch+.1)/ratio)
    return <img alt="" className="gm-ground-detail" draggable={false} src={`/environment/${name}.png`}
      style={{width:cells(span),transform:`translate(-50%, -50%) scaleX(${(variant?.mirrored??mirrored)?-1:1})`}} />
  }
  if (prop.layer === 'floor') return <>{bed}<img alt="" className="gm-ground-detail" draggable={false}
    src={`/environment/${id}.png`} style={{ width: cells(id==='grate'?Math.min(width,height):Math.min(width,prop.width)), transform: `translate(-50%, -50%) scaleY(var(--gm-pitch, 1)) scaleX(${mirrored ? -1 : 1})` }} /></>
  const prow = id==='prow' && layout.props.has('hull') && layout.materials.get(key(width,0))==='sea'
  const left = prow ? `calc(50% + ${cells(.54)})` : variant?.offset ? `calc(50% + ${cells(variant.offset)})` : undefined
  const flip = variant?.mirrored ?? mirrored
  const legs = ['table','bench','chair','toolBench','ledger','plushSeat','stall'].includes(id)
  const trunk = ['oak','pine','snow-pine','mangrove','streetlamp','pierLamp'].includes(id)
  const plinth = ['counter','bookshelf','cabinet','fireplace','altar','pillar','statue','crate','bed','stage'].includes(id)
  const contact = trunk ? prop.contact*.6 : variant ? variant.width*.91 : prop.contact
  const sill = prow ? `calc(100% + ${cells(1.29*pitch)})` : id==='ledge'&&height>1 ? 'calc(100% / '+height+' - var(--gm-cell) * .1)' : undefined
  const artStyle = {
    left, top:sill, width: cells(variant?.width ?? (prop.bed ? Math.max(width+.25,prop.width) : prop.width)),
    ...(faded && pitch!==1
      ? cutout(focus,x+width/2+(variant?.offset??0),y+height*.91-lift,variant?.width??prop.width,variant?.height??prop.height,pitch,flip,id==='oak'||id==='pine')
      : {opacity:faded?.3:undefined}),
    transform: `translate(-${prop.anchor[0] * 100}%, -${prop.anchor[1] * 100}%) ${prow ? 'skewY(-20deg)' : ''} scaleX(${flip ? -1 : 1})`,
  }
  return <>
    {bed}
    {variant?.clutter && <><img className="gm-bar-detail" alt="" draggable={false} src="/environment/lantern.png"
      style={{ opacity: faded ? .3 : undefined }} />
      <GmEmission name="lantern" style={{opacity:faded?.3:undefined}} emission={emission}/></>}
    {!prow && <span className="gm-prop-contact" aria-hidden="true" data-base={legs?'legs':plinth?'plinth':undefined}
      style={{ left, top:sill, width:cells(contact), opacity:faded&&pitch===1?.24:undefined }} />}
    <img className="gm-prop-art" alt="" draggable={false} src={`/environment/${variant?.name ?? id}.png`}
      style={artStyle} />
    <GmEmission name={id} emission={emission} style={artStyle}/>
  </>
}
