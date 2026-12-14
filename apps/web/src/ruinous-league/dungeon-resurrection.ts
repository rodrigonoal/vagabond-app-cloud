import { deriveCharacter } from '@vagabond/domain/character'
import { planSheetRecovery } from '@vagabond/domain/sheet-tracking'
import type { PartyHero, PartySave } from './party-save'

export function resurrectDungeonHero(hero: PartyHero): PartyHero {
  const tracking = hero.choices.tracking
  const surviving = { ...tracking, fatigue: Math.min(4, tracking?.fatigue ?? 0) }
  return { ...hero, fallen: undefined, dungeonDeathDawn: undefined, sickness: undefined, travelShifts: 0,
    choices: { ...hero.choices, tracking: planSheetRecovery(deriveCharacter(hero.choices), surviving, 'rest') ?? surviving } }
}

export function reuniteDungeonCasualties(party: PartySave): PartySave {
  const due = ({ dungeonDeathDawn }: PartyHero) => dungeonDeathDawn !== undefined && dungeonDeathDawn <= party.elapsedShifts
  if (party.distanceFromTown !== 0 || !party.heroes.some(due)) return party
  return { ...party, heroes: party.heroes.map((hero) => due(hero) ? resurrectDungeonHero(hero) : hero) }
}
