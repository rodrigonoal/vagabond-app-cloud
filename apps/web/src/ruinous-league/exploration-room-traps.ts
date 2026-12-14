import type { GmEncounter } from '@vagabond/domain/gm-table'
import type { FloorTrap } from './exploration-traps'
import type { leagueDice } from './league-dice'
import { placeLeagueRoomFeature } from './exploration-rooms'

const hazards = [
  { save: 'reflex', die: 6, damageType: 'acid', gearLoss: true },
  { pitfall: true },
  { save: 'reflex', die: 6, count: 2, damageType: 'fire' },
  { save: 'fortitude', gas: true },
] as const satisfies readonly FloorTrap['hazard'][]

export function rollLeagueRoomEvent(dice: ReturnType<typeof leagueDice>) {
  const [[first], [second]] = dice.roll([{ sides: 6, count: 2 }]).groups[0].dice
  return first + second
}

export function rollLeagueTrap(dice: ReturnType<typeof leagueDice>) {
  const [[face]] = dice.roll([{ sides: 4, count: 1 }]).groups[0].dice
  return hazards[face - 1]
}

export function placeLeagueRoomTrap(room: GmEncounter, dice: ReturnType<typeof leagueDice>) {
  const hazard = rollLeagueTrap(dice)
  const placed = placeLeagueRoomFeature(room,
    { name: 'Armadilha', kind: 'object', symbol: 'zap', color: 'amber', publication: { visible: false } })
  if (!placed) return
  const trap: FloorTrap = { room: room.id, token: placed.token.id, hazard }
  return { room: placed.encounter, trap }
}
