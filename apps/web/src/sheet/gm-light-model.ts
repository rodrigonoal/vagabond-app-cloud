import { feetPerSquare } from '@vagabond/domain/distance'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import type { LightCarrier, LightField } from '@vagabond/domain/gm-lights'
import { reliefDirections, reliefVectors } from '@vagabond/domain/gm-relief'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { lightPixel } from '../art/hand-light'
import type { Ground } from './GmRelief'
import { masks } from './gm-emission'

type Emitter = LightField['emitters'][number]

export function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const fixturePixels: Record<string, [number, number]> = {
  fireplace: [44.5, 55],
  fire: [30.5, 33],
  cookpot: [31.5, 50],
  grainHearth: [40, 36],
  altar: [45.5, 5.5],
  streetlamp: [40, 35.5],
  pierLamp: [20, 23],
}

// Ground projection of the luminous part of a plate. Keep the tactical
// origin in its occupied square even when a hearth spans two squares.
export function fixturePosition(a: LightCarrier) {
  const prop = a.scenery && gmScenery[a.scenery]
  const boxes = a.scenery && masks[a.scenery]
  const box = boxes?.length === 1 ? boxes[0] : undefined
  // The hearth burns at the logs, below the centre of its tall mask.
  const pixel = a.scenery && fixturePixels[a.scenery]
  const cx = pixel?.[0] ?? (box ? (box[0] + box[2] + 1) / 2 : 0)
  const cy = pixel?.[1] ?? (box ? (box[1] + box[3] + 1) / 2 : 0)
  const dx = prop && box ? (cx / prop.native[0] - prop.anchor[0]) * prop.width : 0
  const lift = prop && box ? (prop.anchor[1] - cy / prop.native[1]) * prop.height : 0.6
  return {
    x: a.x + (a.width ?? 1) / 2 + (a.mirrored ? -dx : dx),
    y: a.y + (a.height ?? 1) - 0.5,
    lift: Math.max(0.18, lift),
  }
}

export function lightPosition(actor: LightCarrier, { origin, source }: Emitter) {
  const handheld: 'torch' | 'lantern' | undefined = source.id.startsWith('torch-')
    ? 'torch'
    : source.id.endsWith('lantern') || source.id === 'lamp'
      ? 'lantern'
      : undefined
  const candle = source.id.startsWith('candle') && !(actor.scenery && masks[actor.scenery])
  const style = source.appearance ?? handheld ?? (candle ? 'flame' : undefined)
  const fixed = actor.kind === 'light'
  const [dx, dy] = reliefVectors[reliefDirections.indexOf(gmTokenFacing(actor))]
  const offset = !fixed && style && style !== 'none'
  const point =
    !offset && actor.scenery && masks[actor.scenery]?.length === 1
      ? fixturePosition(actor)
      : {
          x: origin.x + 0.5 + (offset ? dx * 0.43 + dy * 0.32 : 0),
          y: origin.y + 0.5 + (offset ? dy * 0.36 : 0),
          lift: fixed ? 0.25 : 0.72,
        }
  return { ...point, handheld, style }
}

// Upright icons are centred on the plate. Measure from that centre to
// the luminous pixel. Both the free prop and the held variant use the
// same original torch and lantern plates.
export const portableWidth = 0.29
export function iconRise(fixed: boolean, portable: boolean) {
  return fixed ? 0.14 : portable ? 0.32 : 0.74
}
export function projectedSource(actor: LightCarrier, emitter: Emitter, ground: Ground) {
  const { handheld, style, x, y, lift } = lightPosition(actor, emitter)
  const base = ground.base(actor, actor)
  if (handheld || style === 'flame') {
    const [w, h] = handheld === 'lantern' ? [17, 28] : [18, 44]
    const [cx, cy] = handheld ? lightPixel[handheld] : [w / 2, h / 2]
    const rise = iconRise(actor.kind === 'light', !!handheld)
    const wick = !handheld && style === 'flame' ? (0.3 / 0.69) * 0.3 : 0
    return {
      x: x + ((cx - w / 2) * portableWidth) / w,
      y: y - base + (((cy - h / 2) * portableWidth) / w + wick - rise) / ground.pitch,
    }
  }
  if (actor.scenery && fixturePixels[actor.scenery] && !emitter.source.appearance)
    return { x, y: actor.y + (actor.height ?? 1) * 0.91 - base - lift / ground.pitch }
}

export function visualLights(field: Pick<LightField,'emitters'>, actors: readonly LightCarrier[]) {
  return field.emitters.map((e, index) => {
    const actor = actors.find((a) => a.id === e.carrier)!
    const { x, y, lift } = lightPosition(actor, e)
    return { id: e.carrier, x, y, lift, radius: e.feet / feetPerSquare, color: e.source.color ?? '', index }
  })
}

// Visual falloff has no bearing on the list of affected squares.
export function falloff(distance: number, radius: number) {
  const edge = radius === 1 ? Math.SQRT2 + 0.4 : radius + 0.8
  const t = Math.min(1, distance / edge)
  return smooth(1, 0, t) * (1 + 1.35 * t * t)
}

// Distance to the receiving plane relative to the brightest point directly
// beneath the lamp. Elevation changes the reach without moving the peak.
export function lightDistance(horizontalSquared: number, lift: number, drop: number) {
  return Math.sqrt(horizontalSquared + drop * drop + 2 * lift * Math.max(0, drop))
}

export type CastLamp = {
  id: number
  x: number
  y: number
  radius: number
  level: number
  lift: number
  covered?: Set<number>
  transmission?: (x:number,y:number,level:number)=>number
}
export function castShadow(lamps: CastLamp[], cells: number[], x: number, y: number, level: number, tall: number) {
  let total = 0
  let best: { angle: number; strength: number; length: number; id: number } | undefined
  for (const lamp of lamps) {
    if (lamp.covered && !cells.some((i) => lamp.covered!.has(i))) continue
    const dx = x - lamp.x,
      dy = y - lamp.y
    const distance = Math.hypot(dx, dy)
    const drop = lamp.level - level
    const strength = falloff(lightDistance(distance * distance, lamp.lift, drop*.4), lamp.radius)
      * (lamp.transmission?.(x,y,level) ?? 1)
    if (strength <= 0) continue
    total += strength
    if (distance < 0.08 || strength < 0.045 || strength <= (best?.strength ?? 0)) continue
    // A higher lamp shortens the projection. Bound grazing rays from
    // low flames so they can't cover an entire corridor.
    const slope = distance / Math.max(0.55, 1 + lamp.lift + drop*.4)
    const length = (1.48 * tall * slope) / (1 + slope)
    best = { angle: (Math.atan2(dy, dx) * 180) / Math.PI, strength, length, id: lamp.id }
  }
  if (best) return { ...best, opacity: (0.48 * Math.sqrt(best.strength) * best.strength) / total }
}
