import { spellSlingerThreshold } from '@vagabond/domain/class-modifiers'
import { deriveCharacter } from '@vagabond/domain/character'
import { quickDiceExplosionLimit, quickDieExplodes } from '@vagabond/domain/quick-roll'
import type { QuickDiceEdge, QuickDiceResult, QuickDieConfig } from '@vagabond/domain/quick-roll'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { spendLeagueStudy } from './study'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'
import type { CombatAccomplishment } from './expedition-xp'

export type CombatRollChoice = 'roll' | 'favor' | 'study' | 'reroll-d20' | 'reroll-d6'
export const sickenedHealingPenalty = (roll: QuickDiceResult) => 2 * roll.groups.reduce((sum, { dice }) => sum + dice.flat().length, 0)

export function checkAccomplishment(check: QuickDiceResult | undefined, passed: boolean): CombatAccomplishment | undefined {
  if (!check) return
  if (!passed) return 'failed'
  return check.groups[0].edge?.kind === 'hinder' ? 'hindered' : undefined
}

export function trapFavor(hero: PartyHero, known: boolean, archaeologist: boolean) {
  return Number(known && hero.choices.heroClass === 'rogue') + Number(archaeologist)
}

export function criticalCast(hero: PartyHero, face?: number) {
  if (!face || face === 20 || hero.choices.heroClass !== 'sorcerer') return face === 20
  return face >= spellSlingerThreshold(hero.choices.heroClass, deriveCharacter(hero.choices).level)
}

// Knack adds Luck even when the player chooses a different Crit benefit.
// Lucky Streak replaces the normal award only when Luck was chosen.
export function criticalLuck(hero?: PartyHero, chosen = true) {
  const ordinary = Number(chosen)
  const id = hero?.choices.heroClass
  if (!hero || id !== 'rogue' && id !== 'jester' || deriveCharacter(hero.choices).level < 4) return ordinary
  return id === 'rogue' ? ordinary + 1 : ordinary * 2
}

export function awardCritical(hero: PartyHero, critical: boolean, chosen: boolean = false) {
  const gain = critical ? criticalLuck(hero, chosen) : 0
  return gain ? changeCombatLuck(hero, gain) ?? hero : hero
}

export function changeCombatLuck(hero: PartyHero, amount: number) {
  const tracking = hero.choices.tracking
  const luck = currentResources(deriveCharacter(hero.choices), tracking).luck
  if (luck === null || luck + amount < 0 || !Number.isSafeInteger(luck + amount)) return
  return { ...hero, choices: { ...hero.choices, tracking: { ...tracking, luck: luck + amount } } }
}

export function rollCombatCheck(hero: PartyHero, random: number, priorCheck: QuickDiceResult | undefined, edgeBalance: number, choice: CombatRollChoice) {
  const favor = choice === 'favor' || choice === 'study'
  const prior = priorCheck?.groups[0]
  const reroll = choice === 'reroll-d20' || choice === 'reroll-d6'
  if (!!prior !== reroll || choice === 'reroll-d6' && !prior?.edge || favor && edgeBalance > 0) return
  const paying = choice === 'roll' ? hero : choice === 'study' ? spendLeagueStudy(hero) : changeCombatLuck(hero, -1)
  if (!paying) return
  const dice = leagueDice(random)
  const balance = edgeBalance + Number(favor)
  const edge: QuickDiceEdge | undefined = balance > 0 ? 'favor' : balance < 0 ? 'hinder' : undefined
  const check = !prior ? dice.roll([{ sides: 20, count: 1, edge }]) : { capped: false, groups: [
    choice === 'reroll-d20' ? { ...prior, dice: dice.roll([{ sides: 20, count: 1 }]).groups[0].dice }
      : { ...prior, edge: { ...prior.edge!, faces: dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0] } },
  ] }
  return { hero: paying, random: dice.state, check }
}

export function rerollCombatDamage(hero: PartyHero, random: number, damage: QuickDiceResult | undefined, pool: QuickDieConfig[] | undefined,
  groupIndex: number, dieIndex: number, faceIndex: number) {
  const config = pool?.[groupIndex]
  const chain = damage?.groups[groupIndex]?.dice[dieIndex]
  if (!damage || !config || chain?.[faceIndex] === undefined || !Number.isInteger(faceIndex) || faceIndex < 0) return
  const paying = changeCombatLuck(hero, -1)
  if (!paying) return
  const dice = leagueDice(random)
  const atFace = () => dice.roll([{ sides: config.sides, count: 1 }]).groups[0].dice[0][0]
  const replacement = chain.slice(0, faceIndex)
  let face = atFace()
  replacement.push(face)
  const { explosion } = config
  const explodes = (value: number) => quickDieExplodes(explosion, value)
  if (explodes(face)) {
    replacement.push(...chain.slice(faceIndex + 1))
    face = replacement[replacement.length - 1]
    while (explodes(face) && replacement.length <= quickDiceExplosionLimit) {
      face = atFace()
      replacement.push(face)
    }
  }
  const groups = damage.groups.map((entry, index) => index === groupIndex ? {
    ...entry, dice: entry.dice.map((die, index) => index === dieIndex ? replacement : die),
  } : entry)
  const capped = groups.some((entry, index) => {
    const rule = pool?.[index]?.explosion
    return entry.dice.some((faces) => faces.length > quickDiceExplosionLimit && quickDieExplodes(rule, faces.at(-1)!))
  })
  return { hero: paying, random: dice.state, damage: { groups, capped } }
}
