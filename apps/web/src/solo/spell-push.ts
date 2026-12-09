import { gmCellCenter, gmFootprintCells, gmFootprintsOverlap, gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmFootprintCenter } from '@vagabond/domain/gm-path'
import { itemById } from '@vagabond/domain/gear'
import { canPlaceToken, moveGmToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { CombatMovement } from './combat-movement'
import { spellTargetLevel } from './spell-effects'

export function gustTargetLevel(board: GmEncounter, target: GmToken, levels: readonly (number | null)[]) {
  return target.kind === 'object' ? undefined : spellTargetLevel(board, target, levels)
}

export function aquaPushSize(board: GmEncounter, target: GmToken, levels: readonly (number | null)[]) {
  return target.kind === 'object' && target.item ? itemById.get(target.item.id)?.slots ?? undefined : gustTargetLevel(board, target, levels)
}

function pushStep(point: GmPoint, direction: GmPoint, hex: boolean): GmPoint {
  if (!hex) {
    const scale = Math.max(Math.abs(direction.x), Math.abs(direction.y))
    return { x: point.x + Math.sign(direction.x) * Math.round(Math.abs(direction.x) / scale),
      y: point.y + Math.sign(direction.y) * Math.round(Math.abs(direction.y) / scale) }
  }
  const center = gmCellCenter({ x: point.x, y: point.y + 2 }, true)
  let best = point
  let score = -Infinity
  for (let y = point.y - 1; y <= point.y + 1; y++) for (let x = point.x - 1; x <= point.x + 1; x++) {
    if (gmGridSteps(point, { x, y }, true) !== 1) continue
    const adjacent = gmCellCenter({ x, y: y + 2 }, true)
    const projection = (adjacent.x - center.x) * direction.x + (adjacent.y - center.y) * direction.y
    if (projection > score) { best = { x, y }; score = projection }
  }
  return best
}

function pushDestination(board: GmEncounter, target: GmToken, direction: GmPoint, squares: number, movement?: CombatMovement) {
  const hex = board.grid?.mode === 'hex'
  const blockers = board.tokens.filter(token => token.id !== target.id
    && !board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp <= 0))
  let resting: GmPoint = target
  for (let step = 0; step < squares; step++) {
    const next = pushStep(resting, direction, hex)
    const footprint = { ...target, ...next }
    if (gmFootprintCells(footprint, hex).some(cell => !canPlaceToken(board, cell.x, cell.y) || movement?.terrain[`${cell.x},${cell.y}`] === 'wall')
      || blockers.some(blocker => gmFootprintsOverlap(footprint, blocker, hex))) break
    resting = next
  }
  return resting
}

export function pushGust(board: GmEncounter, origin: GmPoint, targets: readonly number[], limit: number, squares: number,
  levels: readonly (number | null)[], movement?: CombatMovement, sizeForTarget = gustTargetLevel) {
  const hex = board.grid?.mode === 'hex'
  const source = hex ? gmCellCenter(origin, true) : gmFootprintCenter(origin)
  const pushes = board.tokens.flatMap(token => {
    if (!targets.includes(token.id)) return []
    const level = sizeForTarget(board, token, levels)
    if (level === undefined || level > limit) return []
    const target = hex ? gmCellCenter(token, true) : gmFootprintCenter(token)
    const direction = { x: target.x - source.x, y: target.y - source.y }
    const distance = Math.hypot(direction.x, direction.y)
    return distance ? [{ token, direction, distance }] : []
  }).sort((a, b) => b.distance - a.distance)
  return pushes.reduce((moved, { token, direction }) => {
    const destination = pushDestination(moved, token, direction, squares, movement)
    return moveGmToken(moved, token.id, destination.x, destination.y)
  }, board)
}
