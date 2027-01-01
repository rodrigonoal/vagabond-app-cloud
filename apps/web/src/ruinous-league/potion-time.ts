import { modifierPotionIds } from '@vagabond/domain/item-use'
import type { PartyHero, PartySave } from './party-save'

export type PotionTimer = { id: string; rounds: number }

export const protectionPotion = (id: string) => id.startsWith('potion-invulnerability-')
const elements = ['cold', 'fire', 'shock'] as const
const leagueDrinks = new Set(['potion-levitation', 'potion-invisibility', 'potion-freedom', ...elements.map(type => 'potion-' + type + '-resistance')])
export const canLevitate = (hero: PartyHero) => !!hero.potions?.some(p => p.id === 'potion-levitation')
export const potionInvisible = (hero: PartyHero) : boolean => !!hero.potions?.some(p => p.id === 'potion-invisibility')

export function revealPotionUser(hero: PartyHero): PartyHero {
  if (!potionInvisible(hero)) return hero
  const potions = hero.potions!.filter(p => p.id !== 'potion-invisibility')
  return { ...hero, potions: potions.length ? potions : undefined }
}

export const potionResistances = (hero: PartyHero) =>
  elements.filter(type => hero.potions?.some(p => p.id === 'potion-' + type + '-resistance'))
export const timedDrink = (id: string) => leagueDrinks.has(id) || modifierPotionIds.has(id)

// Six 10-second rounds per minute. Giant Strength has no printed duration,
// so use the one-hour duration of the other physical enhancements.
export const potionRounds = (id: string) => protectionPotion(id) ? 6 : 360

export function validTimers(value: unknown, active: string[] = []): value is PotionTimer[] {
  return Array.isArray(value) && value.filter(p => modifierPotionIds.has(p?.id)).length === active.length
    && value.every(p => p && (leagueDrinks.has(p.id) || active.includes(p.id) && modifierPotionIds.has(p.id))
      && Number.isSafeInteger(p.rounds) && p.rounds > 0 && p.rounds <= potionRounds(p.id))
    && new Set(value.map(p => p.id)).size === value.length
}

// A copy imported from the sheet has effects but no League clock yet.
export const potionTimers = (hero: PartyHero): PotionTimer[] => hero.potions
  ?? hero.choices.tracking?.activePotions?.map(id => ({ id, rounds: potionRounds(id) })) ?? []

export function agePotions(hero: PartyHero, elapsed: number, dawn = false): PartyHero {
  const tracking = hero.choices.tracking
  if (!hero.potions?.length && !tracking?.activePotions?.length && !(dawn && tracking?.invulnerabilityLocked)) return hero
  const potions = potionTimers(hero).filter(p => p.rounds > elapsed).map(p => ({ ...p, rounds: p.rounds - elapsed }))
  const active = potions.map(p => p.id).filter(id => modifierPotionIds.has(id))
  return { ...hero, potions: potions.length ? potions : undefined, choices: { ...hero.choices, tracking: {
    ...tracking, activePotions: active.length ? active : undefined,
    ...(dawn && { invulnerabilityLocked: undefined }),
  } } }
}

export function advancePotionTime(party: PartySave, elapsed: number, dawn = false) {
  return { ...party, heroes: party.heroes.map(hero => agePotions(hero, elapsed, dawn)) }
}
