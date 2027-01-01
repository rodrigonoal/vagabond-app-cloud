import { gaseous } from './potion-time'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { leagueCombatHero } from './combat-hero'
import type { PartyHero } from './party-save'

// Alpha 6 p. 76. Donning and doffing are separate Scenes, even for a replacement.
export function changeLeagueArmor(hero: PartyHero, armor: string): PartyHero | undefined {
  if (gaseous(hero)) return
  const { choices } = hero
  if (typeof armor !== 'string' || !!choices.armor === !!armor || hero.fallen || choices.tracking?.wildShape) return
  const actor = leagueCombatHero(hero)
  if (!actor.hp || gmImmobile(actor.conditions) || actor.conditions.includes('berserk')) return
  const next = { ...choices, armor }
  const sheet = deriveCharacter(next)
  if (armor && sheet.gear.wornArmor?.key !== armor || !canBackUpCharacter(sheet, next)) return
  return { ...hero, choices: next }
}
