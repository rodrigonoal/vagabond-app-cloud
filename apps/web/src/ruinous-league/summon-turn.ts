import { gmActionCellDistance, gmVerticalSeparation } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmImmobile, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmEnemyActionAvailable, gmEnemyActionCanTarget } from '@vagabond/domain/gm-opposition'
import { gmActionConsequences, newGmResolution } from '@vagabond/domain/gm-resolution'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { linkedToken, type GmEnemy, type GmHero, type GmMovementMode } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain, leagueEnemyInAntimagic } from './enemy-antimagic'
import { leaguePerceived } from './enemy-perception'
import { applyLeagueEnemyStrike } from './enemy-defense'
import { linkOrderInk } from './combat-ink'
import { fixedStrikeDamage, leagueEnemyActions, leagueSupportsStrike } from './enemy-procedures'
import { applyLeagueEnemyMove, movementPositions } from './enemy-turn'
import { leagueDice } from './league-dice'
import type { LeagueBattle } from './combat-round'

export type BeingOrder = { kind: 'move-being'; hero: number; being: number; destination: GmPoint; mode: GmMovementMode }
  | { kind: 'strike-being'; hero: number; being: number; action: string; target: number }
export type BeingResult = { being: number; target: number; face: number; difficulty: number; damage: number; mana: number; hit: boolean }

export function summonedGroup(state: LeagueBattle, id: number) {
  return state.encounter.enemies.filter(e => e.hp && e.conjured?.caster === id)
}

export function beingOptions(state: LeagueBattle, heroes: GmHero[], enemy: GmEnemy) {
  const board = state.encounter
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const { conjured: c } = enemy
  if (!token || !c || !enemy.hp || gmImmobile(enemy.conditions) || leagueEnemyInAntimagic(board, enemy.id)) return
  const round = board.time.round
  const mana = Number(summonedGroup(state, c.caster).some(e => e.conjured?.acted === round))
  const dazed = enemy.conditions.includes('dazed')
  const acted = c.acted === round
  const moved = c.moved === round
  const moves = moved || dazed && acted ? [] : movementPositions(board, token, enemy, heroes)
    .filter(p => p.mode && p.cost > 0).sort((a, b) => a.cost - b.cost)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const origins = gmFootprintCells(token)
  const actions = acted || dazed && moved ? [] : leagueEnemyActions(enemy).filter(a => a.range &&
    !a.range.self && !a.range.area && gmEnemyActionAvailable(enemy, a) && leagueSupportsStrike(a))
  const strikes = actions.flatMap(action => board.enemies.flatMap(target => {
    if (!target.hp || !gmEnemyActionCanTarget(action, target.conditions)) return []
    const other = linkedToken(board, { type: 'creature', id: target.id })
    if (!other || other.publication?.visible === false || gmTokenSide(other) !== 'opposition' || !leaguePerceived(enemy, token, other, target.conditions)) return []
    if (!gmFootprintCells(other).some(cell => origins.some(p => visible(p, cell) && (action.range?.feet == null ||
      gmActionCellDistance([p], cell, undefined, gmVerticalSeparation(token, other)) <= action.range.feet)))) return []
    const pool = gmActionConsequences(action).pool
    const damage = pool?.map(d => {
      const bonus = (d.damage?.fixed ?? 0) + (action.attackBonus ?? 0)
      return d.count + 'd' + d.sides + (d.explosion ? '!' : '') + (!bonus ? '' : bonus > 0 ? '+' + bonus : String(bonus))
    }).join('+') ?? fixedStrikeDamage(action)
    return [{ action, target, damage, key: action.id + ':' + target.id }]
  }))
  return { token, moves, acted, strikes, mana, ready: c.commanded === round, difficulty: c.difficulty }
}

export function orderBeing(state: LeagueBattle, heroes: GmHero[], command: BeingOrder): LeagueBattle | undefined {
  const { encounter } = state
  const caster = heroes.find(h => h.id === command.hero)
  const being = summonedGroup(state, command.hero).find(e => e.id === command.being)
  const options = being && beingOptions(state, heroes, being)
  if (state.pending || state.phase !== 'heroes' || !caster?.hp || !being?.conjured || !options?.ready) return
  const round = encounter.time.round
  if (command.kind === 'move-being') {
    if (!options.moves.some(m => m.mode === command.mode && m.point.x === command.destination.x && m.point.y === command.destination.y)) return
    const board = applyLeagueEnemyMove(encounter, being, heroes, command.destination, command.mode)
    if (board === encounter) return
    return { ...state, encounter: { ...board, enemies: board.enemies.map(e => e !== being ? e : { ...e, conjured: { ...being.conjured!, moved: round } }) } }
  }
  const strike = options.strikes.find(s => s.action.id === command.action && s.target.id === command.target)
  const mana = caster.mana ?? 0
  if (!strike || mana < options.mana) return
  const { action, target } = strike
  const dice = leagueDice(state.random)
  const face = dice.roll([{ sides: 20, count: 1 }]).groups[0].dice[0][0]
  const difficulty = options.difficulty
  const hit = !!action.alwaysHits || face >= difficulty
  const draft = { ...newGmResolution(action, 'ally-' + being.id + '-' + round),
    target: { type: 'creature' as const, id: target.id, name: target.name },
    outcome: hit ? 'fail' as const : 'pass' as const, secondary: hit ? 'fail' as const : 'pass' as const }
  const result = applyLeagueEnemyStrike({ encounter, heroes, enemyId: being.id, random: dice.state, queue: [draft] }, draft.key)
  if (!result?.last) return
  const damage = result.last.receipt.confirmedDamage
  const enemies = result.encounter.enemies.map(e => e.id !== being.id ? e : { ...e, conjured: { ...being.conjured!, acted: round,
    ...(damage > 0 && { dealtDamage: round }) } })
  const lastOrder = { being: being.id, target: target.id, face, difficulty, damage, mana: options.mana, hit }
  linkOrderInk(result.last.receipt, lastOrder)
  return { ...state, random: result.random, encounter: { ...result.encounter, enemies },
    heroes: options.mana ? state.heroes.map(h => h.id !== command.hero ? h : { ...h, choices: { ...h.choices,
      tracking: { ...h.choices.tracking, mana: mana - options.mana } } }) : state.heroes,
    lastOrder }
}
