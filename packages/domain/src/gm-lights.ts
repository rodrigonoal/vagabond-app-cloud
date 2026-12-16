import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmTokenFacing } from './gm-facing'
import { gmTraceMovement } from './gm-path'
import { gmAreaCoverage } from './gm-area-geometry'
import { gmActionCellDistance } from './gm-action-range'
import { rangeLimits } from './gear'
import { lightBand } from './light-items'
import type { GmLightSource, HeldLight } from './light-items'
import type { GmToken } from './gm-table'
import { reliefIndex, reliefVectors, reliefDirections } from './gm-relief'
import type { GmConditionLight, GmRelief } from './gm-relief'

export type LightCarrier = Pick<
  GmToken,
  'id' | 'x' | 'y' | 'width' | 'height' | 'footprint' | 'facing' | 'symbol' | 'terrain' | 'scenery' | 'lights' | 'door'
> & { kind: string }
export function activeLights(lights?: GmLightSource[], held?: HeldLight[]) {
  return lights?.filter((l) => l.on && (!l.slot || held?.some((s) => s.id === l.id && s.slot === l.slot))) ?? []
}
// Public, visual references into the list of active sources. Off and stored
// items have no entry. The actual inventory and GM bindings remain private.
export type LitHands = Partial<Record<'right' | 'left', number>>
export function litHands(active: GmLightSource[]): LitHands | undefined {
  const result: LitHands = {}
  for (const [index, { slot }] of active.entries()) {
    if (slot === 'left' || slot === 'right') result[slot] = index
  }
  return result.left !== undefined || result.right !== undefined ? result : undefined
}

export type LitCell = { condition: GmConditionLight; sun: boolean; moon: boolean; count: number }
export type LightField = {
  cells: LitCell[]
  at: (p: GmPoint) => LitCell
  emitters: { carrier: number; origin: GmPoint; source: GmLightSource; feet: number; cells: number[] }[]
}
// Measure before projection, using the same Close diagonals and circular
// Near range as action targeting. Illumination never changes sight or rolls.
export function illumination(
  columns: number,
  rows: number,
  tokens: readonly LightCarrier[],
  relief?: GmRelief,
  ambient: GmConditionLight = 'lit',
  dim?: GmPoint[],
): LightField {
  const cells: LitCell[] = Array.from({ length: columns * rows }, () => ({
    condition: ambient,
    sun: false,
    moon: false,
    count: 0,
  }))
  const index = ({ x, y }: GmPoint) => y * columns + x
  for (const p of dim ?? []) if (cells[index(p)]) cells[index(p)].condition = 'dim'
  const paths = lightPaths(columns, tokens, relief)
  const at = relief?.length ? reliefIndex(relief) : undefined
  const emitters: LightField['emitters'] = []
  const sources = tokens.filter((t) => t.lights?.some((s) => s.on))
  for (const t of sources) {
    const footprint = gmFootprintCells(t)
    const center = { x: t.x + ((t.width ?? 1) - 1) / 2, y: t.y + ((t.height ?? 1) - 1) / 2 }
    const d = (p: GmPoint) => Math.hypot(p.x - center.x, p.y - center.y)
    const origin = footprint.reduce((best, p) => (d(p) < d(best) ? p : best))
    const reaches = paths(origin, footprint)
    for (const source of t.lights ?? []) {
      const [dx, dy] =
        reliefVectors[
          reliefDirections.indexOf(
            source.id === 'bullseye-lantern' ? gmTokenFacing(t) : (source.direction ?? gmTokenFacing(t)),
          )
        ]
      const band = lightBand(source.id) ?? source.band
      if (!band || !source.on || (source.id === 'bullseye-lantern' && !source.beam)) continue
      const feet = rangeLimits[band]
      const beam =
        source.beam &&
        gmAreaCoverage({
          tool: source.beam,
          origin,
          end: { x: origin.x + dx, y: origin.y + dy },
          steps: 0,
          widthSteps: 0,
          heightSteps: 0,
          sizeFeet: feet,
        })
      const covered: number[] = []
      for (let i = 0; i < cells.length; i++) {
        const p = { x: i % columns, y: Math.floor(i / columns) }
        const distance = gmActionCellDistance([origin], p, at)
        if (distance > feet || (beam && distance && !beam(p))) continue
        if (!reaches(p)) continue
        covered.push(i)
        const cell = cells[i]
        cell.condition = 'lit'
        cell.count++
        cell.sun ||= source.id === 'sunrod' && distance <= rangeLimits.close
        cell.moon ||= ['moon', 'torch-frigidflame', 'moonlit-blade'].includes(source.id)
      }
      emitters.push({ carrier: t.id, origin, source, feet, cells: covered })
    }
  }
  return { cells, emitters, at: (p) => cells[index(p)] ?? { condition: ambient, sun: false, moon: false, count: 0 } }
}
// Shared grid ray for cosmetic spill and real sources. Ignore a fixture’s own base.
export function lightWalls(columns: number, tokens: readonly LightCarrier[]) {
  const index = ({ x, y }: GmPoint) => y * columns + x
  const walls = new Set<number>()
  for (const t of tokens)
    if (
      t.kind === 'object' &&
      t.door !== 'open' &&
      (t.terrain === 'wall' || (t.symbol === 'wall' && !t.terrain) || t.door === 'closed' || t.door === 'locked')
    ) {
      for (const p of gmFootprintCells(t)) walls.add(index(p))
    }

  return walls
}

export function lightPaths(columns: number, tokens: readonly LightCarrier[], relief?: GmRelief) {
  const index = ({ x, y }: GmPoint) => y * columns + x
  const floor = reliefIndex(relief)
  const walls = lightWalls(columns, tokens)
  return (origin: GmPoint, footprint: GmPoint[]) => {
    const body = new Set(footprint.map(index))
    const start = floor(origin.x, origin.y)?.level ?? 0
    return (p: GmPoint) => {
      // A ridge higher than both ends casts a shadow. No eye-height or cover rules.
      const i = index(p)
      const level = Math.max(start, floor(p.x, p.y)?.level ?? 0)
      function opaque(q: GmPoint) {
        const k = index(q)
        return i !== k && !body.has(k) && (walls.has(k) || (floor(q.x, q.y)?.level ?? 0) > level)
      }
      return Number.isFinite(
        gmTraceMovement(
          origin,
          [],
          p,
          (q) => ({ blocked: opaque(q) }),
          undefined,
          (a, b) => ({
            blocked: a.x !== b.x && a.y !== b.y && opaque({ x: a.x, y: b.y }) && opaque({ x: b.x, y: a.y }),
          }),
        ).cost,
      )
    }
  }
}
