import { deriveCharacter } from '@vagabond/domain/character'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'

export function leagueLeylineFavor(encounter: GmEncounter, hero: number) {
  const marker = linkedToken(encounter, { type: 'hero', id: hero })
  return Number(!!marker && encounter.tokens.some((token) => token.leyline && token.publication?.visible !== false
    && gmFootprintsOverlap(marker, token)))
}

export function restoreLeagueLeylineMana(encounter: GmEncounter, hero: PartyHero): PartyHero {
  if (hero.fallen || !leagueLeylineFavor(encounter, hero.id)) return hero
  const { choices } = hero
  const { hp, mana, maxMana } = currentResources(deriveCharacter(choices), choices.tracking)
  if (!hp || mana === null || maxMana === null || mana >= maxMana) return hero
  return { ...hero, choices: { ...choices, tracking: { ...choices.tracking, mana: mana + 1 } } }
}
