import { modifierPotionIds } from '@vagabond/domain/item-use'
import type { PartyHero, PartySave } from './party-save'

export type PotionTimer = { id: string; rounds: number }

export const protectionPotion = (id: string) => id.startsWith('potion-invulnerability-')
export const timedDrink = (id: string) => modifierPotionIds.has(id) && (protectionPotion(id)
  || id === 'potion-flying' || id.startsWith('potion-speed-') || id === 'potion-giant-strength')

// Six 10-second rounds per minute. Giant Strength has no printed duration,
// so use the one-hour duration of the other physical enhancements.
export const potionRounds = (id: string) => protectionPotion(id) ? 6 : 360

export function validTimers(value: unknown, active: string[] = []): value is PotionTimer[] {
  return Array.isArray(value) && value.length === active.length
    && value.every(p => p && active.includes(p.id) && modifierPotionIds.has(p.id)
      && Number.isSafeInteger(p.rounds) && p.rounds > 0 && p.rounds <= potionRounds(p.id))
    && new Set(value.map(p => p.id)).size === value.length
}

// A copy imported from the sheet has effects but no League clock yet.
export const potionTimers = (hero: PartyHero): PotionTimer[] => hero.potions
  ?? hero.choices.tracking?.activePotions?.map(id => ({ id, rounds: potionRounds(id) })) ?? []

export function agePotions(hero: PartyHero, elapsed: number, dawn = false): PartyHero {
  const tracking = hero.choices.tracking
  if (!tracking?.activePotions?.length && !(dawn && tracking?.invulnerabilityLocked)) return hero
  const potions = potionTimers(hero).filter(p => p.rounds > elapsed).map(p => ({ ...p, rounds: p.rounds - elapsed }))
  return { ...hero, potions: potions.length ? potions : undefined, choices: { ...hero.choices, tracking: {
    ...tracking, activePotions: potions.length ? potions.map(p => p.id) : undefined,
    ...(dawn && { invulnerabilityLocked: undefined }),
  } } }
}

export function advancePotionTime(party: PartySave, elapsed: number, dawn = false) {
  return { ...party, heroes: party.heroes.map(hero => agePotions(hero, elapsed, dawn)) }
}
