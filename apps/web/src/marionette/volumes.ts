import { Vector3 } from 'three'
import { sides, type Skeleton } from './body'
import type { Module } from './proportions'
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
}

// Two directed segments in skull-local coordinates. X and Y are fractions
// of the full head width and height, independent of hair or a head covering.
type Segment = [number,number,number,number]
export type EarMounts = [Segment,Segment]

export function readEarMounts(value:unknown):EarMounts {
  if (!Array.isArray(value) || value.length!==2 || !value.every(row=>
    Array.isArray(row) && row.length===4 && row.every(n=>Number.isFinite(n) && Math.abs(n)<=2)
    && Math.hypot(row[0]-row[2],row[1]-row[3])>1e-6
  )) throw Error('Invalid ear mounts')
  return value as EarMounts
}

// Construction volumes in native pixels. These only read the solved sockets.
// Appended chains start on the skeleton and inherit facing from the pose group.
export function controls(rig: Skeleton, pose: ReturnType<typeof sampleBody>, selected: Extra[], phase:number, ears?:EarMounts) {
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
    switch(module) {
      case 'tail': {
        if (p.croup) break // The horse has its own articulated tail.
        let a = p.pelvis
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
        if (module==='ears' && ears) {
          const [w,h]=rig.head
          const at=(x:number,y:number)=>offset(p.skull,x*w,y*h)
          for(const [x,y,u,v] of ears)link('skull',at(x,y),at(u,v),5,.3,'behind')
          break
        }
        for (const sign of [-1,1]) {
          const a = offset(p.skull,sign*12*head,14*head)
          const length = module==='ears'?17:module==='long-ears'?34:22
          const angle = sign*(module==='ears' ? 1.15 : module==='horns' ? .61 : .23+.09*Math.sin(t-.4))
          link('skull',a,offset(a,length*Math.sin(angle),length*Math.cos(angle)),5,module==='long-ears'?3:.3,'behind')
        }
        break
      case 'crest': ray('crown',4*Math.sin(t-.7),14,7,.4,'behind'); break
      case 'muzzle': ray('iris',-27*head,-6,8,5,'head'); break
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
        for (const sign of [-1,1]) ray('neck',sign*26,11,8,.5,'behind')
        break
      case 'wisp': {
        let a = p.spine
        for(let i=0;i<6;i++) a=link('spine',a,offset(a,6,2.4*Math.sin(t-.72*i)),4-.6*i,3.4-.6*i,'behind')
        break
      }
    }
  }
  return parts
}
