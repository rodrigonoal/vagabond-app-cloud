import { leagueDice } from './league-dice'
import { gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { modifierPotionIds } from '@vagabond/domain/item-use'
import type { PartyHero, PartySave } from './party-save'

export type Anger = { id: string; die?: 4 | 6 | 8; roll?: number }

export const angerDie = (id: string) => id === 'potion-anger-i' ? 4 : id === 'potion-anger-ii' ? 6 : id === 'potion-anger-iii' ? 8 : undefined

export function validAnger(value: unknown): value is Anger {
  if (!value || typeof value !== 'object' || !('id' in value) || typeof value.id !== 'string') return false
  const max = angerDie(value.id)
  if (!max) return false
  const die = 'die' in value ? value.die : undefined
  if (die === undefined) return 'roll' in value && value.roll === 1
  if (die !== 4 && die !== 6 && die !== 8 || die > max) return false
  return 'roll' in value ? typeof value.roll === 'number' && Number.isInteger(value.roll)
    && value.roll >= 1 && value.roll <= die && (value.roll !== 1 || die < max) : die === max
}

export function tickAnger(hero: PartyHero, dice: ReturnType<typeof leagueDice>, elapsed: number): PartyHero {
  const { anger, choices } = hero
  if (!anger || elapsed <= 0) return hero
  const conditions = choices.tracking?.conditions
  const ours = (c: { id: string; note: string }) => c.id === 'berserk' && c.note === anger.id
  if (!anger.die || !conditions?.some(ours)) return { ...hero, anger: undefined }
  let die: Anger['die'] = anger.die
  let roll = 0
  while (elapsed > 0 && die) {
    elapsed--
    roll = dice.roll([{ sides: die, count: 1 }]).groups[0].dice[0][0]
    die = gmStepCountdown(die, roll) as Anger['die']
  }
  if (die) return { ...hero, anger: { id: anger.id, die, roll } }
  return { ...hero, anger: elapsed === 0 ? { id: anger.id, roll } : undefined,
    choices: { ...choices, tracking: { ...choices.tracking, conditions: conditions.filter(c => !ours(c)) } } }
}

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
  const dice = leagueDice(party.recoveryRandom ?? party.elapsedShifts)
  const heroes = party.heroes.map(hero => agePotions(tickAnger(hero, dice, elapsed), elapsed, dawn))
  return { ...party, heroes, ...(party.heroes.some(h => h.anger?.die) && { recoveryRandom: dice.state }) }
}
