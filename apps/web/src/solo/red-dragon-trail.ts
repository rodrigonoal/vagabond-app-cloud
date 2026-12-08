import locations from '../../../../docs/solo/icemark-locations.json' with { type: 'json' }
import type { Text } from './catalog'
import { dragonProfile } from './dragon-occupation'
import { icemarkHexLabel, icemarkHexOnRay } from './icemark-geometry'
import { icemarkLocationHex, icemarkLocationId, icemarkPlace, missionSurveySettlements, warbandSurveySettlements } from './icemark-world'

export const redDragonTitle: Text = ['Caçar os dragões vermelhos', 'Hunt the red dragons']
export const redDragonName: Text = ['Dragão vermelho', 'Red Dragon']
export const redDragons = (companySize: number) => Math.max(3, companySize) - 1
export const redDragonGroup = (companySize: number) => ({ profile: dragonProfile, name: redDragonName, count: redDragons(companySize), morale: null })

export type TrailDraw = { site: string; face: number }
export type TrailDirection = { direction: number; distance: number }

const publishedSettlements = new Set(locations.otherSettlementHexes)

export function trailSettlement(site: string) {
  const hex = icemarkLocationHex(site)
  if (!hex) return false
  const label = icemarkHexLabel(hex)
  return publishedSettlements.has(label) || missionSurveySettlements.has(label) || warbandSurveySettlements.has(label)
    || icemarkPlace(site)?.kind === 'settlement'
}

export function leadFromTrail(site: string, direction: number, distance: number): { site: string } | { blocked: 'edge' | 'settlement' } {
  const origin = icemarkLocationHex(site)
  const target = origin && icemarkHexOnRay(origin, direction, distance)
  if (!target) return { blocked: 'edge' }
  const id = icemarkLocationId(target)
  return trailSettlement(id) ? { blocked: 'settlement' } : { site: id }
}
