import { nearestLure } from './spell-mirage'
import { recordLeagueTravel } from './league-travel'
import { gmMoveTo, gmTokenFacing } from '@vagabond/domain/gm-facing'
import { hasVerticalPoses } from '../art/monster-render'
import { leaguePerceived } from './enemy-perception'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { itemById, rangeLimits } from '@vagabond/domain/gear'
import { gmVerticalSeparation, gmActionCellDistance, gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmRouteRequest } from '@vagabond/domain/gm-path'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmImmobile, gmMovementCells, gmSquareVisibility, newGmMovement } from '@vagabond/domain/gm-movement'
import { gmComboParts, gmEnemyActionAvailable, gmEnemyActionCanTarget, gmEnemyZone, gmOppositionTargets } from '@vagabond/domain/gm-opposition'
import { gmResolutionRecipients, newGmResolution } from '@vagabond/domain/gm-resolution'
import { gmOpposingTokens, gmTokenSide, gmTokenSize } from '@vagabond/domain/gm-size'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmEnemy, GmHero, GmMovementMode, GmToken } from '@vagabond/domain/gm-table'
import { planLeagueArea } from './enemy-area'
import { leagueEnemyInAntimagic, aimLeagueAntimagic, leagueGround, leagueAntimagicCoverage, leagueCombatTerrain, leagueParticipantMovement } from './enemy-antimagic'
import { leagueDailyLimit, leagueEnemyActions, leagueEngulf, leagueRustTouch, leagueSupportsAreaStrike, leagueSupportsStrike, leagueWebShot } from './enemy-procedures'
import { leagueRustContact } from './combat-corrosion'
import type { RustContact } from './combat-corrosion'
import type { PartyHero } from './party-save'
import type { FixedArea } from './spell-area'

type Target = { token: GmToken; conditions: readonly GmCondition[] }
type Position = { lure?: GmPoint; point: GmPoint; cost: number; mode?: GmMovementMode }
type Strike = { action: GmTacticalAction; count: number }
type AreaStrike = { action: GmTacticalAction; geometry: FixedArea; targets: number[] }
type EnemyTurn =
  | { kind: 'act'; from: Position; target: number; gambit: GmTacticalAction; strikes: Strike[]; area?: AreaStrike; rustContact?: RustContact }
  | { kind: 'area'; from: Position; gambit: GmTacticalAction; geometry: FixedArea; targets: number[] }
  | { kind: 'move'; to: Position }
  | { kind: 'context'; action: GmTacticalAction }
  | { kind: 'pass' }

function opposition(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[]) {
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  if (!token || gmTokenSide(token) !== 'opposition' || enemy.hp <= 0 || gmImmobile(enemy.conditions) || board.grid?.mode === 'hex') return
  // Nonselective areas treat anyone outside this list as a bystander
  // who must be spared. A charmed enemy can still fight the rest of the party.
  const protectedHeroes = enemy.conditions.includes('charmed') && !leagueEnemyInAntimagic(board, enemy.id)
    ? enemy.effects?.flatMap(effect => effect.charmCaster ? [effect.charmCaster] : []) : undefined
  const occupants = gmOppositionTargets(board, heroes).flatMap(({ token: other, conditions }): Target[] =>
    other && !protectedHeroes?.includes(other.heroId ?? 0) && gmOpposingTokens(token, other) ? [{ token: other, conditions }] : [])
  const targets = occupants.filter((target) => leaguePerceived(enemy, token, target.token, target.conditions))
  return { token, targets, occupants }
}

export function enemyPassReason(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[]) {
  if (gmImmobile(enemy.conditions)) return 'immobile' as const
  const side = opposition(board, enemy, heroes)
  if (side && !side.targets.length && side.occupants.length) return 'unseen' as const
  if (side && !side.occupants.length && enemy.conditions.includes('charmed')) return 'charmed' as const
  if (side?.targets.length && side.targets.every(t => Math.abs(gmVerticalSeparation(side.token, t.token)) >= 2)) return 'height' as const
}

