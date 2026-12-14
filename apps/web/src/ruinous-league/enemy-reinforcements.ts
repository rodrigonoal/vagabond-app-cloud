import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { leagueDice } from './league-dice'
import { placeLeagueEnemy } from './enemy-placement'

export type ReinforcementRoll = { summoner: number; gate: number; faces?: number[]; spawned?: number }

export function rollLeagueReinforcement(encounter: GmEncounter, summoner: GmEnemy, dice: ReturnType<typeof leagueDice>) {
  const table = summoner.reinforcementTable
  const source = linkedToken(encounter, { type: 'creature', id: summoner.id })
  if (!table || !source || summoner.hp <= 0) return
  const gate = dice.roll([{ sides: 4, count: 1 }]).groups[0].dice[0][0]
  const roll: ReinforcementRoll = { summoner: summoner.id, gate }
  if (gate === 1) return { encounter, roll }
  const faces = dice.roll([{ sides: 6, count: summoner.hp * 2 <= summoner.maxHp ? 2 : 1 }])
    .groups[0].dice.map(([face]) => face)
  const placed = placeLeagueEnemy(encounter, source, table[Math.max(...faces) - 1], summoner.maxHp)
  return { encounter: placed?.encounter ?? encounter, roll: { ...roll, faces, ...(placed && { spawned: placed.enemy.id }) } }
}
