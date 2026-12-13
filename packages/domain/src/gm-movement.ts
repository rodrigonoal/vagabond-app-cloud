import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { feetPerSquare, metersPerSquare } from './distance'
import { gmFootprintsOverlap } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmCondition, GmDruidForm, GmEncounterState, GmEnemy, GmHero, GmMovementLog, GmToken } from './gm-table'
import { gmOpposingTokens, gmTokenSize } from './gm-size'
import { gmFootprintCenter, gmReachableMovement, gmTraceMovement } from './gm-path'
import { gmCreatureSpeeds, gmMovementModes } from './gm-speed'
import { gmDruidProfile, gmFormConditions, gmHeroForm } from './gm-druid'
import { fatiguePreventsRush } from './sheet-tracking'

export const gmImmobile = (conditions: readonly GmCondition[]) =>
  conditions.some((condition) => condition === 'incapacitated' || condition === 'paralyzed' || condition === 'unconscious')

export function gmParticipantMovement(token?: GmToken, hero?: GmHero, enemy?: GmEnemy, form?: GmDruidForm) {
  const profile = gmReferenceProfileById.get(enemy?.profileId ?? '')
  const printed = gmCreatureSpeeds(profile?.stats.Speed ?? '', enemy?.variant)
  const heroSpeed = hero?.speed == null ? undefined : hero.speed * feetPerSquare / metersPerSquare
  const sheetModes = heroSpeed === undefined ? {} : Object.fromEntries(hero?.combat?.modes.map((mode) => [mode, heroSpeed]) ?? [])
  const shape = gmDruidProfile(form)
  const speeds = shape?.speeds ?? {
    ...printed,
    ...(heroSpeed !== undefined && { walk: heroSpeed }),
    ...sheetModes,
    ...token?.speeds,
  }
  const conditions = hero ? gmFormConditions(hero.conditions, form) : enemy?.conditions ?? []
  const fatigue = hero?.combat?.fatigue
  const fatigueBlocksRush = fatiguePreventsRush(fatigue, hero?.combat?.classId === 'barbarian')
  const unable = (hero ?? enemy)?.hp === 0 || (fatigue ?? 0) >= 5 || gmImmobile(conditions) || conditions.includes('restrained')
  const prone = conditions.includes('prone')
  const modes = gmMovementModes.filter((mode) => speeds[mode] !== undefined)
  const chosen = modes.find((mode) => mode === token?.movementMode) ?? modes[0]
  const effective = chosen === undefined ? undefined : unable ? 0
    : prone ? (speeds.walk ?? 0) : speeds[chosen]
  const movementMode = prone ? 'walk' : chosen
  const tracking = token?.movement?.enabled ? token.movement : undefined
  const remaining = effective === undefined ? undefined : unable ? 0 : effective + (tracking?.extra ?? 0) - (tracking?.spent ?? 0)
  const perks = hero?.combat?.perks ?? []
  return { speeds, modes, chosen, movementMode, effective, prone, unable, dazed: conditions.includes('dazed'), remaining,
    treadsLightly: perks.includes('treads-lightly'),
    passBeings: perks.includes('skirmisher'), fatigue, fatigueBlocksRush,
    rushBlocked: unable || prone || fatigueBlocksRush || (!shape || !!form?.ownActions) && !!hero?.combat?.rushBlockedByLoad,
    standCost: perks.includes('cat-like-reflexes') ? 5 : 10,
  }
}

type Movement = ReturnType<typeof gmParticipantMovement>
const overlaps = (marker: GmToken, token: GmToken, point: GmPoint) =>
  marker.id !== token.id && gmFootprintsOverlap(marker, { ...token, ...point })

export function gmTerrainAt(terrain: readonly GmToken[], token: GmToken, point: GmPoint, { movementMode, treadsLightly }: Pick<Movement, 'movementMode' | 'treadsLightly'>) {
  const intersecting = terrain.filter((marker) => overlaps(marker, token, point))
  const wall = intersecting.some((marker) => marker.terrain === 'wall' || marker.symbol === 'wall' && !marker.terrain)
  const difficult = movementMode !== 'fly' && movementMode !== 'glide' && intersecting.some(({ terrain }) =>
    terrain === 'magical' || terrain === 'difficult' && !treadsLightly ||
    terrain === 'water' && movementMode !== 'swim' || terrain === 'climb' && movementMode !== 'climb' && movementMode !== 'cling')
  return { wall, difficult }
}

const terrainMarkers = (board: GmEncounterState) => board.tokens.filter((token) => token.kind === 'object' && (token.terrain || token.symbol === 'wall'))

// These costs describe the registered map only. Unrecorded features can change any result.
export function gmMovementCells(board: GmEncounterState, token: GmToken, movement: Movement, heroes: readonly GmHero[] = []) {
  const budget = (movement.remaining ?? 0) / (movement.prone ? 2 : 1)
  if (board.grid?.mode === 'hex' || budget < 1) return []
  const terrain = terrainMarkers(board)
  const size = gmTokenSize(token, board.enemies, heroes)
  const beings = board.tokens.filter((other) => other.id !== token.id && other.kind !== 'object' &&
    board.enemies.find(({ id }) => id === other.enemyId)?.hp !== 0 && heroes.find(({ id }) => id === other.heroId)?.hp !== 0)
  const barriers = movement.passBeings || movement.movementMode === 'phase' ? [] : beings.filter((other) => {
    const otherSize = gmTokenSize(other, board.enemies, heroes)
    return gmOpposingTokens(token, other) && !other.allowPassage && otherSize > 0 && size - otherSize < 2
  })
  const width = board.columns - (token.width ?? 1) + 1
  const height = board.rows - (token.height ?? 1) + 1
  return gmReachableMovement(token, width, height, budget, (point) => {
    const { wall, difficult } = gmTerrainAt(terrain, token, point, movement)
    return { difficult, occupied: wall || beings.some((other) => overlaps(other, token, point)),
      blocked: wall && movement.movementMode !== 'phase' || barriers.some((other) => overlaps(other, token, point)) }
  })
}

export function newGmMovement(token: GmToken): GmMovementLog {
  return { origin: { x: token.x, y: token.y }, center: gmFootprintCenter(token),
    spent: 0, traveled: 0, extra: 0, enabled: true, displacement: 'tactical' }
}

export function gmRecordManualMove(board: GmEncounterState, token: GmToken, point: GmPoint, heroes: readonly GmHero[], via: readonly GmPoint[] = []): GmToken {
  const movement = token.movement
  const moved = token.x === point.x && token.y === point.y ? token : { ...token, x: point.x, y: point.y }
  if (board.grid?.mode === 'hex' || !movement?.enabled || movement.displacement !== 'tactical') return moved
  const hero = heroes.find(({ id }) => id === token.heroId)
  const enemy = board.enemies.find(({ id }) => id === token.enemyId)
  const rules = gmParticipantMovement(token, hero, enemy, gmHeroForm(board, token.heroId))
  const terrain = terrainMarkers(board)
  const { distance, cost } = gmTraceMovement(token, via, point,
    (point) => ({ difficult: gmTerrainAt(terrain, token, point, rules).difficult }))
  if (!distance) return moved
  return { ...moved, movement: { ...movement,
    traveled: movement.traveled + distance,
    spent: movement.spent + cost * (rules.prone ? 2 : 1) } }
}
