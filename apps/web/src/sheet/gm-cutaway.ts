import type { GmReliefCell, ReliefIndex } from '@vagabond/domain/gm-relief'

// One raster per static relief plan. Keep the plate scale independent of zoom.
// Undercutting a rim must never change which square owns a pointer event.
export const span = 48
export const rise = 28
const lining = {
  rock: 'cutRock',
  earth: 'cutEarth',
  sand: 'cutSand',
  stone: 'cutStone',
  timber: 'cutTimber',
  bridge: 'cutTimber',
  gap: 'cutRock',
  ice: 'cutIce',
}
const bed = {
  rock: 'bedrock',
  earth: 'clay',
  sand: 'sand',
  stone: 'oldSetts',
  timber: 'heartwood',
  bridge: 'planks',
  gap: 'bedrock',
  ice: 'ice',
}
export const cutFace = (cell: GmReliefCell) => lining[cell.material]
export const cutFloor = (cell: GmReliefCell) => bed[cell.material]

function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return (n ^ (n >>> 16)) >>> 0
}

// Roughness is evaluated in world space. Endpoints of neighbouring tiles
// share the same break. Straight boards split along their grain.
function breakAt(x: number, y: number, timber: boolean) {
  const block = timber ? 8 : 9
  const i = Math.floor(x / block)
  const t = timber ? 0 : (x % block) / block
  const range = timber ? 4 : 6
  return Math.round((hash(i, y) % range) * (1 - t) + (hash(i + 1, y) % range) * t)
}
export function fracture(c: GmReliefCell, at: ReliefIndex) {
  const { x, y, material } = c
  const connected = (dx: number, dy: number) => {
    const neighbor = at(x + dx, y + dy)
    if (c.level < 0 || c.trim === 'dip') return (neighbor?.level ?? 0) < 0 || neighbor?.trim === 'dip'
    return !!neighbor && (neighbor.level > 0 || neighbor.trim === 'rise')
  }
  const board = material === 'timber' || material === 'bridge' || (material === 'stone' && c.level >= 0)
  const rim = (u: number, v: number) => {
    const n = breakAt(u, v, board)
    return c.level < 0 ? Math.round(n * 0.55) : material === 'stone' ? (hash(u >> 3, v) % 9 === 0 ? 2 : 0) : n
  }
  const corners = board ? (material === 'stone' ? 8 : 2) : material === 'sand' ? 14 : 10
  // Only convex corners lose material. Preserve a whole run across an
  // internal edge, even if its floor has a different material or depth.
  const west = !connected(-1, 0),
    east = !connected(1, 0)
  const north = !connected(0, -1),
    south = !connected(0, 1)
  const left = Array.from({ length: rise }, (_, j) => (west ? rim(y * rise + j, x) : -span))
  const right = Array.from({ length: rise }, (_, j) => (east ? rim(y * rise + j, x + 1) : -span))
  const back = Array.from({ length: span }, (_, i) => (north ? rim(x * span + i, y) : -rise))
  const front = Array.from({ length: span }, (_, i) => (south ? rim(x * span + i, y + 1) : -rise))
  function distance(i: number, j: number) {
    const dx = Math.min(i - left[j], span - 1 - i - right[j])
    const dy = Math.min(j - back[i], rise - 1 - j - front[i])
    return Math.min(dx, dy, Math.floor((dx + dy * 1.6 - corners) * 0.46))
  }
  return { distance, back, front, left, right, north, south }
}

