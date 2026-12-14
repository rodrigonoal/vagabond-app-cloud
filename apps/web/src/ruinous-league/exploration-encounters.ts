import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement, gmTerrainAt } from '@vagabond/domain/gm-movement'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { canPlaceToken, gmLimits, isGmEncounter, linkedToken, newEncounter, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { encounterDangerDice } from './exploration-clock'
import { leagueCombatHero } from './combat-hero'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'

export type ExplorationPatrol = Pick<GmEncounter, 'enemies' | 'tokens'> & { room: number }
export type ExplorationEncounterRoll = { room: number; faces: number[]; result: 'quiet' | 'encounter' | 'blocked'; distracted?: true; tracked?: true; noise?: true }

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export function validExplorationPatrol(value: unknown, rooms: readonly GmEncounter[]): value is ExplorationPatrol {
  if (!record(value)) return false
  const room = rooms.find(({ id }) => id === value.room)
  if (!room) return false
  const roster: unknown = { ...newEncounter(room.id), columns: room.columns, rows: room.rows, enemies: value.enemies, tokens: value.tokens }
  if (!isGmEncounter(roster) || !roster.enemies.length || roster.tokens.length !== roster.enemies.length
    || roster.enemies.some(({ hp }) => hp === 0)) return false
  return roster.enemies.every(({ id }) => roster.tokens.filter(({ enemyId }) => enemyId === id).length === 1)
    && roster.tokens.every((token) => token.heroId === undefined && token.kind === 'enemy' && gmTokenSide(token) === 'opposition'
      && token.publication?.visible !== false && gmFootprintCells(token).every(({ x, y }) => canPlaceToken(room, x, y)))
}

export function hasLeagueOpposition(room: GmEncounter) {
  return room.enemies.some(({ id, hp }) => {
    const marker = linkedToken(room, { type: 'creature', id })
    return hp > 0 && marker && gmTokenSide(marker) === 'opposition'
  })
}

function placePatrol(room: GmEncounter, patrol: ExplorationPatrol, heroes: readonly PartyHero[]) {
  if (room.tokens.length + patrol.tokens.length > gmLimits.tokens || room.enemies.length + patrol.enemies.length > gmLimits.enemies) return
  const terrain = room.tokens.filter(({ kind }) => kind === 'object')
  const occupied = room.tokens.filter(({ kind }) => kind !== 'object')
  const actors = heroes.map((hero) => leagueCombatHero(hero))
  const enemies = [...room.enemies]
  const tokens = [...room.tokens]
  for (const foe of patrol.enemies) {
    const marker = patrol.tokens.find(({ enemyId }) => enemyId === foe.id)!
    const enemy = { ...foe, id: nextGmId(enemies) }
    const token: GmToken = { ...marker, id: nextGmId(tokens), enemyId: enemy.id, movement: undefined }
    const movement = { ...gmParticipantMovement(token, undefined, enemy), remaining: 15, movementMode: 'walk' as const }
    const clear = !gmTerrainAt(terrain, token, token, movement).wall && !occupied.some((other) => gmFootprintsOverlap(other, token))
    const destination = clear ? token : gmMovementCells({ ...room, enemies, tokens }, token, movement, actors)
      .filter((point) => !occupied.some((other) => gmFootprintsOverlap(other, { ...token, ...point })))
      .sort((a, b) => a.cost - b.cost || a.y - b.y || a.x - b.x)[0]
    if (!destination) return
    const placed = { ...token, x: destination.x, y: destination.y }
    enemies.push(enemy)
    tokens.push(placed)
    occupied.push(placed)
  }
  return { ...room, enemies, tokens }
}

export function rollExplorationEncounter(room: GmEncounter, patrol: ExplorationPatrol, heroes: readonly PartyHero[], progress: number, random: number,
  tracked = false) {
  const dice = leagueDice(random)
  const faces = dice.roll([{ sides: 6, count: encounterDangerDice(progress) }]).groups[0].dice.map(([face]) => face)
  const triggered = tracked || faces.includes(1)
  const encounter = triggered ? placePatrol(room, patrol, heroes) : undefined
  const result: ExplorationEncounterRoll = { room: room.id, faces, result: triggered ? encounter ? 'encounter' : 'blocked' : 'quiet',
    ...(tracked && { tracked: true }) }
  return { result, encounter: encounter ?? room, random: dice.state }
}
