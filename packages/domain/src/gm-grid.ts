import type { GmFootprintLayout } from './gm-footprint'

export type GmPoint = { x: number; y: number }

// Pointy-top hexes with odd rows offset to the right. One unit is the width of a cell.
export const hexRadius = 1 / Math.sqrt(3)
export const hexRowStep = Math.sqrt(3) / 2

export function gmGridSize(columns: number, rows: number, hex: boolean) {
  return hex ? { width: columns + .5, height: (rows - 1) * hexRowStep + 2 * hexRadius }
    : { width: columns, height: rows }
}

export function gmCellCenter({ x, y }: GmPoint, hex: boolean): GmPoint {
  return hex ? { x: x + .5 + (y % 2) / 2, y: y * hexRowStep + hexRadius } : { x: x + .5, y: y + .5 }
}

export function gmCellAt({ x, y }: GmPoint, hex: boolean): GmPoint {
  if (!hex) return { x: Math.floor(x), y: Math.floor(y) }
  const row = (y - hexRadius) / hexRowStep
  const column = x - .5 - row / 2
  const third = -column - row
  let r = Math.round(row)
  let q = Math.round(column)
  const dr = Math.abs(r - row)
  const dq = Math.abs(q - column)
  const ds = Math.abs(Math.round(third) - third)
  if (dq > dr && dq > ds) q = -r - Math.round(third)
  else if (dr > ds) r = -q - Math.round(third)
  return { x: q + Math.floor(r / 2), y: r }
}

export function gmHexDistance(start: GmPoint, end: GmPoint) {
  const r = end.y - start.y
  const q = end.x - Math.floor(end.y / 2) - (start.x - Math.floor(start.y / 2))
  return Math.max(Math.abs(r), Math.abs(q), Math.abs(r + q))
}

export const gmGridSteps = (from: GmPoint, to: GmPoint, hex: boolean, at?:import("./gm-relief").ReliefIndex) =>
  hex ? gmHexDistance(from, to) : Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y), at ? Math.abs((at(from.x,from.y)?.level??0)-(at(to.x,to.y)?.level??0)):0)

type GmFootprint = GmPoint & GmFootprintLayout

export function gmFootprintCells({ x, y, width = 1, height = 1, footprint }: GmFootprint, hex = false): GmPoint[] {
  if (footprint && !hex) return footprint.cells.map((cell) => ({ x: x + cell.x, y: y + cell.y }))
  const cells: GmPoint[] = []
  for (let row = y; row < y + height; row++) {
    for (let column = x; column < x + width; column++) cells.push({ x: column, y: row })
  }
  return cells
}

export function gmFootprintHasCell(token: GmFootprint, { x, y }: GmPoint, hex = false) {
  const dx = x - token.x
  const dy = y - token.y
  return dx >= 0 && dy >= 0 && dx < (token.width ?? 1) && dy < (token.height ?? 1)
    && (hex || !token.footprint || token.footprint.cells.some((cell) => cell.x === dx && cell.y === dy))
}

export function gmFootprintsOverlap(a: GmFootprint, b: GmFootprint, hex = false) {
  if (a.x >= b.x + (b.width ?? 1) || b.x >= a.x + (a.width ?? 1) ||
      a.y >= b.y + (b.height ?? 1) || b.y >= a.y + (a.height ?? 1)) return false
  if (hex || (!a.footprint && !b.footprint)) return true
  if (!a.footprint || (b.footprint && b.footprint.count < a.footprint.count)) [a, b] = [b, a]
  return a.footprint!.cells.some((cell) => gmFootprintHasCell(b, { x: a.x + cell.x, y: a.y + cell.y }))
}

export function gmFootprintDistance(from: GmFootprint, to: GmFootprint, hex: boolean, at?:import("./gm-relief").ReliefIndex) {
  let minimum = Infinity
  const targets = gmFootprintCells(to, hex)
  for (const cell of gmFootprintCells(from, hex)) {
    for (const target of targets) minimum = Math.min(minimum, gmGridSteps(cell, target, hex,at))
  }
  return minimum
}
