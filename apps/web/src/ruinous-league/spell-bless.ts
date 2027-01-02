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
  return rollBlessedSave(state.random, hero, check, edge, choice, !!leagueBlessed(state, hero.id), prior)
}

export function rollBlessedSave(random: number, hero: PartyHero, check: QuickDiceResult | undefined, edge: number,
  choice: SaveRoll, blessed: boolean, prior?: number) {
  if (choice === 'reroll-d4') {
    if (!check || !prior) return
    const paid = changeCombatLuck(hero, -1)
    if (!paid) return
    const dice = leagueDice(random)
    return { hero: paid, check, blessing: blessingDie(dice), random: dice.state }
  }
  const rolled = rollCombatCheck(hero, random, check, edge, choice)
  if (!rolled) return
  const dice = leagueDice(rolled.random)
  const blessing = !check && blessed ? blessingDie(dice) : prior
  return { ...rolled, blessing, random: dice.state }
}
