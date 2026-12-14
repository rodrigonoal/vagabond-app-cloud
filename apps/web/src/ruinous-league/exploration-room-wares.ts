import type { Purchase } from '@vagabond/domain/choices'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { ExplorationContainer } from './exploration-containers'
import type { ExplorationMerchant } from './exploration-merchants'
import { placeLeagueRoomFeature } from './exploration-rooms'
import { rollLeagueRoomEvent } from './exploration-room-traps'
import { validExpeditionStock } from './expedition-stock'
import type { leagueDice } from './league-dice'

export type RoomWaresTable = { through: number; stock: Purchase[] }[]

export function validRoomWaresTable(value: unknown): value is RoomWaresTable {
  if (!Array.isArray(value) || !value.length || value.length > 11) return false
  let lower = 1
  for (const row of value) {
    if (!row || !Number.isInteger(row.through) || row.through <= lower || row.through > 12
      || !validExpeditionStock(row.stock) || !row.stock.length) return false
    lower = row.through
  }
  return lower === 12
}

export function placeLeagueRoomWares(room: GmEncounter, table: RoomWaresTable, dice: ReturnType<typeof leagueDice>, abandoned: boolean):
  { encounter: GmEncounter; merchant?: ExplorationMerchant; container?: ExplorationContainer } | undefined {
  const placed = placeLeagueRoomFeature(room, abandoned
    ? { name: 'Mercadorias no chão', kind: 'object', symbol: 'box', color: 'copper' }
    : { name: 'Mercador', kind: 'npc', symbol: 'person', color: 'teal' })
  if (!placed) return
  const total = rollLeagueRoomEvent(dice)
  const stock = table.find(({ through }) => total <= through)!.stock.map((item) => ({ ...item }))
  const { token, encounter } = placed
  const location = { room: room.id, token: token.id }
  return abandoned ? { encounter, container: { ...location, opened: true, items: stock } }
    : { encounter, merchant: { ...location, stock } }
}
