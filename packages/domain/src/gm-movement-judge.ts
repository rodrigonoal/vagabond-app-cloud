import { spells } from '@vagabond/rulebook/magic'
import { feetPerSquare } from './distance'
import { rangeLimits } from './gear'
import { gmActionCellDistance, gmActionDistance, gmCreatureActions, gmHeroActions, gmSpellDeliveries } from './gm-action-range'
import type { GmActionRange, GmTacticalAction } from './gm-action-range'
import { gmHeroForm } from './gm-druid'
import { gmFootprintCells, gmFootprintsOverlap } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmImmobile, gmMovementCells, gmParticipantMovement } from './gm-movement'
import { gmEnemyZone, gmEnemyActionAvailable, gmEnemyActionCanTarget } from './gm-opposition'
import { gmMovementDistance, gmMovementFits, gmTraceMovement } from './gm-path'
import { gmFlankers, gmOpposingTokens, gmTokenSize } from './gm-size'
import type { GmAreaGeometry, GmCondition, GmEncounter, GmEnemy, GmHero, GmMovementMode, GmToken } from './gm-table'
import type { DeliveryId } from './spell-calculator'

type Attack = { action: GmTacticalAction & { range: GmActionRange }; delivery?: DeliveryId }
export type GmPlanningAreaCoverage = (area: GmAreaGeometry & { sizeFeet?: number }) =>
  ((cell: GmPoint) => boolean) | undefined
type Targets = { token: GmToken; cells: GmPoint[]; conditions: readonly GmCondition[] }[]
type Opening = { round: number; cost: number; rushes: number; movementActions: number }
type Approach = { fastest: Opening | null; withoutRush: Opening | null; minimumCost: number | null }
type Step = GmPoint & {
  cost: number; prone: boolean; action: boolean; rush: boolean; mode?: GmMovementMode; allowance?: number
}
type Route = Step & { rushes: number; movementActions: number }

const offensiveSpells = new Set(spells.filter(({ damageBase }) => damageBase).map(({ id }) => id))
const actionWithRange = (action: GmTacticalAction): action is Attack['action'] =>
  !!action.range && (!action.range.area || action.range.size !== undefined)
const canAct = (participant?: GmHero | GmEnemy) =>
  participant?.hp !== 0 && !gmImmobile(participant?.conditions ?? []) &&
  (!participant || !('combat' in participant) || (participant.combat?.fatigue ?? 0) < 5)

function offensiveActions(board: GmEncounter, token: GmToken, hero?: GmHero, enemy?: GmEnemy): Attack[] {
  if (!canAct(hero ?? enemy)) return []
  if (enemy) return gmCreatureActions(enemy).filter((action) => gmEnemyActionAvailable(enemy, action) &&
    (action.kind === 'melee' || action.kind === 'ranged' || action.kind === 'cast' || !!action.save || /\bAttack\b/i.test(action.header ?? '')))
    .filter(actionWithRange).map((action) => ({ action }))
  const form = gmHeroForm(board, token.heroId)
  const weapons = gmHeroActions(hero, 'touch', form).filter((action) => !action.id.startsWith('spell-'))
    .filter(actionWithRange).map((action) => ({ action }))
  if (hero?.conditions.includes('berserk') || form && !form.ownActions) return weapons
  const casting = gmSpellDeliveries.flatMap(({ id, cost }): Attack[] => {
    const delivery = id as DeliveryId
    if (delivery === 'glyph' || delivery === 'imbue') return []
    return gmHeroActions(hero, delivery, form).filter(actionWithRange).filter((action) => {
      if (!action.id.startsWith('spell-')) return false
      const spellId = action.id.slice(6)
      const details = hero?.combat?.spellCasting?.find((spell) => spell.id === spellId)
      const checks = details?.checks.filter(({ difficulty }) => difficulty !== null) ?? []
      const discount = (details?.deliveryDiscount ?? 0) + Math.max(0, ...checks.map((check) => check.discount ?? 0))
      return offensiveSpells.has(spellId) && (details ? checks.length > 0 : !!hero?.combat?.castCheck)
        && Math.max(0, cost - discount) <= (hero?.mana ?? 0)
    }).map((action) => ({ action, delivery }))
  })
  return [...weapons, ...casting]
}

