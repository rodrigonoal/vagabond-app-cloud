import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { feetPerSquare, metersPerSquare } from './distance'
import { gmFootprintsOverlap } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmCondition, GmDruidForm, GmEncounterState, GmEnemy, GmHero, GmMovementLog, GmToken } from './gm-table'
import { gmOpposingTokens, gmTokenSize } from './gm-size'
import { gmDirectMovement, gmFootprintCenter, gmMovementFits, gmReachableMovement, gmTraceMovement } from './gm-path'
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
  const perks = hero?.combat?.perks ?? []
  const fatigueBlocksRush = fatiguePreventsRush(fatigue, hero?.combat?.classId === 'barbarian' || perks.includes('endless-stamina'))
  const unable = (hero ?? enemy)?.hp === 0 || (fatigue ?? 0) >= 5 || gmImmobile(conditions) || conditions.includes('restrained')
  const prone = conditions.includes('prone')
  const modes = gmMovementModes.filter((mode) => speeds[mode] !== undefined)
  const chosen = modes.find((mode) => mode === token?.movementMode) ?? modes[0]
  const effective = chosen === undefined ? undefined : unable ? 0
    : prone ? (speeds.walk ?? 0) : speeds[chosen]
  const movementMode = prone ? 'walk' : chosen
  const tracking = token?.movement?.enabled ? token.movement : undefined
  const allowance = effective === undefined ? undefined : effective + (unable ? 0 : (tracking?.extra ?? 0) + (tracking?.rush ?? 0))
  const remaining = allowance === undefined ? undefined : unable ? 0 : allowance - (tracking?.spent ?? 0)
  const dazed = conditions.includes('dazed')
  const rushBlocked = unable || prone || dazed || fatigueBlocksRush || (!shape || !!form?.ownActions) && !!hero?.combat?.rushBlockedByLoad
  const canDeclareRush = !!hero || !!enemy && token?.creatureRush === true
  return { speeds, modes, chosen, movementMode, effective, allowance, prone, unable, dazed, remaining,
    treadsLightly: perks.includes('treads-lightly'),
    passBeings: perks.includes('skirmisher'), fatigue, fatigueBlocksRush, rushBlocked,
    rush: !rushBlocked && canDeclareRush && effective !== undefined && effective > 0 ? effective : undefined,
    rushDeclared: token?.movement?.rush,
    standCost: perks.includes('cat-like-reflexes') ? 5 : 10,
  }
}

type Movement = ReturnType<typeof gmParticipantMovement>
type MovementFootprint = Pick<GmToken, 'x' | 'y' | 'width' | 'height' | 'footprint'> & { id: string | number }
type MovementTerrain = MovementFootprint & Pick<GmToken, 'terrain' | 'symbol'>
const overlaps = (marker: MovementFootprint, token: MovementFootprint, point: GmPoint) =>
  marker.id !== token.id && gmFootprintsOverlap(marker, { ...token, ...point })

export function gmTerrainAt(terrain: readonly MovementTerrain[], token: MovementFootprint, point: GmPoint, { movementMode, treadsLightly }: TerrainRules) {
  const intersecting = terrain.filter((marker) => overlaps(marker, token, point))
  const wall = intersecting.some((marker) => marker.terrain === 'wall' || marker.symbol === 'wall' && !marker.terrain)
  const difficult = movementMode !== 'fly' && movementMode !== 'glide' && intersecting.some(({ terrain }) =>
    terrain === 'magical' || terrain === 'difficult' && !treadsLightly ||
    terrain === 'water' && movementMode !== 'swim' || terrain === 'climb' && movementMode !== 'climb' && movementMode !== 'cling')
  return { wall, difficult }
}

type TerrainRules = { movementMode?: Movement['movementMode']; treadsLightly?: boolean }
type LiveMovementRules = TerrainRules & { prone?: boolean; remaining?: number }

export const gmMovementTerrain = <T extends MovementTerrain & { kind: string }>(tokens: readonly T[]) =>
  tokens.filter((token) => token.kind === 'object' && (token.terrain || token.symbol === 'wall'))

// A Live Table drop declares one straight leg. Players can declare turns with separate drops.
export function gmLiveMovementLeg(token: MovementFootprint, point: GmPoint, rules: LiveMovementRules,
  terrain: readonly MovementTerrain[]) {
  const { remaining, prone, movementMode } = rules
  if (remaining === undefined || !terrain.length) {
    return { ...gmDirectMovement(token, point, prone, remaining), blocked: false }
  }
  const { distance, cost: base } = gmTraceMovement(token, [], point, (anchor) => {
    const { difficult, wall } = gmTerrainAt(terrain, token, anchor, rules)
    return { difficult, blocked: wall && movementMode !== 'phase' }
  })
  const blocked = distance > 0 && (!Number.isFinite(base) || gmTerrainAt(terrain, token, point, rules).wall)
  const cost = blocked ? distance : base * (prone ? 2 : 1)
  return { distance, blocked, cost, remaining: Math.max(0, remaining - cost), allowed: !blocked && gmMovementFits(cost, remaining) }
}

const terrainMarkers = (board: GmEncounterState) => gmMovementTerrain(board.tokens)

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
  return spendMovement(moved, movement, distance, cost * (rules.prone ? 2 : 1))
}

function spendMovement(token: GmToken, log: GmMovementLog, distance: number, cost: number): GmToken {
  if (!distance) return token
  return { ...token, movement: { ...log, traveled: log.traveled + distance, spent: log.spent + cost } }
}

export function gmMoveTrackedPawn(token: GmToken, point: GmPoint, rules: Movement, terrain: readonly MovementTerrain[] = []): GmToken | undefined {
  const moved = { ...token, ...point }
  if (!token.movement?.enabled) return moved
  if (rules.remaining === undefined) return
  const { distance, cost, allowed } = gmLiveMovementLeg(token, point, { ...rules, remaining: Math.max(0, rules.remaining) }, terrain)
  if (!allowed) return
  return spendMovement(moved, token.movement, distance, cost)
}

export function gmDeclareRush(token: GmToken, { rush }: Movement): GmMovementLog | undefined {
  const log = token.movement
  if (!log?.enabled || log.rush !== undefined || rush === undefined) return
  // Keep the declared amount when another mode, Speed or form is chosen.
  return { ...log, rush }
}

export function gmResetMovement(token: GmToken): GmMovementLog {
  return { ...newGmMovement(token), displacement: token.movement?.displacement ?? 'tactical' }
}
