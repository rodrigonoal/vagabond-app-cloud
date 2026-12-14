import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { leagueCombatHero } from './combat-hero'
import type { Exploration } from './exploration'
import type { PartyHero } from './party-save'

export const explorationCellIndex = (columns: number, { x, y }: GmPoint) => y * columns + x

export function revealedExplorationCells(exploration: Exploration, room: GmEncounter, party: readonly PartyHero[]) {
  if (!exploration.fog) return
  const seen = new Set(exploration.fog[room.id])
  const standing = new Set(party.filter((member) => !!leagueCombatHero(member).hp).map(({ id }) => id))
  const origins = room.tokens.flatMap((token) => token.heroId !== undefined && standing.has(token.heroId) ? gmFootprintCells(token) : [])
  if (!origins.length || seen.size === room.columns * room.rows) return seen
  const visible = gmSquareVisibility(room, false, true)
  for (let y = 0; y < room.rows; y++) {
    for (let x = 0; x < room.columns; x++) {
      const point = { x, y }
      const index = explorationCellIndex(room.columns, point)
      if (!seen.has(index) && origins.some((origin) => visible(origin, point))) seen.add(index)
    }
  }
  return seen
}
