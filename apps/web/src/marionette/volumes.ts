import { Vector3 } from 'three'
import { sides, type Skeleton } from './body'
import type { Module } from './proportions'
import type { LiquidBody } from './fluid'
import type { sampleBody } from './solve'

export const extras = ['ears','long-ears','muzzle','horns','crest','hair','beard','hood','collar',
  'tail','hock','scarf','cloak','pauldron','plates','crystals','wisp'] as const satisfies readonly Module[]
export type Extra = typeof extras[number]
type Depth = 'behind' | 'body' | 'head' | 'glove'
export type Control = {
  module: Extra
  root: string
  a: Vector3
  b: Vector3
  width: number
  end: number
  layer: Depth
  pointed?: boolean
}

// Two directed segments in skull-local coordinates. X and Y are fractions
// of the full head width and height, independent of hair or a head covering.
type Segment = [number,number,number,number]
export type EarMounts = [Segment,Segment]

export type Mounts = {
  liquid?: LiquidBody
  // Each branch carries skull-local points with a native radius.
  // Separate branches allow a fork or a curved horn without new bones.
  wisps?: {root:'skull'|'spine'|'pelvis',path:[number,number,number][] }[]
  bolts?: [number,number,number][][]
  crystals?: [number,number,number][][]
  crest?: [number,number,number][][]
  horns?: [number,number,number][][]
  ears?: EarMounts
  earRadii?: [number,number]
  muzzle?: Segment
  // Local displacement and optional outer radius at the end of each link.
  tail?: [number,number,number?][]
  rigidTip?: boolean
  // Furthest rear ink edge in units of skull width from its center.
  hairEdge?: number
  bowNeck?: number
  grips?: 'traveler'
  shieldDrop?: number
}
function validAxis(value:unknown):value is Segment {
  return Array.isArray(value) && value.length===4 && value.every(n=>Number.isFinite(n) && Math.abs(n)<=2)
    && Math.hypot(value[0]-value[2],value[1]-value[3])>1e-6
}

