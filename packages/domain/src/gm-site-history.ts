import type { GmSceneryId } from './gm-scenery'

export type GmSiteHistory =
  'maintained' | 'occupied' | 'abandoned' | 'weathered' | 'collapsed' | 'overgrown' | 'flooded' | 'frozen'

// The visible fabric records the site's history. Editing a landmark or
// hiding an object can change the reading without leaking hidden content.
export function gmSiteHistory(tokens: readonly { scenery?: GmSceneryId; x: number; y: number }[]): GmSiteHistory {
  const signs = new Set(tokens.map((t) => t.scenery))
  const has = (...ids: GmSceneryId[]) => ids.some((id) => signs.has(id))
  if (has('glacier', 'snow-pine', 'grotto', 'snowRock', 'snow-wall', 'tarn')) return 'frozen'
  if (has('eddy', 'reeds', 'mangrove')) return 'flooded'
  if (has('windfall', 'mossSlab') && has('ivyArch', 'brokenDial', 'footing', 'broken', 'snappedPillar'))
    return 'overgrown'
  if (has('towerRuin', 'breachWall', 'fallenPillar', 'breach')) return 'collapsed'
  if (has('greyStag', 'stormShard', 'fallenSail', 'brokenDial', 'sevenRing')) return 'abandoned'
  if (has('broken', 'rubble', 'breachTower', 'ivyArch', 'snappedPillar', 'talus')) return 'weathered'
  if (has('fire', 'cookpot', 'sacks', 'casks', 'fruitCart', 'bedroll', 'catch', 'ledger')) return 'occupied'
  return 'maintained'
}
