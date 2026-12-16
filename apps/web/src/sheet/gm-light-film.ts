import { feetPerSquare } from '@vagabond/domain/distance'
import { gmAreaBounds } from '@vagabond/domain/gm-area-geometry'
import { gmTokenFacing } from '@vagabond/domain/gm-facing'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { lightWalls } from '@vagabond/domain/gm-lights'
import type { LightCarrier, LightField } from '@vagabond/domain/gm-lights'
import { reliefDirections, reliefVectors } from '@vagabond/domain/gm-relief'
import type { GmLighting } from '@vagabond/domain/gm-relief'
import type { Ground } from './GmRelief'

// Fixed resolution in map space. The CSS projection compresses circles into
// ellipses along the same axis as the floor. No image or sprite is sampled.
export const density = 12
export type DecorativeLight = { id: number; x: number; y: number; radius: number; color: string }
export type Film = {
  columns: number
  rows: number
  ground: Ground
  actors: readonly LightCarrier[]
  field: LightField
  lighting: GmLighting
  cold: ReadonlySet<number>
  decorations: DecorativeLight[]
  offsets?: ReadonlyMap<number, { x: number; y: number }>
}

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Traverse cell boundaries between two continuous positions. The far side
// of a door is visible only to rays which passed through the aperture.
function ray(w: number, blocks: Float32Array, level: number, sx: number, sy: number, x: number, y: number) {
  let u = Math.floor(sx),
    v = Math.floor(sy)
  const dx = x - sx,
    dy = y - sy
  const ix = dx < 0 ? -1 : 1,
    iy = dy < 0 ? -1 : 1
  const ax = dx === 0 ? Infinity : Math.abs(1 / dx),
    ay = dy === 0 ? Infinity : Math.abs(1 / dy)
  let tx = dx === 0 ? Infinity : (dx < 0 ? sx - u : u + 1 - sx) * ax
  let ty = dy === 0 ? Infinity : (dy < 0 ? sy - v : v + 1 - sy) * ay
  while (tx < 1 || ty < 1) {
    if (tx < ty) {
      u += ix
      tx += ax
    } else {
      v += iy
      ty += ay
    }
    if (blocks[v * w + u] > level) return 0
  }
  return 1
}

// A short span across the emitter gives narrow openings a soft penumbra.
// Return early in clear space. Opaque geometry is shared with the grid
// service, while visibility here is evaluated at sub-cell coordinates.
function transmission(
  w: number,
  blocks: Float32Array,
  level: number,
  sx: number,
  sy: number,
  x: number,
  y: number,
  d: number,
) {
  if (d < 0.5) return 1
  const rx = (sy - y) / d,
    ry = (x - sx) / d
  let sum = 0
  for (let k = -3; k <= 3; k++) {
    const shift = k * 0.115
    sum += ray(w, blocks, level, sx + rx * shift, sy + ry * shift, x, y) * (4 - Math.abs(k))
  }
  return sum / 16
}
function aperture(actor: LightCarrier, e: LightField['emitters'][number]) {
  const { source, origin, feet } = e
  if (!source.beam) return
  const facing = source.id === 'bullseye-lantern' ? gmTokenFacing(actor) : (source.direction ?? gmTokenFacing(actor))
  const [vx, vy] = reliefVectors[reliefDirections.indexOf(facing)]
  const bounds = gmAreaBounds({
    tool: source.beam,
    origin,
    end: { x: origin.x + vx, y: origin.y + vy },
    steps: 0,
    widthSteps: 0,
    heightSteps: 0,
    sizeFeet: feet,
  })!
  const cone = source.beam === 'cone'
  return (dx: number, dy: number, d: number) => {
    const forward = dx * vx + dy * vy,
      across = Math.abs(dx * vy - dy * vx)
    const breadth = bounds.height * 0.5 * (cone ? Math.max(0, forward - (bounds.forward ?? 0)) / bounds.width : 1)
    const edge = cone ? 0.34 + Math.max(0, forward) * 0.065 : 0.36
    const beam = smooth(-0.15, 0.6, forward) * smooth(breadth + edge + (cone ? 0.32 : 0), breadth - edge, across)
    return Math.max(beam, smooth(0.82, 0.18, d))
  }
}

