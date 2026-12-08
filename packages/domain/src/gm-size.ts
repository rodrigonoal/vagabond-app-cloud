import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureFootprints } from '@vagabond/rulebook/gm-creature-footprints'
import { gmFootprintDistance } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmFacings, gmTokenFacing, gmTurnFacing } from './gm-facing'
import type { GmFacing } from './gm-facing'
import { gmFootprintFacing, gmGenerateFootprint, gmParseFootprint, gmRotateFootprint } from './gm-footprint'
import type { GmFootprintArchetype, GmFootprintLayout } from './gm-footprint'
import { gmCenterAnchor } from './gm-path'
import { gmLimits, gmSizes, placeParticipant } from './gm-table'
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

const bodyPatterns: ReadonlyArray<readonly [RegExp, Exclude<GmFootprintArchetype, 'custom'>]> = [
  [/\bdragon turtle\b/i, 'bulky'],
  [/\b(?:dragon|wyvern|griffon|hippogriff|bat|eagle|hawk|roc|moth)\b/i, 'winged'],
  [/\b(?:ooze|slime|pudding|jelly|elemental)\b/i, 'amorphous'],
  [/\b(?:bear|hippopotamus|toad|frog|turtle|tortoise|snail)\b/i, 'bulky'],
  [/\b(?:hound|wolf|lion|tiger|horse|elk|deer|boar|rhinoceros|elephant|mammoth|bison|lizard)\b/i, 'quadruped'],
  [/^giant(?:,|$)|\b(?:ogre|troll|golem|ettin|cyclops|colossus)\b/i, 'biped'],
]

export type GmSizedFootprint = GmFootprintLayout & { width: number; height: number; facing?: GmFacing }

export function gmOrientFootprint(footprint: GmSizedFootprint, facing: GmFacing): GmSizedFootprint {
  const turns = (gmFacings.indexOf(facing) - gmFacings.indexOf(gmTokenFacing(footprint)) + gmFacings.length) % gmFacings.length
  let oriented = footprint
  for (let turn = 0; turn < turns; turn++) oriented = gmRotateFootprint(oriented, 1)
  return { ...oriented, facing }
}

export function gmCreatureFootprint(enemy?: GmEnemy): GmSizedFootprint | undefined {
  const size = gmProfileSize(enemy)
  if (!size) return undefined
  const profile = gmCreatureById.get(enemy?.profileId ?? '')
  const original = profile?.original ?? ''
  const serpentine = /\b(?:snake|serpent|eel|worm|centipede|boa|python)\b/i.test(original)
  const elongated = serpentine || /\b(?:alligator|crocodile|slug)\b/i.test(original)
  const fallback = gmSizeFootprint(size, elongated)
  const count = fallback.width * fallback.height
  if (count === 1) return fallback
  const signature = gmCreatureFootprints[profile?.id as keyof typeof gmCreatureFootprints]
  const archetype = signature?.[0] ?? (serpentine ? 'serpentine' : elongated ? 'long'
    : bodyPatterns.find(([pattern]) => pattern.test(original))?.[1])
  if (!archetype) return fallback
  const layout = signature && gmParseFootprint(signature[2], count, gmLimits.maxGrid, archetype)
    || gmGenerateFootprint(archetype, count, gmLimits.maxGrid)
  return { ...layout, facing: signature?.[1] ?? gmFootprintFacing(archetype) }
}

export function gmFitFootprint(board: Pick<GmEncounter, 'columns' | 'rows'>, point: GmPoint, footprint: GmSizedFootprint) {
  const { width, height } = footprint
  const oriented = width <= board.columns && height <= board.rows ? footprint
    : height <= board.columns && width <= board.rows ? { ...gmRotateFootprint(footprint, 1),
      facing: gmTurnFacing(gmTokenFacing(footprint), 1) } : undefined
  if (!oriented) return undefined
  return { ...oriented, x: Math.max(0, Math.min(point.x, board.columns - oriented.width)),
    y: Math.max(0, Math.min(point.y, board.rows - oriented.height)) }
}

export function gmPlaceSizedParticipant(encounter: GmEncounter, link: GmLink, point: GmPoint) {
  const enemy = link.type === 'creature' && encounter.grid?.mode !== 'hex'
    ? encounter.enemies.find(({ id }) => id === link.id) : undefined
  const footprint = gmCreatureFootprint(enemy)
  if (!footprint || footprint.width * footprint.height === 1) return placeParticipant(encounter, link, point.x, point.y)
  const fitted = gmFitFootprint(encounter, point, footprint)
  if (!fitted) return encounter
  const position = { ...fitted, ...gmCenterAnchor(point, fitted, encounter) }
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
  const cells = token.footprint?.count ?? (token.width ?? 1) * (token.height ?? 1)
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
