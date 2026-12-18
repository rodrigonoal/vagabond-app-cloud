import { feetPerSquare } from './distance'
import { gmCellCenter } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmAreaGeometry } from './gm-table'
import { spellDeliveryDimensions } from './spell-calculator'

export type GmArea = GmAreaGeometry & { sizeFeet?: number }

export function gmHasDirection(start: GmPoint, end: GmPoint) {
  return start.x !== end.x || start.y !== end.y
}

export function gmAreaBounds({ wall, tool, origin, end, steps, widthSteps, heightSteps, sizeFeet }: GmArea): (GmPoint & {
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
    if (wall && tool === 'line') return { ...point, width: Math.hypot(end.x-origin.x,end.y-origin.y),
      height:(width ?? feetPerSquare)/feetPerSquare, angle, forward:0 }
    const forward = .5 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))
    return { ...point, width: units, height: width === undefined ? units : width / feetPerSquare, angle, forward }
  }
  const footprint = tool === 'glyph' ? units : units * 2
  return { ...point, width: footprint, height: footprint }
}

export function gmAreaCoverage(area: GmArea): ((cell: GmPoint) => boolean) | undefined {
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
