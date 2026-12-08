import { gmFootprintFamiliesBySize, gmFootprintTemplates } from '@vagabond/rulebook/gm-footprint-templates'
import type { GmFootprintFamily } from '@vagabond/rulebook/gm-footprint-templates'
import type { GmPoint } from './gm-grid'
import type { GmFacing } from './gm-facing'
import type { GmSize } from './gm-table'

export const gmFootprintFamilies: readonly GmFootprintFamily[] = ['compact', 'bulky', 'elongated', 'broad', 'simple']
const legacyArchetypes = ['biped', 'quadruped', 'long', 'serpentine', 'amorphous', 'winged'] as const
const gmFootprintArchetypes = [...gmFootprintFamilies, ...legacyArchetypes, 'custom'] as const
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

const sizeIndex: Record<GmSize, number> = { small: 0, medium: 1, large: 2, huge: 3, giant: 4, colossal: 5 }

export const gmFootprintFacing = (family: GmFootprintFamily): GmFacing => family === 'elongated' ? 'east' : 'north'

function centeredFootprint(family: GmFootprintFamily, rows: readonly number[]) {
  const width = Math.max(...rows)
  return gmDefinedFootprint(family, rows.flatMap((length, y) => Array.from({ length }, (_, x) => ({ x: x + (width - length) / 2, y }))))
}

export function gmDefaultFootprint(family: GmFootprintFamily, size: GmSize,
  template: keyof typeof gmFootprintTemplates = gmFootprintFamiliesBySize[family][sizeIndex[size]]) {
  return centeredFootprint(family, gmFootprintTemplates[template])
}

// For fixed counts, equal-parity rows fit the same grid center. Add cells in
// lateral pairs and prefer a front-to-back mirror when the count permits it.
export function gmGenerateFootprint(family: GmFootprintFamily, count: number, limit: number) {
  if (!Number.isInteger(count) || count < 1 || count > limit * limit) return
  for (const template of gmFootprintFamiliesBySize[family]) {
    const rows = gmFootprintTemplates[template]
    if (rows.length <= limit && Math.max(...rows) <= limit &&
      rows.reduce<number>((total, width) => total + width, 0) === count) return centeredFootprint(family, rows)
  }
  const aspect = { compact: 1, bulky: 1.25, elongated: .38, broad: 1.65, simple: 1 }[family]
  let best: { score: number; rows: number[] } | undefined
  for (let depth = 1; depth <= Math.min(limit, count); depth++) {
    for (const minWidth of [1, 2]) {
      if (count < minWidth * depth || (count - minWidth * depth) % 2 !== 0) continue
      const base = minWidth + 2 * Math.floor((count - minWidth * depth) / (2 * depth))
      const extra = (count - base * depth) / 2
      const centerExtra = depth % 2 && extra ? (extra % 2 ? 1 : 2) : 0
      const width = base + 2 * Math.max(centerExtra, extra ? 1 : 0)
      if (width > limit) continue
      const mirrored = depth % 2 !== 0 || extra % 2 === 0
      const score = Math.abs(Math.log(width / depth / aspect)) + (mirrored ? 0 : 4) + (extra ? .25 : 0)
      if (best && score >= best.score) continue
      const rows = Array<number>(depth).fill(base)
      const middle = Math.floor(depth / 2)
      rows[middle] += 2 * centerExtra
      const paired = Math.floor((extra - centerExtra) / 2)
      for (let offset = 0; offset < paired; offset++) {
        rows[Math.floor((depth - 2) / 2) - offset] += 2
        rows[middle + depth % 2 + offset] += 2
      }
      if (!mirrored) rows[middle + paired] += 2
      best = { score, rows }
    }
  }
  return best && centeredFootprint(family, best.rows)
}

export function gmRotateFootprint(layout: GmFootprintLayout, turn: -1 | 1) {
  const { width = 1, height = 1, footprint } = layout
  return footprint ? gmDefinedFootprint(footprint.archetype, footprint.cells.map(({ x, y }) =>
    turn === 1 ? { x: height - 1 - y, y: x } : { x: y, y: width - 1 - x }))
    : { width: height, height: width, footprint: undefined }
}
