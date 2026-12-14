import { deriveCharacter } from '@vagabond/domain/character'
import { addSheetConditions } from '@vagabond/domain/sheet-tracking'
import type { VirtuosoBenefit } from '@vagabond/domain/sheet-tracking'
import type { GmTimedEffect } from '@vagabond/domain/gm-table'
import type { PartyHero } from './party-save'

export const leagueFeature = (hero: PartyHero, id: string) => deriveCharacter(hero.choices).features.some((entry) => entry.id === id)

export const leagueVirtuoso = (effects: readonly GmTimedEffect[] = [], benefit: VirtuosoBenefit) =>
  effects.some(({ name }) => name === `virtuoso-${benefit}`)

export function leagueSavedMark(hero: PartyHero) {
  const match = /^(\d+):(\d+):(\d+)$/.exec(hero.choices.tracking?.details?.['league-hunter-mark'] ?? '')
  if (!match) return
  const [day, room, enemy] = match.slice(1).map(Number)
  if ([day, room, enemy].every(Number.isSafeInteger) && room > 0 && enemy > 0) return { day, room, enemy }
}

export function startLeagueRage(hero: PartyHero): PartyHero | undefined {
  const { choices } = hero
  if (!leagueFeature(hero, 'rage') || choices.tracking?.conditions?.some(({ id }) => id === 'berserk')) return
  const tracking = addSheetConditions(deriveCharacter(choices), choices.tracking, [{ id: 'berserk', note: 'rage' }])
  return { ...hero, choices: { ...choices, tracking } }
}

export function endLeagueRage(hero: PartyHero): PartyHero {
  const tracking = hero.choices.tracking
  if (!tracking?.conditions?.some(({ id, note }) => id === 'berserk' && note === 'rage')) return hero
  return { ...hero, choices: { ...hero.choices, tracking: { ...tracking,
    conditions: tracking.conditions.filter(({ id, note }) => id !== 'berserk' || note !== 'rage'),
  } } }
}
