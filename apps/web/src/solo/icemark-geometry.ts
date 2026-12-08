import calibration from '../../../../docs/solo/icemark-calibration.json' with { type: 'json' }

export type IcemarkHex = { column: number; row: number }
export type MapPoint = { x: number; y: number }

export const icemarkPageSize = calibration.source.pageSizePt
export const icemarkHexKilometers = calibration.scale.approximateKilometersPerHex
const { columnPitchPt, rowPitchPt, firstCenterPt, columns, oddColumnRows, evenColumnRows } = calibration.grid

function containsHex({ column, row }: IcemarkHex) {
  return Number.isInteger(column) && Number.isInteger(row) && column >= 1 && column <= columns
    && row >= 1 && row <= (column % 2 ? oddColumnRows : evenColumnRows)
}

export function icemarkHexLabel({ column, row }: IcemarkHex) {
  return String(column).padStart(2, '0') + ':' + String(row).padStart(2, '0')
}

export function readIcemarkHex(value: string) {
  const match = /^\s*(\d{1,2})\s*[:.]\s*(\d{1,2})\s*$/.exec(value)
  if (!match) return
  const hex = { column: Number(match[1]), row: Number(match[2]) }
  return containsHex(hex) ? hex : undefined
}

function rowOffset(column: number) {
  return column % 2 ? 0 : calibration.grid.evenColumnRowOffset
}

export function icemarkCenter({ column, row }: IcemarkHex): MapPoint {
  return {
    x: firstCenterPt[0]! + (column - 1) * columnPitchPt,
    y: firstCenterPt[1]! + (row - 1 + rowOffset(column)) * rowPitchPt,
  }
}

export function icemarkHexAt({ x, y }: MapPoint) {
  if (x < 0 || x > icemarkPageSize.width || y < 0 || y > icemarkPageSize.height) return
  const columnHint = 1 + Math.round((x - firstCenterPt[0]!) / columnPitchPt)
  for (const column of [columnHint, columnHint - 1, columnHint + 1]) {
    const row = 1 + Math.round((y - firstCenterPt[1]!) / rowPitchPt - rowOffset(column))
    const hex = { column, row }
    if (!containsHex(hex)) continue
    const center = icemarkCenter(hex)
    const horizontal = Math.abs(x - center.x) / columnPitchPt
    const vertical = Math.abs(y - center.y) / rowPitchPt
    // The sloped edges of the printed hexagons meet the horizontal edges.
    if (vertical <= .5 && horizontal + vertical * 2 / 3 <= 2 / 3) return hex
  }
}

export function icemarkPolygon(hex: IcemarkHex) {
  const { x, y } = icemarkCenter(hex)
  const radius = 2 * columnPitchPt / 3
  const height = rowPitchPt / 2
  return [[x - radius, y], [x - radius / 2, y - height], [x + radius / 2, y - height],
    [x + radius, y], [x + radius / 2, y + height], [x - radius / 2, y + height]].map(point => point.join(',')).join(' ')
}

export function icemarkHighlight(hex: IcemarkHex) {
  const { x, y } = icemarkCenter(hex)
  return {
    left: (x - 2 * columnPitchPt / 3) / icemarkPageSize.width * 100 + '%',
    top: (y - rowPitchPt / 2) / icemarkPageSize.height * 100 + '%',
    width: 4 * columnPitchPt / 3 / icemarkPageSize.width * 100 + '%',
    height: rowPitchPt / icemarkPageSize.height * 100 + '%',
  }
}

export function icemarkNeighbors({ column, row }: IcemarkHex) {
  const diagonal = column % 2 ? 1 : -1
  return [[column, row - 1], [column, row + 1], [column - 1, row], [column - 1, row + diagonal],
    [column + 1, row], [column + 1, row + diagonal]]
    .map(([column, row]) => ({ column: column!, row: row! })).filter(containsHex)
}

// Icemark p. 231 orders the die clockwise from north. Diagonal row offsets alternate by column.
export function icemarkHexOnRay(start: IcemarkHex, face: number, steps: number) {
  let { column, row } = start
  for (let step = 0; step < steps; step++) {
    const north = column % 2 ? 0 : -1
    const delta = [[0, -1], [1, north], [1, north + 1], [0, 1], [-1, north + 1], [-1, north]][face - 1]
    if (!delta) return
    column += delta[0]!
    row += delta[1]!
    if (!containsHex({ column, row })) return
  }
  return { column, row }
}

export function icemarkDistance(from: IcemarkHex, to: IcemarkHex) {
  const dq = to.column - from.column
  const dr = to.row - from.row - Math.ceil((to.column - 1) / 2) + Math.ceil((from.column - 1) / 2)
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr))
}

export const icemarkControl = new Map(calibration.controls.map(place => [icemarkHexLabel(place), place]))
export const icemarkInReview = new Map(calibration.review.map(place => [icemarkHexLabel(place), place]))
