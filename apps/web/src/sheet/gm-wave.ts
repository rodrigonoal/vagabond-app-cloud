import type { SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import type { Ground } from './GmRelief'

type Anchor = { x: number; y: number; along: number; across: number; distance: number }
export type Cluster = Anchor & { primary: boolean; variant: number; start: number; size: number; mirror: boolean }
// Coordinates are in cells. A cluster borrows an anchor from the authoritative list.
// Contact, launch order and arrangement can change without producing new targets.
export function wavePlan({ origin, cells, shape }: SpatialEffect, ground: Pick<Ground, 'shift' | 'pitch'>) {
  const line = shape === 'line' || shape === 'wall'
  const directed = line || shape === 'cone'
  const aura = shape === 'aura'
  const dx = cells.reduce((n, p) => n + p.x - origin.x, 0)
  const dy = cells.reduce((n, p) => n + p.y - origin.y, 0)
  const axis = Math.atan2(dy, dx)
  const angle = Math.atan2(dy * ground.pitch, dx)
  const cos = Math.cos(axis),
    sin = Math.sin(axis)
  const ox = origin.x + 0.5,
    oy = (origin.y + 0.5 - ground.shift(origin)) * ground.pitch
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
  return { left, top, width, height, ox, oy, angle, plan, spans, aura, line, directed, points, extent }
}

const sides = [[0,-1],[1,0],[0,1],[-1,0]] as const
export function spellWave(field: SpatialEffect, ground: Pick<Ground, 'shift' | 'pitch'>) {
  const layout = wavePlan(field,ground)
  const occupied = new Set(field.cells.map(point => `${point.x},${point.y}`))
  const tiles = layout.points.map(point => {
    const {x,y} = field.cells[point.index]
    const progress = Math.max(0,layout.directed ? point.along : point.distance) / layout.extent
    const delay = layout.aura || field.shape === 'cube' || field.shape === 'glyph' ? 0 :
      Math.round(progress * (layout.directed ? 240 : 170))
    return { x:point.x, y:point.y, delay, sides:sides.filter(([dx,dy]) => !occupied.has(`${x+dx},${y+dy}`)) }
  })
  return { ...layout, tiles }
}
