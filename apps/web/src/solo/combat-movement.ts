import { feetPerSquare } from '@vagabond/domain/distance'
import { fatiguePreventsRush } from '@vagabond/domain/sheet-tracking'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintCells, gmFootprintsOverlap, gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmMovementDistance, gmMovementFits, gmMovementLeg, gmReachableMovementDetails, gmTraceMovement } from '@vagabond/domain/gm-path'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import type { GmMovementMode } from '@vagabond/domain/gm-speed'
import { canPlaceToken, gmLimits, gmSizes, linkedToken, moveGmToken } from '@vagabond/domain/gm-table'
import type { GmDruidForm, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { gmDruidProfile, gmFormConditions } from '@vagabond/domain/gm-druid'
import { gmProfileSize } from '@vagabond/domain/gm-size'
import { attackLineClear, creatureSize, gripDistance, grippingCreatures, liveCreatureGrip } from './combat-contact'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { HeroLink } from './PlayArea'
import type { SludgePatch } from './spell-movement'

export const combatTerrains = ['wall', 'difficult', 'magical', 'climb', 'water'] as const
export type Terrain = typeof combatTerrains[number]
export type Footing = 'steady' | 'prone' | 'dazed' | 'prone-dazed'
type MovementRules = { speed: number; size: number; footing: Footing; weary: boolean; passBeings: boolean;
  treadsLightly?: boolean; climb?: boolean; swim?: boolean; waterWalk?: boolean; berserk?: true; blink?: true | 'spell'; speeds?: Partial<Record<GmMovementMode, number>> }
export type PairedAction = 'attack' | 'cast'
export type SwordSorceryUse = 'first' | 'second'
type Expenditure = { used: number; distance?: number; extra?: number; dazedMove?: true; usedAction?: true; skippedMove?: true; recoveredGrapple?: true; swordSorcery?: PairedAction | 'both' }
export type CombatMovement = { round: number; spent: Record<number, Expenditure>; tokenSpent?: Record<number, Expenditure>; terrain: Record<string, Terrain>; frozenWater?: readonly string[]; aquaWater?: readonly string[]; aquaPermanent?: readonly string[]; sludge?: readonly SludgePatch[] }
export const combatTravelModes = ['walk', 'jump', 'climb', 'swim', 'fly', 'glide', 'cling', 'phase', 'blink'] as const
export type TravelMode = typeof combatTravelModes[number]
export type CombatStep = { actor: number; token?: true; dragGrip?: true; smallHeroes?: number[]; round: number; from: GmPoint; rules: MovementRules }
export type CombatDestination = CombatStep & { to: GmPoint; mode: TravelMode; via?: GmPoint[]; geometry?: 'euclidean' | 'legacy'; pushEnemy?: number }
export type CombatDisplacement = { token: number; round: number; from: GmPoint; to: GmPoint; mode: 'forced' | 'teleport' | 'reposition' }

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
    || !isCombatCell(value.from) || !object(value.rules) || (value.dragGrip !== undefined && value.dragGrip !== true) ||
    (value.smallHeroes !== undefined && (!Array.isArray(value.smallHeroes) || value.smallHeroes.length > gmLimits.heroes ||
      !value.smallHeroes.every((actor) => numberIn(actor, 1, gmLimits.heroes))))) return false
  const { speed, size, footing, weary, passBeings, treadsLightly, climb, swim, waterWalk, berserk, blink } = value.rules
  return typeof speed === 'number' && speed >= 0 && speed <= gmLimits.number && numberIn(size, 0, gmSizes.length - 1)
    && (footing === 'steady' || footing === 'prone' || footing === 'dazed' || footing === 'prone-dazed')
    && typeof weary === 'boolean' && typeof passBeings === 'boolean'
    && [treadsLightly, climb, swim, waterWalk].every((value) => value === undefined || typeof value === 'boolean')
    && (berserk === undefined || berserk === true)
    && (blink === undefined || blink === 'spell' || blink === true && !value.token)
}

