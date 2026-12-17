import { boardLevels } from '@vagabond/domain/gm-relief'
import type { CSSProperties } from 'react'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import type { GmActionRange } from '@vagabond/domain/gm-action-range'
import { canPlaceToken, gmOverlayTools } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { gmAreaBounds, gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'

export const gmMapCells = (value: number) => `calc(var(--gm-cell) * ${value})`
export const gmAreaTools = gmOverlayTools
export type GmAreaTool = typeof gmAreaTools[number]
export { gmAreaBounds, gmAreaCoverage, gmHasDirection } from '@vagabond/domain/gm-area-geometry'
export type { GmArea } from '@vagabond/domain/gm-area-geometry'

export function gmActionField(board: Pick<GmEncounter, 'columns' | 'rows' | 'tokens' | 'relief' | 'underlay' | 'grid'>, actor: GmToken, range: GmActionRange, aim?: GmPoint, sight = true) {
  const origins = gmFootprintCells(actor)
  const at=boardLevels(board)
  const reaches = (from: GmPoint, to: GmPoint) => range.feet === null || gmActionCellDistance([from], to, at) <= range.feet
  const chosenCenter = range.centered === 'chosen'
  const { area: tool, size: sizeFeet } = range
  const directed = tool === 'cone' || tool === 'line'
  // Match League sight lines. A low obstacle is a reminder for the GM, never
  // an automatic penalty. Only a registered solid or closed door cuts a ray.
  const solid: GmToken[] = [], low: GmToken[] = []
  for (const token of sight ? board.tokens : []) {
    if (token.kind !== 'object' || token.door === 'open') continue
    if (token.door || token.terrain === 'wall' || (!token.terrain && token.symbol === 'wall'))
      solid.push({ ...token, terrain: 'wall' })
    else if (token.mapRole === 'obstacle') low.push({ ...token, terrain: 'wall' })
  }
  const visible = gmSquareVisibility({ ...board, tokens: solid })
  const clear = low.length ? gmSquareVisibility({ ...board, tokens: low }) : undefined
  const aimOutOfRange = chosenCenter && !!aim && !origins.some(origin => reaches(origin, aim))
  const aimBlocked = chosenCenter && !!aim && !aimOutOfRange && !origins.some(origin => reaches(origin, aim) && visible(origin, aim))
  const areaOrigins = chosenCenter ? (aim && !aimOutOfRange && !aimBlocked ? [aim] : []) : origins
  const coverages = tool && sizeFeet !== undefined && (!directed || aim)
    ? areaOrigins.flatMap(origin => {
      const covers = gmAreaCoverage({ origin, end: aim, tool, sizeFeet: range.deliverySteps===undefined ? sizeFeet : undefined,
        steps: range.deliverySteps ?? 0, widthSteps: range.widthSteps ?? 0, heightSteps: 0 })
      return covers ? [{ origin, covers }] : []
    }) : []
  const rays = coverages.length ? coverages : origins.map(origin => ({
    origin, covers: (cell: GmPoint) => reaches(origin, cell),
  }))
  const cells: GmPoint[] = [], blockedCells: GmPoint[] = [], coverCells: GmPoint[] = []
  const key = ({ x, y }: GmPoint) => y * board.columns + x
  const status = new Map<number, 'clear' | 'cover' | 'blocked'>()
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.columns; x++) {
      const cell = { x, y }
      let line: 'clear' | 'cover' | 'blocked' | undefined
      for (const { origin, covers } of rays) {
        if (!covers(cell)) continue
        if (!visible(origin, cell)) { line ??= 'blocked'; continue }
        if (clear && !clear(origin, cell)) { line = 'cover'; continue }
        line = 'clear'
        break
      }
      if (!line) continue
      status.set(key(cell), line)
      if (line === 'blocked') blockedCells.push(cell)
      else {
        cells.push(cell)
        if (line === 'cover') coverCells.push(cell)
      }
    }
  }
  const targets: GmToken[] = [], blockedTargets: GmToken[] = []
  const coverTargets = new Set<number>()
  for (const token of board.tokens) {
    if (token.kind === 'object' || (token.id === actor.id && !range.self && !(chosenCenter && coverages.length))) continue
    const lines = gmFootprintCells(token).map(cell => status.get(key(cell)))
    if (lines.includes('clear') || lines.includes('cover')) {
      targets.push(token)
      if (lines.includes('blocked') || !lines.includes('clear')) coverTargets.add(token.id)
    } else if (lines.includes('blocked')) blockedTargets.push(token)
  }
  return { cells, targets, blockedCells, blockedTargets, coverCells, coverTargets, aimBlocked, aimOutOfRange, hasArea: coverages.length > 0 }
}

export function gmAreaStyle({ x, y, width, height, angle, forward, cubes }: NonNullable<ReturnType<typeof gmAreaBounds>>): CSSProperties {
  return {
    left: gmMapCells(x), top: gmMapCells(y), width: gmMapCells(width), height: gmMapCells(height),
    ...(cubes !== undefined ? { gridTemplateColumns: `repeat(${width}, 1fr)`, gridAutoRows: gmMapCells(1) }
      : { transform: angle !== undefined && forward !== undefined
        ? `translateY(-50%) rotate(${angle}rad) translateX(${gmMapCells(forward)})`
        : 'translate(-50%, -50%)' }),
  }
}

// Odd-row coordinates keep the UI labels simple. Translate hexes in axial coordinates
// so that moving between odd and even rows preserves their relative positions.
export function gmTranslatePoint(point: GmPoint, from: GmPoint, to: GmPoint, hex: boolean): GmPoint {
  const y = point.y + to.y - from.y
  if (!hex) return { x: point.x + to.x - from.x, y }
  const q = ({ x, y }: GmPoint) => x - Math.floor(y / 2)
  return { x: q(point) + q(to) - q(from) + Math.floor(y / 2), y }
}

type PositionedMarker = Pick<GmToken, 'id' | 'x' | 'y' | 'width' | 'height'>

export function gmMarkerFits(encounter: GmEncounter, token: PositionedMarker) {
  return canPlaceToken(encounter, token.x, token.y) &&
    canPlaceToken(encounter, token.x + (token.width ?? 1) - 1, token.y + (token.height ?? 1) - 1)
}

export function gmTranslateMarkers(encounter: GmEncounter, tokens: readonly PositionedMarker[], from: GmPoint, to: GmPoint, hex: boolean) {
  const positions = tokens.map((token) => ({ ...token, ...gmTranslatePoint(token, from, to, hex) }))
  return positions.every((token) => gmMarkerFits(encounter, token)) ? positions : undefined
}

export function gmMarkerStart(encounter: GmEncounter, layout: Pick<GmToken, 'width' | 'height' | 'footprint'>) {
  const { width = 1, height = 1 } = layout
  for (let y = 0; y <= encounter.rows - height; y++) {
    for (let x = 0; x <= encounter.columns - width; x++) {
      if (!encounter.tokens.some((token) => gmFootprintsOverlap(token, { ...layout, x, y }, encounter.grid?.mode === 'hex'))) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}