function visibility(board: GmEncounter) {
  const walls = new Set(board.tokens.filter((token) => token.kind === 'object' &&
    (token.terrain === 'wall' || token.symbol === 'wall' && !token.terrain))
    .flatMap((token) => gmFootprintCells(token)).map(({ x, y }) => y * board.columns + x))
  const cache = new Map<number, boolean>()
  const count = board.columns * board.rows
  return (from: GmPoint, to: GmPoint) => {
    if (!walls.size) return true
    const key = (from.y * board.columns + from.x) * count + to.y * board.columns + to.x
    const cached = cache.get(key)
    if (cached !== undefined) return cached
    const clear = Number.isFinite(gmTraceMovement(from, [], to,
      ({ x, y }) => ({ blocked: walls.has(y * board.columns + x) })).cost)
    cache.set(key, clear)
    return clear
  }
}

function canHit(board: GmEncounter, origins: GmPoint[], cells: GmPoint[], range: GmActionRange,
  visible: ReturnType<typeof visibility>, areaCoverage: GmPlanningAreaCoverage) {
  if (!range.area) return cells.some((cell) => origins.some((origin) =>
    (range.feet === null || gmActionCellDistance([origin], cell) <= range.feet) && visible(origin, cell)))
  const tool = range.area
  const coverage = (origin: GmPoint, end?: GmPoint) => areaCoverage({
    tool, origin, end, sizeFeet: range.size, steps: 0, widthSteps: 0, heightSteps: 0,
  })
  if (range.centered === 'chosen') {
    const hitsFrom = (aim: GmPoint) => {
      const inRange = range.feet === null || gmActionCellDistance(origins, aim) <= range.feet
      return inRange && origins.some((origin) => visible(origin, aim)) &&
        cells.some((cell) => coverage(aim)?.(cell) && visible(aim, cell))
    }
    if (cells.some(hitsFrom)) return true
    // A placed area can catch a footprint from a nearby, visible square.
    const radius = Math.ceil((range.size ?? 0) / feetPerSquare)
    for (const cell of cells) {
      for (let y = Math.max(0, cell.y - radius); y <= Math.min(board.rows - 1, cell.y + radius); y++) {
        for (let x = Math.max(0, cell.x - radius); x <= Math.min(board.columns - 1, cell.x + radius); x++) {
          if (hitsFrom({ x, y })) return true
        }
      }
    }
    return false
  }
  return origins.some((origin) => cells.some((cell) => visible(origin, cell) && coverage(origin, cell)?.(cell)))
}