export const isCombatDestination = (value: unknown): value is CombatDestination =>
  object(value) && combatTravelModes.some((mode) => mode === value.mode) && isCombatCell(value.to) &&
  (value.via === undefined || Array.isArray(value.via) && value.via.length <= gmLimits.maxGrid ** 2 && value.via.every(isCombatCell)) &&
  (value.pushEnemy === undefined || numberIn(value.pushEnemy, 1, gmLimits.number) && !value.token && !value.dragGrip && crowdPushMode(value.mode)) &&
  (value.geometry === undefined || value.geometry === 'euclidean' || value.geometry === 'legacy') && isCombatStep(value)

export const crowdPushMode = (mode: unknown): mode is TravelMode =>
  mode === 'walk' || mode === 'climb' || mode === 'swim' || mode === 'fly' || mode === 'glide' || mode === 'cling'

export const isCombatDisplacement = (value: unknown): value is CombatDisplacement =>
  object(value) && numberIn(value.token, 1, gmLimits.number) && numberIn(value.round, 1, gmLimits.number)
  && (value.mode === 'forced' || value.mode === 'teleport' || value.mode === 'reposition')
  && isCombatCell(value.from) && isCombatCell(value.to)

export function movementRules(hero?: HeroLink, blinkSpell = false, form: GmDruidForm | undefined = hero?.form): MovementRules {
  const shape = gmDruidProfile(form)
  const conditions = shape ? gmFormConditions(hero?.conditionIds ?? [], form) : hero?.conditionIds
  const stopped = (hero?.hp ?? 0) <= 0 || hero?.restrained || (hero?.fatigue ?? 0) >= 5
    || conditions?.some(id => id === 'restrained' || id === 'incapacitated' || id === 'paralyzed' || id === 'unconscious')
  const prone = conditions?.includes('prone')
  const stunned = conditions?.includes('dazed')
  const size = shape && gmProfileSize(form)
  return { speed: stopped ? 0 : Math.max(0, shape ? shape.speeds.walk ?? 0 : hero?.speed ?? 0), size: size ? gmSizes.indexOf(size) : hero?.small ? 0 : 1,
    ...(shape && { speeds: stopped ? {} : shape.speeds }),
    footing: prone ? stunned ? 'prone-dazed' : 'prone' : stunned ? 'dazed' : 'steady',
    weary: fatiguePreventsRush(hero?.fatigue, hero?.ignoresFatigueForRush) || (!shape || !!form?.ownActions) && !!hero?.rushBlockedByLoad, passBeings: !!hero?.skirmisher,
    treadsLightly: hero?.treadsLightly, climb: hero?.climb, swim: hero?.swim, waterWalk: hero?.waterWalk,
    ...(conditions?.includes('berserk') && { berserk: true }),
    blink: hero?.heroClass === 'magus' && hero.level >= 6 ? true : blinkSpell ? 'spell' : undefined }
}

export function adjustCombatSpeed(rules: MovementRules, modifier = 0): MovementRules {
  if (!modifier) return rules
  const adjust = (speed: number) => speed > 0 ? Math.max(0, speed + modifier) : 0
  return { ...rules, speed: adjust(rules.speed),
    ...(rules.speeds && { speeds: Object.fromEntries(Object.entries(rules.speeds).map(([mode, speed]) => [mode, adjust(speed)])) }) }
}

const spentThisTurn = (board: GmEncounter, motion: CombatMovement | undefined, actor: number, asToken?: true) =>
  motion?.round === board.time.round ? (asToken ? motion.tokenSpent : motion.spent)?.[actor] : undefined

export const movementSpentAction = (board: GmEncounter, motion: CombatMovement | undefined, actor: number) =>
  !!spentThisTurn(board, motion, actor)?.usedAction

export const combatDistanceMoved = (board: GmEncounter, motion: CombatMovement | undefined, actor: number) =>
  spentThisTurn(board, motion, actor)?.distance ?? 0

