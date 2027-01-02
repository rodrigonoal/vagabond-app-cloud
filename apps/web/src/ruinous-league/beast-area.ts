import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmAttackDamageType } from '@vagabond/domain/gm-hero-combat'
import type { GmEncounter, GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmCountdownFace } from '@vagabond/domain/gm-tactical-events'
import { leagueCombatHero } from './combat-hero'
import type { PartyHero } from './party-save'

export const gasAttack = 'beast-beetle-bombardier-creature-0'
export const shockAttack = 'beast-electric-eel-creature-0'
export const frostAttack = 'beast-wolf-winter-creature-0'
export const isBeastArea = (id: unknown) => id === gasAttack || id === shockAttack || id === frostAttack

export function beastAction(board: Pick<GmEncounter, 'druidForms'>, hero: PartyHero, id?: string) {
  const form = gmHeroForm(board, hero.id)
  if (!form) return
  return gmHeroActions(leagueCombatHero(hero), 'touch', form).find(a => id ? a.id === id : isBeastArea(a.id))
}

export function beastArea(board: Pick<GmEncounter, 'druidForms'>, hero: PartyHero, sheet = deriveCharacter(hero.choices)) {
  const action = beastAction(board, hero)
  const delivery = action?.range?.area
  const sizeFeet = action?.range?.size
  const dice = action?.procedure?.match(/\((\d+)d(\d+)\)/)
  if (!action || !sizeFeet || delivery !== 'aura' && delivery !== 'cone' || !dice) return
  const casting = sheet.countPerk('shapechanger') && sheet.spells.find(s => s.entry.id === 'polymorph')?.casts[0]?.id
  const skill = sheet.skillList.find(s => s.id === (casting || 'brawl'))
  if (!skill || skill.difficulty == null) return
  const damage = { count: Number(dice[1]), sides: Number(dice[2]), bonus: action.attackBonus ?? 0 }
  return { id: action.id, names: action.names, element: gmAttackDamageType(action.names), damage, sizeFeet, delivery,
    recharge: gmCountdownFace(action.recharge), source: { id: skill.id, difficulty: skill.difficulty } } as const
}

export type BeastArea = NonNullable<ReturnType<typeof beastArea>>
export const beastRecharge = (effects: GmTimedEffect[] | undefined, id: string) =>
  effects?.find(effect => effect.name === 'recharge:' + id)?.die

export function beastAreaLabel(area: BeastArea, english: boolean) {
  const { count, sides, bonus } = area.damage
  return area.names[Number(english)] + ' · ' + count + 'd' + sides + (bonus ? ' + ' + bonus : '') +
    (area.recharge ? (english ? ' · Recharge Cd' : ' · Recarga Cd') + area.recharge : '')
}
