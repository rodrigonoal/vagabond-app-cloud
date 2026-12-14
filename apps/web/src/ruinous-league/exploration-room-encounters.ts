import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmLimits, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { encounterDangerDice } from './exploration-clock'
import type { ExplorationEncounterRoll } from './exploration-encounters'
import { placeLeagueEnemy } from './enemy-placement'
import type { leagueDice } from './league-dice'

type FinaleEncounter = { profile: string; leyline?: true; reinforcements?: string[] }
export type RoomEncounterTable = { through: number; enemies: { profile: string; count: number | { die: 2 | 3 | 4 | 6 }; goblinRole?: GmEnemy['goblinRole'] }[];
  finale?: FinaleEncounter }[]
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const creatureWithHp = (value: unknown) => {
  const profile = typeof value === 'string' ? gmEncounterCreatureById.get(value) : undefined
  return !!profile && profile.hp !== null
}

function validFinale(value: unknown): value is FinaleEncounter {
  return record(value) && creatureWithHp(value.profile) && (value.leyline === undefined || value.leyline === true)
    && (value.reinforcements === undefined || Array.isArray(value.reinforcements) && value.reinforcements.length === 6
      && value.reinforcements.every((entry) => typeof entry === 'string' && gmEncounterCreatureById.has(entry)))
}

export function validRoomEncounterTable(value: unknown): value is RoomEncounterTable {
  if (!Array.isArray(value) || !value.length || value.length > 36) return false
  let lower = 0
  for (const row of value) {
    if (!record(row) || typeof row.through !== 'number' || !Number.isInteger(row.through) || row.through <= lower || row.through > 36
      || !Array.isArray(row.enemies) || !row.enemies.length && row.finale === undefined || row.enemies.length > 6
      || row.finale !== undefined && (row.through !== 36 || !validFinale(row.finale))) return false
    const valid = row.enemies.every((entry) => {
      if (!record(entry) || typeof entry.profile !== 'string') return false
      const count = entry.count
      return creatureWithHp(entry.profile) && (entry.goblinRole === undefined
        || entry.profile === 'goblin' && (entry.goblinRole === 'warrior' || entry.goblinRole === 'mage'))
        && (typeof count === 'number' && Number.isInteger(count) && count >= 1 && count <= 6
          || record(count) && [2, 3, 4, 6].some((die) => die === count.die))
    })
    if (!valid) return false
    lower = row.through
  }
  return lower === 36
}

function placeFinale(room: GmEncounter, origin: GmToken, finale: FinaleEncounter) {
  const placed = placeLeagueEnemy(room, origin, finale.profile)
  if (!placed || finale.leyline && placed.encounter.tokens.length >= gmLimits.tokens) return
  const { enemy } = placed
  const encounter = patchGmEnemy(placed.encounter, enemy.id, (opponent) => ({
    ...opponent, morale: null, ...(finale.reinforcements && { reinforcementTable: finale.reinforcements }),
  }))
  if (!finale.leyline) return { encounter, enemy: enemy.id }
  const x = Math.floor(room.columns / 2)
  const line: GmToken = { id: nextGmId(encounter.tokens), name: 'Linha de energia', x, y: origin.y,
    width: origin.x - x + 1, kind: 'object', symbol: 'sparkles', color: 'cyan', leyline: true }
  return { encounter: { ...encounter, tokens: [...encounter.tokens, line] }, enemy: enemy.id }
}

export function rollLeagueRoomEncounter(room: GmEncounter, doorway: GmToken, table: RoomEncounterTable, progress: number,
  dice: ReturnType<typeof leagueDice>, allowFinale: boolean, mode?: 'distracted' | 'tracked'): {
    result: ExplorationEncounterRoll; encounter: GmEncounter; finale?: { room: number; enemy: number }
  } {
  const faces = dice.roll([{ sides: 6, count: encounterDangerDice(progress) }]).groups[0].dice.map(([face]) => face)
  const result: ExplorationEncounterRoll = { room: room.id, faces, result: 'quiet', ...(mode && { [mode]: true }) }
  if (!mode && !faces.includes(1)) return { result, encounter: room }
  const total = faces.reduce((sum, face) => sum + face, 0)
  const group = table.find(({ through }) => total <= through)
  const origin = { ...doorway, x: room.columns - 2, y: Math.floor(room.rows / 2) }
  if (allowFinale && group?.finale) {
    const placed = placeFinale(room, origin, group.finale)
    return placed ? { result: { ...result, result: 'encounter' }, encounter: placed.encounter, finale: { room: room.id, enemy: placed.enemy } }
      : { result: { ...result, result: 'blocked' }, encounter: room }
  }
  if (!group?.enemies.length) return { result, encounter: room }
  let encounter = room
  for (const entry of group.enemies) {
    const count = typeof entry.count === 'number' ? entry.count
      : entry.count.die === 4 ? dice.roll([{ sides: 4, count: 1 }]).groups[0].dice[0][0]
        : Math.ceil(dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0] / (6 / entry.count.die))
    for (let index = 0; index < count; index++) {
      const placed = placeLeagueEnemy(encounter, origin, entry.profile, undefined, entry.goblinRole)
      if (!placed) return { result: { ...result, result: 'blocked' as const }, encounter: room }
      encounter = placed.encounter
    }
  }
  return { result: { ...result, result: 'encounter' as const }, encounter }
}
