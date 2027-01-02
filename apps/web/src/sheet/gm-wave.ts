import { gmFootprintCenter } from '@vagabond/domain/gm-path'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import type { Ground } from './GmRelief'

type Anchor = { x: number; y: number; along: number; across: number; distance: number }
export type Cluster = Anchor & { primary: boolean; variant: number; start: number; size: number; mirror: boolean }
// Coordinates are in cells. A cluster borrows an anchor from the authoritative list.
// Contact, launch order and arrangement can change without producing new targets.
export function wavePlan({ origin: anchor, cells, shape, cone }: SpatialEffect, ground: Pick<Ground, 'shift' | 'pitch'>, origin = anchor) {
  const line = shape === 'line' || shape === 'wall'
  const directed = line || shape === 'cone'
  const aura = shape === 'aura'
  const dx = cone ? cone.aim.x - origin.x : cells.reduce((n, p) => n + p.x - origin.x, 0)
  const dy = cone ? cone.aim.y - origin.y : cells.reduce((n, p) => n + p.y - origin.y, 0)
  const axis = Math.atan2(dy, dx)
  const angle = Math.atan2(dy * ground.pitch, dx)
  const cos = Math.cos(axis),
    sin = Math.sin(axis)
  const ox = origin.x + 0.5,
    oy = (origin.y + 0.5 - ground.shift(anchor)) * ground.pitch
  const points = cells.map((p, index) => {
    const u = p.x - origin.x,
      v = p.y - origin.y
    const along = u * cos + v * sin,
      across = v * cos - u * sin
    return { x: p.x + 0.5, y: (p.y + 0.5 - ground.shift(p)) * ground.pitch, along, across, distance: Math.hypot(u, v), index }
  })
  const extent = Math.max(1, ...points.map((p) => (directed ? p.along : p.distance)))
  const left = Math.min(...points.map((p) => p.x)) - 2,
    top = Math.min(...points.map((p) => p.y)) - 3
  const width = Math.max(...points.map((p) => p.x)) - left + 2,
    height = Math.max(...points.map((p) => p.y)) - top + 2
  const order = (p: Anchor) => (directed ? p.along : p.distance)
  const plan: Cluster[] = []
  function put(p: Anchor, primary: boolean, variant: number, size: number) {
    const progress = Math.max(0, order(p) / extent)
    const start = aura
      ? (variant * 73) % 310
      : Math.round(progress * (directed ? 240 : 170)) + (primary ? 0 : (variant * 37) % 56)
    plan.push({ ...p, primary, variant: variant % 3, size, start, mirror: directed ? dx < 0 : p.x < ox })
  }
  // Sweep connected rows in groups. A gap (cover) breaks the run. A
  // midpoint registered to each span carries the branching bolt or crest.
  const spans: { x: number; y: number; angle: number; length: number; start: number }[] = []
  if (line) {
    const lanes = new Map<number, Anchor[]>()
    for (const p of points) {
      const key = Math.round(p.across / 2)
      const lane = lanes.get(key) ?? []
      lane.push(p)
      lanes.set(key, lane)
    }
    for (const lane of lanes.values()) {
      lane.sort((a, b) => a.along - b.along || Math.abs(a.across) - Math.abs(b.across))
      for (let i = 0; i < lane.length;) {
        const first = lane[i]
        let j = i
        while (j + 1 < lane.length && lane[j + 1].along - lane[j].along < 1.6 && lane[j + 1].along - first.along < 2.8)
          j++
        const last = lane[j]
        const u = (last.along - first.along + 1.23) * cos
        const v = (last.along - first.along + 1.23) * sin * ground.pitch
        spans.push({
          x: (first.x + last.x) / 2,
          y: (first.y + last.y) / 2,
          angle,
          length: Math.hypot(u, v),
          start: Math.round((230 * first.along) / extent),
        })
        put(last, j === lane.length - 1, plan.length, 1.14)
        if (shape === 'wall' && last !== first) put(first, false, plan.length, 1.38)
        i = j + 1
      }
    }
  } else {
    // A broad central eruption with unequal satellite groups. Leave negative
    // space around an aura's source. Build a cone from its narrow end out.
    points.sort((a, b) => order(a) - order(b) || Math.abs(a.across) - Math.abs(b.across))
    if (!aura || cells.length === 1) put(points[0], true, 0, directed ? 1.04 : Math.min(2.42, 1.14 + extent * 0.61))
    const spacing = Math.max(1.37, Math.sqrt(cells.length / 64))
    for (const p of points) {
      if (aura && p.distance < Math.max(1, extent * 0.62)) continue
      if (
        plan.some(
          (c) => Math.hypot(c.x - p.x, (c.y - p.y) / ground.pitch) < spacing * (c.primary && !directed ? 1.23 : 1),
        )
      )
        continue
      const i = plan.length
      const size = aura
        ? 0.74 + ((i * 3) % 5) * 0.084
        : directed
          ? 1.06 + (0.62 * p.along) / extent
          : 1.04 + ((i * 7) % 5) * 0.14
      put(p, directed && p.along > extent * 0.76 && Math.abs(p.across) < 1, i, size)
    }
  }
  plan.sort((a, b) => a.y - b.y)
  return { left, top, width, height, ox, oy, angle, axis, plan, spans, aura, line, directed, points, extent }
}

