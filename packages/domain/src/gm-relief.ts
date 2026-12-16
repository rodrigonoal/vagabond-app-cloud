import { validSources, type GmLightSource } from './light-items'
import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import type { GmFootprintLayout } from './gm-footprint'
import type { GmMovementMode } from './gm-speed'

export const reliefMaterials = ['timber', 'stone', 'rock', 'ice', 'earth', 'sand', 'bridge', 'gap'] as const
export const reliefAccess = ['stairs', 'ramp', 'ladder', 'climb', 'blocked'] as const
export const reliefDirections = ['north', 'east', 'south', 'west'] as const
export const reliefVectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const
export const lightingProfiles = [
  'tavern',
  'dungeon',
  'forest',
  'cavern',
  'temple',
  'snow',
  'swamp',
  'desert',
  'laboratory',
  'station',
  'jungle',
] as const
export const lightLevels = ['off', 'soft', 'atmospheric'] as const
export const lightConditions = ['lit', 'dim', 'dark'] as const
export type GmConditionLight = (typeof lightConditions)[number]
export type GmLighting = {
  points?: (GmPoint & { light: GmLightSource })[]
  windows?: 'on' | 'off'
  dim?: GmPoint[]
  ambient?: GmConditionLight
  profile: (typeof lightingProfiles)[number]
  level: (typeof lightLevels)[number]
}
export function defaultGmLighting(surface?: string): GmLighting {
  const profile = surface === 'wood' ? 'tavern' : surface === 'grass' ? 'forest' : surface === 'snow' ? 'snow' : 'dungeon'
  return { profile, level: 'atmospheric' }
}
type Direction = (typeof reliefDirections)[number]
type Access = (typeof reliefAccess)[number]
export type ReliefTransition = Access | 'flat' | 'jump'
export type GmReliefCell = GmPoint & {
  level: number
  // Shallow steps and hollows are drawn at grade and cost no vertical movement.
  trim?: 'rise' | 'dip'
  walkable: boolean
  material: (typeof reliefMaterials)[number]
  // Edges belong to the higher of two adjacent surfaces. Both directions use the same connection.
  rim: Access
  edges?: Partial<Record<Direction, Access>>
}
export type GmRelief = GmReliefCell[]
const object = (a: unknown): a is Record<string, unknown> => !!a && typeof a === 'object' && !Array.isArray(a)
export function validLighting(a: unknown, w: unknown = 30, h: unknown = 30): a is GmLighting {
  return (
    object(a) &&
    Object.keys(a).every((k) => ['profile', 'level', 'ambient', 'dim', 'windows', 'points'].includes(k)) &&
    (a.points === undefined ||
      (Array.isArray(a.points) &&
        a.points.length <= 128 &&
        typeof w === 'number' &&
        typeof h === 'number' &&
        a.points.every(
          (p) =>
            object(p) &&
            Object.keys(p).length === 3 &&
            typeof p.x === 'number' &&
            Number.isInteger(p.x) &&
            p.x >= 0 &&
            p.x < w &&
            typeof p.y === 'number' &&
            Number.isInteger(p.y) &&
            p.y >= 0 &&
            p.y < h &&
            validSources([p.light]) &&
            object(p.light) &&
            p.light.id === 'fixture' &&
            p.light.slot === undefined,
        ))) &&
    (a.windows === undefined || a.windows === 'on' || a.windows === 'off') &&
    (a.dim === undefined ||
      (typeof w === 'number' &&
        typeof h === 'number' &&
        Array.isArray(a.dim) &&
        a.dim.length <= w * h &&
        a.dim.every(
          (p) =>
            object(p) &&
            Object.keys(p).length === 2 &&
            typeof p.x === 'number' &&
            typeof p.y === 'number' &&
            Number.isInteger(p.x) &&
            Number.isInteger(p.y) &&
            p.x >= 0 &&
            p.x < w &&
            p.y >= 0 &&
            p.y < h,
        ))) &&
    (a.ambient === undefined || lightConditions.some((l) => l === a.ambient)) &&
    lightingProfiles.some((p) => p === a.profile) &&
    lightLevels.some((l) => l === a.level)
  )
}
// Read previews saved before levels were introduced. Shallow features
// have no tactical rise. A gap must still have no footing.
export function upgradeRelief(cells: unknown) {
  if (!Array.isArray(cells)) return cells
  return cells.map((c) => {
    if (
      !object(c) ||
      'level' in c ||
      'trim' in c ||
      typeof c.metres !== 'number' ||
      Math.abs(c.metres) > 2 ||
      !Number.isInteger(c.metres * 2)
    )
      return c
    const { metres, ...surface } = c
    const level = Math.abs(metres) === 2 || (surface.material === 'gap' && metres < 0) ? Math.sign(metres) : 0
    return { ...surface, level, ...(metres && !level ? { trim: metres > 0 ? 'rise' : 'dip' } : {}) }
  })
}
export function validRelief(a: unknown, columns: unknown, rows: unknown): a is GmRelief {
  if (
    !Array.isArray(a) ||
    typeof columns !== 'number' ||
    typeof rows !== 'number' ||
    a.length > columns * rows ||
    a.length > 900
  )
    return false
  const seen = new Set<number>()
  for (const c of a) {
    if (
      !object(c) ||
      Object.keys(c).some((k) => !['x', 'y', 'level', 'trim', 'material', 'rim', 'edges', 'walkable'].includes(k)) ||
      typeof c.x !== 'number' ||
      typeof c.y !== 'number' ||
      !Number.isInteger(c.x) ||
      !Number.isInteger(c.y) ||
      c.x < 0 ||
      c.y < 0 ||
      c.x >= columns ||
      c.y >= rows ||
      typeof c.level !== 'number' ||
      !Number.isInteger(c.level) ||
      c.level < -2 ||
      c.level > 3 ||
      (c.trim !== undefined && (c.level !== 0 || (c.trim !== 'rise' && c.trim !== 'dip'))) ||
      typeof c.walkable !== 'boolean' ||
      (c.material === 'gap' && (c.walkable || c.level >= 0)) ||
      !reliefMaterials.some((v) => v === c.material) ||
      !reliefAccess.some((v) => v === c.rim)
    )
      return false
    if (
      c.edges !== undefined &&
      (!object(c.edges) ||
        Object.entries(c.edges).some(
          ([d, v]) => !reliefDirections.some((k) => k === d) || !reliefAccess.some((k) => k === v),
        ))
    )
      return false
    const i = c.y * columns + c.x
    if (seen.has(i)) return false
    seen.add(i)
  }
  return true
}
export function boardLevels(board: { relief?: GmRelief; underlay?: unknown; grid?: { mode?: string } }) {
  return board.underlay || board.grid?.mode === 'hex' || !board.relief?.length ? undefined : reliefIndex(board.relief)
}
export function reliefIndex(cells?: readonly GmReliefCell[]) {
  const map = new Map(cells?.map((c) => [c.y * 64 + c.x, c]))
  return (x: number, y: number) => (x >= 0 && x < 64 && y >= 0 ? map.get(y * 64 + x) : undefined)
}
export type ReliefIndex = ReturnType<typeof reliefIndex>
export function reliefEdge(a: GmReliefCell | undefined, b: GmReliefCell | undefined, dir: number): ReliefTransition {
  if (a?.material === 'gap' || b?.material === 'gap') return 'jump'
  if (a?.walkable === false || b?.walkable === false) return 'blocked'
  const delta = (a?.level ?? 0) - (b?.level ?? 0)
  if (!delta) return 'flat'
  const high = delta > 0 ? a : b
  const low = delta > 0 ? b : a
  return (
    high?.edges?.[reliefDirections[delta > 0 ? dir : (dir + 2) % 4]] ??
    high?.rim ??
    low?.edges?.[reliefDirections[delta > 0 ? (dir + 2) % 4 : dir]] ??
    low?.rim ??
    'blocked'
  )
}
export function reliefNeighbours(at: ReliefIndex, p: GmPoint, columns: number, rows: number) {
  return reliefVectors.flatMap(([dx, dy], i) => {
    const x = p.x + dx,
      y = p.y + dy
    if (x < 0 || y < 0 || x >= columns || y >= rows) return []
    const cell = at(x, y),
      via = reliefEdge(at(p.x, p.y), cell, i)
    return [{ x, y, dir: reliefDirections[i], level: cell?.level ?? 0, via }]
  })
}
const flat = { blocked: false, difficult: false }
const stop = { blocked: true, difficult: false }
const climb = { blocked: false, difficult: true }
const trained = { blocked: false, difficult: false, vertical: true }
const jump = { blocked: true, difficult: false, jump: true }
export function reliefTraversal(cells: GmRelief | undefined, body: GmFootprintLayout, mode?: GmMovementMode) {
  if (!cells?.length) return
  const at = reliefIndex(cells)
  const offsets = gmFootprintCells({ ...body, x: 0, y: 0 })
  const levelAt = (p: GmPoint) => {
    let level = -Infinity
    for (const o of offsets) level = Math.max(level, at(p.x + o.x, p.y + o.y)?.level ?? 0)
    return level
  }
  if (mode === 'fly' || mode === 'glide')
    return {
      step: Object.assign(() => ({ blocked: false, difficult: false, jump: false }), { flight: levelAt }),
      canLand: () => true,
      levelAt,
    }
  function side(x: number, y: number, dx: number, dy: number) {
    const n = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0
    const e = reliefEdge(at(x, y), at(x + dx, y + dy), n)
    if (e === 'blocked') return mode === 'phase' ? flat : stop
    if (e === 'jump') return jump
    return e === 'climb' || e === 'ladder' ? (mode === 'climb' || mode === 'cling' ? trained : climb) : flat
  }
  function step(from: GmPoint, to: GmPoint): { blocked: boolean; difficult: boolean; jump?: boolean } {
    const dx = to.x - from.x,
      dy = to.y - from.y
    let result: { blocked: boolean; difficult: boolean; jump?: boolean } = flat
    for (const off of offsets) {
      const x = from.x + off.x,
        y = from.y + off.y
      const target = at(x + dx, y + dy)
      if (!at(x, y) && !target && (!dx || !dy || (!at(x + dx, y) && !at(x, y + dy)))) continue
      if (dx && dy) {
        // Crossing a corner cannot bypass a sealed edge or cut across a gap.
        const edges = [side(x, y, dx, 0), side(x, y, 0, dy), side(x + dx, y, 0, dy), side(x, y + dy, dx, 0)]
        if (edges.includes(stop)) return stop
        if (edges.includes(jump)) return jump
        if (edges.includes(climb)) result = climb
        else if (edges.includes(trained)) result = trained
      } else {
        const edge = side(x, y, dx, dy)
        if (edge.blocked) return edge
        if (edge.difficult) result = climb
        else if (edge === trained) result = trained
      }
    }
    return result
  }
  const crossing = (from: GmPoint, to: GmPoint) => {
    const edge = step(from, to)
    const rise = Math.abs(levelAt(to) - levelAt(from))
    return { ...edge, rise, vertical: edge === climb || edge === trained, difficult: rise > 0 && edge.difficult }
  }
  return {
    step: crossing,
    levelAt,
    canLand: (p: GmPoint) => offsets.every((o) => at(p.x + o.x, p.y + o.y)?.walkable !== false),
  }
}
