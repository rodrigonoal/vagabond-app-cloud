import type { Points, Skeleton } from './body'

export type Fluid = 'acid' | 'water'
type Slice = { x: number; y: number; radius: number }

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
