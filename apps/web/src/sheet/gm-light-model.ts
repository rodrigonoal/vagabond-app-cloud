import { feetPerSquare } from '@vagabond/domain/distance'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import type { LightCarrier, LightField } from '@vagabond/domain/gm-lights'
import { reliefDirections, reliefVectors } from '@vagabond/domain/gm-relief'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { masks } from './gm-emission'

type Emitter = LightField['emitters'][number]

export function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Ground projection of the luminous part of a plate. Keep the tactical
// origin in its occupied square even when a hearth spans two squares.
export function fixturePosition(a: LightCarrier) {
  const prop = a.scenery && gmScenery[a.scenery]
  const boxes = a.scenery && masks[a.scenery]
  const box = boxes?.length === 1 ? boxes[0] : undefined
  const dx = prop && box ? ((box[0] + box[2] + 1) / (2 * prop.native[0]) - prop.anchor[0]) * prop.width : 0
  const lift = prop && box ? (prop.anchor[1] - (box[1] + box[3] + 1) / (2 * prop.native[1])) * prop.height : 0.6
  return {
    x: a.x + (a.width ?? 1) / 2 + (a.mirrored ? -dx : dx),
    y: a.y + (a.height ?? 1) - 0.5,
    lift: Math.max(0.18, lift),
  }
}

export function lightPosition(actor: LightCarrier, { origin, source }: Emitter) {
  const handheld = source.id.startsWith('torch-')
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

export function visualLights(field: LightField, actors: readonly LightCarrier[]) {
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
  covered: Set<number>
}
export function castShadow(lamps: CastLamp[], cells: number[], x: number, y: number, level: number, tall: number) {
  let total = 0
  let best: { angle: number; strength: number; length: number; id: number } | undefined
  for (const lamp of lamps) {
    if (!cells.some((i) => lamp.covered.has(i))) continue
    const dx = x - lamp.x,
      dy = y - lamp.y
    const distance = Math.hypot(dx, dy)
    const drop = lamp.level - level
    const strength = falloff(lightDistance(distance * distance, lamp.lift, drop), lamp.radius)
    if (strength <= 0) continue
    total += strength
    if (distance < 0.08 || strength < 0.045 || strength <= (best?.strength ?? 0)) continue
    // A higher lamp shortens the projection. Bound grazing rays from
    // low flames so they can't cover an entire corridor.
    const slope = distance / Math.max(0.55, 1 + lamp.lift + drop)
    const length = (1.48 * tall * slope) / (1 + slope)
    best = { angle: (Math.atan2(dy, dx) * 180) / Math.PI, strength, length, id: lamp.id }
  }
  if (best) return { ...best, opacity: (0.48 * Math.sqrt(best.strength) * best.strength) / total }
}
