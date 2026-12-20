import type { LightCarrier } from '@vagabond/domain/gm-lights'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { aperture, transmission, visualWalls, type DecorativeLight, type Film } from './gm-light-film'
import { falloff, smooth, visualLights } from './gm-light-model'
import { reflective } from './gm-environment-materials'

export type Receiver = LightCarrier & { movementMode?: string; remains?: string }
type Plate = { x: number; y: number; width: number; height: number; mirrored?: boolean; center?: number; span?: number }
const tops = new Set(['table', 'counter', 'toolBench', 'bench', 'altar', 'desk', 'ledger'])
const clamp = (n: number) => Math.min(1, Math.max(0, n))

// The floor and upright illustrations share the same ray geometry. Keep
// emitter-specific apertures and occluders out of the inner sampling loop.
export function surfaceField(film: Film) {
  const { columns, ground, actors, lighting, field } = film
  const walls = visualWalls(columns, actors, ground.pitch)
  const blocks = Float32Array.from(field.cells, (_, i) =>
    walls.has(i) ? Infinity : (ground.at(i % columns, Math.floor(i / columns))?.level ?? 0) * 0.4,
  )
  const sources: (DecorativeLight & { index: number; pane?: NonNullable<Film['windows']>[number] })[] = [
    ...(film.lights ?? visualLights(field, actors)),
    ...film.decorations.map((l) => ({ ...l, index: -1 })),
    ...(film.windows ?? [])
      .filter((l) => l.warm || lighting.ambient !== 'dark')
      .map((pane) => ({ ...pane, index: -2, pane })),
  ]
  const lamps = sources.map((lamp) => {
    const { index, id, radius } = lamp
    const host = actors.find((a) => a.id === id)
    const { pane } = lamp
    const beam = pane
      ? (dx: number, dy: number) => {
          const front = dx * pane.nx + dy * pane.ny
          return smooth(-0.04, 0.31, front) * smooth(0.82 + front * 0.14, 0, Math.abs(pane.ny * dx - pane.nx * dy))
        }
      : index >= 0 && host
      ? aperture(host, field.emitters[index])
      : undefined
    const rgb = parseInt((lamp.color || (film.cold.has(index) ? '#85ceff' : '#ffb457')).slice(1), 16)
    const x = film.offsets?.get(index)?.x ?? lamp.x
    const y = lamp.y
    const z = (ground.at(Math.floor(lamp.x), Math.floor(y))?.level ?? 0) * 0.4 + (lamp.lift ?? 0.6)
    const own = host ? gmFootprintCells(host).map((p) => p.y * columns + p.x) : []
    const map = own.some((i) => blocks[i] === Infinity) ? blocks.slice() : blocks
    if (map !== blocks) for (const i of own) map[i] = -Infinity
    return {
      x,
      y,
      z,
      id,
      radius,
      carried: index >= 0 && !!host && host.kind !== 'object' && host.kind !== 'light',
      beam,
      map,
      lift: lamp.lift ?? 0.6,
      weight: index < 0 ? 0.65 : 1,
      r: (rgb >> 16) / 255,
      g: ((rgb >> 8) & 255) / 255,
      b: (rgb & 255) / 255,
    }
  })
  return { lamps, lighting, columns, ground }
}

type Field = ReturnType<typeof surfaceField>

export function shadowLamps({ lamps, columns }: Field) {
  return lamps.map(({ x, y, z, lift, radius, id, map, beam, weight }) => ({
    x,
    y,
    id,
    radius,
    lift,
    level: (z - lift) / 0.4,
    transmission: (u: number, v: number, level: number) => {
      const d = Math.hypot(u - x, v - y)
      if (d > radius + 1) return 0
      return (
        weight *
        (beam?.(u - x, v - y, d) ?? 1) *
        transmission(columns, map, Math.max(z, level * 0.4), x, y, u, v, d)
      )
    },
  }))
}
export function receiverBounds(actor: Receiver, { ground }: Field): Plate {
  const prop = actor.scenery && gmScenery[actor.scenery]
  const w = actor.width ?? 1,
    h = actor.height ?? 1
  const size = 1.17 * Math.min(w, h)
  const width = prop ? prop.width : actor.kind === 'object' ? w : size
  const height = prop ? prop.height : actor.kind === 'object' ? 1.9 : size * 1.25
  const floor = actor.y + h * 0.91 - ground.shift(actor)
  return {
    x: actor.x + w / 2 - width * (prop ? prop.anchor[0] : 0.5),
    y: floor - (height * (prop ? prop.anchor[1] : 0.9667)) / ground.pitch,
    width,
    height,
    mirrored: actor.mirrored,
  }
}