// Project the continuous floor profile onto the original board. Both the
// source and receivers are measured in unprojected grid units.
function floorSamples({ columns, rows, ground }: Film) {
  const yAt = new Float32Array(columns * rows * density)
  for (let i = 0; i < columns; i++) {
    const supports = Array.from({ length: rows }, (_, j) => j + 0.5 - ground.shift({ x: i, y: j }))
    let row = 0
    for (let v = 0; v < rows * density; v++) {
      const y = (v + 0.5) / density
      while (row < rows - 1 && y >= supports[row + 1]) row++
      const span = row === rows - 1 || y < supports[0] ? 1 : supports[row + 1] - supports[row]
      yAt[v * columns + i] = row + 0.5 + (y - supports[row]) / span
    }
  }
  return yAt
}

export function paintLightFilm(film: Film, pixels: Uint8ClampedArray) {
  const { columns, rows, actors, lighting, field, ground, cold, decorations } = film
  const w = columns * density,
    h = rows * density,
    n = w * h
  const soft = lighting.level === 'soft',
    day = (lighting.ambient ?? 'lit') === 'lit'
  const dark = lighting.ambient === 'dark'
  const walls = lightWalls(columns, actors)
  const height = Float32Array.from(field.cells, (_, i) => ground.at(i % columns, Math.floor(i / columns))?.level ?? 0)
  const obstacles = height.slice()
  for (const i of walls) obstacles[i] = Infinity
  const yAt = floorSamples(film)
  const dim = new Float32Array(n)
  // A GM-marked dim area may have no connection to a lamp. Feather its
  // outline separately, leaving the middle of the marked area unchanged.
  for (const p of lighting.dim ?? []) {
    for (let v = Math.max(0, (p.y - 1) * density); v < Math.min(h, (p.y + 2) * density); v++) {
      for (let u = Math.max(0, p.x * density - density / 2); u < Math.min(w, (p.x + 1) * density + density / 2); u++) {
        const dx = (u + 0.5) / density - p.x - 0.5,
          dy = yAt[v * columns + Math.floor(u / density)] - p.y - 0.5
        // Adjacent samples sum to one throughout a continuous painted area.
        const a = smooth(1, 0, Math.abs(dx)) * smooth(1, 0, Math.abs(dy))
        dim[v * w + u] = Math.min(1, dim[v * w + u] + a)
      }
    }
  }
  const energy = new Float32Array(n),
    warmth = new Float32Array(n)
  const glow = new Float32Array(n),
    red = new Float32Array(n),
    green = new Float32Array(n),
    blue = new Float32Array(n)
  const lamps = field.emitters.map((e, i) => ({
    id: e.carrier,
    x: e.origin.x + 0.5,
    y: e.origin.y + 0.5,
    radius: e.feet / feetPerSquare,
    color: '',
    index: i,
  }))
  for (const lamp of [...lamps, ...decorations.map((d) => ({ ...d, index: -1 }))]) {
    const { x: sx, y: sy, radius: r, index, color } = lamp
    const hand = film.offsets?.get(index)
    const actor = actors.find((a) => a.id === lamp.id)!
    const from = Math.floor(sy) * columns + Math.floor(sx)
    const start = height[from]
    const decorative = index < 0
    const shape = decorative ? undefined : aperture(actor, field.emitters[index])
    const rgb = parseInt(color.slice(1), 16)
    const body = gmFootprintCells(actor).map((p) => p.y * columns + p.x)
    for (const i of body) obstacles[i] = -Infinity
    const limit = decorative ? r + 0.3 : r + 0.8
    const left = Math.max(0, Math.floor((sx - limit) * density)),
      right = Math.min(w, Math.ceil((sx + limit) * density))
    const top = Math.max(0, Math.floor((sy - limit - 0.5) * density)),
      bottom = Math.min(h, Math.ceil((sy + limit + 0.5) * density))
    let blocked = false
    for (let j = Math.floor(top / density); j < Math.ceil(bottom / density) && !blocked; j++)
      for (let i = Math.floor(left / density); i < Math.ceil(right / density); i++)
        if (obstacles[j * columns + i] > start) {
          blocked = true
          break
        }
    const stride = right - left
    const samples = new Float32Array(stride * (bottom - top))
    for (let v = top; v < bottom; v++) {
      for (let u = left; u < right; u++) {
        const col = Math.floor(u / density),
          y = yAt[v * columns + col],
          x = (u + 0.5) / density
        const dx = x - sx,
          dy = y - sy,
          d2 = dx * dx + dy * dy
        if (d2 >= limit * limit) continue
        // Project only the aperture and visual source. Trace visibility
        // from the carrier's ground support even at a ledge or map edge.
        const bx = hand ? x - hand.x : dx
        const by = hand ? (v + .5) / density - hand.y : dy
        const beam = shape?.(bx, by, Math.hypot(bx, by)) ?? 1
        if (!beam) continue
        const cell = Math.max(0, Math.min(rows - 1, Math.floor(y))) * columns + col
        const level = Math.max(start, height[cell])
        const exposed = blocked ? transmission(columns, obstacles, level, sx, sy, x, y, Math.sqrt(d2)) : 1
        samples[(v - top) * stride + u - left] = beam * exposed
      }
    }
    for (let v = top; v < bottom; v++) {
      for (let u = left; u < right; u++) {
        const i = v * w + u
        const j = (v - top) * stride + u - left
        // Antialias the aperture across a fraction of a square, independent
        // of the radial gradient. Solid walls have zero transmission.
        let open = samples[j]
        // Do not blur across an opaque sample. A fully closed aperture
        // must remain closed even on the first subpixel beyond its edge.
        if (open && blocked && v > top && v + 1 < bottom && u > left && u + 1 < right) {
          open =
            (4 * open +
              2 * (samples[j - 1] + samples[j + 1] + samples[j - stride] + samples[j + stride]) +
              samples[j - stride - 1] +
              samples[j - stride + 1] +
              samples[j + stride - 1] +
              samples[j + stride + 1]) /
            16
        }
        if (!open) continue
        const dx = (u + 0.5) / density - sx,
          dy = yAt[v * columns + Math.floor(u / density)] - sy
        const row = Math.max(0, Math.min(rows - 1, Math.floor(sy + dy)))
        const dz = decorative ? 0 : Math.abs(start - height[row * columns + Math.floor(u / density)])
        if (r === 1 && dz > 1) continue
        const d = Math.sqrt(dx * dx + dy * dy + (r === 1 ? 0 : dz * dz))
        if (decorative) {
          const a = open * (soft ? 0.68 : 1) * (0.65 * smooth(r, 0, d) + 0.29 * smooth(0.82, 0, d))
          const weight = a * (1 - glow[i])
          glow[i] += weight
          red[i] += (rgb >> 16) * weight
          green[i] += ((rgb >> 8) & 255) * weight
          blue[i] += (rgb & 255) * weight
        } else {
          // Close includes the four diagonals. Use a single circular boundary
          // through their centres. Near uses the unrounded tactical radius.
          const edge = r === 1 ? Math.SQRT2 : r
          const reach = smooth(edge + (r === 1 ? 0.39 : 0.66), edge - (r === 1 ? 0.49 : 0.9), d)
          // Preserve the tactical radius and wall coverage. Only the
          // visual falloff peaks at the projected flame or lantern glass.
          const distance2 = hand
            ? ((u + .5) / density - hand.x) ** 2 + ((v + .5) / density - hand.y) ** 2
            : d * d
          const intensity = (open * reach) / (1 + (0.32 * distance2) / (edge * edge))
          energy[i] += intensity * (1 - energy[i])
          warmth[i] += ((cold.has(index) ? -1 : 1) * open * reach) / (1 + (5 * distance2) / (r * r))
        }
      }
    }
    for (const i of body) obstacles[i] = walls.has(i) ? Infinity : height[i]
  }
  for (let i = 0; i < n; i++) {
    const base = day ? dim[i] * 52 : dark ? 150 - 98 * dim[i] : 52
    const amount = base * (1 - energy[i])
    const night = smooth(52, 150, amount)
    const tint = warmth[i]
    const a = Math.min(0.38, Math.abs(tint) * (soft ? 0.24 : 0.35)) * (day ? dim[i] : 1)
    // Composite the source color, darkness and scenery in that order.
    // Painted fixtures alone contribute nothing in unlit darkness.
    const shade = (amount / 255) * (1 - a)
    const visibility = dark ? Math.max(dim[i], energy[i]) : 1
    const under = (1 - a - shade) * visibility
    const alpha = a + shade + glow[i] * under
    if (alpha <= 0) continue
    pixels[4 * i] = ((32 - 23 * night) * shade + (tint < 0 ? 143 : 255) * a + red[i] * under) / alpha
    pixels[4 * i + 1] = ((36 - 23 * night) * shade + 205 * a + green[i] * under) / alpha
    pixels[4 * i + 2] = ((68 - 26 * night) * shade + (tint < 0 ? 255 : 87) * a + blue[i] * under) / alpha
    pixels[4 * i + 3] = 255 * alpha
  }
}
