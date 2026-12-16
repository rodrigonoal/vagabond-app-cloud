import type { GmPoint } from './gm-grid'
import type { GmEncounterState, GmToken } from './gm-table'
import { gmCenterAnchor, gmFootprintCenter } from './gm-path'
import { gmRotateFootprint } from './gm-footprint'

export const gmFacings = ['north', 'east', 'south', 'west'] as const
export type GmFacing = typeof gmFacings[number]

export function gmTokenFacing(token: Pick<GmToken, 'width' | 'height' | 'facing'>) {
  return token.facing ?? ((token.width ?? 1) > (token.height ?? 1) ? 'east' : 'north')
}
export const gmTurnFacing = (facing: GmFacing, turn: -1 | 1) =>
  gmFacings[(gmFacings.indexOf(facing) + turn + gmFacings.length) % gmFacings.length]

export function gmFacingLabel(facing: GmFacing, english: boolean) {
  return (english ? ['North', 'East', 'South', 'West'] : ['Norte', 'Leste', 'Sul', 'Oeste'])[gmFacings.indexOf(facing)]
}

// A step changes the pose, never the occupied cells. Only a deliberate turn
// rotates the footprint. A two-view miniature keeps its side on vertical steps.
export function gmMoveTo(token: GmToken, point: GmPoint, vertical = false, via: readonly GmPoint[] = []): GmToken {
  const { x, y } = point
  if (token.x === x && token.y === y) return token
  const moved = { ...token, x, y }
  if (token.kind === 'object') return moved
  for (let i = via.length - 1; i >= -1; i--) {
    const from = via[i] ?? token
    const dx = x - from.x, dy = y - from.y
    if (vertical && Math.abs(dy) > Math.abs(dx)) return { ...moved, facing: dy > 0 ? 'south' : 'north' }
    if (dx) return { ...moved, facing: dx > 0 ? 'east' : 'west' }
  }
  return moved
}

export function gmTurnToken(board: Pick<GmEncounterState, 'columns' | 'rows'>, token: GmToken, turn: -1 | 1) {
  const footprint = gmRotateFootprint(token, turn)
  const { width, height } = footprint
  if (width > board.columns || height > board.rows) return token
  const facing = gmTurnFacing(gmTokenFacing(token), turn)
  const center = gmFootprintCenter(token)
  // Rectangles with mixed parity cannot retain the exact center on a whole-cell grid.
  // A fixed pivot between the two available centers keeps repeated turns reversible.
  const pivot = width % 2 === height % 2 ? center : { x: Math.floor(center.x) + .25, y: Math.floor(center.y) + .25 }
  const anchor = gmCenterAnchor(pivot, footprint)
  if (anchor.x < 0 || anchor.y < 0 || anchor.x + width > board.columns || anchor.y + height > board.rows) return token
  return { ...token, facing, ...footprint, ...anchor }
}
