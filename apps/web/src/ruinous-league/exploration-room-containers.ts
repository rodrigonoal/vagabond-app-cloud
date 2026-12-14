import type { GmEncounter } from '@vagabond/domain/gm-table'
import { coin } from '@vagabond/domain/choices'
import { validContainerContents } from './exploration-containers'
import type { ExplorationContainer } from './exploration-containers'
import { placeLeagueRoomFeature } from './exploration-rooms'
import { rollLeagueRoomEvent, rollLeagueTrap } from './exploration-room-traps'
import { rollLeagueTreasure, sumTreasureDice } from './exploration-room-treasure'
import type { leagueDice } from './league-dice'

type Contents = Pick<ExplorationContainer, 'coins' | 'items' | 'trap' | 'ambush' | 'unresolved'>
export type RoomContainerTable = 'league' | { through: number; contents: Contents }[]

export function validRoomContainerTable(value: unknown): value is RoomContainerTable {
  if (value === 'league') return true
  if (!Array.isArray(value) || !value.length || value.length > 11) return false
  let lower = 1
  for (const row of value) {
    if (!row || !Number.isInteger(row.through) || row.through <= lower || row.through > 12
      || !validContainerContents(row.contents)) return false
    lower = row.through
  }
  return lower === 12
}

function rollLeagueContainer(total: number, dice: ReturnType<typeof leagueDice>): Contents {
  switch (total) {
    case 2: return { items: [], ambush: 'mimic' }
    case 3:
    case 4: return { items: [], trap: rollLeagueTrap(dice) }
    case 5: return rollLeagueTreasure(dice)
    case 6:
    case 7:
    case 8: return { coins: sumTreasureDice(dice, 6, 2) * coin.gold, items: [{ id: 'rations', quantity: sumTreasureDice(dice, 6) }] }
    case 9: return { coins: sumTreasureDice(dice, 6) * coin.gold, items: [{ id: 'dagger', quantity: 1 }, { id: 'light-armor', quantity: 1 }] }
    case 10: return { coins: sumTreasureDice(dice, 6, 3) * coin.gold, items: [{ id: 'league-enchantment-scroll-plus-one', quantity: 1 }] }
    case 11: return { items: [{ id: 'league-jade-amulet', quantity: 1 }] }
    default: return { items: [{ id: 'league-diamond', quantity: 1 }] }
  }
}

export function placeLeagueRoomContainer(room: GmEncounter, table: RoomContainerTable, dice: ReturnType<typeof leagueDice>) {
  const placed = placeLeagueRoomFeature(room, { name: 'Recipiente', kind: 'object', symbol: 'box', color: 'copper' })
  if (!placed) return
  const [[lock]] = dice.roll([{ sides: 6, count: 1 }]).groups[0].dice
  const total = rollLeagueRoomEvent(dice)
  const { coins, items, trap, ambush, unresolved } = table === 'league' ? rollLeagueContainer(total, dice)
    : table.find(({ through }) => total <= through)!.contents
  const container: ExplorationContainer = { room: room.id, token: placed.token.id, items: items.map((item) => ({ ...item })),
    ...(lock === 1 && { locked: true }), ...(coins !== undefined && { coins }), ...(trap && { trap: { ...trap } }),
    ...(ambush && { ambush }), ...(unresolved && { unresolved: [...unresolved] }) }
  return { encounter: placed.encounter, container }
}

export function placeLeagueSalvage(room: GmEncounter, dice: ReturnType<typeof leagueDice>) {
  const placed = placeLeagueRoomFeature(room, { name: '', kind: 'object', symbol: 'box', color: 'copper' })
  if (!placed) return
  const container: ExplorationContainer = { room: room.id, token: placed.token.id, coins: sumTreasureDice(dice, 6) * coin.gold, items: [] }
  return { encounter: placed.encounter, container }
}
