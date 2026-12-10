import { feetPerSquare } from '@vagabond/domain/distance'
import { fatiguePreventsRush } from '@vagabond/domain/sheet-tracking'
import { gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMovementDistance, gmMovementFits, gmMovementLeg, gmReachableMovement, gmTraceMovement } from '@vagabond/domain/gm-path'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'
import { canPlaceToken, gmLimits, linkedToken, moveGmToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { HeroLink } from './PlayArea'

export const combatTerrains = ['wall', 'difficult', 'magical', 'climb', 'water'] as const
export type Terrain = typeof combatTerrains[number]
export type Footing = 'steady' | 'prone' | 'dazed' | 'prone-dazed'
type MovementRules = { speed: number; size: number; footing: Footing; weary: boolean; passBeings: boolean;
  treadsLightly?: boolean; climb?: boolean; swim?: boolean; speeds?: Partial<Record<GmMovementMode, number>> }
type Expenditure = { used: number; extra?: number; dazedMove?: true; usedAction?: true }
export type CombatMovement = { round: number; spent: Record<number, Expenditure>; tokenSpent?: Record<number, Expenditure>; terrain: Record<string, Terrain> }
export const combatTravelModes = ['walk', 'jump', 'climb', 'swim', 'fly', 'glide', 'cling', 'phase'] as const
export type TravelMode = typeof combatTravelModes[number]
export type CombatStep = { actor: number; token?: true; smallHeroes?: number[]; round: number; from: GmPoint; rules: MovementRules }
export type CombatDestination = CombatStep & { to: GmPoint; mode: TravelMode; via?: GmPoint[]; geometry?: 'euclidean' | 'legacy' }
export type CombatDisplacement = { token: number; round: number; from: GmPoint; to: GmPoint; mode: 'forced' | 'teleport' | 'reposition' }

const sizes = ['Small', 'Medium', 'Large', 'Huge', 'Giant', 'Colossal']
const cellKey = ({ x, y }: GmPoint) => x + ',' + y
const sameCell = (a: GmPoint, b: GmPoint) => a.x === b.x && a.y === b.y
const crawls = (rules: MovementRules) => rules.footing === 'prone' || rules.footing === 'prone-dazed'
const dazed = (rules: MovementRules) => rules.footing === 'dazed' || rules.footing === 'prone-dazed'
const numberIn = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export const isCombatCell = (value: unknown): value is GmPoint =>
  object(value) && numberIn(value.x, 0, gmLimits.maxGrid - 1) && numberIn(value.y, 0, gmLimits.maxGrid - 1)

export function isCombatStep(value: unknown): value is CombatStep {
  if (!object(value) || value.token !== undefined && value.token !== true ||
    !numberIn(value.actor, 1, value.token ? gmLimits.number : gmLimits.heroes) || !numberIn(value.round, 1, gmLimits.number)
    || !isCombatCell(value.from) || !object(value.rules) ||
    (value.smallHeroes !== undefined && (!Array.isArray(value.smallHeroes) || value.smallHeroes.length > gmLimits.heroes ||
      !value.smallHeroes.every((actor) => numberIn(actor, 1, gmLimits.heroes))))) return false
  const { speed, size, footing, weary, passBeings, treadsLightly, climb, swim } = value.rules
  return typeof speed === 'number' && speed >= 0 && speed <= gmLimits.number && numberIn(size, 0, sizes.length - 1)
    && (footing === 'steady' || footing === 'prone' || footing === 'dazed' || footing === 'prone-dazed')
    && typeof weary === 'boolean' && typeof passBeings === 'boolean'
    && [treadsLightly, climb, swim].every((value) => value === undefined || typeof value === 'boolean')
}

export const isCombatDestination = (value: unknown): value is CombatDestination =>
  object(value) && combatTravelModes.some((mode) => mode === value.mode) && isCombatCell(value.to) &&
  (value.via === undefined || Array.isArray(value.via) && value.via.length <= gmLimits.maxGrid ** 2 && value.via.every(isCombatCell)) &&
  (value.geometry === undefined || value.geometry === 'euclidean' || value.geometry === 'legacy') && isCombatStep(value)

export const isCombatDisplacement = (value: unknown): value is CombatDisplacement =>
  object(value) && numberIn(value.token, 1, gmLimits.number) && numberIn(value.round, 1, gmLimits.number)
  && (value.mode === 'forced' || value.mode === 'teleport' || value.mode === 'reposition')
  && isCombatCell(value.from) && isCombatCell(value.to)

export function movementRules(hero?: HeroLink): MovementRules {
  const conditions = hero?.conditionIds
  const stopped = (hero?.hp ?? 0) <= 0 || hero?.restrained || (hero?.fatigue ?? 0) >= 5
    || conditions?.some(id => id === 'restrained' || id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const prone = conditions?.includes('prone')
  const stunned = conditions?.includes('dazed')
  return { speed: stopped ? 0 : Math.max(0, hero?.speed ?? 0), size: hero?.small ? 0 : 1,
    footing: prone ? stunned ? 'prone-dazed' : 'prone' : stunned ? 'dazed' : 'steady',
    weary: fatiguePreventsRush(hero?.fatigue, hero?.ignoresFatigueForRush) || !!hero?.rushBlockedByLoad, passBeings: !!hero?.skirmisher,
    treadsLightly: hero?.treadsLightly, climb: hero?.climb, swim: hero?.swim }
}

const spentThisTurn = (board: GmEncounter, motion: CombatMovement | undefined, actor: number, asToken?: true) =>
  motion?.round === board.time.round ? (asToken ? motion.tokenSpent : motion.spent)?.[actor] : undefined

export const movementSpentAction = (board: GmEncounter, motion: CombatMovement | undefined, actor: number) =>
  !!spentThisTurn(board, motion, actor)?.usedAction

export function movementAllowance(board: GmEncounter, motion: CombatMovement | undefined, actor: number, rules: MovementRules, asToken?: true) {
  const { used = 0, extra = 0, dazedMove, usedAction } = spentThisTurn(board, motion, actor, asToken) ?? {}
  const marker = asToken && board.tokens.find((token) => token.id === actor)
  const acted = usedAction || (marker ? marker.enemyId !== undefined && board.acted?.enemyIds.includes(marker.enemyId)
    : !asToken && board.acted?.heroIds.includes(actor))
  const walk = !dazed(rules) || !!dazedMove || !acted
  const remainingFor = (mode: TravelMode) => {
    const speed = mode === 'jump' || !rules.speeds ? rules.speed : rules.speeds[mode] ?? 0
    return speed > 0 ? Math.max(0, speed + extra - used) : 0
  }
  const special = (mode: GmMovementMode) => walk && !crawls(rules) &&
    (rules.speeds ? rules.speeds[mode] !== undefined : mode === 'climb' ? !!rules.climb : mode === 'swim' && !!rules.swim)
  return {
    remaining: remainingFor('walk'), remainingFor,
    rush: !asToken && !acted && !!rules.speed && !rules.weary && !crawls(rules) && !extra,
    walk,
    climb: special('climb'), swim: special('swim'), fly: special('fly'), glide: special('glide'),
    cling: special('cling'), phase: special('phase'),
    jump: !asToken && !acted && !!rules.speed && !crawls(rules) && gmMovementFits(rules.speed / 2, rules.speed + extra - used),
    actionToMove: dazed(rules) && !dazedMove,
  }
}

function footprint(point: GmPoint, token: GmToken) {
  return Array.from({ length: token.height ?? 1 }, (_, dy) =>
    Array.from({ length: token.width ?? 1 }, (_, dx) => cellKey({ x: point.x + dx, y: point.y + dy }))).flat()
}

function creatureSize(board: GmEncounter, token: GmToken) {
  const enemy = board.enemies.find(item => item.id === token.enemyId)
  const profile = enemy?.profileId ? gmCreatureById.get(enemy.profileId) : undefined
  const variant = profile && creatureVariants(profile)[enemy?.variant ?? 0]
  const size = variant ? sizes.indexOf(variant.size) : -1
  const area = (token.width ?? 1) * (token.height ?? 1)
  return size >= 0 ? size : area >= 17 ? 5 : area >= 10 ? 4 : area >= 5 ? 3 : area > 1 ? 2 : 1
}

export function tokenMovementRules(board: GmEncounter, token: GmToken): MovementRules | undefined {
  if (token.kind === 'object' || token.heroId !== undefined) return
  const enemy = board.enemies.find(({ id }) => id === token.enemyId)
  const profile = gmReferenceProfileById.get(enemy?.profileId ?? '')
  if (!profile && token.movementSpeed === undefined) return
  const conditions = enemy?.conditions ?? []
  const stopped = enemy?.hp === 0 || conditions.some((id) =>
    id === 'restrained' || id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const printed = gmCreatureSpeeds(profile?.stats.Speed ?? '', enemy?.variant)
  const speeds = stopped ? {} : { ...printed, ...(token.movementSpeed === undefined ? {} : { walk: token.movementSpeed }) }
  const prone = conditions.includes('prone')
  const stunned = conditions.includes('dazed')
  return { speed: speeds.walk ?? 0, speeds, size: creatureSize(board, token),
    footing: prone ? stunned ? 'prone-dazed' : 'prone' : stunned ? 'dazed' : 'steady',
    weary: false, passBeings: false }
}

function movingToken(board: GmEncounter, actor: number, asToken?: true) {
  return asToken ? board.tokens.find(({ id }) => id === actor) : linkedToken(board, { type: 'hero', id: actor })
}

export function reachableCombatCells(board: GmEncounter, motion: CombatMovement | undefined, actor: number, rules: MovementRules,
  mode: TravelMode, asToken?: true, smallHeroes: number[] = []) {
  const token = movingToken(board, actor, asToken)
  const allowance = movementAllowance(board, motion, actor, rules, asToken)
  if (!token || board.grid?.mode === 'hex' || !allowance[mode]) return []
  const budget = mode === 'jump' ? rules.speed / 2 : allowance.remainingFor(mode)
  return reachableGround(board, motion, token, rules, budget, mode, smallHeroes)
}

export const difficultFooting = (motion: CombatMovement | undefined, token?: GmToken) =>
  !!(motion && token && footprint(token, token).some(key => !!motion.terrain[key] && motion.terrain[key] !== 'wall'))

export function enemyTerrainMoves(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, speed: number, prone: boolean, smallHeroes: number[]) {
  const rules: MovementRules = { speed, size: creatureSize(board, token), footing: prone ? 'prone' : 'steady', weary: false, passBeings: false }
  return reachableGround(board, motion, token, rules, movementAllowance(board, motion, token.id, rules, true).remaining, 'walk', smallHeroes)
}

function ground(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, rules: MovementRules,
  mode: TravelMode, smallHeroes: number[]) {
  const endBlocked = new Set<string>()
  const pathBlocked = new Set<string>()
  for (const other of board.tokens) {
    if (other.id === token.id || other.enemyId !== undefined && board.enemies.find(enemy => enemy.id === other.enemyId)?.hp === 0) continue
    const allied = token.kind !== 'enemy'
    const foe = allied ? other.kind === 'enemy' : other.kind === 'hero'
    const size = other.heroId !== undefined ? smallHeroes.includes(other.heroId) ? 0 : 1 : creatureSize(board, other)
    const blocksPath = mode !== 'phase' && (other.kind === 'object' || foe && !other.allowPassage && !rules.passBeings && size > 0 && rules.size - size < 2)
    for (const key of footprint(other, other)) {
      endBlocked.add(key)
      if (blocksPath) pathBlocked.add(key)
    }
  }
  const inspect = (point: GmPoint) => {
    const keys = footprint(point, token)
    const aerial = mode === 'fly' || mode === 'glide' || mode === 'phase'
    return {
      wall: mode !== 'phase' && keys.some(key => motion?.terrain[key] === 'wall'),
      landingWall: keys.some(key => motion?.terrain[key] === 'wall'),
      difficult: keys.some(key => {
        const terrain = motion?.terrain[key]
        return terrain === 'magical' || !aerial && (terrain === 'difficult' && !rules.treadsLightly ||
          terrain === 'water' && mode !== 'swim' || terrain === 'climb' && mode !== 'climb' && mode !== 'cling')
      }),
      blocked: keys.some(key => pathBlocked.has(key)),
      occupied: keys.some(key => endBlocked.has(key)),
    }
  }
  return { inspect, width: board.columns - (token.width ?? 1) + 1, height: board.rows - (token.height ?? 1) + 1 }
}

export function unobstructedCombatLandings(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken) {
  const size = creatureSize(board, token)
  const { inspect, width, height } = ground(board, motion, token,
    { speed: 0, size, footing: 'steady', weary: false, passBeings: false }, 'phase', [])
  const points: GmPoint[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const point = { x, y }
      const cell = inspect(point)
      if (!cell.occupied && !cell.landingWall && !sameCell(point, token)) points.push(point)
    }
  }
  return points
}

function reachableGround(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, rules: MovementRules,
  budget: number, mode: TravelMode, smallHeroes: number[] = [], legacy = false) {
  const { inspect, width, height } = ground(board, motion, token, rules, mode, smallHeroes)
  if (mode === 'jump') {
    const cells: (GmPoint & { cost: number })[] = []
    const reach = Math.floor(rules.speed / 2 / feetPerSquare)
    for (let y = Math.max(0, token.y - reach); y <= Math.min(height - 1, token.y + reach); y++) {
      for (let x = Math.max(0, token.x - reach); x <= Math.min(width - 1, token.x + reach); x++) {
        const point = { x, y }
        const distance = legacy ? gmGridSteps(token, point, false) * feetPerSquare : gmMovementDistance(token, point)
        if (!distance || !gmMovementFits(distance, rules.speed / 2)) continue
        const { wall, occupied } = inspect(point)
        const squares = legacy ? distance / feetPerSquare : 0
        const crossesWall = legacy ? Array.from({ length: squares - 1 }, (_, index) => (index + 1) / squares)
          .some(step => inspect({ x: Math.round(token.x + (x - token.x) * step), y: Math.round(token.y + (y - token.y) * step) }).wall)
          : gmMovementLeg(token, point, (cell) => ({ blocked: inspect(cell).wall })).cost === Infinity
        if (!wall && !occupied && !crossesWall) cells.push({ ...point, cost: budget })
      }
    }
    return cells
  }
  if (!legacy) {
    const multiplier = crawls(rules) ? 2 : 1
    return gmReachableMovement(token, width, height, budget / multiplier, (point) => {
      const { wall, blocked, occupied, difficult, landingWall } = inspect(point)
      return { blocked: wall || blocked, occupied: occupied || landingWall, difficult }
    }).map((point) => ({ ...point, cost: point.cost * multiplier }))
  }
  // Replay moves made under the geometry in older campaign archives.
  const costs = new Map<string, number>([[cellKey(token), 0]])
  const queues: GmPoint[][] = Array.from({ length: Math.floor(budget / feetPerSquare) + 1 }, () => [])
  queues[0]!.push({ x: token.x, y: token.y })
  const cells: (GmPoint & { cost: number })[] = []
  for (let index = 0; index < queues.length; index++) {
    const cost = index * feetPerSquare
    for (const point of queues[index]!) {
      if (costs.get(cellKey(point)) !== cost) continue
      if (cost && !inspect(point).occupied) cells.push({ ...point, cost })
      for (let y = Math.max(0, point.y - 1); y <= Math.min(height - 1, point.y + 1); y++) {
        for (let x = Math.max(0, point.x - 1); x <= Math.min(width - 1, point.x + 1); x++) {
          const next = { x, y }
          const key = cellKey(next)
          if (sameCell(point, next) || (costs.get(key) ?? Infinity) <= cost) continue
          const { wall, difficult, blocked } = inspect(next)
          if (wall || blocked) continue
          const total = cost + feetPerSquare * (difficult ? 2 : 1) * (crawls(rules) ? 2 : 1)
          if (total > budget || total >= (costs.get(key) ?? Infinity)) continue
          costs.set(key, total)
          queues[total / feetPerSquare]!.push(next)
        }
      }
    }
  }
  return cells
}

export function combatDestinationCost(board: GmEncounter, motion: CombatMovement | undefined, step: CombatDestination) {
  const token = movingToken(board, step.actor, step.token)
  if (!token || board.grid?.mode === 'hex' || !sameCell(token, step.from) || step.round !== board.time.round) return
  const { mode } = step
  const rules = step.token ? tokenMovementRules(board, token) : step.rules
  if (!rules) return
  const allowed = movementAllowance(board, motion, step.actor, rules, step.token)
  if (!allowed[mode]) return
  const legacy = step.geometry === 'legacy'
  const budget = mode === 'jump' ? legacy ? Math.ceil(rules.speed / 2) : rules.speed / 2 : allowed.remainingFor(mode)
  if (legacy && mode === 'jump' && budget > allowed.remaining) return
  if (!step.via?.length || mode === 'jump' || legacy) {
    return reachableGround(board, motion, token, rules, budget, mode, step.smallHeroes ?? [], legacy).find((point) => sameCell(point, step.to))?.cost
  }
  const { width, height, inspect } = ground(board, motion, token, rules, mode, step.smallHeroes ?? [])
  if ([...step.via, step.to].some(({ x, y }) => x < 0 || x >= width || y < 0 || y >= height)) return
  const landing = inspect(step.to)
  if (!sameCell(token, step.to) && (landing.occupied || landing.landingWall)) return
  const movement = gmTraceMovement(token, step.via, step.to, (point) => {
    const { blocked, wall, difficult } = inspect(point)
    return { blocked: blocked || wall, difficult }
  })
  const cost = movement.cost * (crawls(rules) ? 2 : 1)
  return cost > 0 && gmMovementFits(cost, budget) ? cost : undefined
}

export function combatTerrain(board: GmEncounter, motion: CombatMovement | undefined, point: GmPoint, terrain?: Terrain) {
  if (!canPlaceToken(board, point.x, point.y) || board.grid?.mode === 'hex') return
  const old = motion?.terrain ?? {}
  const key = cellKey(point)
  if (old[key] === terrain) return
  const updated = { ...old }
  if (terrain) updated[key] = terrain
  else delete updated[key]
  return { round: board.time.round, spent: motion?.round === board.time.round ? motion.spent : {},
    tokenSpent: motion?.round === board.time.round ? motion.tokenSpent : undefined, terrain: updated }
}

export function combatStep(board: GmEncounter, motion: CombatMovement | undefined, step: CombatStep | CombatDestination) {
  const { actor, round, from } = step
  const token = movingToken(board, actor, step.token)
  if (round !== board.time.round || !token || !sameCell(token, from) || board.grid?.mode === 'hex') return
  const rules = step.token ? tokenMovementRules(board, token) : step.rules
  if (!rules) return
  const allowed = movementAllowance(board, motion, actor, rules, step.token)
  const before = spentThisTurn(board, motion, actor, step.token)
  let movement: Expenditure = before ?? { used: 0 }
  let next = board
  let usesAction: boolean
  if ('mode' in step) {
    const cost = combatDestinationCost(board, motion, step)
    if (cost === undefined) return
    next = moveGmToken(board, token.id, step.to.x, step.to.y)
    usesAction = step.mode === 'jump' || allowed.actionToMove
    movement = { ...movement, used: movement.used + cost,
      dazedMove: dazed(rules) ? true : movement.dazedMove }
  } else {
    if (!allowed.rush) return
    movement = { ...movement, extra: rules.speed, dazedMove: dazed(rules) ? true : movement.dazedMove }
    usesAction = true
  }
  if (usesAction) {
    movement = { ...movement, usedAction: true }
    if (step.token && token.enemyId !== undefined && !board.acted?.enemyIds.includes(token.enemyId)) {
      next = { ...next, acted: { heroIds: board.acted?.heroIds ?? [], enemyIds: [...(board.acted?.enemyIds ?? []), token.enemyId] } }
    } else if (!step.token && !board.acted?.heroIds.includes(actor)) next = { ...next,
      acted: { heroIds: [...(board.acted?.heroIds ?? []), actor], enemyIds: board.acted?.enemyIds ?? [] } }
  }
  const sameRound = motion?.round === round
  const spent = sameRound ? motion.spent : {}
  const tokenSpent = sameRound ? motion.tokenSpent : undefined
  return { board: next, movement: { round, terrain: motion?.terrain ?? {},
    spent: step.token ? spent : { ...spent, [actor]: movement },
    tokenSpent: step.token ? { ...tokenSpent, [actor]: movement } : tokenSpent } }
}
