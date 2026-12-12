import { maxBeastHitDice, savageryBonus } from '@vagabond/rulebook/beasts'
import { creatureProfiles, eligibleCreature } from '@vagabond/rulebook/creature-profiles'
import type { CreatureProfile, CreatureUse } from '@vagabond/rulebook/creature-profiles'
import type { Character } from './character'
import { supportedLevel } from './progress'
import type { Skill } from './choices'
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
}

export function druidFormsAt(level: number) {
  const limit = maxBeastHitDice(level)
  return creatureProfiles.filter((profile) => eligibleCreature(profile, 'druid', limit))
}

/** Forms a caster can assume with Polymorph on self: Wild Shape raises the Beast HD limit for Druids. */
export type PolymorphEffect = { upcast: number; duration: 'round' | 'focus' | 'continual'; skill?: Skill }

export const canMakePolymorphContinual = (sheet: Character) => sheet.features.some(({ id }) => id === 'druid-beast-mode')

export const effectivePolymorphLevel = (level: number, druid: boolean, upcast = 0) =>
  level + upcast + (druid ? savageryBonus(level) : 0)

export function polymorphFormsAt(level: number, druid: boolean, upcast = 0) {
  const limit = effectivePolymorphLevel(level, druid, upcast)
  return creatureProfiles.filter((profile) => eligibleCreature(profile, 'polymorph', limit))
}

export function activeDruidForm(sheet: Character, tracking?: SheetTracking) {
  if (tracking?.potionForm) {
    const form = creatureProfiles.find(({ id }) => id === tracking.potionForm)
    if (form) return form
  }
  if (!tracking?.wildShape) return
  const cast = tracking.polymorphEffect
  const canCastUnknown = !!cast && sheet.heroClass?.id === 'wizard' && sheet.level >= 10
  if (!canCastUnknown && !sheet.spells.some(({ entry }) => entry.id === 'polymorph')) return
  if ((!cast || cast.duration === 'focus') && !tracking.concentration?.includes('polymorph')) return
  if (cast?.duration === 'continual' && !canMakePolymorphContinual(sheet)) return
  return polymorphFormsAt(sheet.level, sheet.features.some(({ id }) => id === 'feral-shift'), cast?.upcast)
    .find(({ id }) => id === tracking.wildShape)
}
