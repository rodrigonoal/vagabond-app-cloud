import { deriveCharacter } from '@vagabond/domain/character'
import { carriedCraftMaterials, craftRequirements, planCraft } from '@vagabond/domain/crafting'
import { formulaMaterialCost, craftManaValue, planTransfiguration } from '@vagabond/domain/sheet-inventory'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { alchemyItems } from '@vagabond/rulebook/magic'
import type { PartyHero, PartySave } from './party-save'

export type Catalyze = { kind: 'catalyze'; hero: number; item: string; mana: number }
export type UseCost = 'move' | 'action'

// A known formula can replace the normal half-price requirement. Use
// the cheaper legal recipe when an ordinary item costs less than 10s.
export function alchemyPlan(member: PartyHero, id: string, mana: number) {
  const { choices } = member
  const sheet = deriveCharacter(choices)
  const { active } = sheetConditionEffects(sheet, choices.tracking)
  const resources = currentResources(sheet, choices.tracking)
  const item = alchemyItems.find(entry => entry.id === id)
  if (member.fallen || !resources.hp || choices.tracking?.wildShape || active.has('berserk') || active.has('incapacitated') ||
    sheet.heroClass?.id !== 'alchemist' || !item) return
  const choice = { id, quantity: 1 }
  const ordinary = craftRequirements(choices, sheet, choice)
  if (!ordinary || ordinary.relic) return
  const formula = sheet.formulas.some(entry => entry.id === id) && ordinary.materials >= formulaMaterialCost
  const cost = formula ? formulaMaterialCost : ordinary.materials
  const limit = formula ? sheet.countPerk('arcane-artisan') && resources.mana ? 1 : 0 : ordinary.maxContribution
  const made = formula ? planTransfiguration(choices, sheet, id, mana)
    : planCraft(choices, sheet, { choice, facilities: true, prerequisites: true, mana })
  const hero = !made.error ? { ...member, choices: { ...choices, ...made.patch } } : undefined
  return { hero, error: made.error, formula, limit, cost: cost - mana * craftManaValue, materials: carriedCraftMaterials(sheet) }
}

export function prepareAlchemy(party: PartySave, request: Catalyze) {
  const room = party.exploration
  if (party.battle || party.road?.pending || room && !room.outside &&
    (room.check || room.trap || room.tracking || room.knock || room.pickpocket || room.collapse)) return
  const member = party.heroes.find(h => h.id === request.hero)
  const hero = member && alchemyPlan(member, request.item, request.mana)?.hero
  if (hero) return { ...party, heroes: party.heroes.map(h => h === member ? hero : h) }
}