export const swordSorcerySpent = (board: GmEncounter, motion: CombatMovement | undefined, actor: number) =>
  spentThisTurn(board, motion, actor)?.swordSorcery

export const isSwordSorceryUse = (value: unknown): value is SwordSorceryUse => value === 'first' || value === 'second'

export function canSkipCombatMove(board: GmEncounter, motion: CombatMovement | undefined, actor: number, asToken?: true) {
  const spent = spentThisTurn(board, motion, actor, asToken)
  return !spent?.skippedMove && !spent?.used
}

export function recordCombatExpenditure(board: GmEncounter, motion: CombatMovement | undefined, actor: number,
  cost: 'action' | 'move' | 'escape', pairedAction?: PairedAction, asToken?: true): CombatMovement {
  const sameRound = motion?.round === board.time.round
  const before = spentThisTurn(board, motion, actor, asToken) ?? { used: 0 }
  const after: Expenditure = cost !== 'move' ? { ...before, usedAction: true,
    ...(cost === 'escape' && { recoveredGrapple: true }),
    ...(pairedAction && { swordSorcery: before.swordSorcery ? 'both' : pairedAction }),
  } : { ...before, skippedMove: true }
  const spent = sameRound ? motion.spent : {}
  const tokenSpent = sameRound ? motion.tokenSpent : undefined
  return { ...motion, round: board.time.round, terrain: motion?.terrain ?? {},
    tokenSpent: asToken ? { ...tokenSpent, [actor]: after } : tokenSpent,
    spent: asToken ? spent : { ...spent, [actor]: after } }
}

export function movementAllowance(board: GmEncounter, motion: CombatMovement | undefined, actor: number, rules: MovementRules, asToken?: true) {
  const { used = 0, extra = 0, dazedMove, usedAction, skippedMove, recoveredGrapple } = spentThisTurn(board, motion, actor, asToken) ?? {}
  const marker = asToken && board.tokens.find((token) => token.id === actor)
  const acted = usedAction || (marker ? marker.enemyId !== undefined && board.acted?.enemyIds.includes(marker.enemyId)
    : !asToken && board.acted?.heroIds.includes(actor))
  const walk = (!skippedMove || extra > 0) && (!dazed(rules) || !!dazedMove || !acted && !rules.berserk)
  const hasSpeed = rules.speed > 0 || rules.blink === 'spell' && Object.values(rules.speeds ?? {}).some(speed => speed > 0)
  const blink = !!rules.blink && (!asToken || rules.blink === 'spell') && hasSpeed && !dazed(rules)
    && canSkipCombatMove(board, motion, actor, asToken)
  const remainingFor = (mode: TravelMode) => {
    if (mode === 'blink') return blink ? rangeLimits.near : 0
    const speed = mode === 'jump' || !rules.speeds ? rules.speed : rules.speeds[mode] ?? 0
    return speed > 0 ? Math.max(0, (skippedMove ? 0 : speed / (recoveredGrapple ? 2 : 1)) + extra - used) : 0
  }
  const special = (mode: GmMovementMode) => walk && !crawls(rules) &&
    (rules.speeds ? (rules.speeds[mode] ?? 0) > 0 : mode === 'climb' ? !!rules.climb : mode === 'swim' && !!rules.swim)
  return {
    remaining: remainingFor('walk'), remainingFor,
    rush: !asToken && !acted && !!rules.speed && !rules.weary && !crawls(rules) && !extra,
    walk, blink,
    climb: special('climb'), swim: special('swim'), fly: special('fly'), glide: special('glide'),
    cling: special('cling'), phase: special('phase'),
    jump: !skippedMove && !asToken && !acted && !!rules.speed && !crawls(rules) && gmMovementFits(rules.speed / 2, rules.speed + extra - used),
    actionToMove: dazed(rules) && !dazedMove,
  }
}

function footprint(point: GmPoint, token: GmToken) {
  return Array.from({ length: token.height ?? 1 }, (_, dy) =>
    Array.from({ length: token.width ?? 1 }, (_, dx) => cellKey({ x: point.x + dx, y: point.y + dy }))).flat()
}

