import type { GmPoint } from './gm-grid'
import type { GmFacing } from './gm-facing'

export const gmFootprintArchetypes = ['biped', 'quadruped', 'long', 'serpentine', 'bulky', 'amorphous', 'winged', 'custom'] as const
export type GmFootprintArchetype = typeof gmFootprintArchetypes[number]
export type GmFootprintDefinition = { archetype: GmFootprintArchetype; count: number; cells: GmPoint[] }
export type GmFootprintLayout = { width?: number; height?: number; footprint?: GmFootprintDefinition }

const key = ({ x, y }: GmPoint) => `${x},${y}`
const neighbors = ({ x, y }: GmPoint) => [{ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 }]

function flood(start: GmPoint, canVisit: (cell: GmPoint) => boolean) {
  const pending = [start]
  const visited = new Set([key(start)])
  for (const point of pending) {
    for (const cell of neighbors(point)) {
      const id = key(cell)
      if (visited.has(id) || !canVisit(cell)) continue
      visited.add(id)
      pending.push(cell)
    }
  }
  return visited.size
}

export function gmValidFootprint(value: unknown, width: number, height: number, limit: number): value is GmFootprintDefinition {
  if (!value || typeof value !== 'object') return false
  const { archetype, count, cells } = value as Partial<GmFootprintDefinition>
  if (!gmFootprintArchetypes.includes(archetype as GmFootprintArchetype) || !Array.isArray(cells) ||
      cells.length !== count || !cells.length || cells.length > width * height || width > limit || height > limit) return false
  if (!cells.every((cell) => cell && Number.isInteger(cell.x) && Number.isInteger(cell.y) &&
      cell.x >= 0 && cell.y >= 0 && cell.x < width && cell.y < height)) return false
  if (!cells.some(({ x }) => x === 0) || !cells.some(({ y }) => y === 0) ||
      !cells.some(({ x }) => x === width - 1) || !cells.some(({ y }) => y === height - 1)) return false
  const filled = new Set(cells.map(key))
  if (filled.size !== count || flood(cells[0], (cell) => filled.has(key(cell))) !== count) return false
  const outside = flood({ x: -1, y: -1 }, (cell) => cell.x >= -1 && cell.y >= -1 && cell.x <= width && cell.y <= height && !filled.has(key(cell)))
  return outside + count === (width + 2) * (height + 2)
}

export function gmDefinedFootprint(archetype: GmFootprintArchetype, cells: readonly GmPoint[]) {
  const x = Math.min(...cells.map((cell) => cell.x))
  const y = Math.min(...cells.map((cell) => cell.y))
  const width = Math.max(...cells.map((cell) => cell.x)) - x + 1
  const height = Math.max(...cells.map((cell) => cell.y)) - y + 1
  return { width, height, footprint: { archetype, count: cells.length, cells: cells.map((cell) => ({ x: cell.x - x, y: cell.y - y }))
    .sort((a, b) => a.y - b.y || a.x - b.x) } }
}

export function gmParseFootprint(input: string, count: number, limit: number, archetype: GmFootprintArchetype = 'custom') {
  const rows = input.trim().split(/\r?\n/).map((row) => row.trim())
  if (rows.length > limit || rows.some((row) => row.length > limit || !/^[.#]+$/.test(row))) return
  const cells = rows.flatMap((row, y) => Array.from(row).flatMap((character, x) => character === '#' ? [{ x, y }] : []))
  if (cells.length !== count || !cells.length) return
  const layout = gmDefinedFootprint(archetype, cells)
  return gmValidFootprint(layout.footprint, layout.width, layout.height, limit) ? layout : undefined
}

export function gmPrintFootprint({ width = 1, height = 1, footprint }: GmFootprintLayout) {
  const occupied = footprint && new Set(footprint.cells.map(key))
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => !occupied || occupied.has(key({ x, y })) ? '#' : '.').join('')).join('\n')
}

export function gmRectangularFootprint(count: number, preferredWidth: number, limit: number) {
  let best: { width: number; height: number } | undefined
  for (let width = 1; width <= limit; width++) {
    const height = count / width
    if (!Number.isInteger(height) || height > limit) continue
    if (!best || Math.abs(width - preferredWidth) < Math.abs(best.width - preferredWidth)) best = { width, height }
  }
  return best && { ...best, footprint: undefined }
}

// Width relative to depth with the front at the top. Wings add a modest amount of width.
const aspect: Record<Exclude<GmFootprintArchetype, 'custom'>, number> = {
  biped: 1.18, quadruped: .75, long: .35, serpentine: .31, bulky: 1, amorphous: 1.06, winged: 1.12,
}

export const gmFootprintFacing = (archetype: GmFootprintArchetype): GmFacing =>
  archetype === 'quadruped' || archetype === 'long' || archetype === 'serpentine' ? 'east' : 'north'

export function gmGenerateFootprint(archetype: Exclude<GmFootprintArchetype, 'custom'>, count: number, limit: number) {
  const depth = Math.max(Math.ceil(count / limit), Math.min(count, limit, Math.round(Math.sqrt(count / aspect[archetype]))))
  const width = Math.floor(count / depth)
  const center = (depth - 1) / 2
  const bands = Array.from({ length: depth }, (_, y) => y)
    .sort((a, b) => Math.abs(a - center) - Math.abs(b - center) || b - a)
  const widths = bands.map(() => width)
  const extra = count % depth
  for (const y of bands.slice(0, extra)) widths[y]++
  // Give a solid block a narrower front by moving cells into its central mass.
  if (!extra && depth >= 3 && width >= 3 && width < limit) {
    widths[0]--
    widths[bands[0]]++
    if (depth >= 4) {
      widths[depth - 1]--
      widths[bands[1]]++
    }
  }
  const cells = widths.flatMap((length, y) => Array.from({ length }, (_, x) => ({ x: x - Math.floor(length / 2), y })))
  const body = gmDefinedFootprint(archetype, cells)
  return gmFootprintFacing(archetype) === 'east' ? gmRotateFootprint(body, 1) : body
}

export function gmRotateFootprint(layout: GmFootprintLayout, turn: -1 | 1) {
  const { width = 1, height = 1, footprint } = layout
  return footprint ? gmDefinedFootprint(footprint.archetype, footprint.cells.map(({ x, y }) =>
    turn === 1 ? { x: height - 1 - y, y: x } : { x: y, y: width - 1 - x }))
    : { width: height, height: width, footprint: undefined }
}
