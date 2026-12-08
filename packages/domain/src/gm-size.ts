import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmFootprintDistance } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmCenterAnchor } from './gm-path'
import { gmSizes, placeParticipant } from './gm-table'
import type { GmEncounter, GmEnemy, GmHero, GmLink, GmSize, GmToken } from './gm-table'

export function gmProfileSize(enemy?: GmEnemy): GmSize | undefined {
  const profile = gmCreatureById.get(enemy?.profileId ?? '')
  const printed = profile ? creatureVariants(profile)[enemy?.variant ?? 0]?.size ?? profile.size : undefined
  return gmSizes.find((size) => size === printed?.trim().toLowerCase())
}

export function gmSizeFootprint(size: GmSize, elongated = false) {
  if (size === 'small' || size === 'medium') return { width: 1, height: 1 }
  if (size === 'large') return elongated ? { width: 3, height: 1 } : { width: 2, height: 2 }
  if (size === 'huge') return elongated ? { width: 4, height: 2 } : { width: 3, height: 3 }
  if (size === 'giant') return elongated ? { width: 5, height: 3 } : { width: 4, height: 4 }
  return elongated ? { width: 6, height: 3 } : { width: 5, height: 5 }
}

export function gmCreatureFootprint(enemy?: GmEnemy) {
  const size = gmProfileSize(enemy)
  if (!size) return undefined
  const original = gmCreatureById.get(enemy?.profileId ?? '')?.original ?? ''
  const elongated = /\b(?:alligator|crocodile|snake|serpent|eel|worm|centipede|slug|boa|python)\b/i.test(original)
  return gmSizeFootprint(size, elongated)
}

export function gmFitFootprint(board: Pick<GmEncounter, 'columns' | 'rows'>, point: GmPoint, footprint: { width: number; height: number }, size?: GmSize) {
  const { width, height } = footprint
  const oriented = width <= board.columns && height <= board.rows ? footprint
    : height <= board.columns && width <= board.rows ? { width: height, height: width } : gmSmallerFootprint(board, footprint, size)
  if (!oriented) return undefined
  return { ...oriented, x: Math.max(0, Math.min(point.x, board.columns - oriented.width)),
    y: Math.max(0, Math.min(point.y, board.rows - oriented.height)) }
}

function gmSmallerFootprint(board: Pick<GmEncounter, 'columns' | 'rows'>, original: { width: number; height: number }, size?: GmSize) {
  const minimum = size ? [1, 1, 1, 5, 10, 17][gmSizes.indexOf(size)] : original.width * original.height
  const preferred = original.width * original.height
  let best: { width: number; height: number } | undefined
  let bestScore = Infinity
  for (let height = 1; height <= board.rows; height++) {
    for (let width = 1; width <= board.columns; width++) {
      const area = width * height
      if (area < minimum || area > preferred) continue
      const score = (preferred - area) * 10 + Math.abs(original.width - width) + Math.abs(original.height - height)
      if (score < bestScore) { best = { width, height }; bestScore = score }
    }
  }
  return best
}

export function gmPlaceSizedParticipant(encounter: GmEncounter, link: GmLink, point: GmPoint) {
  const enemy = link.type === 'creature' && encounter.grid?.mode !== 'hex'
    ? encounter.enemies.find(({ id }) => id === link.id) : undefined
  const footprint = gmCreatureFootprint(enemy)
  if (!footprint || footprint.width * footprint.height === 1) return placeParticipant(encounter, link, point.x, point.y)
  const fitted = gmFitFootprint(encounter, point, footprint, gmProfileSize(enemy))
  if (!fitted) return encounter
  const position = { width: fitted.width, height: fitted.height, ...gmCenterAnchor(point, fitted, encounter) }
  const placed = placeParticipant(encounter, link, position.x, position.y)
  if (placed === encounter) return placed
  return { ...placed, tokens: placed.tokens.map((token) => token.enemyId === link.id ? { ...token, ...position } : token) }
}

export function gmTokenSize(token: GmToken, enemies: readonly GmEnemy[], heroes: readonly GmHero[]) {
  if (token.size) return gmSizes.indexOf(token.size)
  const size = gmProfileSize(enemies.find(({ id }) => id === token.enemyId))
  if (size) return gmSizes.indexOf(size)
  const heroSize = heroes.find(({ id }) => id === token.heroId)?.combat?.size
  if (heroSize !== undefined) return heroSize
  const cells = (token.width ?? 1) * (token.height ?? 1)
  return cells >= 17 ? 5 : cells >= 10 ? 4 : cells >= 5 ? 3 : cells >= 2 ? 2 : 1
}

export const gmTokenSide = (token: GmToken) => token.side ?? (token.kind === 'hero' ? 'party' : token.kind === 'enemy' ? 'opposition' : 'neutral')

export function gmOpposingTokens(first: GmToken, second: GmToken) {
  const firstSide = gmTokenSide(first)
  const secondSide = gmTokenSide(second)
  return firstSide !== 'neutral' && secondSide !== 'neutral' && firstSide !== secondSide
}

export function gmFlankers(board: GmEncounter, target: GmToken, heroes: readonly GmHero[]) {
  if (board.grid?.mode === 'hex') return []
  const targetSize = gmTokenSize(target, board.enemies, heroes)
  const eligible = board.tokens.filter((token) => gmOpposingTokens(token, target) &&
    board.enemies.find(({ id }) => id === token.enemyId)?.hp !== 0 && heroes.find(({ id }) => id === token.heroId)?.hp !== 0 &&
    gmFootprintDistance(token, target, false) <= 1 && targetSize <= gmTokenSize(token, board.enemies, heroes) + 1)
  return eligible.length >= 2 ? eligible : []
}