function turnSteps(board: GmEncounter, token: GmToken, heroes: readonly GmHero[], hero?: GmHero, enemy?: GmEnemy) {
  const form = gmHeroForm(board, token.heroId)
  const fresh = { ...token, movement: undefined }
  const state = gmParticipantMovement(fresh, hero, enemy, form)
  const options = (prone: boolean) => {
    // Remove Prone from the hypothetical turn only. Forms can independently carry it.
    const standingHero = hero && { ...hero, conditions: prone ? hero.conditions : hero.conditions.filter((c) => c !== 'prone') }
    const standingEnemy = enemy && { ...enemy, conditions: prone ? enemy.conditions : enemy.conditions.filter((c) => c !== 'prone') }
    const modes = prone ? ['walk' as const] : state.modes
    return modes.map((mode) => gmParticipantMovement({ ...fresh, movementMode: mode }, standingHero, standingEnemy, form))
  }
  const searches = (prone: boolean) => options(prone).map((movement) => ({
    movement, search: (point: GmPoint, budget: number) => gmMovementCells(board, { ...fresh, x: point.x, y: point.y },
      { ...movement, remaining: budget }, heroes),
  }))
  const normal = searches(false)
  const crawl = state.prone ? searches(true) : []
  const cache = new Map<number, Step[]>()
  return { state, canSplit(step: Step, accept: (point: GmPoint) => boolean) {
    if (step.prone || step.allowance === undefined) return false
    const option = normal.find(({ movement }) => movement.movementMode === step.mode)
    const budget = step.allowance - step.cost
    return !!option && budget > 0 && option.search(step, budget).some(accept)
  }, steps(point: GmPoint, prone: boolean, allowRush = true): Step[] {
    const key = (point.y * board.columns + point.x) * 4 + Number(prone) * 2 + Number(allowRush)
    const cached = cache.get(key)
    if (cached) return cached
    const moves = new Map<string, Step>()
    const add = (step: Step) => {
      const code = `${step.x}:${step.y}:${Number(step.prone)}:${step.rush ? 'rush' : step.action ? 'free' : 'action'}:${step.mode ?? ''}`
      if ((moves.get(code)?.cost ?? Infinity) > step.cost) moves.set(code, step)
    }
    add({ x: point.x, y: point.y, cost: 0, prone, action: true, rush: false })
    const movementOptions = [...(prone ? crawl.map((option) => ({ ...option, stand: false })) : []),
      ...normal.map((option) => ({ ...option, stand: prone }))]
    for (const { movement, search, stand } of movementOptions) {
      const speed = movement.effective ?? 0
      const standCost = stand ? movement.standCost : 0
      if (speed < standCost) continue
      const budget = speed - standCost
      const canRush = allowRush && !movement.rushBlocked && !movement.dazed
      const canAttack = !movement.dazed
      if (stand || canAttack && !movement.prone) add({ x: point.x, y: point.y, cost: standCost,
        prone: movement.prone, action: canAttack, rush: false, mode: movement.movementMode, allowance: speed })
      const reachable = search(point, budget + (canRush ? speed : 0))
      for (const { x, y, cost } of reachable) {
        const stepCost = cost * (movement.prone ? 2 : 1)
        const rush = !gmMovementFits(stepCost, budget)
        add({ x, y, cost: standCost + stepCost, prone: movement.prone, action: !rush && canAttack, rush, mode: movement.movementMode, allowance: speed })
      }
    }
    const result = [...moves.values()]
    cache.set(key, result)
    return result
  } }
}

const emptyApproach = (): Approach => ({ fastest: null, withoutRush: null, minimumCost: null })
const betterOpening = (a: Opening, b: Opening) => a.round - b.round || a.rushes - b.rushes ||
  a.movementActions - b.movementActions || a.cost - b.cost

function recordOpening(approach: Approach, opening: Opening) {
  if (!approach.fastest || betterOpening(opening, approach.fastest) < 0) approach.fastest = opening
  if (!opening.rushes && (!approach.withoutRush || betterOpening(opening, approach.withoutRush) < 0)) approach.withoutRush = opening
  approach.minimumCost = Math.min(approach.minimumCost ?? Infinity, opening.cost)
}

