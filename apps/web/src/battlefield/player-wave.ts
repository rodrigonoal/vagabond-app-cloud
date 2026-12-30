import type { SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'

export const coneTravel = 288
const clamp = (x: number) => Math.max(0, Math.min(1, x))

// Use the very same advancing plane for the leading edge and for contact.
// The published cell mask clips the effect. Only the impact message decides
// which figures receive feedback (including partially covered footprints).
export function playerCone({ cone, origin, cells }: SpatialEffect) {
  if (!cone) return
  const dx = cone.aim.x - origin.x, dy = cone.aim.y - origin.y
  const distance = Math.hypot(dx, dy)
  if (!distance) return
  const ux = dx / distance, uz = dy / distance
  const forward = .5 / Math.max(Math.abs(ux), Math.abs(uz))
  const x = origin.x + .5 + ux * forward, z = origin.y + .5 + uz * forward
  const { length, width } = cone
  const rows = new Map<number, Set<number>>()
  for (const cell of cells) {
    let row = rows.get(cell.y)
    if (!row) rows.set(cell.y, row = new Set())
    row.add(cell.x)
  }
  const contains = (x: number, z: number) => !!rows.get(Math.floor(z))?.has(Math.floor(x))
  function contact(token: Parameters<typeof gmFootprintCells>[0]) {
    let first = 1
    for (const cell of gmFootprintCells(token)) {
      if (!contains(cell.x, cell.y)) continue
      const depth = ((cell.x + .5 - x) * ux + (cell.y + .5 - z) * uz) / length
      first = Math.min(first, clamp(depth))
    }
    return first * coneTravel
  }
  return { x, z, ux, uz, length, width, contains, contact }
}