export function readMounts({liquid,grips,shieldDrop,hairEdge,bowNeck,wisps,bolts,crystals,crest,horns,ears,earRadii,muzzle,tail,rigidTip}:Mounts):Mounts {
  const mounts:Mounts={}
  if(grips!==undefined){
    if(grips!=='traveler')throw Error('Unknown grip profile')
    mounts.grips=grips
  }
  if(liquid!==undefined){
    if(!liquid || typeof liquid.lowFringe!=='boolean' || !['acid','water'].includes(liquid.material) || !Number.isFinite(liquid.rearScale) ||
      liquid.rearScale<.5 || liquid.rearScale>1.5)throw Error('Invalid liquid body')
    mounts.liquid={material:liquid.material,rearScale:liquid.rearScale,lowFringe:liquid.lowFringe}
  }
  if(bolts!==undefined && wisps!==undefined)throw Error('Conflicting wisp mounts')
  if(wisps!==undefined){
    if(!Array.isArray(wisps) || !wisps.length || wisps.length>8)throw Error('Invalid wisp count')
    for(const strand of wisps){
      if(!strand || !['skull','spine','pelvis'].includes(strand.root) ||
        !Array.isArray(strand.path) || strand.path.length<2 || strand.path.length>12 ||
        strand.path.some((p,i)=>!Array.isArray(p) || p.length!==3 || !p.every(Number.isFinite) ||
          Math.abs(p[0])>96 || Math.abs(p[1])>96 || p[2]<=0 || p[2]>16 ||
          (i>0 && Math.hypot(p[0]-strand.path[i-1][0],p[1]-strand.path[i-1][1])<.1)))
        throw Error('Invalid wisp')
    }
    mounts.wisps=wisps
  }
  if(shieldDrop!==undefined){
    if(!Number.isFinite(shieldDrop) || shieldDrop<15 || shieldDrop>25)throw Error('Invalid shield grip')
    mounts.shieldDrop=shieldDrop
  }
  if(bowNeck!==undefined){
    if((!liquid && !crystals && !bolts) || !Number.isFinite(bowNeck) || Math.abs(bowNeck)>30)throw Error('Invalid bow neck angle')
    mounts.bowNeck=bowNeck
  }
  if(hairEdge!==undefined){
    if(!Number.isFinite(hairEdge) || hairEdge<=0 || hairEdge>2)throw Error('Invalid hair edge')
    mounts.hairEdge=hairEdge
  }
  for(const [name,chains] of [['horns',horns],['crest',crest],['crystals',crystals],['bolts',bolts]] as const){
    if(chains===undefined)continue
    if(!Array.isArray(chains) || !chains.length || chains.length>8 || chains.some(branch=>
      !Array.isArray(branch) || (name==='crest' && branch.length!==3) || (name==='crystals' && branch.length!==4) || (name==='bolts' && ![5,6].includes(branch.length)) || branch.length<2 || branch.length>10 ||
      branch.some((p,i)=>!Array.isArray(p) || p.length!==3 || !p.every(Number.isFinite) ||
        Math.abs(p[0])>2 || Math.abs(p[1])>2 || p[2]<=0 || p[2]>16 ||
        (i>0 && Math.hypot(p[0]-branch[i-1][0],p[1]-branch[i-1][1])<1e-6))))throw Error('Invalid '+name+' branches')
    mounts[name]=chains
  }
  if(ears!==undefined){
    if (!Array.isArray(ears) || ears.length!==2 || !ears.every(validAxis))throw Error('Invalid ear mounts')
    mounts.ears=ears
  }
  if(earRadii!==undefined){
    if(!ears || !Array.isArray(earRadii) || earRadii.length!==2 ||
      !earRadii.every(r=>Number.isFinite(r) && r>0 && r<=16))throw Error('Invalid ear radii')
    mounts.earRadii=earRadii
  }
  if(muzzle!==undefined){
    if(!validAxis(muzzle))throw Error('Invalid muzzle')
    mounts.muzzle=muzzle
  }
  if(tail!==undefined){
    if(!Array.isArray(tail) || tail.length<2 || tail.length>12 || !tail.every(row=>Array.isArray(row)
      && (row.length===2 || (row.length===3 && typeof row[2]==="number" && row[2]>0 && row[2]<=12))
      && row.every(Number.isFinite) && Math.hypot(row[0],row[1])>.1 && Math.hypot(row[0],row[1])<=48))
      throw Error('Invalid tail chain')
    mounts.tail=tail
  }
  if(rigidTip!==undefined){
    if(typeof rigidTip!=='boolean' || !tail || tail.length<3)throw Error('Invalid tail tip')
    mounts.rigidTip=rigidTip
  }
  return mounts
}

