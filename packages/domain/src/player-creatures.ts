import { maxBeastHitDice } from '@vagabond/rulebook/beasts'
import { creatureProfiles, eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import type { CreatureProfile, CreatureUse } from '@vagabond/rulebook/creature-profiles'
import type { Character } from './character'
import { supportedLevel } from './progress'
import type { SheetTracking } from './sheet-tracking'

export type PlayerCreatureUse = Exclude<CreatureUse, 'polymorph' | 'raise'>

export const bestiaryLimits: Record<PlayerCreatureUse, number> = {
  druid: maxBeastHitDice(supportedLevel),
  summon: supportedLevel,
  companion: supportedLevel,
  familiar: 1,
}

export function eligibleBestiaryCreature(entry: CreatureProfile, use: PlayerCreatureUse) {
  return eligibleCreature(entry, use, bestiaryLimits[use])
    && (use !== 'summon' || !/\bHumanlike\b/u.test(entry.type))
}

export function druidFormsAt(level: number) {
  const limit = maxBeastHitDice(level)
  return creatureProfiles.filter((profile) => eligibleCreature(profile, 'druid', limit))
}

export function activeDruidForm(sheet: Character, tracking?: SheetTracking) {
  if (!tracking?.wildShape || !tracking.concentration?.includes('polymorph')
    || !sheet.features.some(({ id }) => id === 'feral-shift')
    || !sheet.spells.some(({ entry }) => entry.id === 'polymorph')) return
  return druidFormsAt(sheet.level).find(({ id }) => id === tracking.wildShape)
}
