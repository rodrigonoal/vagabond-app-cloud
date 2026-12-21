import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { CombatEffect, SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import type { GmActionRange } from '@vagabond/domain/gm-action-range'
import type { GmAreaGeometry, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { GmPublicScene } from '@vagabond/domain/gm-presentation'
import { gmActionField } from './gm-map-geometry'

export type Cue = { field: SpatialEffect; audience?: SpatialEffect }
export type AreaPlayback = { area: GmAreaGeometry; type: CombatEffect['damageType']; wall: boolean }

// Recast sight against only disclosed obstructions. Never transmit a stencil
// with holes identifying private walls, targets or unpublished terrain.
export function effectField(
  board: GmEncounter,
  scene: GmPublicScene | undefined,
  actor: GmToken,
  range: GmActionRange,
  aim: GmPoint | undefined,
  wall = false,
  known?: GmPoint[],
): Cue | undefined {
  if (!range.area || board.grid?.mode === 'hex') return
  const origin = range.centered === 'chosen' ? aim : actor
  if (!origin) return
  const result = known ? { cells: known, hasArea: true } : gmActionField(board, actor, range, aim)
  if (!result.hasArea || !result.cells.length) return
  const field: SpatialEffect = {
    shape: wall ? 'wall' : range.area,
    origin: { x: origin.x, y: origin.y },
    cells: result.cells,
  }
  if (!scene) return { field }
  const tokens: GmToken[] = scene.tokens.flatMap((t) =>
    t.kind === 'object' ? [{ ...t, kind: 'object' as const, name: '' }] : [],
  )
  const disclosed = gmActionField({ ...scene.grid, tokens, relief: scene.relief }, actor, range, aim)
  return {
    field,
    audience: disclosed.hasArea && disclosed.cells.length ? { ...field, cells: disclosed.cells } : undefined,
  }
}

export function hazardField(board: GmEncounter, scene: GmPublicScene | undefined, { area, wall }: AreaPlayback) {
  const marker: GmToken = { id: 0, name: '', kind: 'object', symbol: 'wall', color: 'amber', ...area.origin }
  return effectField(
    board,
    scene,
    marker,
    { feet: null, area: area.tool, centered: 'actor', size: 0, deliverySteps: area.steps, widthSteps: area.widthSteps },
    area.end,
    wall,
  )
}
export type StagedEffect = CombatEffect & { audience?: SpatialEffect }
export function stageArea(events: CombatEffect[], cue?: Cue, type?: CombatEffect['damageType']): StagedEffect[] {
  // Only an explicit GM playback may use an anonymous origin. A resolution
  // with no actor on the map must not expose its private aiming point.
  if (!cue || !events.length || events.every(event => event.visual && event.result === 'miss')) return events
  const attacker = events[0].attacker
  const cues = events.flatMap(event => event.cues ?? []).filter(cue => cue === 'tap' || cue === 'sorcerer-quickening')
  return [
    { attacker, ...(cues.length && {cues:[...new Set(cues)]}),
      ...(events[0].visual && {visual:events[0].visual, mode:events[0].mode, method:events[0].method}),
      ...(events[0].gesture && {gesture: events[0].gesture, hand: events[0].hand}),
      targets: [], damageType: type ?? events[0]?.damageType ?? 'magic', result: 'contact', ...cue },
    ...events.filter(event => event.targets.length).map((e) => ({ ...e, delivery: 'wave' as const })),
  ]
}
