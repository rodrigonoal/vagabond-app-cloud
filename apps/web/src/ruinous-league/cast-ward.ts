import { leagueSpellWardImpacts } from './hero-spell'
import type { LeagueSpellCast } from './hero-spell'
import { leagueWardOptions } from './spell-ward'
import type { LeagueWard, WardCheck, WardReduction } from './spell-ward'

export type CastWard = { target: number; ward: true | WardCheck; resolved: WardReduction[] }

export const leagueCastWardKey = (target: number) => `cast-ward-${target}`

export function leagueCastWardOptions(cast: LeagueSpellCast, wards: LeagueWard[], target: number) {
  const impact = leagueSpellWardImpacts(cast)
  if (!impact) return []
  const heroes = [cast.hero, ...cast.allies?.filter(({ id }) => id !== cast.hero.id) ?? []]
  return leagueWardOptions(wards, heroes, target, cast.encounter).flatMap((option) => {
    if (option.hero.id !== cast.hero.id) return [option]
    if ((impact.hp ?? 0) <= impact.cost.hp) return []
    return [{ ...option, mana: Math.max(0, Math.min(option.mana, option.availableMana - impact.cost.mana)) }]
  })
}

export function nextLeagueCastWard(cast: LeagueSpellCast, wards: LeagueWard[], resolved: WardReduction[]): CastWard | undefined {
  const hit = leagueSpellWardImpacts(cast)?.hits.find(({ target }) => !resolved.some((entry) => entry.target === target)
    && leagueCastWardOptions(cast, wards, target).some(({ mana }) => mana > 0))
  return hit && { target: hit.target, ward: true, resolved }
}
