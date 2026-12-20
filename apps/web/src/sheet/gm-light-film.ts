import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSurface } from '@vagabond/domain/gm-table'
import { emissionFor, facades, glazing, type Emission, type PaneLight } from './gm-emission'
import { material, reflective } from './gm-environment-materials'
import { smooth, falloff, visualLights, lightDistance } from './gm-light-model'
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
export type DecorativeLight = { id: number; x: number; y: number; radius: number; lift?: number; color: string }
type Pane = DecorativeLight & { nx: number; ny: number; warm?: boolean; shafts?: boolean }
type Bay = { id: number; x: number; y: number; fixture?: 'sconce' | 'lantern' }

// Resolve the same illuminated panes as the upright artwork. Window normals
// on indoor walls point into the room. Exterior facades face the street.
export function windowLights(
  columns: number,
  rows: number,
  fixtures: readonly (LightCarrier & { controlled?: boolean })[],
  bays: readonly Bay[] = [],
  emission?: ReadonlyMap<number, Emission>,
) {
  const panes: Pane[] = []
  function add(id: number, x: number, y: number, nx: number, ny: number, radius: number, mode?: PaneLight, lift = .6) {
    if (mode === 'closed') return
    const warm = mode === 'warm'
    panes.push({ id, x, y, lift, nx, ny, radius, warm, color: warm ? '#ffbf63' : '#b9dcff' })
  }
  for (const bay of bays) {
    const wall = fixtures.find((a) => a.id === bay.id)
    if (!wall || (wall.controlled ?? wall.lights !== undefined)) continue
    const light = emission?.get(bay.id)
    if (bay.fixture) {
      if (light?.lamp === 'warm') add(bay.id, bay.x, bay.y, 0, 1, 1.65, 'warm')
    } else add(bay.id, bay.x, bay.y, 0, 1, 2.55, light?.panes[0])
  }
  for (const a of fixtures) {
    if ((a.controlled ?? a.lights !== undefined) || a.door === 'closed' || a.door === 'locked') continue
    const window = a.scenery === 'carWindow' || a.scenery === 'lancet'
    const facade = a.scenery && facades[a.scenery]
    const w = a.width ?? 1,
      h = a.height ?? 1
    const distances = [a.y, rows - a.y - h, a.x, columns - a.x - w]
    const near = Math.min(...distances)
    if (!window && !facade && !(near === 0 && a.door === 'open')) continue
    const side = a.facing ? ['south', 'north', 'east', 'west'].indexOf(a.facing) : facade ? 0 : distances.indexOf(near)
    const nx = side === 2 ? 1 : side === 3 ? -1 : 0,
      ny = side === 0 ? 1 : side === 1 ? -1 : 0
    const span = nx ? h : w
    const light = emission?.get(a.id) ?? emissionFor(a, { profile: 'station', level: 'atmospheric' }, false)
    for (let i = 0; i < (facade ? facade.length : span); i++) {
      const panes = window && a.scenery ? glazing[a.scenery] : undefined
      const box = facade?.[i] ?? (panes && panes[i % panes.length])
      const anchor = box && facade ? (box[0] + box[2] + 1) / (2 * gmScenery[a.scenery!].native[0]) : (i + 0.5) / span
      const prop = a.scenery && gmScenery[a.scenery]
      const offset = prop && facade && !nx
        ? span/2+(anchor-prop.anchor[0])*prop.width*(a.mirrored?-1:1)
        : span * (a.mirrored ? 1 - anchor : anchor)
      const x = a.x + (nx ? (nx > 0 ? w - 0.22 : 0.22) : offset)
      const y = a.y + (ny ? (ny > 0 ? h - 0.22 : 0.22) : offset)
      const lift = prop && box
        ? Math.max(.12, (prop.anchor[1] - (box[1]+box[3]+1)/(2*prop.native[1])) * prop.height)
        : .6
      const mode = window || facade ? light.panes[i % light.panes.length] : undefined
      add(a.id, x, y, nx, ny, a.scenery === 'carWindow' ? 2.15 : 2.65, mode, lift)
    }
  }
  return panes
}
export type Film = {
  visibility?: LampVisibility
  surface?: GmSurface
  windows?: Pane[]
  columns: number
  rows: number
  ground: Ground
  actors: readonly LightCarrier[]
  field: LightField
  lighting: GmLighting
  cold: ReadonlySet<number>
  decorations: DecorativeLight[]
  lights?: ReturnType<typeof visualLights>
  offsets?: ReadonlyMap<number, { x: number; y: number }>
}