export function movementPositions(board: GmEncounter, token: GmToken, enemy: GmEnemy, heroes: readonly GmHero[],
  route?: GmRouteRequest & { mode: GmMovementMode }) {
  const movement = leagueParticipantMovement(board, token, undefined, enemy)
  const modes = token.movement?.spent || movement.prone ? [movement.movementMode] : movement.modes
  const occupyBeings = gmReferenceProfileById.get(enemy.profileId ?? '')?.actions.some((rule) => /^Amorphous:/i.test(rule))
  const rider = enemy.conjured?.rider
  const terrain = leagueCombatTerrain(enemy.profileId === 'spider-giant' || rider
    ? { ...board, tokens: board.tokens.filter(t => !(rider && rider === t.heroId || enemy.profileId === 'spider-giant' && t.spiderWeb)) } : board)
  return modes.flatMap((mode): Position[] => {
    if (!mode) return []
    const option = leagueParticipantMovement(board, { ...token, movementMode: mode }, undefined, enemy)
    const ground = leagueGround(terrain, { ...token, movementMode: mode })
    if (ground.stuck && enemy.conditions.includes('dazed')) return []
    return gmMovementCells(ground.board, token, { ...option, occupyBeings, stopAt: ground.stuck ? leagueGround(terrain, token, undefined, true).stopAt : ground.stopAt }, heroes, mode === route?.mode ? route : undefined)
      .map(({ x, y, cost }) => ({ point: { x, y }, cost: option.prone ? cost * 2 : cost, mode }))
  })
}

const at = (token: GmToken, position: Position) => ({ ...token, ...position.point })
const positionOrder = (a: Position, b: Position) => a.cost - b.cost || a.point.y - b.point.y || a.point.x - b.point.x
const direct = (action: GmTacticalAction) => !!action.range && !action.range.self && !action.range.area
const distanceToParty = (token: GmToken, targets: Target[]) => Math.min(...targets.map((target) => gmActionDistance(token, target.token)))

function weaponRange(action: GmTacticalAction): GmTacticalAction {
  if (action.range || !/\[Attack\]$/i.test(action.header ?? '')) return action
  const id = action.names[1].toLowerCase().replace(/\s+/g, '-')
  const weapon = itemById.get(id)?.weapon
  return weapon?.range === 'close' ? { ...action, kind: 'melee', range: { feet: rangeLimits.close } } : action
}

