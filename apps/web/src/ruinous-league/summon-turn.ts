import { lethalPrecision } from './hero-features'
import { controlDifficulty } from './potion-control'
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
export type BeingResult = { precision?: number; being: number; target: number; face: number; difficulty: number; damage: number; mana: number; hit: boolean; leadership?: true }

export function summonedGroup(state: LeagueBattle, id: number) {
  return state.encounter.enemies.filter(e => e.hp && e.conjured?.caster === id)
}

export function orderedGroup(state: LeagueBattle, id: number) {
  const subject = state.control?.find(c => c.hero === id)?.enemy
  return state.encounter.enemies.filter(e => e.hp && (e.conjured?.caster === id || e.id === subject))
}

export function beingOptions(state: LeagueBattle, heroes: GmHero[], enemy: GmEnemy) {
  const board = state.encounter
  const token = linkedToken(board, { type: 'creature', id: enemy.id })
  const bond = state.control?.find(c => c.enemy === enemy.id)
  const c = bond ?? enemy.conjured
  const difficulty = bond ? controlDifficulty(state, bond.hero) : enemy.conjured?.difficulty
  if (!token || !c || difficulty == null || !enemy.hp || gmImmobile(enemy.conditions) || leagueEnemyInAntimagic(board, enemy.id)) return
  const round = board.time.round
  const mana = Number(!!enemy.conjured && summonedGroup(state, enemy.conjured.caster).some(e => e.conjured?.acted === round))
  const dazed = enemy.conditions.includes('dazed')
  const acted = c.acted === round
  const moved = c.moved === round
  const threats = bond && board.spellZones?.filter(z => z.kind === 'gas' || z.kind === 'erupt' || z.kind === 'goop')
  const moves = moved || dazed && acted ? [] : movementPositions(board, token, enemy, heroes)
    .filter(p => p.mode && p.cost > 0 && !threats?.some(z => z.cells.some(cell =>
      gmFootprintCells({ ...token, ...p.point }).some(q => cell.x === q.x && cell.y === q.y)))).sort((a, b) => a.cost - b.cost)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const origins = gmFootprintCells(token)
  const actions = acted || dazed && moved ? [] : leagueEnemyActions(enemy).filter(a => a.range &&
    !a.range.self && !a.range.area && gmEnemyActionAvailable(enemy, a) && leagueSupportsStrike(a))
  const strikes = actions.flatMap(action => board.enemies.flatMap(target => {
    if (target.id === enemy.id || !target.hp || !gmEnemyActionCanTarget(action, target.conditions)) return []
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
  return { token, moves, acted, strikes, actions, mana, ready: c.commanded === round, difficulty, bond }
}

export function orderBeing(state: LeagueBattle, heroes: GmHero[], command: BeingOrder): LeagueBattle | undefined {
  const { encounter } = state
  const caster = heroes.find(h => h.id === command.hero)
  const being = orderedGroup(state, command.hero).find(e => e.id === command.being)
  const options = being && beingOptions(state, heroes, being)
  if (state.pending || state.phase !== 'heroes' || !caster?.hp || !being || !options?.ready) return
  const round = encounter.time.round
  if (command.kind === 'move-being') {
    if (!options.moves.some(m => m.mode === command.mode && m.point.x === command.destination.x && m.point.y === command.destination.y)) return
    const board = applyLeagueEnemyMove(encounter, being, heroes, command.destination, command.mode, !!options.bond)
    if (board === encounter) return
    if (options.bond) return { ...state, encounter: board, control: state.control?.map(c => c === options.bond ? { ...c, moved: round } : c) }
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
  const precision = lethalPrecision(state, target.id)
  const result = applyLeagueEnemyStrike({ encounter, heroes, precision, enemyId: being.id, random: dice.state, queue: [draft] }, draft.key)
  if (!result?.last) return
  const damage = result.last.receipt.confirmedDamage
  const enemies = result.encounter.enemies.map(e => options.bond || e.id !== being.id ? e : { ...e, conjured: { ...being.conjured!, acted: round,
    ...(damage > 0 && { dealtDamage: round }) } })
  const lastOrder = { ...(damage && precision && { precision }), being: being.id, target: target.id, face, difficulty, damage, mana: options.mana, hit, ...(options.bond && { leadership: true as const }) }
  linkOrderInk(result.last.receipt, lastOrder)
  return { ...state, random: result.random, encounter: { ...result.encounter, enemies },
    ...(options.bond && { control: state.control?.map(c => c === options.bond ? { ...c, acted: round } : c) }),
    heroes: options.mana ? state.heroes.map(h => h.id !== command.hero ? h : { ...h, choices: { ...h.choices,
      tracking: { ...h.choices.tracking, mana: mana - options.mana } } }) : state.heroes,
    lastOrder }
}
