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
