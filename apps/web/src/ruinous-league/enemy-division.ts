import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { uniqueGmEnemyName } from '@vagabond/domain/gm-enemy-factory'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFitFootprint, gmSizeFootprint, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmLimits, gmSizes, linkedToken, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { nearestLeagueEnemyMarker } from './enemy-placement'

export function splitLeagueJelly(board: GmEncounter, id: number) {
  const enemy = board.enemies.find((entry) => entry.id === id)
  const token = linkedToken(board, { type: 'creature', id })
  if (!enemy?.hp || enemy.profileId !== 'ochre-jelly' || !token
    || board.enemies.length >= gmLimits.enemies || board.tokens.length >= gmLimits.tokens) return
  const size = gmSizes[gmTokenSize(token, board.enemies, []) - 1]
  if (!size) return
  const footprint = gmFitFootprint(board, token, gmSizeFootprint(size))
  if (!footprint) return
  const hp = Math.ceil(enemy.hp / 2)
  const first: GmEnemy = { ...enemy, hp, maxHp: hp, split: true }
  const secondId = nextGmId(board.enemies)
  const { lastResolution, pendingResolution, namedId, ...copy } = first
  const second = { ...copy, id: secondId, name: uniqueGmEnemyName(board.enemies, enemy.name) }
  const origin = { ...token, ...footprint, size, footprint: undefined }
  const duplicate = { ...origin, id: nextGmId(board.tokens), enemyId: secondId, name: second.name }
  const reduced = { ...board, tokens: board.tokens.map((entry) => entry === token ? origin : entry) }
  const nearest = nearestLeagueEnemyMarker(reduced, origin, duplicate)
  const placed = nearest && gmActionDistance(origin, nearest) <= rangeLimits.close ? nearest : duplicate
  const acted = board.acted?.enemyIds.includes(id)
    ? { ...board.acted, enemyIds: [...board.acted.enemyIds, secondId] } : board.acted
  return { ...reduced, acted, enemies: [...board.enemies.map((entry) => entry === enemy ? first : entry), second],
    tokens: [...reduced.tokens, placed] }
}