// Construction volumes in native pixels. These only read the solved sockets.
// Appended chains start on the skeleton and inherit facing from the pose group.
export function controls(rig: Skeleton, pose: ReturnType<typeof sampleBody>, selected: Extra[], phase:number, {wisps,bolts,crystals,crest,horns,ears,earRadii,muzzle,tail,rigidTip}:Mounts={}) {
  const parts: Control[] = []
  const p = pose.points
  const head = rig.head[1]/49
  const t = pose.action==='restrained' ? 0 : phase*Math.PI*2
  const up = new Vector3(0,1,0)
  const offset = (a: Vector3, x: number, y: number) => new Vector3(x,y,0).applyAxisAngle(up,pose.yaw).add(a)
  for (const module of selected) {
    const link = (root:string, a:Vector3, b:Vector3, width:number, end:number, layer:Depth) => {
      parts.push({module,root,a,b,width,end,layer})
      return b
    }
    const ray = (root:string, x:number,y:number,width:number,end:number,layer:Depth) =>
      link(root,p[root],offset(p[root],x,y),width,end,layer)
    const branches=(paths:NonNullable<Mounts['crystals']>)=>{
      for(const branch of paths){
        const [[x,y]]=branch
        let a=offset(p.skull,x*rig.head[0],y*rig.head[1])
        for(let i=1;i<branch.length;i++){
          const [u,v,r]=branch[i]
          const b=offset(p.skull,u*rig.head[0],v*rig.head[1])
          a=link('skull',a,b,branch[i-1][2],r,'behind')
          if(i===branch.length-1)parts[parts.length-1].pointed=true
        }
      }
    }
    switch(module) {
      case 'tail': {
        if (p.croup) break // The horse has its own articulated tail.
        let a = p.pelvis
        if(tail){
          // Preserve each measured vector at rest. The first, hidden
          // link originates at the pelvis and carries the exposed curl.
          tail.forEach(([x,y,radius],i)=>{
            const length=Math.hypot(x,y)
            // Cap the angular excursion on long, many-link tails.
            // The broad base and the point of an arrowhead turn as one
            // around its narrow neck, without flexing the tip itself.
            const joint=rigidTip?Math.min(i,tail.length-2):i
            const sway=.07*Math.min(joint,8)*Math.sin(t-.5*joint)*pose.tailMotion
            // Sweep the free curl out past the planted staff. The
            // hidden third nearest the pelvis stays on the same axis.
            const sweep=rigidTip && pose.action==='staff' && i>=tail.length/3 ? -.72 : 0
            const angle=Math.atan2(y,x)+sway+sweep
            const width=tail[i-1]?.[2]??(5-3.5*i/tail.length)
            const end=rigidTip && i===tail.length-2?width:radius??(5-3.5*(i+1)/tail.length)
            const dx=length*Math.cos(angle),dy=length*Math.sin(angle)
            const floor=Math.max(width,end)-a.y
            const lift=Math.max(-length,Math.min(length,Math.max(dy,floor)))
            const run=dy>=floor?dx:Math.sign(dx)*Math.sqrt(Math.max(0,length**2-lift**2))
            a=link('pelvis',a,offset(a,run,lift),width,end,'behind')
            if(rigidTip && i===tail.length-1)parts[parts.length-1].pointed=true
          })
          break
        }
        for (let i=0;i<5;i++) {
          const floor = Math.asin(Math.max(-1,Math.min(1,(3.4-.6*i-a.y)/8)))
          const angle = Math.max(floor,-.74 + .28*i + .17*Math.sin(t-.5*i))
          const b = offset(a,8*Math.cos(angle),8*Math.sin(angle))
          a = link('pelvis',a,b,4-.6*i,3.4-.6*i,'behind')
        }
        break
      }
      case 'ears':
      case 'long-ears':
      case 'horns':
        if(module==='horns' && horns){
          for(const branch of horns){
            const [[x,y]]=branch
            let a=offset(p.skull,x*rig.head[0],y*rig.head[1])
            for(let i=1;i<branch.length;i++){
              const [u,v,r]=branch[i]
              const b=offset(p.skull,u*rig.head[0],v*rig.head[1])
              a=link('skull',a,b,branch[i-1][2],r,'behind')
            }
          }
          break
        }
        if (module!=='horns' && ears) {
          const [w,h]=rig.head
          const at=(x:number,y:number)=>offset(p.skull,x*w,y*h)
          for(const [i,[x,y,u,v]] of ears.entries()) {
            if(module==='long-ears'){
              // Keep the pivot in the skull. The outer contour widens
              // midway and narrows again at the actual tip.
              const root=at(x,y),tip=at(u,v)
              const middle=root.clone().lerp(tip,.54)
              link('skull',root,middle,5,7,'behind')
              link('skull',middle,tip,7,1,'behind')
            }else if(earRadii){
              const radius=earRadii[i]
              const center=at(u,v)
              center.y-=radius
              link('skull',at(x,y),center,4,radius,'behind')
            }else link('skull',at(x,y),at(u,v),5,.3,'behind')
          }
          break
        }
        for (const sign of [-1,1]) {
          const a = offset(p.skull,sign*12*head,14*head)
          const length = module==='ears'?17:module==='long-ears'?34:22
          const angle = sign*(module==='ears' ? 1.15 : module==='horns' ? .61 : .23+.09*Math.sin(t-.4))
          link('skull',a,offset(a,length*Math.sin(angle),length*Math.cos(angle)),5,module==='long-ears'?3:.3,'behind')
        }
        break
      case 'crest': {
        if(!crest){
          ray('crown',4*Math.sin(t-.7),14,7,.4,'behind')
          break
        }
        // Keep the band on the skull. Bend each measured link towards
        // the trailing root, with the tip flickering after the mid-point.
        const [w,h]=rig.head
        for(const [index,chain] of crest.entries()){
          const [[x,y]]=chain
          let a=offset(p.skull,x*w,y*h)
          const past=pose.previousHead
          const lag=past ? new Vector3(x*w,y*h,0).applyAxisAngle(up,past.yaw)
            .add(past.skull).sub(a).applyAxisAngle(up,-pose.yaw).clampLength(0,6) : new Vector3()
          for(let i=1;i<chain.length;i++){
            const [u,v,r]=chain[i], [px,py,width]=chain[i-1]
            const flicker=pose.tailMotion*(.065*Math.sin(3*t-.65*i+index*2)+.04*Math.sin(5*t-i+index))
            const linkVector=new Vector3((u-px)*w,(v-py)*h,0)
            const length=linkVector.length()
            linkVector.applyAxisAngle(new Vector3(0,0,1),i*flicker)
              .addScaledVector(lag,.29*i).setLength(length).applyAxisAngle(up,pose.yaw)
            a=link('skull',a,linkVector.add(a),width,r,index===0?'head':'behind')
          }
        }
        break
      }
      case 'muzzle': {
        if(!muzzle)ray('iris',-27*head,-6,8,5,'head')
        else {
          const [x,y,u,v]=muzzle, [w,h]=rig.head
          const a=offset(p.skull,w*x,h*y),tip=offset(p.skull,w*u,h*v)
          const axis=tip.clone().sub(a)
          const radius=Math.min(5,axis.length()*.45)
          link('skull',a,tip.addScaledVector(axis.normalize(),-radius),u<-.5?8:4,radius,'head')
        }
        break
      }
      case 'hair': ray('crown',16*head,-8*head,5,8,'head'); break
      case 'hood': ray('skull',0,2,rig.head[0]/2+3,rig.head[1]/2+3,'behind'); break
      case 'beard': ray('chin',5,-16*head,11,4,'head'); break
      case 'hock':
        for (const side of sides) if (p[side+'Ankle']) {
          const ankle=side+'Ankle'
          const hock=ray(ankle,5,3,3,2,'body')
          link(ankle,hock,offset(p[side+'Sole'],0,2),2,2,'body')
        }
        break
      case 'scarf': ray('neck',35,-5+4*Math.sin(t-.8),6,2,'behind'); break
      case 'cloak': ray('neck',11,Math.max(-31,10-p.neck.y),9,9,'behind'); break
      case 'collar': ray('neck',0,-6,rig.span*.56,rig.span*.48,'body'); break
      case 'pauldron':
        for (const side of sides) ray(side+'Shoulder',0,-3,8,9,'body')
        break
      case 'plates':
        link('sternum',p.sternum,p.pelvis,rig.span*.56,rig.span*.46,'body')
        if (pose.gripsEnabled) for (const side of sides) {
          const wrist=side+'Wrist'
          link(wrist,p[wrist],p[side+'Grip'],rig.palm,rig.palm*1.45,'glove')
        }
        break
      case 'crystals':
        if(crystals){
          branches(crystals)
          break
        }
        for (const sign of [-1,1]) ray('neck',sign*26,11,8,.5,'behind')
        break
      case 'wisp': {
        if(bolts){
          branches(bolts)
          break
        }
        if(wisps){
          // The hair, shoulder ribbon and sash each inherit a different
          // origin. Propagate a travelling wave along the measured links.
          for(const [index,{root,path}] of wisps.entries()){
            const [[x,y]]=path
            let a=offset(p[root],x,y)
            const strength=pose.tailMotion*(root==='skull'?.17:.26)
            for(let i=1;i<path.length;i++){
              const [u,v,r]=path[i], [px,py,width]=path[i-1]
              const length=Math.hypot(u-px,v-py)
              const angle=Math.atan2(v-py,u-px)+strength*i/(path.length-1)
                *(Math.sin(2*t-.82*i+index)+.4*Math.sin(3*t-.6*i))
              a=link(root,a,offset(a,length*Math.cos(angle),length*Math.sin(angle)),width,r,'behind')
            }
          }
          break
        }
        let a = p.spine
        for(let i=0;i<6;i++) a=link('spine',a,offset(a,6,2.4*Math.sin(t-.72*i)),4-.6*i,3.4-.6*i,'behind')
        break
      }
    }
  }
  return parts
}
