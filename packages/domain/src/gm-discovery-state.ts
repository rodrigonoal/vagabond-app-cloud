import { gmFootprintsOverlap } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmTraceMovement } from './gm-path'
import type { GmEncounter, GmToken } from './gm-table'
import { gmRuleTables } from '@vagabond/rulebook/gm-rule-tables'

export const trapTable = gmRuleTables.find((t) => t.id === 'armadilhas')!
export const discoveryLimit = 64
export const discoveryKinds = ['treasure', 'item', 'trap'] as const
export type GmDiscovery = GmPoint & {
  id: number
  host?: number
  width: number
  height: number
  kind: (typeof discoveryKinds)[number]
  title: string
  notes?: string
  state: 'hidden' | 'found' | 'collected' | 'triggered' | 'disarmed'
  revealed?: boolean
  rule?: number
  triggeredBy?: number
  pending?: boolean
  source?: 'table' | 'catalog' | 'formula' | 'relic' | 'hazard'
  itemId?: string
  roll?: string
}
export type GmPublicDiscovery = Pick<GmDiscovery, 'x' | 'y' | 'width' | 'height' | 'kind' | 'title'>
export function publicDiscoveries(board: Pick<GmEncounter, 'discoveries'>) {
  const discoveries = board.discoveries
    ?.filter((d) => d.revealed === true)
    .map(({ x, y, width, height, kind, title }): GmPublicDiscovery => ({ x, y, width, height, kind, title }))
  // Keep even the presence or count of secrets out of the public protocol.
  return discoveries?.length ? { discoveries } : {}
}
export function fitsDiscovery(d: GmDiscovery, board: { columns: number; rows: number }) {
  return (
    d.x >= 0 &&
    d.y >= 0 &&
    d.width >= 1 &&
    d.height >= 1 &&
    d.x + d.width <= board.columns &&
    d.y + d.height <= board.rows
  )
}
export function validDiscovery(value: unknown, columns: number, rows: number): value is GmDiscovery {
  if (!value || typeof value !== 'object') return false
  const d = value as GmDiscovery
  const text = (s: unknown, n: number) => typeof s === 'string' && s.length <= n
  const id = (n: number) => Number.isSafeInteger(n) && n > 0
  return (
    id(d.id) &&
    [d.x, d.y, d.width, d.height].every(Number.isSafeInteger) &&
    fitsDiscovery(d, { columns, rows }) &&
    discoveryKinds.includes(d.kind) &&
    text(d.title, 160) &&
    !!d.title.trim() &&
    (d.host === undefined || id(d.host)) &&
    (d.triggeredBy === undefined || id(d.triggeredBy)) &&
    (d.notes === undefined || text(d.notes, 1600)) &&
    (d.itemId === undefined || text(d.itemId, 128)) &&
    (d.roll === undefined || text(d.roll, 400)) &&
    (d.source === undefined || ['catalog', 'table', 'formula', 'relic', 'hazard'].includes(d.source)) &&
    (d.revealed === undefined || typeof d.revealed === 'boolean') &&
    (d.pending === undefined || (d.pending === true && d.state === 'triggered')) &&
    (d.kind === 'trap'
      ? ['hidden', 'found', 'triggered', 'disarmed'].includes(d.state) && trapTable.rows.some((t) => t.first === d.rule)
      : ['hidden', 'found', 'collected'].includes(d.state) && d.rule === undefined)
  )
}
// A moved container carries its contents. If it is removed leave a cache on its
// old square, detached so a future marker cannot inherit the same ID.
export function syncDiscoveryHosts(board: GmEncounter) {
  if (!board.discoveries?.length) return board
  let changed = false
  const discoveries = board.discoveries.map((d) => {
    if (!d.host) return d
    const host = board.tokens.find((t) => t.id === d.host && t.kind === 'object')
    if (host && host.x === d.x && host.y === d.y) return d
    changed = true
    return host ? { ...d, x: host.x, y: host.y } : { ...d, host: undefined }
  })
  return changed ? { ...board, discoveries } : board
}
// Called only within the committed movement transaction. Neither pathfinding
// nor terrain evaluation consults this layer. Entry into any occupied cell counts.
export function triggerDiscoveries<T extends Pick<GmEncounter, 'grid' | 'discoveries'>>(
  board: T,
  actor: GmToken,
  via: readonly GmPoint[],
  end: GmPoint,
  landingOnly=false,
): T {
  if (actor.kind === 'object' || board.grid?.mode === 'hex' || !board.discoveries?.length) return board
  const armed = board.discoveries.filter((d) => d.kind === 'trap' && (d.state === 'hidden' || d.state === 'found'))
  if (!armed.length) return board
  const hit = new Set<number>()
  let previous = actor
  gmTraceMovement(actor, via, end, undefined, (point) => {
    if(landingOnly&&(point.x!==end.x||point.y!==end.y))return
    const current = { ...actor, x: point.x, y: point.y }
    for (const trap of armed)
      if (!gmFootprintsOverlap(previous, trap) && gmFootprintsOverlap(current, trap)) hit.add(trap.id)
    previous = current
  })
  if (!hit.size) return board
  return {
    ...board,
    discoveries: board.discoveries.map((d): GmDiscovery =>
      hit.has(d.id) ? { ...d, state: 'triggered', triggeredBy: actor.id, pending: true } : d,
    ),
  }
}
