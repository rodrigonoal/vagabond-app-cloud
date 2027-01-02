import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMapSemantic } from '@vagabond/domain/gm-map-semantics'
import { gmTerrainAt } from '@vagabond/domain/gm-movement'
import { gmCreatureFootprint, gmFitFootprint } from '@vagabond/domain/gm-size'
import { gmInitialMovement, gmLimits, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain } from './enemy-antimagic'

export function placeLeagueEnemy(board: GmEncounter, origin: GmToken, profileId: string, summonerHp?: number, goblinRole?: GmEnemy['goblinRole']) {
  const profile = gmEncounterCreatureById.get(profileId)
  if (!profile || board.tokens.length >= gmLimits.tokens) return
  const name = goblinRole === 'mage' ? `${profile.name} Mago` : goblinRole === 'warrior' ? `${profile.name} Guerreiro` : profile.name
  const roster = addProfileEnemies(board, profileId, name, 1, 0, { summonerHp })
  if (roster === board) return
  const enemy = roster.enemies.at(-1)!
  if (goblinRole) enemy.goblinRole = goblinRole
  const fitted = gmFitFootprint(board, { x: 0, y: 0 }, gmCreatureFootprint(enemy) ?? { width: 1, height: 1 })
  if (!fitted) return
  const token: GmToken = { ...fitted, id: nextGmId(board.tokens), enemyId: enemy.id, name: enemy.name,
    kind: 'enemy', movementMode: gmInitialMovement(enemy), color: enemy.color ?? 'red', symbol: enemy.symbol ?? 'skull' }
  const nearest = nearestLeagueEnemyMarker(board, origin, token)
  return nearest && { enemy, encounter: { ...roster, tokens: [...board.tokens, nearest] } }
}

export function nearestLeagueEnemyMarker(board: GmEncounter, origin: GmToken, token: GmToken, allowed?: (candidate: GmToken) => boolean) {
  const { tokens } = leagueCombatTerrain(board)
  const terrain = tokens.filter(({ kind }) => kind === 'object')
  const occupied = tokens.filter((marker) => marker.kind !== 'object' || gmMapSemantic(marker) === 'barrier')
  let distance = Infinity
  let nearest: GmToken | undefined
  for (let y = 0; y <= board.rows - (token.height ?? 1); y++) {
    for (let x = 0; x <= board.columns - (token.width ?? 1); x++) {
      const candidate = { ...token, x, y }
      const gap = gmActionDistance(origin, candidate)
      if (gap >= distance || allowed && !allowed(candidate) || occupied.some((marker) => gmFootprintsOverlap(marker, candidate))
        || gmTerrainAt(terrain, candidate, candidate, { movementMode: 'walk', treadsLightly: false }).wall) continue
      distance = gap
      nearest = candidate
    }
  }
  return nearest
}