const sides = [[0,-1],[1,0],[0,1],[-1,0]] as const
export function spellWave(field: SpatialEffect, ground: Pick<Ground, 'shift' | 'pitch'>, caster?: Parameters<typeof gmFootprintCenter>[0]) {
  // Keep the published cell and relief lookup integral. An even footprint
  // projects its aura from between the central cells, even against a wall.
  const center = field.shape === 'aura' && caster && caster.x === field.origin.x && caster.y === field.origin.y
    ? gmFootprintCenter(caster) : field.origin
  const layout = wavePlan(field, ground, center)
  const occupied = new Set(field.cells.map(point => `${point.x},${point.y}`))
  const cube = field.shape === 'cube'
  const centerX = cube ? (Math.min(...field.cells.map(p => p.x)) + Math.max(...field.cells.map(p => p.x))) / 2 : center.x
  const centerY = cube ? (Math.min(...field.cells.map(p => p.y)) + Math.max(...field.cells.map(p => p.y))) / 2 : center.y
  const radius = Math.max(1, ...layout.points.map(point => {
    if (layout.directed) return Math.abs(point.across)
    const cell = field.cells[point.index]
    return Math.hypot(cell.x - centerX, cell.y - centerY)
  }))
  const tiles = layout.points.map(point => {
    const {x,y} = field.cells[point.index]
    const progress = Math.max(0,layout.directed ? point.along : point.distance) / layout.extent
    const delay = layout.aura || field.shape === 'cube' || field.shape === 'glyph' ? 0 :
      Math.round(progress * (layout.directed ? 240 : 170))
    const distance = layout.directed ? Math.abs(point.across) : Math.hypot(x - centerX, y - centerY)
    const width = field.shape === 'cone' ? radius * (.45 + .55 * progress) : radius
    const intensity = .19 + .81 * Math.exp(-2.35 * (distance / (width + .22)) ** 2)
    return { x:point.x, y:point.y, delay, intensity, sides:sides.filter(([dx,dy]) => !occupied.has(`${x+dx},${y+dy}`)) }
  })
  return { ...layout, tiles, radius }
}

export function lightningEnd(field: SpatialEffect, layout: ReturnType<typeof spellWave>) {
  const occupied = new Set(field.cells.map(cell => `${cell.x},${cell.y}`))
  const candidates = [...layout.points].sort((left, right) =>
    (right.along - Math.abs(right.across)) - (left.along - Math.abs(left.across)))
  for (const point of candidates) {
    const cell = field.cells[point.index]
    const dx = cell.x - field.origin.x
    const dy = cell.y - field.origin.y
    const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 2
    let clear = true
    for (let step = 1; step < steps; step++) {
      const column = field.origin.x + Math.round(dx * step / steps)
      const row = field.origin.y + Math.round(dy * step / steps)
      if (column === field.origin.x && row === field.origin.y) continue
      if (!occupied.has(`${column},${row}`)) {
        clear = false
        break
      }
    }
    if (clear) return point
  }
}

// Sample the same union of directed triangles as gmActionField. Clip each
// sample to the resolved stencil, including terrain occlusion and map edges.
export function coneFan(field: SpatialEffect, caster: Parameters<typeof gmFootprintCells>[0] = field.origin) {
  const shape = field.cone
  if (!shape) return
  const cells = new Set(field.cells.map(p => p.x + ',' + p.y))
  const origins = gmFootprintCells(caster)
  const lanes = Math.max(3, Math.min(13, Math.ceil(shape.width * 3 / Math.sqrt(origins.length))))
  const rows = Math.max(4, Math.min(28, Math.ceil(shape.length * 4 / Math.sqrt(origins.length))))
  const points: { x:number; z:number; depth:number; size:number }[] = []
  const arrival = new Map<string, number>()
  for (const origin of origins) {
    const dx = shape.aim.x - origin.x, dy = shape.aim.y - origin.y
    const length = Math.hypot(dx, dy)
    if (!length) continue
    const ux = dx / length, uy = dy / length
    const forward = .5 / Math.max(Math.abs(ux), Math.abs(uy))
    for (let row = 1; row <= rows; row++) {
      const depth = row / rows
      const count = Math.ceil(lanes * depth)
      for (let lane = 0; lane < count; lane++) {
        const across = ((lane + .5) / count - .5) * shape.width * depth
        const along = forward + shape.length * depth
        const x = origin.x + .5 + ux * along - uy * across
        const z = origin.y + .5 + uy * along + ux * across
        const key = Math.floor(x) + ',' + Math.floor(z)
        if (!cells.has(key)) continue
        arrival.set(key, Math.min(arrival.get(key) ?? 1, depth))
        points.push({x,z,depth,size:Math.min(.52, .12 + .64 * Math.max(shape.width / lanes, shape.length / rows))})
      }
    }
  }
  return {points, arrival}
}

export function coneContact(depth: number) {
  return 525 * (1 - (1 - Math.min(1, Math.max(0, depth))) ** (1 / 1.45))
}
