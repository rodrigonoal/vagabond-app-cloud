import { gmAreaCoverage, gmHasDirection } from '@vagabond/domain/gm-area-geometry'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { canPlaceToken, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain } from './enemy-antimagic'

export const areaDeliveries = ['aura', 'cone', 'cube', 'line', 'sphere'] as const
export type AreaDelivery = typeof areaDeliveries[number]
export const isAreaDelivery = (value: unknown): value is AreaDelivery => areaDeliveries.some((delivery) => delivery === value)
export type CastGeometry = {
  delivery: 'touch' | 'remote' | AreaDelivery; aim?: GmPoint; areaSteps?: number; lineWidthSteps?: number; lineHeightSteps?: number
  water?: 'fill' | 'drain' | 'freeze'
}
export type FixedArea = { delivery: AreaDelivery; aim?: GmPoint; sizeFeet: number; lineWidthSteps?: number }

export function leagueAreaPredicate(encounter: GmEncounter, actor: GmToken, draft: CastGeometry | FixedArea,
  visible = gmSquareVisibility(leagueCombatTerrain(encounter)), visibleSurface = visible) {
  const { delivery, aim, lineWidthSteps = 0 } = draft
  const areaSteps = 'areaSteps' in draft ? draft.areaSteps ?? 0 : 0
  const lineHeightSteps = 'lineHeightSteps' in draft ? draft.lineHeightSteps ?? 0 : 0
  if (!isAreaDelivery(delivery) || encounter.grid?.mode === 'hex'
    || ![areaSteps, lineWidthSteps, lineHeightSteps].every((steps) => Number.isSafeInteger(steps) && steps >= 0 && steps <= 18)
    || delivery !== 'line' && (lineWidthSteps > 0 || lineHeightSteps > 0)) return
  const origins = gmFootprintCells(actor)
  const placed = delivery === 'cube' || delivery === 'sphere'
  const directed = delivery === 'cone' || delivery === 'line'
  if (delivery !== 'aura' && (!aim || !canPlaceToken(encounter, aim.x, aim.y))) return
  if (placed && !origins.some((origin) => visible(origin, aim!))) return
  // Use the nearest occupied cell as the forward edge for a directed delivery.
  const launch = directed ? [...origins].sort((a, b) =>
    Math.hypot(a.x - aim!.x, a.y - aim!.y) - Math.hypot(b.x - aim!.x, b.y - aim!.y))[0] : undefined
  if (launch && !gmHasDirection(launch, aim!)) return
  const sizeFeet = 'sizeFeet' in draft ? draft.sizeFeet : undefined
  const coverage = (placed ? [aim!] : launch ? [launch] : origins).map((origin) => ({ origin,
    covers: gmAreaCoverage({ tool: delivery, origin, end: aim, steps: areaSteps, widthSteps: lineWidthSteps,
      heightSteps: lineHeightSteps, sizeFeet }),
  }))
  return (cell: GmPoint) => (!directed || origins.every((origin) => gmHasDirection(origin, cell)))
    && coverage.some(({ origin, covers }) => covers?.(cell) && visibleSurface(origin, cell))
}

export function leagueAreaCells(encounter: GmEncounter, covers: (cell: GmPoint) => boolean) {
  const cells: GmPoint[] = []
  for (let y = 0; y < encounter.rows; y++) {
    for (let x = 0; x < encounter.columns; x++) {
      const cell = { x, y }
      if (covers(cell)) cells.push(cell)
    }
  }
  return cells
}

export function leagueSpellArea(encounter: GmEncounter, heroId: number, draft: CastGeometry, includeIce = false, beast?: Omit<FixedArea, 'aim'>) {
  const terrain = leagueCombatTerrain(encounter)
  const actor = linkedToken(terrain, { type: 'hero', id: heroId })
  const geometry = beast ? { delivery: beast.delivery, sizeFeet: beast.sizeFeet, aim: draft.aim } : 'breath' in draft && draft.breath
    ? { delivery: 'cone' as const, sizeFeet: 15, aim: draft.aim } : draft
  const covers = actor && leagueAreaPredicate(terrain, actor, geometry, gmSquareVisibility(terrain),
    includeIce ? gmSquareVisibility(terrain, true) : undefined)
  if (!covers) return
  const cells = leagueAreaCells(encounter, covers)
  const keys = new Set(cells.map(({ x, y }) => y * encounter.columns + x))
  const tokens = terrain.tokens.filter((token) => (!beast || token.heroId !== heroId) && (token.kind !== 'object' || includeIce && token.spellIce) && gmFootprintCells(token)
    .some(({ x, y }) => keys.has(y * encounter.columns + x)))
  return { cells, tokens }
}
