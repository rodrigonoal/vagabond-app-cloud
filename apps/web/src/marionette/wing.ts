import { Vector3 } from 'three'
import { sides, type Points, type Skeleton } from './body'

const ease=(a:number,b:number,t:number)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
export const opening=(t:number)=>ease(.02,.18,t)*(1-ease(.8,1,t))

// One shoulder chain. Each distal segment starts moving later. The leading
// and trailing wings have distinct projected angles in the source beats.
export function beat(rig:Skeleton, points:Points, ground:Points, t:number) {
  for(const side of sides){
    const near=side==='right'
    const sign=near?-1:1
    const place=(name:string,lag:number,angle:number,projection:number)=>{
      const id=side+name
      const {parent,length}=rig.joints[id]
      const v=t-lag
      const high=ease(.03,.16,v)-ease(.2,.3,v)+ease(.32,.43,v)-ease(.46,.56,v)
      const low=ease(.2,.3,v)-ease(.32,.43,v)+ease(.46,.56,v)-ease(.58,.66,v)
      const glide=(near?-15:3)*(1-high-low)
      const tilt=(angle*(1-.5*high)+glide+high*(near?67:76)-low*56)*Math.PI/180
      const fraction=projection+(1-projection)*(.94*high+.54*low)
      // Preserve source width during the crossing between beats. Sweep
      // excess reach into depth instead of clipping the projected tip.
      const reach=57-sign*points[side+'Shoulder'].x
      const extent=Math.cos(tilt)*fraction
      const x=(extent+reach/60-Math.hypot(extent-reach/60,.035))/2
      const y=Math.sin(tilt)*fraction
      const target=new Vector3(sign*x,y,-Math.sqrt(Math.max(0,1-x*x-y*y))).multiplyScalar(length)
      const start=ground[id].clone().sub(ground[parent!])
      const weight=ease(.02+lag,.18+lag,t)*(1-ease(.8+lag,1,t))
      points[id]=points[parent!].clone().add(start.lerp(target,weight).setLength(length))
    }
    place('Elbow',0,24,.92)
    place('Wrist',.015,10,.88)
    place('Fan',.035,-5,.74)
    place('WingTip',.055,-27,.80)
    // The disabled grip follows the wrist. Its sockets are still usable
    // for recovery, preview measurements and attachment guides.
    for(const suffix of ['Grip','Palm','Thumb','Knuckles']){
      const id=side+suffix
      const {parent,local}=rig.joints[id]
      points[id]=points[parent!].clone().add(new Vector3(...local))
    }
  }
}

// Fold behind the active forearm before closing on the hilt. Leave the
// opposite fan extended unless it is actually supporting another grip.
export function tuck(rig:Skeleton, points:Points, side:typeof sides[number], time?:number,ready=0) {
  const sign=side==='right'?1:-1
  const fold=(lag:number)=>time===undefined?1:ready+(1-ready)*ease(0,.13,time-lag)*(1-ease(.907+lag,1,time))
  const fan=side+'Fan',tip=side+'WingTip'
  const a=new Vector3(...rig.joints[fan].local).lerp(new Vector3(sign*7,8,-16),fold(0))
  const b=new Vector3(...rig.joints[tip].local).lerp(new Vector3(sign*6,-16,-17),fold(.01))
  points[fan]=points[side+'Wrist'].clone().add(a.setLength(rig.joints[fan].length))
  points[tip]=points[fan].clone().add(b.setLength(rig.joints[tip].length))
}

// The trailing edge turns with the leading edge. A raised wing opens
// sideways, a gliding wing opens down. Use these same axes in the SVG.
export function vanes(p:Points,side:typeof sides[number],spread:number){
  const root=p[side+'Fan'], tip=p[side+'WingTip']
  const elbow=p[side+'Elbow'], wrist=p[side+'Wrist'], socket=p[side+'Shoulder']
  const out=side==='right'?-1:1
  const incline=Math.min(1,Math.abs(tip.y-wrist.y)/34)
  const width=spread*incline
  return Array.from({length:10},(_,i)=>{
    const f=i/10
    const a=root.clone().lerp(elbow,f).lerp(socket,spread*f*f)
    const b=tip.clone().lerp(wrist,f).lerp(socket,spread*f*f)
    const arc=Math.sin(f*Math.PI)
    const room=Math.max(0,57-out*b.x)
    b.x+=out*arc*width*Math.min(room,27)
    b.y-=arc*(5+spread*13-width*10)
    return [a,b] as const
  })
}
