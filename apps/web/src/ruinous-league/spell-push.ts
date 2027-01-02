import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmTerrainAt } from '@vagabond/domain/gm-movement'
import { gmFootprintCenter, gmTraceMovement } from '@vagabond/domain/gm-path'
import { canPlaceToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain } from './enemy-antimagic'

export const isLeaguePushSpell = (spell: string) => spell === 'aqua' || spell === 'gust'

// Gust increases both limits with each Mana. Aqua buys them separately.
export const pushSizeLimit = (request: { spell: string; pushSizeSteps?: number; pushDistanceSteps?: number }) =>
  Math.min(5, (request.spell === 'gust' ? request.pushDistanceSteps : request.pushSizeSteps) ?? 0)

export type SpellPush = { target: number; kind: 'hero' | 'enemy'; to: GmPoint; feet: number }

export function leaguePushDestination(board: GmEncounter, origin: GmToken, target: GmToken, maximum: number, fallen: ReadonlySet<number>, pull = false) {
  if (board.grid?.mode === 'hex' || origin.id === target.id) return
  const caster = gmFootprintCenter(origin)
  const center = gmFootprintCenter(target)
  const dx = center.x - caster.x
  const dy = center.y - caster.y
  if (dx === 0 && dy === 0) return
  // Follow the nearest grid direction. A five-foot push can only reach a cardinal cell.
  const angle = Math.atan2(dy, dx)
  const sectors = maximum < Math.SQRT2 * feetPerSquare ? 4 : 8
  const sector = 2 * Math.PI / sectors
  const heading = Math.round(angle / sector) * sector
  const step = { x: Math.round(Math.cos(heading)), y: Math.round(Math.sin(heading)) }
  const feetPerStep = Math.hypot(step.x, step.y) * feetPerSquare
  const terrain = leagueCombatTerrain(board).tokens.filter(({ kind }) => kind === 'object')
  const blockers = board.tokens.filter((token) => token.id !== target.id && token.kind !== 'object'
    && (token.enemyId === undefined || !board.enemies.some(({ id, hp }) => id === token.enemyId && hp <= 0))
    && (token.heroId === undefined || !fallen.has(token.heroId)))
  const blocked = ({ x, y }: GmPoint) => !canPlaceToken(board, x, y)
    || !canPlaceToken(board, x + (target.width ?? 1) - 1, y + (target.height ?? 1) - 1)
    || gmTerrainAt(terrain, target, { x, y }, { movementMode: 'walk', treadsLightly: true }).wall
    || blockers.some((token) => gmFootprintsOverlap(token, { ...target, x, y }))
  let to = { x: target.x, y: target.y }
  let feet = 0
  while (feet + (pull ? feetPerSquare : feetPerStep) <= maximum) {
    // A tongue follows the line back to its source, including off-axis
    // targets. The source footprint itself is always a blocker.
    const distance = Math.max(Math.abs(dx), Math.abs(dy))
    const offset = Math.max(Math.abs(to.x - target.x), Math.abs(to.y - target.y)) + 1
    const next = pull
      ? { x: target.x - Math.round(dx * offset / distance), y: target.y - Math.round(dy * offset / distance) }
      : { x: to.x + step.x, y: to.y + step.y }
    if (next.x !== to.x && next.y !== to.y && (blocked({ x: next.x, y: to.y }) || blocked({ x: to.x, y: next.y }))) break
    const trace = gmTraceMovement({ ...target, ...to }, [], next, (point) => ({ blocked: blocked(point) }))
    if (!Number.isFinite(trace.cost) || feet + trace.distance > maximum || !trace.distance) break
    to = next
    feet += trace.distance
  }
  return feet > 0 ? { to, feet } : undefined
}