export function tokenMovementRules(board: GmEncounter, token: GmToken, blinkSpell = false): MovementRules | undefined {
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
    weary: false, passBeings: false, treadsLightly: profile?.actions.some(action => action.includes('Ignores Difficult Terrain')),
    ...(conditions.includes('berserk') && { berserk: true }), blink: blinkSpell ? 'spell' : undefined }
}

function movingToken(board: GmEncounter, actor: number, asToken?: true) {
  return asToken ? board.tokens.find(({ id }) => id === actor) : linkedToken(board, { type: 'hero', id: actor })
}

export function reachableCombatCells(board: GmEncounter, motion: CombatMovement | undefined, actor: number, rules: MovementRules,
  mode: TravelMode, asToken?: true, smallHeroes: number[] = [], dragGrip?: true) {
  const token = movingToken(board, actor, asToken)
  const allowance = movementAllowance(board, motion, actor, rules, asToken)
  if (!token || board.grid?.mode === 'hex' || !allowance[mode] || grippingCreatures(board, token.id, motion).length) return []
  const budget = mode === 'jump' ? rules.speed / 2 : allowance.remainingFor(mode)
  return reachableGround(board, motion, token, rules, budget, mode, smallHeroes, false, dragGrip).map(({ x, y, cost }) => ({ x, y, cost }))
}

export function terrainBeforeIce(motion: CombatMovement | undefined, cell: string) {
  const terrain = motion?.terrain[cell]
  return terrain !== 'wall' && motion?.aquaWater?.includes(cell) ? 'water' : terrain
}

function effectiveTerrain(motion: CombatMovement | undefined, cell: string) {
  const terrain = terrainBeforeIce(motion, cell)
  if ((!terrain || terrain === 'water' && motion?.frozenWater?.includes(cell))
    && motion?.sludge?.some(patch => patch.cells.includes(cell))) return 'difficult'
  return terrain === 'water' && motion?.frozenWater?.includes(cell) ? undefined : terrain
}

export const difficultFooting = (motion: CombatMovement | undefined, token?: GmToken) =>
  !!(motion && token && footprint(token, token).some(key => {
    const terrain = effectiveTerrain(motion, key)
    return terrain && terrain !== 'wall'
  }))

export function enemyTerrainMoves(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, speed: number, prone: boolean, smallHeroes: number[], mode: 'walk' | 'fly' = 'walk', includeRoute = false) {
  const rules: MovementRules = { speed, size: creatureSize(board, token), footing: prone ? 'prone' : 'steady', weary: false, passBeings: false,
    treadsLightly: tokenMovementRules(board, token)?.treadsLightly }
  return reachableGround(board, motion, token, rules, movementAllowance(board, motion, token.id, rules, true).remaining, mode, smallHeroes, false, true, includeRoute)
    .map(({ x, y, cost, via }) => ({ x, y, cost, via }))
}

