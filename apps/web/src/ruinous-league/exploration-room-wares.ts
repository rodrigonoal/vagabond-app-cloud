import type { Purchase } from '@vagabond/domain/choices'
import { coin } from '@vagabond/domain/choices'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { ExplorationContainer } from './exploration-containers'
import type { ExplorationMerchant } from './exploration-merchants'
import { placeLeagueRoomFeature } from './exploration-rooms'
import { rollLeagueRoomEvent } from './exploration-room-traps'
import { combineLeagueTreasure, rollLeagueTreasure, sumTreasureDice } from './exploration-room-treasure'
import { validExpeditionStock } from './expedition-stock'
import type { leagueDice } from './league-dice'

export type RoomWaresTable = 'league' | { through: number; stock: Purchase[] }[]

export function validRoomWaresTable(value: unknown): value is RoomWaresTable {
  if (value === 'league') return true
  if (!Array.isArray(value) || !value.length || value.length > 11) return false
  let lower = 1
  for (const row of value) {
    if (!row || !Number.isInteger(row.through) || row.through <= lower || row.through > 12
      || !validExpeditionStock(row.stock) || !row.stock.length) return false
    lower = row.through
  }
  return lower === 12
}

function rollLeagueWares(total: number, dice: ReturnType<typeof leagueDice>) {
  const items: Purchase[] = [
    { id: 'materials', quantity: 1, materialValue: coin.silver },
    { id: 'rope', quantity: 1 },
    { id: 'torch-basic', quantity: 1 },
  ]
  if (total >= 6) items.push({ id: 'lockpick', quantity: 1 })
  if (total >= 9) items.push({ id: 'potion-healing-i', quantity: 1 })
  if (total === 12) items.push({ id: 'league-longsword-plus-one', quantity: 1 })
  const rolls = total >= 6 ? sumTreasureDice(dice, 4) : 0
  let stock: ReturnType<typeof rollLeagueTreasure> = { items }
  for (let index = 0; index < rolls; index++) stock = combineLeagueTreasure(stock, rollLeagueTreasure(dice))
  return stock
}

export function placeLeagueRoomWares(room: GmEncounter, table: RoomWaresTable, dice: ReturnType<typeof leagueDice>, abandoned: boolean):
  { encounter: GmEncounter; merchant?: ExplorationMerchant; container?: ExplorationContainer } | undefined {
  const placed = placeLeagueRoomFeature(room, abandoned
    ? { name: 'Mercadorias no chão', kind: 'object', symbol: 'box', color: 'copper' }
    : { name: 'Mercador', kind: 'npc', symbol: 'person', color: 'teal' })
  if (!placed) return
  const total = rollLeagueRoomEvent(dice)
  const { items, coins, unresolved } = table === 'league' ? rollLeagueWares(total, dice)
    : { items: table.find(({ through }) => total <= through)!.stock.map((item) => ({ ...item })), coins: undefined, unresolved: undefined }
  const { token, encounter } = placed
  const location = { room: room.id, token: token.id }
  return abandoned ? { encounter, container: { ...location, opened: true, items, ...(coins && { coins }), ...(unresolved && { unresolved }) } }
    : { encounter, merchant: { ...location, portraitSeed: dice.state, stock: items, ...(unresolved && { unresolved }) } }
}
