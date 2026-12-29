import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { CombatEffect, SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import type { GmActionRange } from '@vagabond/domain/gm-action-range'
import type { GmAreaGeometry, GmEncounter, GmTable, GmToken } from '@vagabond/domain/gm-table'
import type { GmPublicScene } from '@vagabond/domain/gm-presentation'
import { gmAreaBounds, gmActionField } from './gm-map-geometry'

export type Cue = { field: SpatialEffect; audience?: SpatialEffect; aimedAt?: number }
export type AreaPlayback = { area: GmAreaGeometry; type: CombatEffect['damageType']; wall: boolean }

// A resisted attack may still hurt, and a weak hit may deal zero after
// mitigation. Compare the committed recipients without transmitting HP.
export function confirmedRecipients(events: StagedEffect[], before: GmTable, after: GmTable, session: number, board: GmEncounter) {
  const next = after.sessions.find(s => s.id === session)?.encounters.find(e => e.id === board.id)
  const lost = (id: number) => {
    const t = board.tokens.find(token => token.id === id)
    if (!t) return false
    const hp = (table: GmTable, scene?: GmEncounter) => t.heroId !== undefined
      ? table.heroes.find(hero => hero.id === t.heroId)?.hp
      : scene?.enemies.find(enemy => enemy.id === t.enemyId)?.hp
    const from = hp(before, board), to = hp(after, next)
    return from != null && to != null && to < from
  }
  return events.map(event => ['damage', 'weak', 'resist'].includes(event.result)
    ? { ...event, hurt: event.targets.filter(lost) } : event)
}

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
  const bounds = range.area === 'cone' && aim && gmAreaBounds({
    tool:'cone', origin, end:aim, steps:range.deliverySteps ?? 0, widthSteps:range.widthSteps ?? 0,
    heightSteps:0, sizeFeet:range.deliverySteps === undefined ? range.size : undefined,
  })
  const field: SpatialEffect = {
    ...(bounds && aim && {cone:{aim:{x:aim.x,y:aim.y},length:bounds.width,width:bounds.height}}),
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

// A direct inspector confirmation can have a recipient but no map click.
// Use the first confirmed recipient as the direction only for a cone action.
// The public view must already know both endpoints.
export function recipientCone(board: GmEncounter, scene: GmPublicScene | undefined, range: GmActionRange | undefined, event?: Pick<CombatEffect, 'attacker' | 'targets' | 'visual'>) {
  if (range?.area !== 'cone' || !event || event.visual) return
  const source = board.tokens.find(t => t.id === event.attacker)
  const target = board.tokens.find(t => t.id === event.targets[0])
  if (!source || !target || source === target) return
  const known = [source, target].every(t => t.publication?.showEffects !== false &&
    scene?.tokens.some(p => p.id === t.id && !p.conditions?.includes('invisible')))
  const cue = effectField(board, known ? scene : undefined, source, range, target)
  return cue && { ...cue, aimedAt: target.id }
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
export type StagedEffect = CombatEffect & Pick<Cue, 'audience' | 'aimedAt'>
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
