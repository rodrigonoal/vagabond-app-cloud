import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { changeCombatLuck, rollCombatCheck, type CombatRollChoice } from './combat-dice'
import type { LeagueBattle } from './combat-round'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'

export type SaveRoll = CombatRollChoice | 'reroll-d4'

export function leagueBlessed(state: LeagueBattle, id: number) {
  return !leagueHeroInAntimagic(state.encounter, id) && (state.effects[id]?.some(effect => effect.name === 'bless')
    || Object.values(state.focus ?? {}).some(entries => entries.some(entry => entry.spell === 'bless' && entry.targets.includes(id))))
}

export function blessingDie(dice: ReturnType<typeof leagueDice>) {
  return dice.roll([{ sides: 4, count: 1 }]).groups[0].dice[0][0]
}

export function rollEscapeSave(state: LeagueBattle, hero: PartyHero, check: QuickDiceResult | undefined, edge: number, choice: SaveRoll) {
  const pending = state.pending
  const prior = pending?.kind === 'sticky' || pending?.kind === 'escape' ? pending.blessing : undefined
  if (choice === 'reroll-d4') {
    if (!check || !prior) return
    const paid = changeCombatLuck(hero, -1)
    if (!paid) return
    const dice = leagueDice(state.random)
    return { hero: paid, check, blessing: blessingDie(dice), random: dice.state }
  }
  const rolled = rollCombatCheck(hero, state.random, check, edge, choice)
  if (!rolled) return
  const dice = leagueDice(rolled.random)
  const blessing = !check && leagueBlessed(state, hero.id) ? blessingDie(dice) : prior
  return { ...rolled, blessing, random: dice.state }
}
