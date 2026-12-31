import type { GmEncounter } from '@vagabond/domain/gm-table'
import { edgedTotal, type QuickDiceResult } from '@vagabond/domain/quick-roll'
import { changeCombatLuck, rollCombatCheck, type CombatRollChoice } from './combat-dice'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'

type Check = { hero: PartyHero; random: number; check?: QuickDiceResult; displacement?: number }
export type TargetRoll = CombatRollChoice | 'reroll-d4'

export function displacedTarget(board: GmEncounter, target: number) {
  return board.enemies.some(enemy => enemy.id === target && enemy.profileId === 'warp-beast')
}

export function targetTotal(state: Pick<Check, 'check' | 'displacement'>) {
  const group = state.check?.groups[0]
  return group ? edgedTotal(group.dice[0], group.edge, 0) - (state.displacement ?? 0) : -Infinity
}

// Displacement I penalizes the Check separately from Favor/Hinder. Fluke replaces only the chosen die.
export function rollTargetCheck(state: Check, edge: number, choice: TargetRoll, displaced: boolean) {
  if (choice === 'reroll-d4') {
    if (!displaced || !state.check || !state.displacement) return
    const hero = changeCombatLuck(state.hero, -1)
    if (!hero) return
    const dice = leagueDice(state.random)
    const displacement = dice.roll([{ sides: 4, count: 1 }]).groups[0].dice[0][0]
    return { hero, random: dice.state, displacement, check: state.check }
  }
  const rolled = rollCombatCheck(state.hero, state.random, state.check, edge, choice)
  if (!rolled || !displaced || state.check) return rolled
  const dice = leagueDice(rolled.random)
  const displacement = dice.roll([{ sides: 4, count: 1 }]).groups[0].dice[0][0]
  return { ...rolled, random: dice.state, displacement }
}