export function planLeagueEnemyTurn(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[], party: readonly PartyHero[] = []): EnemyTurn {
  if (board.acted?.enemyIds.includes(enemy.id)) return { kind: 'pass' }
  const state = opposition(board, enemy, heroes)
  if (!state?.targets.length) return { kind: 'pass' }
  const { token, targets } = state
  const dazed = enemy.conditions.includes('dazed')
  if (dazed && (token.movement?.spent || token.movement?.dazedAction)) return { kind: 'pass' }

  const zone = gmEnemyZone(enemy).effective
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const current: Position = { point: { x: token.x, y: token.y }, cost: 0 }
  const moves = movementPositions(board, token, enemy, heroes)
  const sticky = leagueGround(leagueCombatTerrain(board), token).stuck
  const lure = !sticky && !dazed && nearestLure(board, token)
  const distance = (pos: Position) => lure ? gmActionCellDistance(gmFootprintCells(at(token, pos)), lure) : Infinity
  const step = lure && moves.filter(move => distance(move) < distance(current))
    .sort((a, b) => distance(a) - distance(b) || positionOrder(a, b))[0]
  const investigate = lure && step && { ...step, lure }
  const positions = investigate ? [investigate] : dazed || sticky ? [current] : [current, ...moves]
  const antimagic = leagueAntimagicCoverage(board, token.id)
  const castingPositions = antimagic ? positions.filter((position) => !gmFootprintCells(at(token, position)).some(antimagic)) : positions
  const actions = leagueEnemyActions(enemy).filter(({ id, names }) =>
    id !== 'manual' && !(enemy.profileId === 'mimic' && names[1] === 'Mimic') && (!enemy.reinforcementTable || names[1].toLowerCase() !== 'spawn')).map(weaponRange)
  const usesLeft = (action: GmTacticalAction) => leagueDailyLimit(action)
    - (enemy.dailyUses?.find(({ action: id }) => id === action.id)?.spent ?? 0)
  const available = actions.filter((action) => gmEnemyActionAvailable(enemy, action) && usesLeft(action) > 0)
  let context: GmTacticalAction | undefined

  const canStrike = (actor: GmToken, target: Target, action: GmTacticalAction) => {
    if (enemy.morphed && action.names[1] === 'Drain' && !target.conditions.includes('restrained')) return false
    if (enemy.profileId === 'snake-giant-constrictor' && action.names[1] === 'Bite' && !target.conditions.includes('restrained')) return false
    if (action.names[1] === 'Tongue' && gmTokenSize(target.token, board.enemies, heroes) > 1) return false
    if (leagueWebShot(action) && heroes.some(({ id, effects }) => id === target.token.heroId && effects?.some(({ webSource }) => webSource !== undefined))) return false
    if (enemy.profileId === 'basilisk' && action.names[1] === 'Gaze') {
      if (target.conditions.includes('blinded') || gmImmobile(target.conditions) || enemy.conditions.includes('invisible')) return false
      const facing = gmTokenFacing(target.token)
      const dx = actor.x - target.token.x
      const dy = actor.y - target.token.y
      const forward = facing === 'north' ? -dy : facing === 'south' ? dy : facing === 'east' ? dx : -dx
      if (forward <= 0 || forward < Math.max(Math.abs(dx), Math.abs(dy))) return false
    }
    const range = action.range?.feet
    const origins = gmFootprintCells(actor)
    return gmEnemyActionCanTarget(action, target.conditions) && gmFootprintCells(target.token).some((cell) =>
      origins.some((origin) => (range == null || gmActionCellDistance([origin], cell, undefined, gmVerticalSeparation(actor, target.token)) <= range) && visible(origin, cell)))
  }
  const orderFrom = (position: Position) => distanceToParty(at(token, position), targets)
  if (enemy.goblinRole === 'warrior') {
    const melee = available.find(({ kind }) => kind === 'melee')
    const thrown = available.findIndex(({ kind }) => kind === 'ranged')
    if (melee && thrown > 0 && !targets.some((target) => canStrike(token, target, melee))) {
      available.unshift(...available.splice(thrown, 1))
    }
  }

  for (const action of available) {
    const actionPositions = action.kind === 'cast' ? castingPositions : positions
    if (!actionPositions.length) continue
    const rust = leagueRustTouch(action)
    const contacts = rust ? new Map(party.flatMap((hero) => {
      const contact = leagueRustContact(hero)
      return contact ? [[hero.id, contact] as const] : []
    })) : undefined
    if (contacts?.size === 0) continue
    if (action.range?.area && leagueSupportsAreaStrike(action)) {
      const candidates = actionPositions.flatMap((from) => planLeagueArea(board, at(token, from), action, targets, heroes, visible, state.occupants)
        .map((candidate) => ({ ...candidate, from })))
      candidates.sort((a, b) => b.score - a.score || positionOrder(a.from, b.from))
      const first = candidates[0]
      if (first) return { kind: 'area', gambit: action, ...first }
      continue
    }
    const combinations = action.kind === 'combo' ? gmComboParts(action, actions) : [[{ count: 1, action }]]
    if (!combinations.length) context ??= action
    let needsContext = false
    for (const combination of combinations) {
      const strikes = combination.filter((part): part is Strike => !!part.action && available.includes(part.action))
      if (strikes.length !== combination.length || strikes.some(({ action: part }) =>
        strikes.reduce((sum, strike) => sum + (strike.action === part ? strike.count : 0), 0) > usesLeft(part))) continue
      const origins = strikes.some(({ action: part }) => part.kind === 'cast') ? castingPositions : actionPositions
      if (!origins.length) continue
      const special = strikes.filter(({ action: part }) => !direct(part))
      const [areaPart] = special
      const areaAction = special.length === 1 && areaPart.count === 1 && areaPart.action.range?.area
        && leagueSupportsAreaStrike(areaPart.action) && strikes.every(({ action: part }) => leagueSupportsStrike(part))
        ? areaPart.action : undefined
      if (special.length && !areaAction) {
        context ??= action
        needsContext ||= !!(action.range || action.kind === 'combo' || action.save)
        continue
      }
      const directStrikes = areaAction ? strikes.filter(({ action: part }) => part !== areaAction) : strikes
      const pulls = enemy.profileId === 'frog-toad-giant' && directStrikes[0]?.action.names[1] === 'Tongue'
      const candidates = origins.flatMap((from) => {
        const actor = at(token, from)
        const aim = areaAction && planLeagueArea(board, actor, areaAction, targets, heroes, visible, state.occupants)
          .sort((a, b) => b.score - a.score)[0]
        if (areaAction && !aim) return []
        const area = areaAction && aim && { ...aim, action: areaAction }
        return targets.filter((target) => (!contacts || contacts.has(target.token.heroId ?? 0))
          && directStrikes.every((strike, index) => pulls && index === 1 || canStrike(actor, target, strike.action)))
          .map(({ token: target }) => ({ from, target: target.id, overlap: leagueEngulf(action) && gmFootprintsOverlap(actor, target), distance: gmActionDistance(actor, target), separation: orderFrom(from),
            area, rustContact: contacts?.get(target.heroId ?? 0) }))
      })
      candidates.sort((a, b) => {
        const stance = zone === 'Backline' ? Number(b.separation > rangeLimits.near) - Number(a.separation > rangeLimits.near) : 0
        return Number(b.overlap) - Number(a.overlap) || (b.area?.score ?? 0) - (a.area?.score ?? 0) || stance
          || positionOrder(a.from, b.from) || a.distance - b.distance || a.target - b.target
      })
      const first = candidates[0]
      if (first) return { kind: 'act', from: first.from, target: first.target, gambit: action, strikes,
        ...(first.area && { area: first.area }), ...(first.rustContact && { rustContact: first.rustContact }) }
    }
    if (needsContext) return { kind: 'context', action }
  }

  if (investigate) return { kind: 'move', to: investigate }
  if (context) return { kind: 'context', action: context }
  const currentDistance = orderFrom(current)
  const best = moves.map((to) => ({ to, distance: orderFrom(to) }))
    .filter(({ distance }) => zone === 'Backline' ? currentDistance <= rangeLimits.near && distance > currentDistance : distance < currentDistance)
    .sort((a, b) => (zone === 'Backline' ? b.distance - a.distance : a.distance - b.distance) || positionOrder(a.to, b.to))[0]
  return best ? { kind: 'move', to: best.to } : { kind: 'pass' }
}

