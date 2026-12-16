import type { Plan, Recipe } from './gm-environment-builder'
import { gmScenery } from './gm-scenery'
import type { GmSceneryId as Art } from './gm-scenery'

export function location(
  name: Recipe['name'],
  ground: Recipe['ground'],
  habitat: Recipe['habitat'],
  required: Recipe['required'],
  compose: NonNullable<Recipe['compose']>,
  min: Recipe['min'] = [20, 15],
  aspect = 0.76,
): Recipe {
  return { name, version: 1, benchmark: 32, min, aspect, ground, habitat, required, compose }
}

// Working coordinates are always in the camera's frame. Move the bays, never rotate their contents.
export function site(p: Plan) {
  const { columns: w, rows: h, shape, detail, place, wall, door, protect, density } = p
  const range = (min: number, max: number) => min + Math.floor(shape() * (max - min + 1))
  const c = Math.floor(w / 2),
    m = Math.floor(h / 2)
  const span = Math.max(2, Math.min(3, p.passage))
  const axis = c + range(-1, 1)
  const worn = shape() < 0.42
  const full = () => detail() < density
  function horizontal(y: number, from: number, to: number, gap: number, width = span, gate = false) {
    wall(from, y, gap - from)
    door(gap, y, width, 1, gate)
    wall(gap + width, y, to - gap - width)
  }
  function vertical(x: number, from: number, to: number, gap: number, width = span) {
    wall(x, from, 1, gap - from)
    door(x, gap, 1, width)
    wall(x, gap + width, 1, to - gap - width)
  }
  function hall(
    entry = axis - 1,
    side: 'left' | 'right' | 'both' | 'none' = 'none',
    rear = false,
    gate = false,
    sideAt?: number,
  ) {
    if (rear) horizontal(0, 0, w, axis - 1)
    else wall(0, 0, w)
    horizontal(h - 1, 0, w, entry, gate ? 3 : span, gate)
    protect(entry, h - 4, gate ? 3 : span, 4)
    for (const x of [0, w - 1]) {
      if (side === 'both' || side === (x ? 'right' : 'left')) vertical(x, 1, h - 1, sideAt ?? range(m - 2, m))
      else wall(x, 1, 1, h - 2)
    }
  }
  // An end chair faces its own table. The other end remains free for service.
  function supper(x: number, y: number, turned = false) {
    if (!p.fits({ x, y, width: turned ? 1 : 4, height: turned ? 4 : 1 })) return
    if (!place('table', x + Number(!turned), y + Number(turned), 'solid', false, turned ? [1, 2] : [2, 1])) return
    // Pull a chair round to the long side when there is space. Keep the
    // service aisle clear and preserve both seats in a narrow alcove.
    const wrap = !turned && (x + 3 * y + axis) % 5 < 3
    const seat = x + 1 + ((axis + y) % 2)
    const side = wrap && !p.isRoute(seat, y + 1) && place('chair', seat, y + 1, 'free')
    if (!side || seat === x + 2) place('chair', x, y, 'free')
    if (!side || seat === x + 1) place('chair', x + Number(!turned) * 3, y + Number(turned) * 3, 'free')
  }
  function flank(x: number, y: number, a: Art, b: Art) {
    place(a, x, y)
    if (full()) place(b, x + gmScenery[a].footprint[0], y)
  }
  function yard(x: number, y: number, width: number, depth: number, entry: number) {
    door(entry, y + depth, 3, 1, true)
    for (const [start, end] of [
      [x, entry],
      [entry + 3, x + width],
    ]) {
      for (let i = start; i < end; i += 2) place(i + 1 < end ? 'ironFence' : 'bush', i, y + depth)
    }
    for (const i of [x, x + width - 1]) for (let j = y; j < y + depth; j++) place('palisade', i, j)
  }
  function columns(from: number, to: number, offset: number, interval = 3) {
    for (let y = from; y <= to; y += interval)
      for (const x of [axis - offset, axis + offset - 1]) place(worn && detail() < 0.25 ? 'broken' : 'pillar', x, y)
  }
  return { ...p, w, h, c, m, axis, range, span, worn, full, horizontal, vertical, hall, supper, flank, yard, columns }
}
