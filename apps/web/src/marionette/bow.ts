import { Vector3 } from 'three'
import type { Points } from './body'

const intervals = 8
// A straight central riser with two flexible limbs. Solve for the tangent
// length of a quadratic Bezier while measuring the actual rendered links.
// Preserve total length even though the angle of the chord changes.
export function bowLimb(shelf: Vector3, end: Vector3, sign: 1|-1, length: number, scale:number) {
  const root = shelf.clone()
  root.y += sign*4*scale
  const dx = end.x-root.x, dy = end.y-root.y, dz = end.z-root.z
  const links=[shelf,root]
  const measure = (tangent:number, emit=false) => {
    let previous = 0, last = 0, result = 0
    for (let i=1;i<=intervals;i++) {
      const t=i/intervals, f=t*t
      const y=dy*f+sign*2*t*(1-t)*tangent
      result+=Math.hypot(dx*(f-previous),y-last,dz*(f-previous))
      if (emit) links.push(new Vector3(root.x+dx*f,root.y+y,root.z+dz*f))
      previous=f
      last=y
    }
    return result+4*scale
  }
  let low=0, high=length*2
  for (let i=0;i<32;i++) {
    const value=(low+high)*.5
    if (measure(value)<length) low=value
    else high=value
  }
  measure(high,true)
  return links
}

export function bowLimbs(points:Points, scale=1) {
  const {bowShelf, bowString, bowUpper, bowLower}=points
  const length=bowUpper.distanceTo(bowString)+5.5*scale
  return [bowLimb(bowShelf,bowUpper,1,length,scale),bowLimb(bowShelf,bowLower,-1,length,scale)]
}