function ground(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, rules: MovementRules,
  mode: TravelMode, smallHeroes: number[], exclude?: GmToken, carrying = false) {
  const cellsAt = (point: GmPoint, marker: GmToken) => exclude ? gmFootprintCells({ ...marker, ...point }).map(cellKey) : footprint(point, marker)
  const endBlocked = new Set<string>()
  const pathBlocked = new Set<string>()
  for (const other of board.tokens) {
    if (other.id === token.id || other.id === exclude?.id || other.enemyId !== undefined && board.enemies.find(enemy => enemy.id === other.enemyId)?.hp === 0) continue
    const allied = token.kind !== 'enemy'
    const foe = allied ? other.kind === 'enemy' : other.kind === 'hero'
    const size = other.heroId !== undefined ? smallHeroes.includes(other.heroId) ? 0 : 1 : creatureSize(board, other)
    const blocksPath = mode !== 'phase' && (carrying || other.kind === 'object' || foe && !other.allowPassage && !rules.passBeings && size > 0 && rules.size - size < 2)
    for (const key of cellsAt(other, other)) {
      endBlocked.add(key)
      if (blocksPath) pathBlocked.add(key)
    }
  }
  const inspect = (point: GmPoint) => {
    const keys = cellsAt(point, token)
    const aerial = mode === 'fly' || mode === 'glide' || mode === 'phase'
    return {
      wall: mode !== 'phase' && keys.some(key => motion?.terrain[key] === 'wall'),
      landingWall: keys.some(key => motion?.terrain[key] === 'wall'),
      difficult: keys.some(key => {
        const terrain = effectiveTerrain(motion, key)
        return terrain === 'magical' || !aerial && (terrain === 'difficult' && !rules.treadsLightly ||
          terrain === 'water' && mode !== 'swim' && !(rules.waterWalk && mode === 'walk')
          || terrain === 'climb' && mode !== 'climb' && mode !== 'cling')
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

function draggedGrip(board: GmEncounter, token: GmToken, motion: CombatMovement | undefined, mode: TravelMode, dragGrip?: true) {
  return dragGrip && board.grid?.mode !== 'hex' && mode !== 'phase' && mode !== 'blink' ? liveCreatureGrip(board, token, motion) : undefined
}

const translate = (token: GmToken, from: GmPoint, to: GmPoint) =>
  ({ ...token, x: token.x + to.x - from.x, y: token.y + to.y - from.y })

function gripSizeCost(board: GmEncounter, source: GmToken, target: GmToken, smallHeroes: number[]) {
  const size = creatureSize(board, target, target.heroId !== undefined && smallHeroes.includes(target.heroId))
  const holder = source.grip?.kind === 'hero-grapple' ? gmSizes.indexOf(source.grip.size) : creatureSize(board, source)
  return size >= holder ? 2 : 1
}

export function grappleMovementCost(board: GmEncounter, source: GmToken, motion: CombatMovement | undefined, smallHeroes: number[]) {
  const grip = liveCreatureGrip(board, source, motion)
  return grip ? gripSizeCost(board, source, grip.victim, smallHeroes) : 1
}

export function moveCombatToken(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, to: GmPoint, mode: TravelMode, dragGrip?: true) {
  const grip = draggedGrip(board, token, motion, mode, dragGrip)
  const moved = moveGmToken(board, token.id, to.x, to.y)
  if (!grip || moved === board) return moved
  const destination = translate(grip.victim, token, to)
  const together = moveGmToken(moved, grip.target, destination.x, destination.y)
  return together === moved ? board : together
}

function travellingGround(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, rules: MovementRules,
  mode: TravelMode, smallHeroes: number[], dragGrip?: true) {
  const grip = draggedGrip(board, token, motion, mode, dragGrip)
  const lead = ground(board, motion, token, rules, mode, smallHeroes, grip?.victim)
  const crawl = crawls(rules) ? 2 : 1
  if (!grip) return { ...lead, multiplier: crawl }
  const captive = grip.victim
  const carried = ground(board, motion, captive, rules, mode, smallHeroes, token, true)
  const tethered = board.tokens.some(token => token.web?.target === captive.id)
    || grippingCreatures(board, captive.id, motion).some(holder => holder.id !== token.id)
    || !!liveCreatureGrip(board, captive, motion)
  const inspect = (point: GmPoint) => {
    const first = lead.inspect(point)
    const secondPoint = translate(captive, token, point)
    const second = carried.inspect(secondPoint)
    const outside = secondPoint.x < 0 || secondPoint.y < 0 || secondPoint.x >= carried.width || secondPoint.y >= carried.height
    const separated = outside || !attackLineClear(board, motion, { ...token, ...point }, secondPoint)
    return {
      wall: first.wall || second.wall,
      landingWall: first.landingWall || second.landingWall,
      blocked: first.blocked || second.blocked || tethered || separated,
      occupied: first.occupied || second.occupied,
      difficult: first.difficult || second.difficult,
    }
  }
  return { ...lead, inspect, multiplier: crawl * gripSizeCost(board, token, captive, smallHeroes) }
}

function reachableGround(board: GmEncounter, motion: CombatMovement | undefined, token: GmToken, rules: MovementRules,
  budget: number, mode: TravelMode, smallHeroes: number[] = [], legacy = false, dragGrip?: true, includeRoute = false): (GmPoint & { cost: number; distance: number; via?: GmPoint[] })[] {
  const { inspect, width, height, multiplier } = travellingGround(board, motion, token,
    mode === 'blink' ? { ...rules, passBeings: true } : rules, mode === 'blink' ? 'walk' : mode, smallHeroes, mode === 'blink' ? undefined : dragGrip)
  if (mode === 'blink') {
    const reach = Math.floor(budget / feetPerSquare)
    const cells: (GmPoint & { cost: number; distance: number })[] = []
    for (let y = Math.max(0, token.y - reach); y <= Math.min(height - 1, token.y + reach); y++) {
      for (let x = Math.max(0, token.x - reach); x <= Math.min(width - 1, token.x + reach); x++) {
        const point = { x, y }
        const distance = gmMovementDistance(token, point)
        const { occupied, wall } = inspect(point)
        if (!distance || !gmMovementFits(distance, budget) || occupied || wall) continue
        const leg = gmMovementLeg(token, point, cell => {
          const terrain = inspect(cell)
          return { blocked: terrain.wall || terrain.blocked }
        })
        if (Number.isFinite(leg.cost)) cells.push({ ...point, cost: distance, distance: 0 })
      }
    }
    return cells
  }
  if (mode === 'jump') {
    const cells: (GmPoint & { cost: number; distance: number })[] = []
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
        if (!wall && !occupied && !crossesWall) cells.push({ ...point, cost: budget, distance })
      }
    }
    return cells
  }
  if (!legacy) {
    return gmReachableMovementDetails(token, width, height, budget / multiplier, (point) => {
      const { wall, blocked, occupied, difficult, landingWall } = inspect(point)
      return { blocked: wall || blocked, occupied: occupied || landingWall, difficult }
    }, includeRoute).map((point) => ({ ...point, cost: point.cost * multiplier }))
  }
  // Replay moves made under the geometry in older campaign archives.
  const costs = new Map<string, number>([[cellKey(token), 0]])
  const distances = new Map<string, number>([[cellKey(token), 0]])
  const queues: GmPoint[][] = Array.from({ length: Math.floor(budget / feetPerSquare) + 1 }, () => [])
  queues[0]!.push({ x: token.x, y: token.y })
  const cells: (GmPoint & { cost: number; distance: number })[] = []
  for (let index = 0; index < queues.length; index++) {
    const cost = index * feetPerSquare
    for (const point of queues[index]!) {
      if (costs.get(cellKey(point)) !== cost) continue
      const distance = distances.get(cellKey(point))!
      if (cost && !inspect(point).occupied) cells.push({ ...point, cost, distance })
      for (let y = Math.max(0, point.y - 1); y <= Math.min(height - 1, point.y + 1); y++) {
        for (let x = Math.max(0, point.x - 1); x <= Math.min(width - 1, point.x + 1); x++) {
          const next = { x, y }
          const key = cellKey(next)
          if (sameCell(point, next) || (costs.get(key) ?? Infinity) <= cost) continue
          const { wall, difficult, blocked } = inspect(next)
          if (wall || blocked) continue
          const total = cost + feetPerSquare * (difficult ? 2 : 1) * multiplier
          if (total > budget || total >= (costs.get(key) ?? Infinity)) continue
          costs.set(key, total)
          distances.set(key, distance + feetPerSquare)
          queues[total / feetPerSquare]!.push(next)
        }
      }
    }
  }
  return cells
}

function combatDestinationTravel(board: GmEncounter, motion: CombatMovement | undefined, step: CombatDestination, speedModifier = 0) {
  const token = movingToken(board, step.actor, step.token)
  if (!token || board.grid?.mode === 'hex' || !sameCell(token, step.from) || step.round !== board.time.round
    || grippingCreatures(board, token.id, motion).length) return
  const { mode } = step
  const base = step.token ? tokenMovementRules(board, token, step.rules.blink === 'spell') : step.rules
  if (!base) return
  const rules = adjustCombatSpeed(base, speedModifier)
  const allowed = movementAllowance(board, motion, step.actor, rules, step.token)
  if (!allowed[mode]) return
  const legacy = step.geometry === 'legacy'
  const budget = mode === 'jump' ? legacy ? Math.ceil(rules.speed / 2) : rules.speed / 2 : allowed.remainingFor(mode)
  if (legacy && mode === 'jump' && budget > allowed.remaining) return
  if (!step.via?.length || mode === 'jump' || mode === 'blink' || legacy) {
    return reachableGround(board, motion, token, rules, budget, mode, step.smallHeroes ?? [], legacy, step.dragGrip).find((point) => sameCell(point, step.to))
  }
  const { width, height, inspect, multiplier } = travellingGround(board, motion, token, rules, mode, step.smallHeroes ?? [], step.dragGrip)
  if ([...step.via, step.to].some(({ x, y }) => x < 0 || x >= width || y < 0 || y >= height)) return
  const landing = inspect(step.to)
  if (!sameCell(token, step.to) && (landing.occupied || landing.landingWall)) return
  const movement = gmTraceMovement(token, step.via, step.to, (point) => {
    const { blocked, wall, difficult } = inspect(point)
    return { blocked: blocked || wall, difficult }
  })
  const cost = movement.cost * multiplier
  if (cost > 0 && gmMovementFits(cost, budget)) return { ...step.to, cost, distance: movement.distance }
}

export function combatDestinationCost(board: GmEncounter, motion: CombatMovement | undefined, step: CombatDestination, speedModifier = 0) {
  if (step.pushEnemy !== undefined) return crowdPushTravel(board, motion, step, speedModifier)?.cost
  return combatDestinationTravel(board, motion, step, speedModifier)?.cost
}

function crowdPushTravel(board: GmEncounter, motion: CombatMovement | undefined, step: CombatDestination, speedModifier: number) {
  if (step.token || step.dragGrip || step.geometry === 'legacy' || board.grid?.mode === 'hex' || !crowdPushMode(step.mode)) return
  const source = linkedToken(board, { id: step.actor, type: 'hero' })
  const enemy = board.enemies.find(enemy => enemy.id === step.pushEnemy && enemy.hp > 0)
  const target = enemy && linkedToken(board, { id: enemy.id, type: 'creature' })
  if (!source || !target || !sameCell(source, step.from) || step.round !== board.time.round || gripDistance(board, source, target) > 2
    || grippingCreatures(board, source.id, motion).length) return
  const rules = adjustCombatSpeed(step.rules, speedModifier)
  const allowed = movementAllowance(board, motion, step.actor, rules)
  if (!allowed[step.mode]) return
  const { inspect, width, height } = ground(board, motion, source, rules, step.mode, step.smallHeroes ?? [], target)
  const obstacles = board.tokens.filter(token => token.id !== source.id && token.id !== target.id
    && (token.enemyId === undefined || board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp > 0)))
  const inBounds = (point: GmPoint) => point.x >= 0 && point.x < width && point.y >= 0 && point.y < height
  const path = [...step.via ?? [], step.to]
  if (path.some(point => !inBounds(point))) return
  let actorAt: GmPoint = source
  let pushed = target
  let cost = 0
  let distance = 0
  const multiplier = crawls(rules) ? 2 : 1
  const finish = (impact?: number[]) => {
    if (!cost || !gmMovementFits(cost, allowed.remainingFor(step.mode)) || inspect(actorAt).occupied || inspect(actorAt).landingWall) return
    return { cost, distance, actorAt, pushed, impact }
  }
  for (const end of path) {
    const start = actorAt
    for (const point of gmMovementCells(start, end)) {
      const { wall, blocked } = inspect(point)
      if (wall || blocked) return
      if (gmFootprintsOverlap({ ...source, ...point }, pushed)) {
        const next = translate(pushed, actorAt, point)
        const occupied = obstacles.filter(token => gmFootprintsOverlap(next, token))
        const blockedTarget = gmFootprintCells(next).some(cell => !canPlaceToken(board, cell.x, cell.y) || effectiveTerrain(motion, cellKey(cell)) === 'wall')
        if (blockedTarget) return
        if (occupied.length) {
          const attempted = gmMovementLeg(start, point, inspect, source)
          const reached = gmMovementLeg(start, actorAt, inspect, source)
          cost += attempted.cost * multiplier
          distance += reached.distance
          return finish(occupied.map(token => token.id))
        }
        if (gmFootprintsOverlap({ ...source, ...point }, next)) return
        pushed = next
      }
      actorAt = point
    }
    const moved = gmMovementLeg(start, end, inspect, source)
    cost += moved.cost * multiplier
    distance += moved.distance
  }
  if (pushed === target && gripDistance(board, { ...source, ...actorAt }, target) >= gripDistance(board, source, target)) return
  return finish()
}

export function combatTerrain(board: GmEncounter, motion: CombatMovement | undefined, point: GmPoint, terrain?: Terrain) {
  if (!canPlaceToken(board, point.x, point.y) || board.grid?.mode === 'hex') return
  const old = motion?.terrain ?? {}
  const key = cellKey(point)
  if (old[key] === terrain) return
  const updated = { ...old }
  if (terrain) updated[key] = terrain
  else delete updated[key]
  return { ...motion, round: board.time.round, spent: motion?.round === board.time.round ? motion.spent : {},
    tokenSpent: motion?.round === board.time.round ? motion.tokenSpent : undefined, terrain: updated }
}

export function combatStep(board: GmEncounter, motion: CombatMovement | undefined, step: CombatStep | CombatDestination, speedModifier = 0) {
  const { actor, round, from } = step
  const token = movingToken(board, actor, step.token)
  if (round !== board.time.round || !token || !sameCell(token, from) || board.grid?.mode === 'hex'
    || grippingCreatures(board, token.id, motion).length) return
  const base = step.token ? tokenMovementRules(board, token, step.rules.blink === 'spell') : step.rules
  if (!base) return
  const rules = adjustCombatSpeed(base, speedModifier)
  const allowed = movementAllowance(board, motion, actor, rules, step.token)
  const before = spentThisTurn(board, motion, actor, step.token)
  let movement: Expenditure = before ?? { used: 0 }
  let next = board
  let usesAction: boolean
  let impact: number[] | undefined
  if ('mode' in step) {
    const push = step.pushEnemy !== undefined ? crowdPushTravel(board, motion, step, speedModifier) : undefined
    const travel = step.pushEnemy === undefined ? combatDestinationTravel(board, motion, step, speedModifier) : push
    if (!travel) return
    if (push) {
      next = moveGmToken(board, token.id, push.actorAt.x, push.actorAt.y)
      next = moveGmToken(next, push.pushed.id, push.pushed.x, push.pushed.y)
      impact = push.impact
    } else {
      next = moveCombatToken(board, motion, token, step.to, step.mode, step.dragGrip)
      if (next === board && !sameCell(token, step.to)) return
    }
    usesAction = step.mode !== 'blink' && (step.mode === 'jump' || allowed.actionToMove)
    movement = step.mode === 'blink' ? { ...movement, skippedMove: true } : { ...movement, used: movement.used + travel.cost,
      distance: (movement.distance ?? 0) + travel.distance,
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
  return { board: next, ...(impact && { impact }), movement: { ...motion, round, terrain: motion?.terrain ?? {},
    spent: step.token ? spent : { ...spent, [actor]: movement },
    tokenSpent: step.token ? { ...tokenSpent, [actor]: movement } : tokenSpent } }
}
