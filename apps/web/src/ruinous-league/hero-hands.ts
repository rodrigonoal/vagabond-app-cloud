import { gaseous } from './potion-time'
import { canBackUpCharacter } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Hand } from '@vagabond/domain/choices'
import { equipInHand, handChoices, handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import type { PartyHero } from './party-save'

export type HandChange = { hero: number; hand: Hand; item: string }

export function changeLeagueHand(hero: PartyHero, hand: Hand, item: string): PartyHero | undefined {
  if (gaseous(hero)) return
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const loadout = handLoadout(choices, sheet.gear)
  const current = loadout[hand]
  if ((current?.id ?? '') === item) return
  const choice = item ? handChoices(sheet.gear, loadout, hand).find(({ id }) => id === item) : undefined
  if (item && !choice) return
  const ritual = sheet.gear.ritualDagger
  const released = !item && current && toggleHandItem(sheet.gear, loadout, hand,
    current.kind === 'weapon' && ritual?.line.key === current.line.key && ritual.copy === current.copy ? ritual.key : current.line.key)
  const updated = { ...choices, ...(released || equipInHand(loadout, hand, choice)) }
  if (!canBackUpCharacter(deriveCharacter(updated), updated)) return
  return { ...hero, choices: updated }
}
