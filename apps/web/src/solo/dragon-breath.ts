import { feetPerSquare } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { deliveryIncrement } from '@vagabond/domain/spell-calculator'
import type { GmArea } from '../sheet/gm-map-geometry'

export type BreathCharge = { enemy: number; aim?: GmPoint; cooldown?: 4 | 6; lastCheck?: number }
export type DragonColor = 'red' | 'black'
export type BreathArea = { origin: GmPoint; end: GmPoint; acid?: true }
const length = rangeLimits.near / feetPerSquare

export function namedDragonColor(enemy: Pick<GmEnemy, 'profileId' | 'name'>): DragonColor | undefined {
  if (enemy.profileId !== 'dragon-hatchling') return
  if (/\b(?:negr[oa]|black)\b/i.test(enemy.name)) return 'black'
  if (/\b(?:vermelh[oa]|red)\b/i.test(enemy.name)) return 'red'
}

export function breathDrawing(area: BreathArea): GmArea {
  const tool = area.acid ? 'line' : 'cone'
  const { base, step } = deliveryIncrement[tool]
  return { ...area, tool, steps: (rangeLimits.near - base) / step, widthSteps: 0, heightSteps: 0 }
}

function breathPoints({ origin, end, acid }: BreathArea) {
  const d = Math.hypot(end.x - origin.x, end.y - origin.y)
  const x = (end.x - origin.x) / d
  const y = (end.y - origin.y) / d
  const forward = .5 / Math.max(Math.abs(x), Math.abs(y))
  const start = { x: origin.x + .5 + x * forward, y: origin.y + .5 + y * forward }
  const far = { x: start.x + x * length, y: start.y + y * length }
  const spread = acid ? 0.5 : length / 2
  const sideA = { x: far.x - y * spread, y: far.y + x * spread }
  const sideB = { x: far.x + y * spread, y: far.y - x * spread }
  return acid ? [{ x: start.x - y * spread, y: start.y + x * spread }, sideA, sideB,
    { x: start.x + y * spread, y: start.y - x * spread }] : [start, sideA, sideB]
}

function footprintInBreath(points: GmPoint[], token: GmToken) {
  const left = token.x
  const top = token.y
  const right = left + (token.width ?? 1)
  const bottom = top + (token.height ?? 1)
  const corners = [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }]
  const normals = points.map((point, index) => {
    const vertex = points[(index + 1) % points.length]!
    return { x: point.y - vertex.y, y: vertex.x - point.x }
  })
  return [{ x: 1, y: 0 }, { x: 0, y: 1 }, ...normals].every(axis => {
    const project = (point: GmPoint) => point.x * axis.x + point.y * axis.y
    const a = points.map(project)
    const b = corners.map(project)
    return Math.max(...a) > Math.min(...b) && Math.max(...b) > Math.min(...a)
  })
}

export function targetsInBreath<T extends { id: number; token: GmToken }>(area: BreathArea, targets: readonly T[]) {
  const shape = breathPoints(area)
  return targets.filter(target => footprintInBreath(shape, target.token)).map(target => target.id)
}

export function aimBreath<T extends { id: number; token: GmToken }>(token: GmToken, targets: readonly T[], color: DragonColor) {
  const origin = { x: token.x, y: token.y }
  const directions = targets.flatMap(({ token: target }) => {
    const center = { x: target.x + Math.floor(((target.width ?? 1) - 1) / 2), y: target.y + Math.floor(((target.height ?? 1) - 1) / 2) }
    return center.x === origin.x && center.y === origin.y ? [] : [center]
  })
  // Try aiming at each target and between consecutive targets.
  const angles = directions.map(point => Math.atan2(point.y - origin.y, point.x - origin.x))
  const bisectors = angles.flatMap((angle, index) => angles.slice(index + 1).map(next =>
    angle + Math.atan2(Math.sin(next - angle), Math.cos(next - angle)) / 2))
  const areaFor = (angle: number) => ({ origin, end: { x: origin.x + Math.cos(angle), y: origin.y + Math.sin(angle) } })
  return [...directions.map(end => ({ origin, end })), ...bisectors.map(areaFor)]
    .map(candidate => {
      const area: BreathArea = color === 'black' ? { ...candidate, acid: true } : candidate
      return { area, targets: targetsInBreath(area, targets) }
    }).sort((a, b) => b.targets.length - a.targets.length).find(plan => plan.targets.length > 0)
}
