import { sequenceClip } from './sequence'
import type { Points, Skeleton } from './body'

export type Fluid = 'acid' | 'water'
type Slice = { x: number; y: number; radius: number; depth?: number }

export function area(slices: Slice[]) {
  let total = 0
  for (let i=1;i<slices.length;i++) {
    const a = slices[i-1], b = slices[i]
    total += (a.radius+b.radius)*(b.y-a.y)
  }
  return total
}

// A projected cage between the foot patch and the neck. Normalize the
// trapezoid areas together so compression displaces mass toward other rings.
export function fluidCage(rig: Skeleton, points: Points, fluid: Fluid, phase: number) {
  const feet = [points.rightSole,points.leftSole]
  const x = (feet[0].x+feet[1].x)/2
  const bottom = Math.min(feet[0].y,feet[1].y)
  const height = points.neck.y-bottom
  const rest = rig.height-46*rig.head[1]/49
  const r = rig.span/2
  const gel = fluid === 'acid'
  const t = 2*Math.PI*phase
  const rings: Slice[] = []
  for (let i=0;i<=12;i++) {
    const f = i/12
    const weight = 4*f*(1-f)
    const w = Math.sin(t-f*(gel?2:6))
    const lag = (gel ? .58 : .24) * (points.pelvis.x-x)
    const center = x + (points.neck.x-x)*f + weight*(w*(gel?1.2:3)-lag)
    const shape = gel ? 1.35-.8*f : 1.12-.46*f
    rings.push({ x:center, y:bottom+height*f, radius:r*(shape+weight*w*(gel?.13:.16)) })
  }
  const target = 2*r*rest*.93
  const ratio = target/area(rings)
  for (const ring of rings) ring.radius *= ratio
  return rings
}

export type LiquidBody = { material: Fluid; rearScale: number; lowFringe: boolean }
export type LiquidSurface = { trunk: Slice[]; right: Slice[]; left: Slice[] }

// Each pair of horizontal circles bounds a frustum. The centers may shear
// sideways without changing its volume. Use native cubic pixels throughout.
export function volume(slices: Slice[]) {
  let total=0
  for(let i=1;i<slices.length;i++){
    const a=slices[i-1],b=slices[i]
    // Elliptical sections of a turning torso have the same aspect
    // ratio along its axis, so their equivalent radii interpolate too.
    const u=a.depth===undefined?a.radius:Math.sqrt(a.depth*a.radius)
    const v=b.depth===undefined?b.radius:Math.sqrt(b.depth*b.radius)
    total+=(b.y-a.y)*(u*u+u*v+v*v)
  }
  return total*Math.PI/3
}

// Scale the free radii together. Keep the first radius of each leg fixed
// so the contact patch cannot slide or change width during compression.
function conserve(rings: Slice[], target:number, fixed=false) {
  const foot=fixed?rings[0].radius:0
  const gap=rings[1].y-rings[0].y
  const c=Math.PI/3*gap*foot*foot
  const b=Math.PI/3*gap*foot*rings[1].radius
  const a=volume(rings)-b-c
  const scale=2*(target-c)/(b+Math.sqrt(b*b+4*a*(target-c)))
  for(let i=fixed?1:0;i<rings.length;i++)rings[i].radius*=scale
  return rings
}

const unit=(x:number)=>Math.min(1,Math.max(0,x))
function response(gel:boolean, action:string, phase:number) {
  const t=action==='restrained'||action==='rest'?0:unit(phase)
  const stop=action==='stop'
  const force=action==='crouch'||stop?1:action==='breathe'?.14:.43
  // Follow the load through flexion, then release the mass with a damped
  // oscillation. Compute from clip time so a seek has no hidden history.
  const peak=stop?.16:.5
  const rise=Math.sin(Math.PI/2*unit(t/peak))**2
  const age=Math.max(0,(t-peak)/(1-peak))
  const decay=Math.exp(-(gel?3:7)*age)*(1-age)**2
  const pulse=force*rise*decay
  const settle=pulse*(Math.cos(age*(gel?8:12))+(gel?5/8:9/12)*Math.sin(age*(gel?8:12)))
  return {t,settle,pulse}
}

