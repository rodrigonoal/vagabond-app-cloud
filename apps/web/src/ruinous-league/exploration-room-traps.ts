import { nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import type { FloorTrap } from './exploration-traps'
import type { leagueDice } from './league-dice'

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
  // All supported room shapes have open floor at the center.
  const marker: GmToken = { id: nextGmId(room.tokens), name: 'Armadilha', x: Math.floor(room.columns / 2), y: Math.floor(room.rows / 2),
    kind: 'object', symbol: 'zap', color: 'amber', publication: { visible: false } }
  const trap: FloorTrap = { room: room.id, token: marker.id, hazard: rollLeagueTrap(dice) }
  return { room: { ...room, tokens: [...room.tokens, marker] }, trap }
}