type RasterFilm = Omit<Film, 'ground' | 'field'> & {
  ground: Pick<Ground, 'pitch' | 'relief' | 'at' | 'shift'>
  field: Pick<LightField, 'emitters'>
}

export class LampVisibility {
  private samples = new Map<string, Float32Array>()
  private geometry = ''
  private bytes = 0

  reset(geometry = '') {
    if (geometry === this.geometry) return
    this.geometry = geometry
    this.bytes = 0
    this.samples.clear()
  }

  get(key: string) {
    const value = this.samples.get(key)
    if (value) {
      this.samples.delete(key)
      this.samples.set(key, value)
    }
    return value
  }

  put(key: string, samples: Float32Array) {
    const budget = 4 * 1024 * 1024
    if (samples.byteLength > budget) return
    while (this.bytes + samples.byteLength > budget || this.samples.size >= 64) {
      const oldest = this.samples.keys().next().value!
      this.bytes -= this.samples.get(oldest)!.byteLength
      this.samples.delete(oldest)
    }
    this.samples.set(key, samples)
    this.bytes += samples.byteLength
  }
}

// Only surfaces, occluders and emitters affect this raster. Moving an
// unlit pawn changes the contact and cast shadows in the SVG above it.
export function floorLightKey(film: Film) {
  const { field, ground, actors, lighting, lights, offsets, cold } = film
  const emitters = new Set(field.emitters.map(e => e.carrier))
  const bodies = actors.filter(a => a.kind === 'object' || emitters.has(a.id))
    .map(a => [a.id, a.kind, a.x, a.y, a.width, a.height, a.footprint, a.terrain, a.symbol,
      a.surface, a.scenery, a.door, a.mirrored, emitters.has(a.id) ? a.facing : null])
  return JSON.stringify([
    film.columns, film.rows, film.surface, ground.pitch, ground.relief,
    lighting.level, lighting.ambient, lighting.dim, bodies,
    field.emitters.map(({ source, carrier, origin, feet }) => [source, carrier, origin, feet]),
    lights, offsets && [...offsets], [...cold], film.windows, film.decorations,
  ])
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
  const h = (blocks.length / w) | 0
  let len = -1
  let open = 1
  while (tx < 1 || ty < 1) {
    if (tx < ty) {
      u += ix
      tx += ax
    } else {
      v += iy
      ty += ay
    }
    // Once a ray has left the board it cannot meet any more occluders.
    if (u < 0 || u >= w || v < 0 || v >= h) break
    const terrain = blocks[v * w + u]
    if (terrain === Infinity) return 0
    // A ridge can shade a lower surface, but the receiving slope cannot
    // block itself. Fade as the ray clears the crest.
    if (terrain > level && (tx < 1 || ty < 1)) {
      if (len < 0) len = Math.hypot(dx, dy)
      const beyond = (1 - Math.min(tx, ty)) * len
      open = Math.min(open, 1 - smooth(0, 0.65, beyond) * smooth(0, 1.3, terrain - level))
    }
    if (!open) return 0
  }
  return open
}

