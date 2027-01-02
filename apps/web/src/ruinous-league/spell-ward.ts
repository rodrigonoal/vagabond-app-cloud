import { gaseous } from './potion-time'
import { revealPotionUser } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { edgedTotal, quickDiceCountLimit } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { spellForCalculator } from '@vagabond/domain/spell-calculator'
import { criticalCast, awardCritical, checkAccomplishment, rollCombatCheck } from './combat-dice'
import type { CombatRollChoice } from './combat-dice'
import { leagueLeylineFavor } from './combat-leyline'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'

export type LeagueWard = { caster: number; source: number; targets: number[] }
export type WardCheck = { caster: number; mana: number; check: QuickDiceResult }
export type WardReduction = { target: number; reduction?: QuickDiceResult }

export const leagueWardReduction = (roll: QuickDiceResult | undefined) => roll?.groups[0].dice.flat().reduce((sum, face) => sum + face, 0) ?? 0

export const leagueWarded = (wards: readonly LeagueWard[] | undefined, id: number, encounter?: GmEncounter) =>
  !!wards?.some(({ targets }) => targets.includes(id)) && (!encounter || !leagueHeroInAntimagic(encounter, id))

function wardProfile(hero: PartyHero, source: number) {
  const { choices } = hero
  if (hero.fallen || gaseous(hero) || choices.tracking?.wildShape) return
  const sheet = deriveCharacter(choices)
  const { hp, mana, luck } = currentResources(sheet, choices.tracking)
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  const difficulty = spellForCalculator(sheet, 'ward')?.casts[source]?.difficulty
  if (!hp || difficulty == null || active.has('berserk') || active.has('incapacitated')
    || active.has('paralyzed') || active.has('unconscious')) return
  return { difficulty, mana: Math.min(mana ?? 0, quickDiceCountLimit), availableMana: mana ?? 0, luck: luck ?? 0,
    edge: -Number(active.has('confused')) - Number(active.has('blinded')) }
}

export function leagueWardOptions(wards: readonly LeagueWard[] | undefined, heroes: readonly PartyHero[], target?: number, encounter?: GmEncounter) {
  if (target === undefined || !leagueWarded(wards, target, encounter)) return []
  const affecting = wards?.filter(({ targets }) => targets.includes(target)) ?? []
  return affecting.flatMap((ward, index) => {
    if (affecting.findIndex(({ caster }) => caster === ward.caster) !== index) return []
    const hero = heroes.find(({ id }) => id === ward.caster)
    const profile = hero && wardProfile(hero, ward.source)
    return hero && profile ? [{ ...profile, ward, hero, antimagic: !!encounter && leagueHeroInAntimagic(encounter, hero.id),
      edge: profile.edge + (encounter ? leagueLeylineFavor(encounter, hero.id) : 0) }] : []
  })
}

export function rollLeagueWardCheck(prior: true | WardCheck, random: number, option: ReturnType<typeof leagueWardOptions>[number], mana: number, choice: CombatRollChoice) {
  if (option.antimagic && choice !== 'roll' || !Number.isInteger(mana) || mana < 1 || (prior === true ? mana > option.mana
    : prior.caster !== option.hero.id || prior.mana !== mana)) return
  const rolled = rollCombatCheck(option.hero, random, prior === true ? undefined : prior.check, option.edge, choice)
  if (!rolled) return
  const remaining = option.availableMana - (prior === true ? mana : 0)
  const hero = { ...rolled.hero, choices: { ...rolled.hero.choices, tracking: { ...rolled.hero.choices.tracking, mana: remaining } } }
  return { hero, random: rolled.random, ward: { caster: option.hero.id, mana, check: rolled.check } }
}

export function confirmLeagueWardCheck(ward: WardCheck, random: number, option: ReturnType<typeof leagueWardOptions>[number], takeLuck?: true) {
  if (ward.caster !== option.hero.id) return
  const check = ward.check.groups[0]
  const critical = !option.antimagic && criticalCast(option.hero, check.dice[0][0])
  if (takeLuck && !critical) return
  const hero = awardCritical(option.hero, critical, takeLuck)
  if (!hero) return
  const pass = !option.antimagic && edgedTotal(check.dice[0], check.edge, 0) >= option.difficulty
  const dice = leagueDice(random)
  const reduction = pass ? dice.roll([{ sides: 6, count: ward.mana }]) : undefined
  const mark = checkAccomplishment(ward.check, pass)
  return { hero: revealPotionUser(hero), random: dice.state, reduction, mark }
}
