import { deriveCharacter } from '@vagabond/domain/character'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { leaguePoison, leagueSickness } from './combat-conditions'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { PartyHero, PartySave } from './party-save'

export function drinkLeagueAntitoxin(hero: PartyHero, effects = hero.sickness ?? []) {
  const poisoned = leaguePoison(effects)
  if (!poisoned.length) return
  const actor = leagueCombatHero(hero, effects)
  if (!actor.hp || gmImmobile(actor.conditions) || actor.conditions.includes('berserk') || !actor.conditions.includes('sickened')) return
  const sheet = deriveCharacter(hero.choices)
  const item = sheet.gear.lines.find(({ item, carried }) => item.id === 'antitoxin' && carried > 0)
  if (!item) return
  const inventory = planInventoryChange(hero.choices, sheet, { id: item.item.id, quantity: item.quantity - 1, carried: item.carried - 1 })
  if (!inventory.patch) return
  const cured = poisoned.reduce((current, effect) => gmFinishEffect(current, effect, undefined, true), actor)
  const updated = recordLeagueCombatHero({ ...hero, choices: { ...hero.choices, ...inventory.patch } }, cured, effects)
  return { hero: updated, effects: cured.effects ?? [] }
}

export function usePartyAntitoxin(party: PartySave, heroId: number): PartySave | undefined {
  if (party.battle || party.road?.pending) return
  const hero = party.heroes.find(({ id }) => id === heroId)
  if (!hero) return
  const cured = drinkLeagueAntitoxin(hero)
  if (!cured) return
  const sickness = leagueSickness(cured.effects)
  return { ...party, heroes: party.heroes.map((entry) => entry.id === heroId
    ? { ...cured.hero, sickness: sickness.length ? sickness : undefined } : entry) }
}
