import type { GmReliefCell, ReliefIndex } from '@vagabond/domain/gm-relief'
import type { GmSurface } from '@vagabond/domain/gm-table'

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
function ropeWalk(c: GmReliefCell, at: ReliefIndex) {
  const joins = (dx: number, dy: number) => at(c.x + dx, c.y + dy)?.material === 'bridge'
  return c.material === 'bridge' && !joins(-1, 0) && !joins(1, 0) && (joins(0, -1) || joins(0, 1))
}
export function cutFloor(cell: GmReliefCell, surface?: GmSurface, at?: ReliefIndex) {
  if (at && ropeWalk(cell, at)) return 'footbridge'
  if (cell.material === 'earth' && cell.level >= 0 && cell.trim !== 'dip' && surface !== 'dirt') return 'pasture'
  if (cell.material === 'ice' && (surface === 'snow' || surface === 'frost') && cell.level >= 0) return 'snow'
  return bed[cell.material]
}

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
    // Chipped banks retain the broader irregularities of the surrounding
    // material. Keep built edges square and the interior of a run seamless.
    if (board) return material === 'stone' ? (hash(u >> 3, v) % 9 === 0 ? 2 : 0) : n >> 1
    return c.level < 0 ? Math.min(4, n + (hash(u >> 2, v) % 3 === 0 ? 1 : 0)) : n
  }
  const corners = board ? (material === 'stone' ? 7 : 1) : material === 'sand' || c.level < 0 ? 18 : 10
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

// Keep the painted cap only at the crest. Sample lower courses from the
// body of the illustration so a tall bank never repeats turf or snow inside.
function faceSample(
  face: ImageData,
  material: GmReliefCell['material'],
  surface: GmSurface | undefined,
  x: number,
  y: number,
  height: number,
  row: number,
) {
  const wood = material === 'timber' || material === 'bridge'
  const stone = material === 'stone'
  const soil = material === 'earth' && surface === 'dirt'
  const ice = material === 'ice' && surface !== 'snow' && surface !== 'frost'
  const start = soil ? 15 : ice ? 12 : 2
  const end = face.height - 4
  // Match the horizontal grain to the vertical sampling density. Stone
  // courses have a fixed block size, even on adjacent unequal terraces.
  const scale = stone ? 1.47 : wood ? 1.65 : 1.27
  let u = Math.floor(x * scale) + (hash(row, 31) % 79)
  let v = start + Math.floor(y * (stone ? 1.5 : Math.max(1.1, Math.min(1.95, (end - start) / height))))
  if (v >= end) {
    const body = wood || stone ? 2 : 16
    if (!wood) u += 27 * (1 + Math.floor((v - end) / (end - body)))
    v = body + ((v - end) % (end - body))
  }
  return texel(face, 5 + (u % (face.width - 10)), v)
}

// Daylight arrives over the north-west shoulder. Cast and contact weights
// are independent, so overlapping foundations do not stack black borders.
const contact = 0.39
const cast = 0.34
const highlight = 0.08
function shadowInk(surface?: GmSurface) {
  switch (surface) {
    case 'grass':
      return [26, 54, 38]
    case 'wood':
    case 'planks':
      return [67, 34, 32]
    case 'snow':
    case 'frost':
    case 'ice':
      return [49, 61, 126]
    case 'sand':
    case 'dirt':
      return [85, 46, 49]
    default:
      return [37, 31, 62]
  }
}

function shade(dest: ImageData, offset: number, weight: number, ink: number[]) {
  if (weight <= 0) return
  const pixels = dest.data
  const alpha = pixels[offset + 3]
  if (alpha === 255) {
    // When the receiver is a painted recess preserve the existing darkness.
    for (let channel = 0; channel < 3; channel++) {
      const current = pixels[offset + channel]
      pixels[offset + channel] = current + weight * (Math.min(current * 0.36, ink[channel]) - current)
    }
  } else if (alpha < weight * 255) {
    pixels[offset] = ink[0]
    pixels[offset + 1] = ink[1]
    pixels[offset + 2] = ink[2]
    pixels[offset + 3] = 255 * weight
  }
}

