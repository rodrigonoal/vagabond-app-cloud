import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources, planSheetRecovery } from '@vagabond/domain/sheet-tracking'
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
  const healing: NonNullable<PartySave['lastDawn']>['healing'] = []
  const heroes = party.heroes.map(hero => {
    if (!due(hero)) return hero
    const revived = resurrectDungeonHero(hero)
    const { hp } = currentResources(deriveCharacter(revived.choices), revived.choices.tracking)
    if (hp) healing.push({ hero: hero.id, name: hero.choices.name.trim() || `#${hero.id}`, restored: hp })
    return revived
  })
  return { ...party, heroes, lastDawn: healing.length ? { shift: party.elapsedShifts, healing } : undefined }
}
