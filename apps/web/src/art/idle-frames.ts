import type { Brush, Layer } from './pixels'
import type { Idle } from './idle-profile'
import { wingPose } from './wing-poses'

export interface Anatomy {
  waist?: number
  snout?: number
  eyes: number[]
  wings?: Uint8Array
  gear?: Uint8Array
}

// Collect the visible material at composition time. An occluded eye or
// feather is removed when a later layer covers it, including either weapon.
export function watchAnatomy(b: Brush, width: number, height: number, east: boolean, harpy: boolean) {
  const anatomy: Anatomy = {
    eyes: [],
    wings: harpy ? new Uint8Array(width * height) : undefined,
    gear: new Uint8Array(width * height),
  }
  let layer: Layer | undefined,
    moving = false,
    index = -1
  const pixel = (x: number, y: number) => (y + b.rise) * width + (east ? width - 1 - x - b.inset : x + b.inset)
  const brush: Brush = {
    ...b,
    flightParts(active) {
      moving = active
      b.flightParts?.(active)
    },
    index(i) {
      index = i
      b.index?.(i)
    },
    pose(p) {
      anatomy.snout = pixel(p.face.noseX - 6, p.face.noseY)
      anatomy.waist = b.rise + Math.round(p.anatomy.shoulderY * 0.43 + p.foot * 0.57)
      b.pose?.(p)
    },
    eye(x, y) {
      anatomy.eyes.push(pixel(x, y))
      b.eye?.(x, y)
    },
    layer(l) {
      layer = l
      b.layer?.(l)
    },
    box(x, y, w, h, color) {
      const offset = pixel(x, y)
      if (anatomy.wings) anatomy.wings[offset] = moving ? index + 1 : 0
      anatomy.gear![offset] = Number(layer === 'equipment' || layer === 'sleeve')
      b.box(x, y, w, h, color)
    },
  }
  return { brush, anatomy }
}

function eyelids(pixels: Uint32Array, w: number, eyes: number[]) {
  // Only painted irises with a readable width. Keep eyebrows and face marks.
  const sorted = [...eyes].sort((a, b) => (a % w) - (b % w))
  const groups: number[][] = []
  for (const n of sorted) {
    const group = groups.at(-1)
    if (!group || (n % w) - (group.at(-1)! % w) > 2) groups.push([n])
    else group.push(n)
  }
  for (const group of groups) {
    const xs = group.map((n) => n % w),
      ys = group.map((n) => Math.floor(n / w))
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys)
    if (right - left < 2 || right - left > 11 || bottom - top < 2 || bottom - top > 11) continue
    for (let x = left; x <= right; x++) {
      const column = ys.filter((_, i) => xs[i] === x)
      if (!column.length) continue
      const end = Math.max(...column)
      let skin = pixels[(end + 1) * w + x]
      if (!skin || (skin & 255) < 34) skin = pixels[(end + 2) * w + x]
      if (!skin) continue
      for (const y of column) pixels[y * w + x] = y === end ? 0xff321c24 : skin
    }
  }
}

export function idleFrame(src: ImageData, profile: Idle, up: boolean, blink: boolean, meta: Anatomy) {
  const w = src.width,
    h = src.height
  const from = new Uint32Array(src.data.buffer)
  const result = new ImageData(w, h)
  const to = new Uint32Array(result.data.buffer)
  to.set(from)
  if (blink) eyelids(to, w, meta.eyes)
  if (!up) return result
  const unit = meta.waist ? 1 : Math.max(1, Math.round(h / 100))
  const height = meta.waist ?? Math.floor(h * (profile === 'serpent' ? 0.32 : profile === 'slime' ? 0.84 : 0.68))
  const rise = profile === 'heavy' ? Math.max(1, Math.round(h / 78)) : unit
  // Only a hand-painted upper section changes rows. The seam lies in the
  // belt. Leave the entire stance and the contact shadow untouched.
  if (profile === 'chest' || profile === 'flame' || profile === 'serpent' || profile === 'slime') {
    for (let x = 0; x < w; x++) {
      const reach = profile === 'chest' ? Math.sin((Math.PI * x) / w) : 1
      const distance = profile === 'flame' ? Math.round(unit * (1 + Math.sin((14 * x) / w))) : Math.round(rise * reach)
      for (let y = 0; y < height; y++) {
        const d = Math.round(
          distance * (profile === 'slime' ? 1 - y / height : Math.min(1, (height - y) / (height * 0.35)))
        )
        to[y * w + x] = from[(y + (profile === 'slime' ? -d : d)) * w + x]
      }
    }
  } else {
    for (let n = 0; n < height * w; n++) to[n] = to[n + rise * w]
    // Preserve the tip of a long weapon below the belt without raising boots.
    const gear = meta.gear
    if (gear)
      for (let n = height * w; n < to.length - w; n++) {
        if (gear[n + w]) to[n] = from[n + w]
        else if (gear[n]) to[n] = from[n + w] ? from[n + w] : 0
      }
  }
  return result
}

export function beatFrame(source: ImageData, id: string, art: string, east: boolean, up: boolean, pad: number) {
  return wingPose(source, id, art, east, up, pad)
}