// Project the exposed south and east profiles, in the same 32° direction
// as freestanding props. Compute directly at the backing plate resolution.
function castShadow(
  dest: ImageData,
  c: GmReliefCell,
  originX: number,
  originY: number,
  southDrop: number,
  eastDrop: number,
  westDrop: number,
  south: number,
  east: number,
  suspended: boolean,
  surface?: GmSurface,
) {
  const x = c.x * span - originX
  const y = c.y * rise - originY
  const ink = shadowInk(suspended ? 'stone' : surface)
  const slope = 0.625
  const weight = (distance: number, reach: number) => {
    const soft = cast * Math.max(0, Math.min(1, (reach - distance + 1) / 4))
    const local = contact * Math.max(0, 1 - distance / 4)
    return soft + (1 - soft) * local
  }
  if (eastDrop > 0) {
    const run = Math.ceil(eastDrop * 0.68)
    const start = y - east
    for (let i = 0; i < run; i++) {
      const col = x + span + i
      if (col >= dest.width) break
      const drop = Math.floor(slope * i)
      for (let j = 0; j < rise; j++) {
        const row = start + j + drop
        const local = suspended ? 0 : contact * Math.max(0, 1 - i / 4)
        const strength = cast * Math.min(1, (run - i) / 5)
        shade(dest, 4 * (row * dest.width + col), strength + (1 - strength) * local, ink)
      }
    }
  }
  if (southDrop > 0) {
    const run = Math.ceil(southDrop * 0.68)
    const drop = Math.ceil(run * slope)
    const start = y + rise - south
    // A suspended span casts its whole silhouette on the lower surface.
    // The local contact is restricted to the abutments.
    for (let j = suspended ? drop - rise : 0; j < drop; j++) {
      // Use the exact inverse of the rounded east projection so neighbouring
      // spans share one continuous shadow, including at a change of height.
      const drift = Math.min(run, Math.ceil((j + 1) / slope))
      const left = x + (suspended ? run : westDrop <= 0 ? 0 : drift)
      const right = x + span + (suspended ? run : eastDrop <= 0 ? 0 : drift)
      const strength = suspended ? cast * Math.min(1, (drop - j) / 4) : weight(j, drop)
      for (let col = left; col < right && col < dest.width; col++) {
        shade(dest, 4 * ((start + j) * dest.width + col), strength, ink)
      }
    }
  }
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
  surface?: GmSurface,
) {
  const { distance, front, left, right } = fracture(c, at)
  const masonry = c.material === 'stone'
  const timber = c.material === 'timber' || c.material === 'bridge'
  const bridge = c.material === 'bridge'
  const ropes = ropeWalk(c, at)
  const snow = c.material === 'ice' && (surface === 'snow' || surface === 'frost')
  const base = (c.y + 1) * rise
  const lift = Math.round(shift(c) * rise)
  const top = base - rise - lift
  const south = Math.round(shift({ x: c.x, y: c.y + 1 }) * rise)
  const suspended =
    bridge &&
    (ropes
      ? at(c.x, c.y - 1)?.material === 'bridge' && at(c.x, c.y + 1)?.material === 'bridge'
      : at(c.x - 1, c.y)?.material === 'bridge' && at(c.x + 1, c.y)?.material === 'bridge')
  const foot = base - (suspended ? Math.max(south, lift - 8) : bridge ? Math.max(0, south) : south)
  const west = Math.round(shift({ x: c.x - 1, y: c.y }) * rise) - lift
  const east = Math.round(shift({ x: c.x + 1, y: c.y }) * rise) - lift
  const north = Math.round(shift({ x: c.x, y: c.y - 1 }) * rise) - lift
  const exposed = foot > top + rise
  const grade = c.trim === 'rise' ? .55 : c.level
  const drop = (dx: number, dy: number) => {
    const other = at(c.x + dx, c.y + dy)
    return grade - (other?.trim === 'rise' ? .55 : other?.trim === 'dip' ? -.55 : other?.level ?? 0)
  }
  const leftDrop = drop(-1, 0), rightDrop = drop(1, 0), backDrop = drop(0, -1), frontDrop = drop(0, 1)
  const flat = lift === 0 && grade > 0
  castShadow(dest, c, originX, originY, flat ? frontDrop * 12 : lift - south,
    flat ? rightDrop * 12 : -east, flat ? leftDrop * 12 : -west, south, east + lift, suspended, surface)
  const block = c.x * span
  const dstData = dest.data
  const dstWidth = dest.width
  const faceData = face.data
  const floorData = floor.data
  const floorWidth = floor.width
  const floorHeight = floor.height
  const riseSpan = rise * 2
  const gradeLight = (snow ? .018 : .05) * grade
  const baseSideGain = (snow ? .87 : .9) - contact * (suspended ? .72 : .2)
  const checkNorth = north > 0
  const checkEast = east > 0
  const checkBack = backDrop < 0
  const checkNorthRim = north < 0
  const checkLeftDrop = leftDrop > 0
  const checkRightDrop = rightDrop > 0
  const checkBackDrop = backDrop > 0
  const checkFrontDrop = frontDrop > 0
  const flatFront = flat && checkFrontDrop
  const flatRight = flat && checkRightDrop
  for (let i = 0; i < span; i++) {
    const x = block + i
    let end = rise - 1 - Math.max(0, front[i])
    // A convex chipped corner ends before the nominal south edge. Register
    // each column of the fascia against the last real pixel of its top.
    if (exposed) while (end >= 0 && distance(i, end) < 0) end--
    const lip = exposed ? top + end - (snow ? 1 : 0) : top + rise
    const fascia = foot - lip
    const invFascia = 1 / Math.max(1, fascia)
    const corner = Math.min(i - left[rise - 1], span - 1 - i - right[rise - 1])
    const shade = west > 0 ? Math.max(0, 1 - i / Math.min(13, west)) : 0
    const shadeGain = 1 - contact * shade
    const seam = (west < 0 && i < 2) || (east < 0 && i >= span - 2)
    const seamOuter = seam && (i === 0 || i === span - 1)
    const xEdge = Math.min(checkLeftDrop ? i : span, checkRightDrop ? span - 1 - i : span)
    const eastGain = checkEast && i > span - 5 ? 0.7 + (span - i) * 0.07 : 1
    const leftGain = leftDrop < 0 && i < 12 ? .67 + .33 * i / 12 : 1
    const flatRightEdge = flatRight && span - i <= 2
    const floorU = ropes ? Math.floor((i * floorWidth) / span) : Math.floor(x * 0.67)
    const sideBlocked = end < rise / 2 || corner < -1
    const xCol = x - originX
    for (let v = top; v < foot; v++) {
      const side = v >= lip
      const j = v - top < rise - 1 ? v - top : rise - 1
      const d = distance(i, j)
      if (side ? sideBlocked : d < 0) continue
      const idx = ((v - originY) * dstWidth + xCol) * 4
      const h = (v - lip) * invFascia
      const srcData = side ? faceData : floorData
      const src = side
        ? faceSample(face, c.material, surface, x, v - lip, fascia, c.y)
        : ropes
          ? texel(floor, floorU, Math.floor(((c.y * rise + j) * floorHeight) / riseSpan))
          : texel(floor, floorU, Math.floor((c.y * rise + j) * 1.1))
      let gain = 1
      let light = 0
      if (side) {
        gain = baseSideGain - .42 * h
        if (v === foot - 1 || corner === 0) gain *= 0.46
        else if (v === lip) gain *= 1 + highlight
        else if (corner < 3 || seam) gain *= 0.7
      } else {
        const rim = d <= 1 || seam || (checkNorthRim && j < 2)
        if (rim) gain = d === 0 || seamOuter ? 0.55 : 1 + highlight
        else if (masonry && d <= 3) gain = d === 3 ? 0.68 : 1.12
        else if (timber && exposed && lip - v < 3) gain = lip - v === 1 ? 0.57 : 1.15
        else if (snow && exposed && lip - v < 4) gain = 1.14
        if (checkNorth && j < 6) gain *= 1 - contact * (1 - j / 6)
        gain *= eastGain
        const yEdge = Math.min(checkBackDrop ? j : rise, checkFrontDrop ? end - j : rise)
        const edge = Math.min(d, xEdge, yEdge)
        light = gradeLight + (edge < 3 ? .32 : edge < 8 ? .12 * (1 - (edge - 3) * 0.2) : 0)
        if (flatFront && end - j < 2) { gain *= .48; light = 0 }
        if (flatRightEdge) { gain *= .65; light = 0 }
        if (checkBack && j < 9) gain *= .6 + .4 * j / 9
        gain *= leftGain
      }
      const scale = gain * shadeGain * (1 - light)
      if (srcData[src + 3]) {
        dstData[idx] = srcData[src] * scale + 255 * light
        dstData[idx + 1] = srcData[src + 1] * scale + 237 * light
        dstData[idx + 2] = srcData[src + 2] * scale + 196 * light + (side ? 9 * h : 0)
      } else if (side && v < lip + 4) {
        dstData[idx] = floorData[0] * scale + 255 * light
        dstData[idx + 1] = floorData[1] * scale + 237 * light
        dstData[idx + 2] = floorData[2] * scale + 196 * light + 9 * h
      } else {
        dstData[idx] = 32 * scale + 255 * light
        dstData[idx + 1] = 32 * scale + 237 * light
        dstData[idx + 2] = 32 * scale + 196 * light + (side ? 9 * h : 0)
      }
      dstData[idx + 3] = 255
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
  surface?: GmSurface,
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
  const block = c.x * span
  const line = c.y * rise
  const dark = shallow ? .84 : c.walkable ? (c.level === -2 ? .41 : .61) : c.level === -2 ? .13 : .34
  const dst = dest.data
  for (let i = 0; i < span; i++) {
    const u = block + i
    const cut = shape.north ? shape.back[i] : 0
    // Reserve a visible band of recessed floor even in a one-row trench.
    const available = rise - Math.max(0, shape.front[i]) - cut
    const depth =
      height > 0
        ? Math.min(
            height + (shape.north && !wood ? breakAt(u, line + 7, wood) - 2 : 0),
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
      const side = !wall && across < (shallow ? 3 : c.level === -2 ? 10 : 6) && near > 3
      const texture = wall || edge || side ? face : floor
      const src =
        texture === face
          ? faceSample(
              face,
              c.material,
              surface,
              side ? v : u,
              edge ? 2 : wall ? k : across + 2,
              Math.max(1, depth),
              side ? c.x : c.y,
            )
          : texel(floor, Math.floor(u * 0.67), Math.floor((v - height) * 1.1 + floor.height))
      let gain = dark
      if (wall) gain = 1.03 - ((shallow ? 0.43 : 0.84) * k) / depth
      else if (side) gain = (i < 14 ? 0.78 : 0.99) - Math.max(0, across) * 0.064
      else {
        // Occlude the foot of the rear face and the inside of the near lip.
        if (transition && k - depth < 7) gain *= 0.54 + 0.06 * (k - depth)
        if (d < 9) gain *= 0.35 + 0.072 * d
        if (near < 10) gain *= 0.32 + 0.068 * near
      }
      if (wall || side) gain *= 1 - contact * Math.max(0, 1 - Math.min(k, across) / 5)
      else if (!edge) gain *= 1 - contact * Math.max(0, 1 - Math.min(near, across) / 10)
      if (across < 3 && wall) gain *= 0.7
      if (!wall && near === 2 && !wood) gain = 0.43
      if (edge) gain = d < 0 ? 0.73 : d === 0 ? 0.3 : near <= 2 ? 1.16 : 1.07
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
