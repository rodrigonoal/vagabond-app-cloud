import { gmLimits, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'

export function placeStartingEnemies(encounter: GmEncounter, random = Math.random): GmEncounter {
  if (encounter.tokens.length || !encounter.enemies.length) return encounter

  const { enemies, heroIds } = encounter
  const capacity = enemies.length + heroIds.length
  const columns = Math.max(encounter.columns, Math.ceil(capacity / gmLimits.maxGrid))
  const rows = Math.max(encounter.rows, Math.ceil(capacity / columns))
  const openCells = Array.from({ length: columns * rows }, (_, index) => index)
  let board = { ...encounter, columns, rows }

  for (const enemy of enemies) {
    const index = Math.floor(random() * openCells.length)
    const cell = openCells.splice(index, 1)[0]!
    board = placeParticipant(board, { type: 'creature', id: enemy.id }, cell % columns, Math.floor(cell / columns))
  }

  return board
}
