import { gmLimits, placeParticipant } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '../sheet/GmEnemies'

export type SupportingCreature = { profileId: string; name: string; namedId: string; variant?: number; hp?: number; maxHp?: number; armor?: number; weapon?: string }

export function addSupportingCreature(board: GmEncounter, member: SupportingCreature) {
  const cast = addProfileEnemies(board, member.profileId, member.name, 1, member.variant ?? 0,
    { namedId: member.namedId, morale: null, armor: member.armor, weapon: member.weapon })
  if (cast === board) return board
  const enemy = cast.enemies.at(-1)!
  const maxHp = member.maxHp ?? enemy.maxHp
  return { ...cast, enemies: [...board.enemies, { ...enemy, kind: 'npc' as const, maxHp,
    hp: Math.min(maxHp, member.hp ?? enemy.hp), color: 'green' as const, symbol: 'person' as const }] }
}

export function placeStartingEnemies(encounter: GmEncounter, random = Math.random, surround?: string): GmEncounter {
  if (encounter.tokens.length || !encounter.enemies.length) return encounter

  const { enemies, heroIds } = encounter
  const capacity = enemies.length + heroIds.length
  const columns = Math.max(encounter.columns, Math.ceil(capacity / gmLimits.maxGrid))
  const rows = Math.max(encounter.rows, Math.ceil(capacity / columns))
  const openCells = Array.from({ length: columns * rows }, (_, index) => index)
  const surrounded = surround && enemies.find(enemy => enemy.namedId === surround)
  const units = surrounded ? [surrounded, ...enemies.filter(enemy => enemy !== surrounded)] : enemies
  if (surrounded) {
    const center = { x: Math.floor(columns / 2), y: Math.floor(rows / 2) }
    const distance = (cell: number) => {
      const dx = Math.abs(cell % columns - center.x)
      const dy = Math.abs(Math.floor(cell / columns) - center.y)
      return Math.max(dx, dy) * (columns + rows) + dx + dy
    }
    openCells.sort((left, right) => distance(left) - distance(right))
  }
  let board = { ...encounter, columns, rows }

  for (const enemy of units) {
    const index = surrounded ? 0 : Math.floor(random() * openCells.length)
    const cell = openCells.splice(index, 1)[0]!
    board = placeParticipant(board, { type: 'creature', id: enemy.id }, cell % columns, Math.floor(cell / columns))
  }

  return board
}
