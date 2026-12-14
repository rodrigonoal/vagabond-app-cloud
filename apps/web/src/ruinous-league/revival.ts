import { deriveCharacter } from '@vagabond/domain/character'
import { contextualDamageTotal } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { sickenedHealingPenalty } from './combat-dice'
import type { PartyHero } from './party-save'

export type Revival = { target: number; hp: number }

export function resolveLeagueLife(hero: PartyHero, healing?: QuickDiceResult) {
  if (!hero.fallen || (hero.choices.tracking?.fatigue ?? 0) >= 5) return { hero }
  const sheet = deriveCharacter(hero.choices)
  const tracking = { ...hero.choices.tracking, fatigue: (hero.choices.tracking?.fatigue ?? 0) + 1, hp: 1 }
  const { hp, maxHp } = currentResources(sheet, tracking)
  if (maxHp === null) return { hero }
  if (!hp) return { hero: { ...hero, choices: { ...hero.choices, tracking: { ...tracking, hp: 0 } } } }
  const rolled = healing ? contextualDamageTotal(healing) ?? 0 : 0
  const penalty = healing && sheetConditionEffects(sheet, tracking).active.has('sickened') ? sickenedHealingPenalty(healing) : 0
  const restored = hp + Math.min(maxHp - hp, Math.max(0, rolled - penalty))
  return { hero: { ...hero, fallen: undefined, dungeonDeathDawn: undefined, choices: { ...hero.choices, tracking: { ...tracking, hp: restored } } },
    revival: { target: hero.id, hp: restored } satisfies Revival }
}
