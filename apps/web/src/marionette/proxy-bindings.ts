import type { Puppet } from './puppet'
import type { Skeleton } from './body'
import { sampleBody } from './solve'

type XY = [number,number]
type Anchors = Record<string,{ at:XY }>
export type Proxy = { id:string; start:string; end:string; local:XY[] }

// Read numbers only. Imported markup is never mounted into the document.
export function readProxies(text: string, rig: Skeleton, expected: string, parser = new DOMParser()) {
  if (text.length > 200_000) throw Error('Oversized proxy file')
  const document = parser.parseFromString(text,'image/svg+xml')
  const art = document.documentElement
  const variant = art.hasAttribute('data-profile')
  const guide=art.getAttribute('data-guide')
  const profile = variant && guide!==expected ? art.getAttribute('data-profile') : guide
  if (art.localName !== 'svg' || profile !== expected ||
      art.getAttribute('data-version') !== String(rig.version) || art.getAttribute('data-pose') !== 'grip') {
    throw Error('Select the matching grip guide')
  }
  const [x,y] = (art.getAttribute('data-ground') ?? '').split(',').map(Number)
  if (!Number.isFinite(x+y)) throw Error('Missing ground origin')
  const { points } = sampleBody(rig,{ action:'axe',phase:.28 })
  const anchors: Anchors = {}
  for (const [id,p] of Object.entries(points)) anchors[id] = { at:[x+p.x,y-p.y] }
  const parts = [...art.querySelectorAll('polygon')]
  if (parts.length !== 3 || art.querySelector('[transform]')) throw Error('Expected three untransformed polygons')
  return ['sleeve','glove','weapon'].map(id=>{
    const shape = parts.find(p=>p.id === id)
    if (!shape) throw Error('Missing ' + id)
    // A fitted variant was exported with its own proportions. Register the
    // drawing in that original frame before projecting it onto edited bones.
    if (variant) {
      const bound = (shape.getAttribute('data-bind') ?? '').split(',').map(Number)
      if (bound.length!==4 || bound.some(n=>!Number.isFinite(n) || Math.abs(n)>1000)) throw Error('Invalid grip binding')
      const start = shape.getAttribute('data-start') ?? ''
      const end = shape.getAttribute('data-end') ?? ''
      if (!Object.hasOwn(anchors,start) || !Object.hasOwn(anchors,end)) throw Error('Unknown proxy anchor')
      anchors[start] = {at:[bound[0],bound[1]]}
      anchors[end] = {at:[bound[2],bound[3]]}
    }
    const part = registerProxy(shape,anchors)
    if (part.local.length > 128) throw Error('Too many vertices')
    return part
  })
}

// Authoring convention: X is a fraction of the projected bone, Y is the
// signed perpendicular distance in source pixels. The rest guide faces west.
export function registerProxy(element: Element, anchors: Anchors): Proxy {
  const start = element.getAttribute('data-start') ?? ''
  const end = element.getAttribute('data-end') ?? ''
  if (!Object.hasOwn(anchors,start) || !Object.hasOwn(anchors,end)) throw Error('Unknown proxy anchor')
  const [x,y] = anchors[start].at
  const [u,v] = anchors[end].at
  const dx = u-x, dy = v-y, length = Math.hypot(dx,dy)
  if (length < 1e-6) throw Error('Coincident proxy anchors')
  const values = (element.getAttribute('points') ?? '').trim().split(/[\s,]+/).map(Number)
  if (values.length < 6 || values.length % 2 || !values.every(Number.isFinite)) throw Error('Invalid proxy polygon')
  const local: XY[] = []
  for (let i=0;i<values.length;i+=2) {
    const a=values[i]-x, b=values[i+1]-y
    local.push([(a*dx+b*dy)/(length*length),(b*dx-a*dy)/length])
  }
  return {id:element.id,start,end,local}
}

// Return screen-plane vertices in the same units as the socket positions.
// Call after Puppet.update. No per-profile correction or independent snapping.
export function projectProxy(proxy: Proxy, puppet: Puppet) {
  const {x,y} = puppet.socket(proxy.start)
  const tip = puppet.socket(proxy.end)
  const dx = tip.x-x, dy = tip.y-y
  const scale = puppet.world.scale.x*puppet.pose.scale.x
  const size = Math.hypot(dx,dy)
  const across = size > 1e-6 ? scale/size : 0
  return proxy.local.map(([along,normal])=>({
    x:x+along*dx+normal*dy*across, y:y+along*dy-normal*dx*across,
  }))
}
