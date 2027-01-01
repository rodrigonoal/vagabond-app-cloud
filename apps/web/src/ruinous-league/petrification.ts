import { gaseous } from './potion-time'
import { revealPotionUser } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { handLoadout } from '@vagabond/domain/gear-actions'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import type { GmEncounter, GmTimedEffect } from '@vagabond/domain/gm-table'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { currentResources, modifierTotal, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import { endPetrification, isLeaguePetrification, leagueCombatHero } from './combat-hero'
import { leagueHeroInAntimagic } from './enemy-antimagic'
import type { PartyHero, PartySave } from './party-save'
import { leagueRestorationCandidates } from './spell-restoration'

export type StoneRemedy = { kind: 'end-stone'; hero: number; target: number; method: 'needle' | 'touch' | 'remote' }

function applyRemedy(heroes: PartyHero[], command: StoneRemedy, effects: GmTimedEffect[], room?: GmEncounter) {
  const { hero, target, method } = command
  const caster = heroes.find(member => member.id === hero)
  const patient = heroes.find(member => member.id === target)
  if (!caster || method !== 'needle' && gaseous(caster) || !patient || hero === target || !effects.some(isLeaguePetrification) || !leagueCombatHero(patient).hp) return
  const actor = leagueCombatHero(caster)
  if (!actor.hp || gmImmobile(actor.conditions) || actor.conditions.includes('berserk') || caster.choices.tracking?.wildShape) return
  const delivery = method === 'needle' ? 'touch' : method
  if (delivery !== 'touch' && delivery !== 'remote') return
  if (room && (leagueHeroInAntimagic(room, hero) || leagueHeroInAntimagic(room, target)
    || !leagueRestorationCandidates(room, caster, { delivery }, heroes, undefined, [target])?.length)) return
  const { choices } = caster
  const sheet = deriveCharacter(choices)
  let paid: PartyHero
  let mana = 0
  if (method === 'needle') {
    const item = sheet.gear.lines.find(({ item, carried }) => item.id === 'golden-needle' && carried > 0)
    const hands = handLoadout(choices, sheet.gear)
    if (!item || hands.left && hands.right) return
    const inventory = planInventoryChange(choices, sheet, { id: item.item.id, quantity: item.quantity - 1, carried: item.carried - 1 })
    if (!inventory.patch) return
    paid = { ...caster, choices: { ...choices, ...inventory.patch } }
  } else {
    // One willing target. With no tactical board the party can gather for Touch.
    const source = spellForCalculator(sheet, 'enflesh')?.casts.find(entry => entry.difficulty !== null)
    if (!source || !room && method !== 'touch') return
    const { tracking } = choices
    const resources = currentResources(sheet, tracking)
    const estimate = estimateSpell(sheet, { spellId: 'enflesh', delivery, mode: 'effect', elvenDiscount: !!source.discount },
      { currentMana: resources.mana, maximumMana: resources.maxMana, currentHp: resources.hp,
        castMaxModifier: modifierTotal(tracking, 'cast-max'), conditionIds: [...sheetConditionEffects(sheet, tracking).active] })
    if (!estimate?.handsReady || estimate.prohibitingConditions.length) return
    const cost = estimate.cast
    if (cost.exceedsLimit || cost.exceedsPool || cost.missingMana || cost.missingHp || cost.mana > (resources.mana ?? 0)) return
    mana = cost.mana
    paid = mana ? { ...caster, choices: { ...choices, tracking: { ...tracking, mana: resources.mana! - mana } } } : caster
  }
  const cured = endPetrification({ ...patient, stoneCurse: undefined }, effects)
  if (method !== 'needle') paid = revealPotionUser(paid)
  return { mana, effects: cured.effects, heroes: heroes.map(member => member === caster ? paid : member === patient ? cured.hero : member) }
}

export function useGoldenNeedle(heroes: PartyHero[], hero: number, target: number, effects: GmTimedEffect[], room: GmEncounter) {
  return applyRemedy(heroes, { kind: 'end-stone', hero, target, method: 'needle' }, effects, room)
}

export function planStoneRemedy(party: PartySave, command: StoneRemedy) {
  const { exploration } = party
  const curse = party.heroes.find(member => member.id === command.target)?.stoneCurse
  if (!curse || party.battle || party.road?.pending || exploration?.check || exploration?.trap
    || exploration?.tracking || exploration?.pickpocket || exploration?.knock) return
  const inside = exploration && !exploration.outside
  const room = inside && exploration.rooms.find(entry => entry.id === exploration.current)
  if (inside && (exploration.collapse || !room)) return
  return applyRemedy(party.heroes, command, [{ id: 1, name: 'petrification', condition: 'incapacitated',
    timing: 'manual', endsCondition: curse.endsCondition }], room || undefined)
}