export function applyLeagueEnemyMove(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[], destination: GmPoint, mode: GmMovementMode, controlled = false): GmEncounter {
  const token = enemy.conjured || controlled ? linkedToken(board, { type: 'creature', id: enemy.id }) : opposition(board, enemy, heroes)?.token
  if (!token || !enemy.hp || gmImmobile(enemy.conditions)) return board
  if (enemy.conditions.includes('dazed') && (board.acted?.enemyIds.includes(enemy.id) || token.movement?.spent || token.movement?.dazedAction)) return board
  let route: GmPoint[] = []
  const move = movementPositions(board, token, enemy, heroes, {
    mode, destination, report: (anchors) => { route = anchors },
  }).find(({ point, mode: option }) =>
    point.x === destination.x && point.y === destination.y && option === mode)
  if (!move) return board
  const movement = token.movement?.enabled ? token.movement : newGmMovement(token)
  const moved = { ...gmMoveTo(token, move.point, hasVerticalPoses(enemy.profileId)), movementMode: mode,
    movement: { ...movement, spent: movement.spent + move.cost } }
  const rider = enemy.conjured?.rider
  const result = aimLeagueAntimagic({ ...board, tokens: board.tokens.map((entry) => entry.id === token.id ? moved
    : rider && entry.heroId === rider ? gmMoveTo(entry, move.point) : entry) }, heroes, enemy.id)
  recordLeagueTravel(token, result.tokens.find(entry => entry.id === token.id)!, route)
  return result
}