// A short span across the emitter gives narrow openings a soft penumbra.
// Return early in clear space. Opaque geometry is shared with the grid
// service, while visibility here is evaluated at sub-cell coordinates.
export function transmission(
  w: number,
  blocks: Float32Array,
  level: number,
  sx: number,
  sy: number,
  x: number,
  y: number,
  d: number,
) {
  if (d < 0.5) return ray(w, blocks, level, sx, sy, x, y)
  const rx = (sy - y) / d,
    ry = (x - sx) / d
  let sum = 0
  for (let k = -3; k <= 3; k++) {
    const shift = k * 0.115
    const u = sx + rx * shift,
      v = sy + ry * shift
    // Keep an offset sample out of an adjoining wall or doorway.
    const outside =
      u < 0 || u >= w || v < 0 || v * w >= blocks.length || blocks[Math.floor(v) * w + Math.floor(u)] === Infinity
    sum += ray(w, blocks, level, outside ? sx : u, outside ? sy : v, x, y) * (4 - Math.abs(k))
  }
  return sum / 16
}
export function aperture(actor: LightCarrier, e: LightField['emitters'][number]) {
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
function floorSamples({ columns, rows, ground }: RasterFilm) {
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

// Adjust only incident colour. Snow diffuses it evenly, while water
// retains a small broken reflection where the light is strongest.
function materialResponse(name: string) {
  if (material.get(name) === 'metal') return { gain: 0.94, neutral: 29, gloss: 0.09 }
  switch (name) {
    case 'snow':
    case 'frost':
      return { gain: 1.10, neutral: 48, gloss: 0 }
    case 'water':
    case 'sea':
    case 'eddy':
    case 'puddle':
    case 'tarn':
      return { gain: 0.95, neutral: 26, gloss: 0.18 }
    case 'ice':
    case 'slush':
    case 'floes':
      return { gain: 0.98, neutral: 30, gloss: 0.11 }
    case 'wood':
    case 'planks':
    case 'timber':
    case 'bridge':
      return { gain: 0.94, neutral: 24, gloss: 0 }
    case 'stone':
    case 'rock':
    case 'cobblestone':
      return { gain: 0.81, neutral: 32, gloss: 0 }
    case 'grass':
    case 'oak':
    case 'pine':
    case 'snow-pine':
    case 'mangrove':
    case 'canopy':
      return { gain: 0.69, neutral: 35, gloss: 0 }
    default:
      return { gain: 1, neutral: 0, gloss: 0 }
  }
}

// Movement-blocking props cast their own cutout shadows in the diorama.
// Keep grid occlusion for masonry, doors and tactical mode. Mechanical
// lighting continues to use every blocker in the original encounter.
export function visualWalls(columns: number, actors: readonly LightCarrier[], pitch: number) {
  return lightWalls(columns, pitch === 1 ? actors : actors.filter(actor => !actor.scenery || actor.door))
}

// The raster may extend past the board. Sample the same falloff and
// occlusion there, without adding any cells to the mechanical light field.
export function paintLightFilm(film: RasterFilm, pixels: Uint8ClampedArray, marginX = 0, marginY = 0, crop?: {x:number;y:number;width:number;height:number}) {
  const { columns, rows, actors, lighting, field, ground, cold, decorations } = film
  const padX = marginX * density - (crop?.x ?? 0),
    padY = marginY * density - (crop?.y ?? 0)
  const w = crop?.width ?? columns * density + 2 * padX,
    h = crop?.height ?? rows * density + 2 * padY,
    n = w * h
  const soft = lighting.level === 'soft',
    day = (lighting.ambient ?? 'lit') === 'lit'
  const dark = lighting.ambient === 'dark'
  const walls = visualWalls(columns, actors, ground.pitch)
  const height = new Float32Array(columns * rows)
  for (let index=0;index<height.length;index++) height[index]=ground.at(index%columns,Math.floor(index/columns))?.level ?? 0
  const materials: string[] = new Array(columns * rows).fill(film.surface ?? '')
  for (const a of actors) {
    const material = a.surface ?? (a.scenery && gmScenery[a.scenery].bed)
    if (material) for (const p of gmFootprintCells(a)) materials[p.y * columns + p.x] = material
  }
  for (let i = 0; i < materials.length; i++) {
    const m = ground.at(i % columns, Math.floor(i / columns))?.material
    if (m && m !== 'gap') materials[i] = m
  }
  for (const a of actors) {
    if (
      a.scenery &&
      ((gmScenery[a.scenery].layer === 'floor' && reflective(a.scenery)) ||
        ['oak', 'pine', 'snow-pine', 'mangrove', 'canopy'].includes(a.scenery))
    )
      for (const p of gmFootprintCells(a)) materials[p.y * columns + p.x] = a.scenery
  }
  const palette = new Map(Array.from(new Set(materials), name => [name, materialResponse(name)]))
  const response = materials.map((name,i) => {
    const base=palette.get(name)!
    if (!['stone','rock','cobblestone'].includes(name)) return base
    // Broken highlights on exposed masonry immediately touching water.
    const wet = [i-columns,i+columns,i%columns ? i-1 : -1,(i+1)%columns ? i+1 : -1]
      .some(k=>!walls.has(k) && height[k]===height[i] && ['water','sea','puddle','slush'].includes(materials[k]))
    return wet && !walls.has(i) ? {...base, gloss:.125} : base
  })
  const obstacles = height.slice()
  for (const i of walls) obstacles[i] = Infinity
  const yAt = floorSamples(film)
  const visibility = film.visibility
  if (visibility) {
    let geoKey = `${columns}:${rows}:${ground.pitch}:`
    if (ground.relief?.length) for (const cell of ground.relief) geoKey += `${cell.x},${cell.y},${cell.level},${cell.trim ?? ''};`
    geoKey += '|'
    for (let i = 0; i < height.length; i++) if (height[i]) geoKey += `${i}=${height[i]},`
    geoKey += '|'
    for (const wCell of walls) geoKey += `${wCell},`
    visibility.reset(geoKey)
  }
  const pixel = (u: number, v: number) => (v + padY) * w + u + padX
  // Interpolate projected columns and receiver heights only for the film.
  // Terrain art, the aperture mask and GM-painted regions keep their geometry.
  const raised = !!ground.relief?.length || height.some(Boolean)
  const worldY = (v: number, u: number) => {
    if (!raised) return (v + 0.5) / density
    const row = Math.min(rows * density - 1, Math.max(0, v))
    const x = Math.min(columns - 1, Math.max(0, (u + 0.5) / density - 0.5))
    const left = Math.floor(x),
      i = row * columns + left
    return yAt[i] + (x - left) * (yAt[row * columns + Math.ceil(x)] - yAt[i]) + (v - row) / density
  }
  const elevation = (x: number, y: number) => {
    if (!raised) return 0
    x = Math.min(columns - 1, Math.max(0, x - 0.5))
    y = Math.min(rows - 1, Math.max(0, y - 0.5))
    const u = Math.floor(x),
      v = Math.floor(y)
    const tx = smooth(0, 1, x - u),
      ty = smooth(0, 1, y - v)
    const top = v * columns,
      bottom = Math.ceil(y) * columns
    return (
      (1 - ty) * ((1 - tx) * height[top + u] + tx * height[top + Math.ceil(x)]) +
      ty * ((1 - tx) * height[bottom + u] + tx * height[bottom + Math.ceil(x)])
    )
  }
  const dim = new Float32Array(n)
  // A GM-marked dim area may have no connection to a lamp. Feather its
  // outline separately, leaving the middle of the marked area unchanged.
  for (const p of lighting.dim ?? []) {
    for (let v = Math.max(-padY, (p.y - 1) * density); v < Math.min(h - padY, (p.y + 2) * density); v++) {
      for (
        let u = Math.max(-padX, p.x * density - density / 2);
        u < Math.min(w - padX, (p.x + 1) * density + density / 2);
        u++
      ) {
        const dx = (u + 0.5) / density - p.x - 0.5,
          dy = worldY(v, u) - p.y - 0.5
        // Adjacent samples sum to one throughout a continuous painted area.
        const a = smooth(1, 0, Math.abs(dx)) * smooth(1, 0, Math.abs(dy))
        dim[pixel(u, v)] = Math.min(1, dim[pixel(u, v)] + a)
      }
    }
  }
  const energy = new Float32Array(n),
    warmth = new Float32Array(n),
    cool = new Float32Array(n)
  const glow = new Float32Array(n),
    red = new Float32Array(n),
    green = new Float32Array(n),
    blue = new Float32Array(n)
  const lamps = film.lights ?? visualLights(field, actors)
  const panes = (film.windows ?? []).filter((p) => p.warm || !dark)
  const sources: (DecorativeLight & { index: number; pane?: Pane })[] = [
    ...lamps,
    ...decorations.map((d) => ({ ...d, index: -1 })),
    ...panes.map((pane) => ({ ...pane, pane, index: -2 })),
  ]
  const actorsById = new Map<number, LightCarrier>()
  for (const a of actors) actorsById.set(a.id, a)
  for (const lamp of sources) {
    const { x: sx, y: sy, radius: r, index, color } = lamp
    const point = film.offsets?.get(index)
    const source = field.emitters[index]?.source
    const actor = actorsById.get(lamp.id)!
    const glass =
      source?.id === 'lamp' ||
      source?.id.endsWith('lantern') ||
      actor.scenery === 'pierLamp' ||
      actor.scenery === 'streetlamp'
    const scatter = glass ? 0.52 : source?.id.startsWith('candle') ? 0.36 : 0.7
    const from = Math.floor(sy) * columns + Math.floor(sx)
    const start = height[from] ?? 0
    const lift = lamp.lift ?? 0.6
    const decorative = index < 0
    const { pane } = lamp
    const shape = pane
      ? (dx: number, dy: number) => {
          const depth = pane.nx * dx + pane.ny * dy
          const lateral = Math.abs(pane.ny * dx - pane.nx * dy)
          return smooth(-0.04, 0.31, depth) * smooth(0.82 + depth * 0.14, 0, lateral)
        }
      : decorative
        ? undefined
        : aperture(actor, field.emitters[index])
    const rgb = parseInt(color.slice(1), 16)
    const body = gmFootprintCells(actor).map((p) => p.y * columns + p.x)
    const limit = decorative ? r : r === 1 ? 1.82 : r + 0.8
    const left = Math.max(-padX, Math.floor((sx - limit) * density)),
      right = Math.min(w - padX, Math.ceil((sx + limit) * density))
    const top = Math.max(-padY, Math.floor((sy - limit - 0.5) * density)),
      bottom = Math.min(h - padY, Math.ceil((sy + limit + 0.5) * density))
    if(right<=left||bottom<=top) continue
    for (const i of body) obstacles[i] = -Infinity
    let blocked = false
    for (
      let j = Math.max(0, Math.floor(top / density));
      j < Math.min(rows, Math.ceil(bottom / density)) && !blocked;
      j++
    )
      for (let i = Math.max(0, Math.floor(left / density)); i < Math.min(columns, Math.ceil(right / density)); i++)
        if (obstacles[j * columns + i] > start) {
          blocked = true
          break
        }
    const stride = right - left
    const key = visibility ? `${left},${right},${top},${bottom},${sx},${sy},${limit},${lift},${body.join(':')},${pane?.nx ?? ''},${pane?.ny ?? ''},${source?.beam ? `${source.id}:${source.direction ?? ''}:${field.emitters[index].origin.x}:${field.emitters[index].origin.y}:${field.emitters[index].feet}:${gmTokenFacing(actor)}` : ''},${shape && point ? `${point.x}:${point.y}` : ''}` : ''
    const cached = visibility?.get(key)
    const samples = cached ?? new Float32Array(stride * (bottom - top))
    if (!cached) for (let v = top; v < bottom; v++) {
      for (let u = left; u < right; u++) {
        const y = worldY(v, u),
          x = (u + 0.5) / density
        const dx = x - sx,
          dy = y - sy,
          d2 = dx * dx + dy * dy
        if (d2 >= limit * limit) continue
        // Project only the aperture and visual source. Trace visibility
        // from the carrier's ground support even at a ledge or map edge.
        const bx = point ? x - point.x : dx
        const by = point ? (v + 0.5) / density - point.y : dy
        const beam = shape?.(bx, by, Math.hypot(bx, by)) ?? 1
        if (!beam) continue
        const level = Math.max(start + lift, elevation(x, y))
        const exposed = blocked ? transmission(columns, obstacles, level, sx, sy, x, y, Math.sqrt(d2)) : 1
        samples[(v - top) * stride + u - left] = beam * exposed
      }
    }
    if (!cached) visibility?.put(key, samples)
    for (let v = top; v < bottom; v++) {
      for (let u = left; u < right; u++) {
        const i = pixel(u, v)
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
          dy = worldY(v, u) - sy
        const drop = start - elevation(sx + dx, sy + dy)
        // A high flame may project over another row. Blend back to the
        // floor distance at the outer edge so the falloff finishes smoothly.
        const floor = dx * dx + dy * dy
        const optical = point ? ((u + 0.5) / density - point.x) ** 2 + ((v + 0.5) / density - point.y) ** 2 : floor
        const radial = optical + (floor - optical) * smooth(0.25, 1, floor / (limit * limit))
        const d = lightDistance(radial, lift, drop)
        const local = smooth(Math.min(3.2, r + 0.4), 0, d)
        if (decorative) {
          const a =
            open *
            (soft ? 0.68 : 1) *
            (pane
              ? (pane.warm ? (day ? 0.14 : dark ? 0.36 : 0.27) : day ? 0.16 : 0.11) * smooth(r * (pane.warm ? 1 : 0.84), 0, d)
              : (day ? 0.14 : dark ? 0.35 : 0.25) * smooth(r, 0, d))
          let weight = a
          if (pane?.shafts) {
            const depth = pane.nx * dx + pane.ny * dy
            const across = (pane.ny * dx - pane.nx * dy) / (1 + 0.19 * depth)
            const light = smooth(0.48, 0.26, Math.abs(across)) * smooth(0.015, 0.09, Math.abs(across))
            weight *= 0.8 + 1.45 * light * smooth(0, 0.38, depth)
          }
          glow[i] += weight
          red[i] += (rgb >> 16) * weight
          green[i] += ((rgb >> 8) & 255) * weight
          blue[i] += (rgb & 255) * weight
        } else {
          const intensity = open * falloff(d, r)
          energy[i] += intensity * (1 - energy[i])
          const bounce = day ? dim[i] + (1 - dim[i]) * local * 0.65 : 1
          const strength = (intensity * bounce * (0.6 + 0.78 * local)) / (1 + (3 * d * d) / (r * r))
          // Keep the near reflection on the same occluded samples as the
          // broader wash. A glass chamber confines it more than an open flame.
          if (point && !color && optical < scatter * scatter) {
            const local = smooth(scatter, 0, Math.sqrt(optical))
            const weight = intensity * bounce * local * local * (soft ? 0.23 : 0.39)
            glow[i] += weight
            red[i] += (cold.has(index) ? 96 : 255) * weight
            green[i] += (cold.has(index) ? 205 : 145) * weight
            blue[i] += (cold.has(index) ? 255 : 34) * weight
          }
          if (color) {
            const weight = strength * (soft ? 0.24 : 0.35)
            glow[i] += weight
            red[i] += (rgb >> 16) * weight
            green[i] += ((rgb >> 8) & 255) * weight
            blue[i] += (rgb & 255) * weight
          } else if (cold.has(index)) cool[i] += strength
          else warmth[i] += strength
        }
      }
    }
    for (const i of body) obstacles[i] = walls.has(i) ? Infinity : height[i]
  }
  for (let i = 0; i < n; i++) {
    if (!dim[i] && !energy[i] && !glow[i] && !cool[i] && !warmth[i]) {
      if (!day) {
        pixels[4*i] = dark ? 9 : 32
        pixels[4*i+1] = dark ? 13 : 36
        pixels[4*i+2] = dark ? 42 : 68
        pixels[4*i+3] = dark ? 150 : 52
      }
      continue
    }
    const base = day ? dim[i] * 52 : dark ? 150 - 98 * dim[i] : 52
    const amount = base * (1 - energy[i])
    const night = smooth(52, 150, amount)
    // Combine overlapping colours by weight and bound their opacity. Even
    // many identical lights cannot bleach the floor. A static broken glint
    // is visible only where light actually reaches a reflective surface.
    const tint = warmth[i] + cool[i]
    const coldFraction = tint ? cool[i] / tint : 0
    const direct = ((soft ? 0.34 : 0.48) * tint) / (0.47 + tint)
    const core = smooth(0.15, 0.52, direct)
    const ambientGlow = glow[i]
    const fog = Math.min(soft ? 0.29 : 0.43, ambientGlow)
    const sum = direct + fog
    let gain = 1,
      neutral = 0
    if (sum > 0) {
      const u = (i % w) - padX,
        v = Math.floor(i / w) - padY
      // Interpolate the response, not the illustrated terrain. Abrupt
      // changes in the reflected intensity otherwise outline whole cells.
      const x = Math.min(columns-1,Math.max(0,(u+.5)/density-.5))
      const y = Math.min(rows-1,Math.max(0,worldY(v,u)-.5))
      const a = Math.floor(y)*columns, b = Math.ceil(y)*columns
      const l = Math.floor(x), r = Math.ceil(x)
      const local = response[a+l]
      let gloss = local.gloss
      if (local === response[a+r] && local === response[b+l] && local === response[b+r]) {
        gain = local.gain
        neutral = local.neutral
      } else {
        const tx = smooth(0,1,x-l), ty = smooth(0,1,y-Math.floor(y))
        const mix = (key: 'gain'|'gloss'|'neutral') =>
          (1-ty)*((1-tx)*local[key]+tx*response[a+r][key])+
          ty*((1-tx)*response[b+l][key]+tx*response[b+r][key])
        gain=mix('gain')
        neutral=mix('neutral')
        gloss=mix('gloss')
      }
      if (gloss) {
        // Short, staggered reflections, with no animated noise on static terrain.
        const band = Math.imul(v, 1597334677) >>> 0
        const grain = Math.imul(band ^ Math.floor((u + band % 5) / 5), 2246822519) >>> 0
        gain += gloss * smooth(0.055, 0.27, sum) * (grain % 11 < 3 ? 1.45 : 0.31)
      }
    }
    const a = Math.min(soft ? 0.36 : 0.48, sum * gain)
    const shade = (amount / 255) * (1 - a)
    const alpha = a + shade
    if (alpha <= 0) continue
    const beam = sum ? (direct * a) / sum : 0
    const glowWeight = ambientGlow ? (a - beam) / ambientGlow : 0
    pixels[4 * i] =
      ((32 - 23 * night) * shade + (255 - coldFraction * (112 - 32 * core)) * beam + red[i] * glowWeight) / alpha
    pixels[4 * i + 1] = ((36 - 23 * night) * shade + (205 + 26 * core) * beam + green[i] * glowWeight) / alpha
    pixels[4 * i + 2] =
      ((68 - 26 * night) * shade +
        (255 - (1 - coldFraction) * (155 - 45 * core - neutral)) * beam +
        blue[i] * glowWeight) /
      alpha
    pixels[4 * i + 3] = 255 * alpha
  }
}
