import type { GmEncounter } from '@vagabond/domain/gm-table'
import { validContainerContents } from './exploration-containers'
import type { ExplorationContainer } from './exploration-containers'
import { placeLeagueRoomFeature } from './exploration-rooms'
import { rollLeagueRoomEvent } from './exploration-room-traps'
import type { leagueDice } from './league-dice'

export type RoomContainerTable = {
  through: number; contents: Pick<ExplorationContainer, 'coins' | 'items' | 'trap' | 'ambush'>
}[]

export function validRoomContainerTable(value: unknown): value is RoomContainerTable {
  if (!Array.isArray(value) || !value.length || value.length > 11) return false
  let lower = 1
  for (const row of value) {
    if (!row || !Number.isInteger(row.through) || row.through <= lower || row.through > 12
      || !validContainerContents(row.contents)) return false
    lower = row.through
  }
  return lower === 12
}

export function placeLeagueRoomContainer(room: GmEncounter, table: RoomContainerTable, dice: ReturnType<typeof leagueDice>) {
  const placed = placeLeagueRoomFeature(room, { name: 'Recipiente', kind: 'object', symbol: 'box', color: 'copper' })
  if (!placed) return
  const [[lock]] = dice.roll([{ sides: 6, count: 1 }]).groups[0].dice
  const total = rollLeagueRoomEvent(dice)
  const { coins, items, trap, ambush } = table.find(({ through }) => total <= through)!.contents
  const container: ExplorationContainer = { room: room.id, token: placed.token.id, items: items.map((item) => ({ ...item })),
    ...(lock === 1 && { locked: true }), ...(coins !== undefined && { coins }), ...(trap && { trap: { ...trap } }), ...(ambush && { ambush }) }
  return { encounter: placed.encounter, container }
}