function analyzeActor(board: GmEncounter, heroes: readonly GmHero[], token: GmToken, targets: Targets,
  visible: ReturnType<typeof visibility>, rounds: number, openingOnly: boolean, areaCoverage: GmPlanningAreaCoverage, hero?: GmHero, enemy?: GmEnemy) {
  const attacks = offensiveActions(board, token, hero, enemy)
  const meleeCapable = attacks.some(({ action }) => action.kind === 'melee')
  const movement = turnSteps(board, token, heroes, hero, enemy)
  const zone = enemy && gmEnemyZone(enemy).effective
  const positionCache = new Map<number, ReturnType<typeof position>>()
  const anchor = ({ x, y }: GmPoint) => y * board.columns + x
  function position(point: GmPoint) {
    const actor = { ...token, ...point }
    const cells = gmFootprintCells(actor)
    const seen = targets.filter((target) => target.cells.some((c) => cells.some((origin) => visible(origin, c))))
    const melee: GmToken[] = []
    let ranged = false
    let spell = false
    let backline = false
    let backlineFar = false
    for (const target of targets) {
      for (const { action, delivery } of attacks) {
        if (enemy && !gmEnemyActionCanTarget(action, target.conditions) ||
            !canHit(board, cells, target.cells, action.range, visible, areaCoverage)) continue
        if (action.kind === 'melee') melee.push(target.token)
        else if (action.kind === 'cast') {
          spell = true
          const distance = gmActionDistance(actor, target.token)
          if (delivery !== 'touch' && distance > rangeLimits.close) backline = true
          if (distance > rangeLimits.near) backlineFar = true
        } else {
          ranged = true
          const distance = gmActionDistance(actor, target.token)
          if (distance > rangeLimits.close) backline = true
          if (distance > rangeLimits.near) backlineFar = true
        }
      }
    }
    const flank = targets.some(({ token: target }) => gmActionDistance(actor, target) <= rangeLimits.close &&
      gmFlankers({ ...board, tokens: board.tokens.map((item) => item.id === actor.id ? actor : item) }, target, heroes)
        .some((item) => item.id === actor.id))
    return { melee, ranged, spell, backline, backlineFar, flank, sight: seen.length > 0 }
  }
  const at = (point: GmPoint) => {
    const key = anchor(point)
    const cached = positionCache.get(key)
    if (cached) return cached
    const value = position(point)
    positionCache.set(key, value)
    return value
  }
  const starting = at(token)
  const distanceToOpposition = (point: GmPoint) =>
    Math.min(...targets.map(({ token: target }) => gmActionDistance({ ...token, ...point }, target)))
  const startsAt = distanceToOpposition(token)
  const firstSteps = movement.steps(token, movement.state.prone)
  const normal = firstSteps.filter((step) => !step.rush && anchor(step) !== anchor(token))
  const reachable = [...new Map(normal.map((step) => [anchor(step), { x: step.x, y: step.y }])).values()]
  const retreatPositions = reachable.filter((point) => distanceToOpposition(point) > startsAt).length
  const approach = emptyApproach()
  const melee = emptyApproach()
  const ranged = emptyApproach()
  const spell = emptyApproach()
  const sight = emptyApproach()
  const flank = emptyApproach()
  let midlineSplit = false
  let attackPositions = 0
  const alternativeStarts = new Set<number>()
  let frontier: Route[] = [{ ...token, prone: movement.state.prone, cost: 0, action: true, rush: false, rushes: 0, movementActions: 0 }]
  const cheapest = new Map<number, number>()
  const primary = () => zone === 'Frontline' && meleeCapable ? melee : approach
  const purposes: [Approach, (result: ReturnType<typeof position>) => boolean][] = [
    [approach, (p) => !!p.melee.length || p.ranged || p.spell], [melee, (p) => !!p.melee.length],
    [ranged, (p) => p.ranged], [spell, (p) => p.spell], [sight, (p) => p.sight], [flank, (p) => p.flank],
  ]
  let goals: { metric: Approach; cells: GmPoint[] }[] | undefined
  const getGoals = () => {
    const grouped = purposes.map(([metric]) => ({ metric, cells: [] as GmPoint[] }))
    const blockers = board.tokens.filter((other) => other.id !== token.id && (other.kind !== 'object'
      ? board.enemies.find(({ id }) => id === other.enemyId)?.hp !== 0 && heroes.find(({ id }) => id === other.heroId)?.hp !== 0
      : other.terrain === 'wall' || other.symbol === 'wall' && !other.terrain))
    for (let y = 0; y + (token.height ?? 1) <= board.rows; y++) {
      for (let x = 0; x + (token.width ?? 1) <= board.columns; x++) {
        const point = { x, y }
        if (blockers.some((other) => gmFootprintsOverlap({ ...token, ...point }, other))) continue
        const seen = at(point)
        purposes.forEach(([, qualifies], i) => { if (qualifies(seen)) grouped[i].cells.push(point) })
      }
    }
    return grouped.filter(({ metric, cells }) => cells.length > 0 &&
      (!openingOnly || metric === primary() || zone === 'Midline' && metric === melee))
  }
  const maximumSpeed = Math.max(0, ...Object.values(movement.state.speeds))
  const positionalMetrics = [sight, flank]
  for (let round = 1; round <= rounds && frontier.length; round++) {
    const next = new Map<number, Route>()
    const positions = new Set<number>()
    if (round > 1) goals ??= getGoals()
    for (const route of frontier) {
      // A last-round Rush may yield sight or a flank, and spends the Action.
      const needRush = round === 1 || round < rounds || positionalMetrics.some((metric) => goals?.some((goal) => goal.metric === metric) &&
        (!metric.withoutRush || route.cost < (metric.minimumCost ?? Infinity)))
      if (round > 1) {
        const remaining = rounds - round
        const couldImprove = goals!.some(({ metric, cells }) => cells.some((cell) => {
          const lowerBound = gmMovementDistance(route, cell)
          const budget = maximumSpeed * (2 * remaining + (positionalMetrics.includes(metric) && needRush ? 2 : 1))
          if (!gmMovementFits(lowerBound, budget)) return false
          return metric === melee && zone === 'Midline' && !midlineSplit && round <= 2 ||
            !metric.fastest || !metric.withoutRush && route.rushes === 0 ||
            route.cost + lowerBound + 1e-8 < (metric.minimumCost ?? Infinity)
        }))
        if (!couldImprove) continue
      }
      for (const step of movement.steps(route, route.prone, needRush)) {
        const result = at(step)
        const opening = { round, cost: route.cost + step.cost, rushes: route.rushes, movementActions: route.movementActions }
        if (result.sight || result.flank) {
          const positionOpening = { ...opening, rushes: opening.rushes + Number(step.rush),
            movementActions: opening.movementActions + Number(!step.action && !step.rush) }
          if (result.sight) recordOpening(sight, positionOpening)
          if (result.flank) recordOpening(flank, positionOpening)
        }
        if (step.action && (result.melee.length || result.ranged || result.spell)) {
          positions.add(anchor(step))
          recordOpening(approach, opening)
          if (result.melee.length) recordOpening(melee, opening)
          if (result.ranged) recordOpening(ranged, opening)
          if (result.spell) recordOpening(spell, opening)
          if (!midlineSplit && zone === 'Midline' && result.melee.length && !step.prone && round <= 2) {
            midlineSplit = movement.canSplit(step, (exit) => {
              const distance = distanceToOpposition(exit)
              return distance > rangeLimits.close && distance <= rangeLimits.near
            })
          }
        }
        if (round === rounds) continue
        const rushes = route.rushes + Number(step.rush)
        const movementActions = route.movementActions + Number(!step.action && !step.rush)
        const key = ((anchor(step) * 2 + Number(step.prone)) * rounds + rushes) * rounds + movementActions
        if ((cheapest.get(key) ?? Infinity) > opening.cost) {
          cheapest.set(key, opening.cost)
          next.set(key, { ...step, ...opening, rushes, movementActions })
        }
      }
    }
    if (approach.fastest?.round === round) attackPositions = positions.size
    if (round === 1 && !openingOnly) {
      // Count distinct legal first steps from which the same Move can still reach an attack.
      for (const step of firstSteps) {
        if (!step.action || gmMovementDistance(token, step) === 0 || Math.max(Math.abs(token.x - step.x), Math.abs(token.y - step.y)) > 1) continue
        if (positions.has(anchor(step)) || movement.canSplit(step, (end) => positions.has(anchor(end)))) alternativeStarts.add(anchor(step))
      }
    }
    if (openingOnly && (primary().withoutRush || !attacks.length)) break
    frontier = [...next.values()]
  }
  return { tokenId: token.id, name: hero?.name ?? enemy?.name ?? token.name, zone, speed: movement.state.effective ?? null,
    size: gmTokenSize(token, board.enemies, heroes), rated: attacks.length > 0, meleeCapable, approach, melee, ranged, spell, sight, flank,
    reachable, attackPositions, alternativeStarts: alternativeStarts.size, retreatPositions, midlineSplit, backlineOpening: starting.backline, backlineFar: starting.backlineFar, startingDistance: startsAt }
}

