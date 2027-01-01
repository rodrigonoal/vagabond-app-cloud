import { gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { leagueCombatHero, standLeagueHero } from './combat-hero'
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
    let revived = resurrectDungeonHero(hero)
    // The shrine is outside initiative. Get up after resting if the
    // character can pay the ordinary stand cost. Preserve annotated states.
    if (revived.choices.tracking?.conditions?.some(c => c.id === 'prone' && !c.note)) {
      const movement = gmParticipantMovement(undefined, leagueCombatHero(revived))
      if (!movement.unable && (movement.remaining ?? 0) >= movement.standCost) revived = standLeagueHero(revived)
    }
    const { hp } = currentResources(deriveCharacter(revived.choices), revived.choices.tracking)
    if (hp) healing.push({ hero: hero.id, name: hero.choices.name.trim() || `#${hero.id}`, restored: hp })
    return revived
  })
  return { ...party, heroes, lastDawn: healing.length ? { shift: party.elapsedShifts, healing } : undefined }
}