export function prepareLeagueEnemyAction(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[], party?: readonly PartyHero[]) {
  const plan = planLeagueEnemyTurn(board, enemy, heroes, party)
  if (plan.kind !== 'act' && plan.kind !== 'area') return { board, plan, checks: [] }
  const positioned = plan.from.mode ? applyLeagueEnemyMove(board, enemy, heroes, plan.from.point, plan.from.mode)
    : aimLeagueAntimagic(board, heroes, enemy.id)
  if (plan.from.mode && positioned === board) return { board, plan: { kind: 'pass' } as const, checks: [] }
  const recipients = gmResolutionRecipients(positioned, heroes, enemy.id)
  const prefix = `${board.id}-${board.time.round}-${enemy.id}`
  const areaChecks = (action: GmTacticalAction, targets: number[]) => recipients.filter(({ id, type }) =>
    type === 'hero' ? targets.includes(id) : type === 'creature' && targets.includes(-id)).map(({ type, id, name }) => ({
    ...newGmResolution(action, `${prefix}-area-${type === 'hero' ? id : -id}`), target: { type, id, name },
  }))
  if (plan.kind === 'area') return { board: positioned, plan, checks: areaChecks(plan.gambit, plan.targets) }
  const target = recipients.find(({ token }) => token?.id === plan.target)
  if (!target) return { board, plan: { kind: 'pass' } as const, checks: [] }
  const { type, id, name } = target
  const checks = plan.strikes.flatMap(({ action, count }, index) => action === plan.area?.action ? areaChecks(action, plan.area.targets)
    : Array.from({ length: count }, (_, hit) => ({
      ...newGmResolution(action, `${prefix}-${index}-${hit}`), target: { type, id, name },
      ...(plan.rustContact && { outcome: 'fail' as const }),
    })))
  return { board: positioned, plan, checks }
}

export function planLeagueMidlineRetreat(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[]) {
  if (gmEnemyZone(enemy).effective !== 'Midline' || enemy.conditions.includes('dazed')) return
  const state = opposition(board, enemy, heroes)
  if (!state?.targets.length) return
  const { token, targets } = state
  const current = distanceToParty(token, targets)
  if (leagueGround(leagueCombatTerrain(board), token).stuck || current >= rangeLimits.near) return
  return movementPositions(board, token, enemy, heroes).map((position) => ({ position, distance: distanceToParty(at(token, position), targets) }))
    .filter(({ distance }) => distance > current && distance <= rangeLimits.near)
    .sort((a, b) => b.distance - a.distance || positionOrder(a.position, b.position))[0]?.position
}

export function planLeaguePursuitMove(board: GmEncounter, enemy: GmEnemy, heroes: readonly GmHero[]) {
  const state = opposition(board, enemy, heroes)
  if (!state?.targets.length) return
  const { token, targets } = state
  const current = distanceToParty(token, targets)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  return movementPositions(board, token, enemy, heroes).flatMap((position) => {
    const actor = at(token, position)
    const distance = distanceToParty(actor, targets)
    if (distance >= current) return []
    const origins = gmFootprintCells(actor)
    return targets.some(({ token: target }) => gmFootprintCells(target).some((cell) => origins.some((origin) => visible(origin, cell))))
      ? [{ position, distance }] : []
  }).sort((a, b) => a.distance - b.distance || positionOrder(a.position, b.position))[0]?.position
}