export function judgeGmMovementEconomy(board: GmEncounter, heroes: readonly GmHero[], areaCoverage: GmPlanningAreaCoverage, options: { rounds?: number; compareTerrain?: boolean; openingOnly?: boolean } = {}) {
  if (board.grid?.mode === 'hex') throw new RangeError('The tactical movement judge requires a square grid.')
  const rounds = Math.min(4, Math.max(1, Math.floor(options.rounds ?? 2)))
  const participants = board.tokens.filter((token) => token.kind !== 'object').map((token) => {
    const hero = heroes.find(({ id }) => id === token.heroId)
    const enemy = board.enemies.find(({ id }) => id === token.enemyId)
    return { token, hero, enemy, active: (hero ?? enemy)?.hp !== 0, conditions: (hero ?? enemy)?.conditions ?? [] }
  })
  const visible = visibility(board)
  const bare = options.compareTerrain === false ? board : { ...board, tokens: board.tokens.filter((token) => token.kind !== 'object') }
  const openSight = visibility(bare)
  const actors = participants.filter(({ active }) => active).map(({ token, hero, enemy }) => {
    const targets = participants.filter((row) => row.active && gmOpposingTokens(token, row.token))
      .map((row) => ({ ...row, cells: gmFootprintCells(row.token) }))
    const result = analyzeActor(board, heroes, token, targets, visible, rounds, options.openingOnly ?? false, areaCoverage, hero, enemy)
    const baseline = bare.tokens.length < board.tokens.length ? analyzeActor(bare, heroes, token, targets, openSight, rounds, options.openingOnly ?? false, areaCoverage, hero, enemy) : result
    const cost = result.approach.minimumCost
    const openCost = baseline.approach.minimumCost
    return { ...result, hero: token.kind === 'hero',
      terrain: { openCost, extraCost: cost !== null && openCost !== null ? cost - openCost : null,
        deniesOpening: cost === null && openCost !== null, lostReachable: baseline.reachable.length - result.reachable.length } }
  })
  const party = actors.filter((actor) => actor.hero && actor.rated)
  const participates = (actor: typeof actors[number]) => (actor.approach.fastest?.round ?? Infinity) <= 2
  const fraction = (group: typeof actors, test: (actor: typeof actors[number]) => boolean) =>
    group.length ? group.filter(test).length / group.length : null
  return { rounds, actors, partyParticipation: fraction(party, participates),
    rushFrequency: fraction(actors.filter(participates), (actor) => !!actor.approach.fastest?.rushes &&
      (actor.approach.withoutRush?.round ?? Infinity) > actor.approach.fastest!.round),
    largeMobility: fraction(actors.filter((actor) => actor.size >= 2 && (actor.speed ?? 0) > 0), (actor) => actor.reachable.length > 0),
    midlineSplit: fraction(actors.filter((actor) => actor.zone === 'Midline'), (actor) => actor.midlineSplit),
    backlineOpening: fraction(actors.filter((actor) => actor.zone === 'Backline'), (actor) => actor.backlineOpening) }
}