// The illustrated bipeds have two separate gel legs. Preserve each
// silhouette even under a rigid breastplate. The older shared control
// above retains its continuous contact patch.
export function liquidSurface(rig: Skeleton, points: Points, body: LiquidBody, phase:number, action:string): LiquidSurface {
  const {pelvis,neck}=points
  const material=body.material
  const gel=material==='acid'
  const clip=action==='sequence'?sequenceClip(phase):{action,phase}
  const {t,settle,pulse}=response(gel,clip.action,clip.phase)
  const bottom=pelvis.y-4
  const height=Math.max(1,neck.y-bottom)
  const width=rig.span*.46
  const restHeight=rig.height-46*rig.head[1]/49-rig.joints.pelvis.local[1]+4
  const trunk: Slice[]=[]
  for(let i=0;i<=12;i++){
    const f=i/12
    const weight=4*f*(1-f)
    const wave=Math.sin(2*Math.PI*(t-f))
    const lower=gel?1.04-.19*f:.96-.08*f
    const transfer=gel?(.46-f)*settle*.61:weight*wave*.24*pulse
    const base=1-.23*(1-f)**14-.38*f**9
    const radius=width*base*(lower+transfer+.16*Math.exp(-((f-.72)**2)/.025))
    const lag=(gel?.55:.23)*(neck.x-pelvis.x)
    const bend=(gel?-lag*settle:(wave*4-lag)*pulse)*weight
    trunk.push({x:pelvis.x+(neck.x-pelvis.x)*f+bend,y:bottom+height*f,radius})
  }
  conserve(trunk,Math.PI*(width*.86)**2*Math.max(1,restHeight))
  // Compress only the visible diameter on a turn. Exchange width
  // with depth to keep each section's area constant.
  const across=points.rightShoulder.clone().sub(points.leftShoulder)
  const projection=Math.sqrt(1-.48*across.z**2/across.lengthSq())
  for(const band of trunk){
    band.depth=band.radius/projection
    band.radius*=projection
  }
  function leg(side:'right'|'left'){
    const sole=points[side+'Sole'],ankle=points[side+'Ankle']
    const hip=points[side+'Hip'],knee=points[side+'Knee']
    const h=Math.max(1,hip.y-sole.y)
    const r=rig.foot/2*(side==='right'?1:body.rearScale)
    const ankleAt=Math.max(.15,Math.min(.4,(ankle.y-sole.y)/h))
    const kneeAt=Math.max(ankleAt+.15,Math.min(.82,(knee.y-sole.y)/h))
    const leg:Slice[]=[]
    for(let i=0;i<=16;i++){
      const f=i/16
      const x=sole.x+(ankle.x-sole.x)*unit(f/ankleAt)
        +(knee.x-ankle.x)*unit((f-ankleAt)/(kneeAt-ankleAt))
        +(hip.x-knee.x)*unit((f-kneeAt)/(1-kneeAt))
      const weight=4*f*(1-f)
      const wave=Math.sin(2*Math.PI*(t-f))
      const flow=gel?settle*(.56-f):pulse*wave*.4
      const radius=r*(.57+.43*Math.exp(-30*f*f)+.37*f**3+weight*flow*.65)
      leg.push({x:x+weight*flow,y:sole.y+f*h,radius})
    }
    // Round the changes of direction at the knee and the ankle.
    // The hip and the sole stay at their solved coordinates.
    for(let pass=0;pass<4;pass++){
      const centers=leg.map(r=>r.x)
      for(let i=1;i<leg.length-1;i++)leg[i].x=(centers[i-1]+2*centers[i]+centers[i+1])/4
    }
    const length=rig.joints.pelvis.local[1]+rig.joints[side+'Hip'].local[1]
    return conserve(leg,Math.PI*(r*.75)**2*length,true)
  }
  return {trunk,right:leg('right'),left:leg('left')}
}
