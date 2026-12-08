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

export const gmGridSteps = (from: GmPoint, to: GmPoint, hex: boolean) =>
  hex ? gmHexDistance(from, to) : Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y))

type GmFootprint = GmPoint & { width?: number; height?: number }

export function gmFootprintCells({ x, y, width = 1, height = 1 }: GmFootprint): GmPoint[] {
  const cells: GmPoint[] = []
  for (let row = y; row < y + height; row++) {
    for (let column = x; column < x + width; column++) cells.push({ x: column, y: row })
  }
  return cells
}

export function gmFootprintDistance(from: GmFootprint, to: GmFootprint, hex: boolean) {
  let minimum = Infinity
  for (let y = 0; y < (from.height ?? 1); y++) for (let x = 0; x < (from.width ?? 1); x++)
    for (let dy = 0; dy < (to.height ?? 1); dy++) for (let dx = 0; dx < (to.width ?? 1); dx++)
      minimum = Math.min(minimum, gmGridSteps({ x: from.x + x, y: from.y + y }, { x: to.x + dx, y: to.y + dy }, hex))
  return minimum
}
