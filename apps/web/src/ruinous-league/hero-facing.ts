import { gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'

export function turnLeagueHero(encounter: GmEncounter, hero: number, turn: -1 | 1) {
  if (encounter.grid?.mode === 'hex' || turn !== -1 && turn !== 1) return
  const marker = linkedToken(encounter, { type: 'hero', id: hero })
  if (!marker) return
  const turned = gmTurnToken(encounter, marker, turn)
  if (turned === marker) return
  const blocked = encounter.tokens.some((token) => token !== marker && (token.terrain === 'wall' || token.kind !== 'object')
    && gmFootprintsOverlap(turned, token) && !gmFootprintsOverlap(marker, token))
  if (!blocked) return { ...encounter, tokens: encounter.tokens.map((token) => token === marker ? turned : token) }
}