function texel(p: ImageData, x: number, y: number) {
  return 4 * ((y % p.height) * p.width + (x % p.width))
}
export function paintRise(
  dest: ImageData,
  c: GmReliefCell,
  at: ReliefIndex,
  originX: number,
  originY: number,
  face: ImageData,
  floor: ImageData,
  shift: (p: { x: number; y: number }) => number,
) {
  const { distance, front, left, right, back } = fracture(c, at)
  const masonry = c.material === 'stone'
  const timber = c.material === 'timber'
  const courses = Math.max(1, c.level - Math.max(0, at(c.x, c.y + 1)?.level ?? 0))
  const base = (c.y + 1) * rise
  const top = base - rise - Math.round(shift(c) * rise)
  const foot = base - Math.round(shift({ x: c.x, y: c.y + 1 }) * rise)
  const rock = c.material === 'rock'
  const block = c.x * span
  for (let i = 0; i < span; i++) {
    const x = block + i
    const lip = top + rise - (foot > top + rise ? Math.max(0, front[i]) + (masonry ? 1 : 2) : 0)
    const exposed = foot > top + rise
    for (let v = top; v < foot + (exposed ? 6 : 0); v++) {
      const idx = ((v - originY) * dest.width + x - originX) * 4
      if (v >= foot) {
        if (!dest.data[idx + 3]) dest.data.set([22, 16, 42, Math.round(96 * (1 - (v - foot) / 6) ** 2)], idx)
        continue
      }
      const side = v >= lip
      const j = Math.min(rise - 1, v - top)
      const d = distance(i, j)
      if (d < 0 && (!side || ((i < 3 || i >= span - 3) && d < -3))) continue
      const texture = side ? face : floor
      const h = (v - lip) / Math.max(1, foot - lip)
      const band = Math.floor(h * courses)
      const phase = h * courses - band
      const src = side
        ? texel(face, 7 + ((x + band * 23) % (face.width - 14)), Math.round(4 + (face.height - 7) * phase))
        : texel(floor, Math.floor(x / 2), Math.floor((c.y * rise + j) * 0.86))
      const inset = Math.min(i - left[j], span - i - 1 - right[j])
      const bevel = masonry && (inset < 6 || j - back[i] < 4 || rise - 1 - j - front[i] < 4)
      let gain = side ? 1.05 - 0.38 * h : d === 0 ? 0.53 : d === 1 ? 1.25 : 1
      if (side) {
        if (v === foot - 1 || inset <= 0) gain *= 0.46
        else if (v === lip) gain *= 1.24
        else if (phase < 0.075) gain *= 0.53
        else if (inset < 3) gain *= 0.69
        if (timber && (x + 6) % 39 < 4) gain *= 0.6
      } else if (bevel) {
        const joint = inset < 6 ? (c.y * rise + j) % 13 === 0 : (x + 4) % 23 === 0
        gain = joint || d >= 3 ? 0.64 : d < 1 ? 0.52 : d === 1 ? 1.38 : 1.04
      }
      for (let z = 0; z < 3; z++) {
        const colour = texture.data[src + 3] ? texture.data[src + z] : [46, 41, 68][z]
        const tone = rock ? [113, 116, 151] : c.material === 'ice' ? [210, 233, 251] : [182, 164, 154]
        const cap = masonry ? [159, 159, 176] : tone
        dest.data[idx + z] =
          (side ? colour : bevel ? colour * 0.24 + cap[z] * 0.76 : colour * 0.78 + cap[z] * 0.22) * gain
      }
      dest.data[idx + 3] = 255
    }
  }
}
export function paintCut(
  dest: ImageData,
  c: GmReliefCell,
  at: ReliefIndex,
  originX: number,
  originY: number,
  face: ImageData,
  floor: ImageData,
  shift: (p: { x: number; y: number }) => number,
) {
  const shape = fracture(c, at)
  const wood = c.material === 'timber' || c.material === 'bridge'
  const below = at(c.x, c.y - 1)
  const shallow = c.trim === 'dip'
  const transition = Math.max(
    0,
    (below?.trim === 'dip' ? -0.32 : Math.min(0, below?.level ?? 0)) - (shallow ? -0.32 : c.level),
  )
  const height = Math.round(rise * Math.max(0, (below ? Math.min(0, shift(below)) : 0) - shift(c)))
  const cliff = face.width - 14
  const block = c.x * span
  const line = c.y * rise
  const dark = shallow ? 0.91 : c.walkable ? (c.level === -2 ? 0.48 : 0.72) : c.level === -2 ? 0.13 : 0.34
  const dst = dest.data
  for (let i = 0; i < span; i++) {
    const u = block + i
    const px = 7 + (u % cliff)
    const cut = shape.north ? shape.back[i] : 0
    // Reserve a visible band of recessed floor even in a one-row trench.
    const available = rise - Math.max(0, shape.front[i]) - cut
    const depth =
      height > 0
        ? Math.min(
            height + (shape.north ? breakAt(u, line + 7, wood) - 2 : 0),
            Math.floor(available * (shape.south ? (c.walkable ? 0.59 : 0.68) : 0.83)),
          )
        : 0
    for (let j = 0; j < rise; j++) {
      const d = shape.distance(i, j)
      const v = line + j
      const idx = ((v - originY) * dest.width + u - originX) * 4
      const k = j - cut
      const edge = d <= 1
      const chip = hash(u >> 1, v >> 1)
      if (d < 0 && (d < -5 || chip % 10 > 1)) continue
      const near = rise - j - 1 - shape.front[i]
      const across = Math.min(i - shape.left[j], span - i - 1 - shape.right[j])
      const wall = k < depth && transition > 0 && k >= 0
      const side = !wall && across < (shallow ? 3 : c.level === -2 ? 10 : 8) && near > 3
      const texture = wall || edge || side ? face : floor
      const ty = edge
        ? 5
        : wall
          ? Math.max(4, Math.min(face.height - 3, Math.round((k / depth) * face.height)))
          : side
            ? 7 + d * 4
            : v * 2
      const src = texel(texture, side ? 7 + (v % cliff) : texture === face ? px : u, ty)
      let gain = dark
      if (wall) gain = (c.material === 'earth' ? 1.42 : 1.22) - ((shallow ? 0.47 : 0.71) * k) / depth
      else if (side) gain = (i < 14 ? 0.88 : 1.07) - d * 0.054
      else {
        // Occlude the foot of the rear face and the inside of the near lip.
        if (transition && k - depth < 7) gain *= 0.54 + 0.06 * (k - depth)
        if (d < 7) gain *= 0.48 + 0.074 * d
      }
      if (across < 3 && wall) gain *= 0.7
      if (!wall && near === 2 && !wood) gain = 0.43
      if (edge) gain = d < 0 ? 0.73 : d === 0 ? 0.26 : near <= 2 ? 1.16 : 1.07
      // Resolve transparent nicks in the edge over a deep violet recess.
      const opaque = texture.data[src + 3] !== 0
      for (let z = 0; z < 3; z++) {
        const color = opaque ? texture.data[src + z] : 22
        dst[idx + z] = color * gain + (1 - gain) * (z === 2 ? 34 : 16)
      }
      dst[idx + 3] = 255
    }
  }
}
