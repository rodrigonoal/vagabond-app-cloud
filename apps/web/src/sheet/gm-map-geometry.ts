import type { CSSProperties } from 'react'
import { gmCellCenter, gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import type { GmActionRange } from '@vagabond/domain/gm-action-range'
import { gmMarkerFits, gmOverlayTools } from '@vagabond/domain/gm-table'
export { gmMarkerFits } from '@vagabond/domain/gm-table'
import type { GmAreaGeometry, GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { spellDeliveryDimensions } from '@vagabond/domain/spell-calculator'
import { feetPerSquare } from '@vagabond/domain/distance'

export const gmMapCells = (value: number) => `calc(var(--gm-cell) * ${value})`
export const gmAreaTools = gmOverlayTools
export type GmAreaTool = typeof gmAreaTools[number]
export type GmArea = GmAreaGeometry & { sizeFeet?: number }

export function gmTouchFrame(points: Iterable<GmPoint>) {
  const [start, finish] = points
  if (!start || !finish) return
  return { span: Math.hypot(finish.x - start.x, finish.y - start.y),
    middle: { x: (start.x + finish.x) / 2, y: (start.y + finish.y) / 2 } }
}

export const gmDragThresholdReached = (start: GmPoint, end: GmPoint) =>
  Math.hypot(end.x - start.x, end.y - start.y) >= 5

export function gmHasDirection(start: GmPoint, end: GmPoint) {
  return start.x !== end.x || start.y !== end.y
}

export function gmAreaBounds({ tool, origin, end, steps, widthSteps, heightSteps, sizeFeet }: GmArea): (GmPoint & {
  width: number; height: number; angle?: number; forward?: number; cubes?: number
}) | undefined {
  const { size, width } = spellDeliveryDimensions(tool, steps, widthSteps, heightSteps)
  if (tool === 'cube') {
    const cubes = sizeFeet === undefined ? size ?? 1 : Math.max(1, Math.ceil(sizeFeet / feetPerSquare) ** 2)
    const columns = Math.ceil(Math.sqrt(cubes))
    return { ...origin, width: columns, height: Math.ceil(cubes / columns), cubes }
  }
  const units = (sizeFeet ?? size ?? feetPerSquare) / feetPerSquare
  const point = gmCellCenter(origin, false)
  if (tool === 'cone' || tool === 'line') {
    if (!end || !gmHasDirection(origin, end)) return
    const angle = Math.atan2(end.y - origin.y, end.x - origin.x)
    const forward = .5 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))
    return { ...point, width: units, height: width === undefined ? units : width / feetPerSquare, angle, forward }
  }
  const footprint = tool === 'glyph' ? units : units * 2
  return { ...point, width: footprint, height: footprint }
}

function gmAreaCoverage(area: GmArea): ((cell: GmPoint) => boolean) | undefined {
  const bounds = gmAreaBounds(area)
  if (!bounds) return
  const { x, y, width, height, angle, forward, cubes } = bounds
  if (cubes !== undefined) {
    return (cell) => cell.x >= x && cell.x < x + width && cell.y >= y && (cell.y - y) * width + cell.x - x < cubes
  }
  if (angle === undefined) {
    return (cell) => {
      const dx = Math.max(cell.x - x, x - cell.x - 1, 0)
      const dy = Math.max(cell.y - y, y - cell.y - 1, 0)
      return area.tool === 'glyph' ? dx < width / 2 && dy < height / 2 : Math.hypot(dx / (width / 2), dy / (height / 2)) < 1
    }
  }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const world = (u: number, v: number) => ({ x: x + (u + (forward ?? 0)) * cos - v * sin, y: y + (u + (forward ?? 0)) * sin + v * cos })
  const vertices = area.tool === 'cone' ? [world(0, 0), world(width, -height / 2), world(width, height / 2)]
    : [world(0, -height / 2), world(width, -height / 2), world(width, height / 2), world(0, height / 2)]
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }, ...vertices.map((vertex, index) => {
    const next = vertices[(index + 1) % vertices.length]
    return { x: next.y - vertex.y, y: vertex.x - next.x }
  })]
  const projections = axes.map(({ x, y }) => {
    const shape = vertices.map((point) => point.x * x + point.y * y)
    return { x, y, min: Math.min(...shape) - Math.max(0, x) - Math.max(0, y),
      max: Math.max(...shape) - Math.min(0, x) - Math.min(0, y) }
  })
  return (cell) => projections.every(({ x, y, min, max }) => {
    const projected = cell.x * x + cell.y * y
    return projected - min > 1e-8 && max - projected > 1e-8
  })
}

type TacticalMarker = Pick<GmToken, 'x' | 'y' | 'width' | 'height' | 'footprint'> & { id: string | number; kind: string }

export function gmAreaOverlaps<T extends TacticalMarker>(tokens: readonly T[], area: GmArea) {
  const covers = gmAreaCoverage(area)
  return covers ? tokens.filter((token) => gmFootprintCells(token).some(covers)) : []
}

export function gmActionField<T extends TacticalMarker>(board: Pick<GmEncounter, 'columns' | 'rows'> & { tokens: readonly T[] },
  actor: TacticalMarker, range: GmActionRange, aim?: GmPoint) {
  const origins = gmFootprintCells(actor)
  const reachable = (cell: GmPoint) => range.feet === null || gmActionCellDistance(origins, cell) <= range.feet
  const chosenCenter = range.centered === 'chosen'
  const aimOutOfRange = chosenCenter && !!aim && !reachable(aim)
  const { area: tool, size: sizeFeet } = range
  const directed = tool === 'cone' || tool === 'line'
  const areaOrigins = chosenCenter ? (aim && !aimOutOfRange ? [aim] : []) : origins
  const coverages = tool && sizeFeet !== undefined && (!directed || aim)
    ? areaOrigins.map((origin) => gmAreaCoverage({ origin, end: aim, tool, sizeFeet,
      steps: 0, widthSteps: 0, heightSteps: 0 })).filter((coverage) => coverage !== undefined)
    : []
  const contains = coverages.length ? (cell: GmPoint) => coverages.some((covers) => covers(cell)) : reachable
  const cells: GmPoint[] = []
  const occupied = new Set<number>()
  const key = ({ x, y }: GmPoint) => y * board.columns + x
  if (coverages.length || range.feet !== null) {
    for (let y = 0; y < board.rows; y++) {
      for (let x = 0; x < board.columns; x++) {
        const cell = { x, y }
        if (!contains(cell)) continue
        cells.push(cell)
        occupied.add(key(cell))
      }
    }
  }
  const targets = board.tokens.filter((token) => token.kind !== 'object'
    && (token.id !== actor.id || range.self || (chosenCenter && coverages.length > 0))
    && (range.feet === null && !coverages.length || gmFootprintCells(token).some((cell) => occupied.has(key(cell)))))
  return { cells, targets, aimOutOfRange, hasArea: coverages.length > 0 }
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
