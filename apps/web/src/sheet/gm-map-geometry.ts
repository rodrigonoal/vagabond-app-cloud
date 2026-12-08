import type { CSSProperties } from 'react'
import { gmCellCenter } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { canPlaceToken, gmOverlayTools } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmOverlay, GmToken } from '@vagabond/domain/gm-table'
import { spellDeliveryDimensions } from '@vagabond/domain/spell-calculator'
import { feetPerSquare } from '@vagabond/domain/distance'

export const gmMapCells = (value: number) => `calc(var(--gm-cell) * ${value})`
export const gmAreaTools = gmOverlayTools
export type GmAreaTool = typeof gmAreaTools[number]
export type GmArea = Pick<GmOverlay, 'tool' | 'origin' | 'end' | 'steps' | 'widthSteps' | 'heightSteps'> & { sizeFeet?: number }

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

export function gmAreaIntersectsToken(area: GmArea, token: GmToken) {
  const bounds = gmAreaBounds(area)
  if (!bounds) return false
  const { x, y, width, height, angle, forward, cubes } = bounds
  const right = token.x + (token.width ?? 1)
  const bottom = token.y + (token.height ?? 1)
  if (cubes !== undefined) {
    for (let index = 0; index < cubes; index++) {
      const cellX = x + index % width
      const cellY = y + Math.floor(index / width)
      if (cellX >= token.x && cellX < right && cellY >= token.y && cellY < bottom) return true
    }
    return false
  }
  if (angle === undefined) {
    const nearX = Math.max(token.x, Math.min(right, x))
    const nearY = Math.max(token.y, Math.min(bottom, y))
    return area.tool === 'glyph'
      ? Math.abs(x - nearX) < width / 2 && Math.abs(y - nearY) < height / 2
      : Math.hypot((x - nearX) / (width / 2), (y - nearY) / (height / 2)) < 1
  }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const world = (u: number, v: number) => ({ x: x + (u + (forward ?? 0)) * cos - v * sin, y: y + (u + (forward ?? 0)) * sin + v * cos })
  const vertices = area.tool === 'cone' ? [world(0, 0), world(width, -height / 2), world(width, height / 2)]
    : [world(0, -height / 2), world(width, -height / 2), world(width, height / 2), world(0, height / 2)]
  const rectangle = [{ x: token.x, y: token.y }, { x: right, y: token.y }, { x: right, y: bottom }, { x: token.x, y: bottom }]
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }, ...vertices.map((vertex, index) => {
    const next = vertices[(index + 1) % vertices.length]
    return { x: next.y - vertex.y, y: vertex.x - next.x }
  })]
  return axes.every((axis) => {
    const project = (point: GmPoint) => point.x * axis.x + point.y * axis.y
    const shape = vertices.map(project)
    const target = rectangle.map(project)
    return Math.max(...shape) - Math.min(...target) > 1e-8 && Math.max(...target) - Math.min(...shape) > 1e-8
  })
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

export function gmMarkerStart(encounter: GmEncounter, { width = 1, height = 1 }: Pick<GmToken, 'width' | 'height'>) {
  for (let y = 0; y <= encounter.rows - height; y++) {
    for (let x = 0; x <= encounter.columns - width; x++) {
      if (!encounter.tokens.some((token) => x < token.x + (token.width ?? 1) && x + width > token.x &&
        y < token.y + (token.height ?? 1) && y + height > token.y)) return { x, y }
    }
  }
  return { x: 0, y: 0 }
}