// Coordinates span the displayed art, including any transparent margins.
// Only SourceAlpha receives this wash. No canvas reads or sprite copies.
export function surfaceSamples(field: Field, actor: Receiver, plate = receiverBounds(actor, field)) {
  const { lighting, ground, columns } = field
  const w = actor.width ?? 1,
    h = actor.height ?? 1
  const prop = actor.scenery && gmScenery[actor.scenery]
  const flat = prop && prop.layer === 'floor'
  const top = actor.scenery && tops.has(actor.scenery)
  const sheen = actor.scenery && reflective(actor.scenery) ? 1.12 : 1
  const base = (actor.y + h * 0.91 - plate.y) * ground.pitch
  const foot = actor.y + h - 0.5
  const cy = flat ? actor.y + h * 0.5 : foot
  const night = lighting.ambient === 'dark' ? 1 : lighting.ambient === 'dim' ? 0.38 : 0
  const dim = lighting.dim?.filter((p) => Math.abs(p.x - actor.x) < w + 2 && Math.abs(p.y - actor.y) < h + 2)
  const object = actor.kind === 'object'
  const occupied = object ? gmFootprintCells(actor).map((p) => p.y * columns + p.x) : []
  const sources = field.lamps.filter(
    (l) =>
      l.id !== actor.id &&
      Math.abs(l.x - plate.x - plate.width / 2) < l.radius + 1 + plate.width / 2 &&
      Math.abs(l.y - cy) < l.radius + 1 + h / 2,
  )
  const lamps = sources.map((l) => {
    if (!occupied.some((i) => l.map[i] === Infinity)) return l
    // A wall receives light on its own facade but remains opaque to any
    // receiver behind it.
    const map = l.map.slice()
    for (const i of occupied) map[i] = -Infinity
    return { ...l, map }
  })
  const center = plate.x + (plate.center ?? .5) * plate.width
  const span = Math.max(.05, (plate.span ?? 1) * plate.width)
  const sample = (u: number, v: number, backlight = false) => {
    const x = plate.x + (plate.mirrored ? 1 - u : u) * plate.width
    const y = flat ? actor.y + v * h : cy - (1 - v) * Math.max(0, h - 1) * 0.65
    const z = flat ? ground.shift(actor) * ground.pitch : base - v * plate.height
    let blend = 0
    if (dim)
      for (const p of dim) blend += smooth(1, 0, Math.abs(x - p.x - 0.5)) * smooth(1, 0, Math.abs(y - p.y - 0.5))
    const shade = night + (0.38 - night) * clamp(blend)
    let energy = 0,
      red = 0,
      green = 0,
      blue = 0
    for (const l of lamps) {
      const dx = x - l.x,
        dy = y - l.y,
        dz = z - l.z
      const d = Math.hypot(dx, dy, dz)
      if (backlight && (!l.carried || dy <= 0 || d >= 2.1)) continue
      const reach = falloff(d, l.radius)
      if (!reach) continue
      const beam = l.beam?.(dx, dy, Math.hypot(dx, dy)) ?? 1
      if (!beam) continue
      const open = transmission(columns, l.map, Math.max(z, l.z), l.x, l.y, x, y, Math.hypot(dx, dy))
      if (!open) continue
      const edge = Math.max(-1, Math.min(1, 2 * (x - center) / span))
      const side = (l.x - center) / Math.max(0.55, Math.hypot(l.x - center, dy))
      const face = flat
        ? 1
        : clamp(0.65 + 0.54 * edge * side - (0.12 * dy) / Math.max(0.5, d) + (top && v < 0.35 ? 0.19 : 0))
      const power = reach * open * beam * (backlight ? smooth(2.1, .45, d) : face) * l.weight
      energy += power
      red += l.r * power
      green += l.g * power
      blue += l.b * power
    }
    if (backlight) {
      const glow = (lighting.level === 'soft' ? 112 : 170) / Math.max(1, energy)
      return [red * glow, green * glow, blue * glow]
    }
    const lift = energy / (0.48 + energy)
    const shadow = shade * (object ? 0.46 : 0.31) * (1 - lift * 1.35)
    const tint = ((lighting.level === 'soft' ? 0.63 : 1) * (0.35 + shade * 0.65) * sheen * 91) / (0.55 + energy)
    // Multiplication preserves ink and the source alpha. Even painted snow
    // receives the night tint instead of clipping to pure white.
    return [
      255 * (1 - shadow) + (red - 0.39 * energy) * tint,
      255 * (1 - shadow * 0.94) + (green - 0.44 * energy) * tint,
      255 * (1 - shadow * 0.76) + (blue - 0.5 * energy) * tint,
    ]
  }
  return { sample, uniform: !lamps.length && !dim?.length }
}
