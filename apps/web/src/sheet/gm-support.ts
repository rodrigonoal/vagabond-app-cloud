import { monsterAnatomy } from '../art/monster-render'
import { creatureFinish } from '../art/creature-materials'

// Keep a small occupancy map for occlusion and the exact bottom contour for
// the contact pass. Neither one changes the cells that own pointer events.
const samples = 32
export function silhouette(pixels: Pick<ImageData, 'data' | 'width' | 'height'>) {
  const { data, width, height } = pixels
  const filled = new Uint8Array(samples * samples)
  const edge = new Uint16Array(width)
  let left = width, right = 0, top = height, bottom = 0, area = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(x + y * width) * 4 + 3] < 96) continue
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = edge[x] = y + 1
      area++
      filled[Math.floor(x * samples / width) + samples * Math.floor(y * samples / height)] = 1
    }
  }
  if (!area) return
  const near = bottom - Math.max(2, (bottom - top) * .07)
  const spans: { x: number; width: number }[] = []
  for (let x = left; x < right; x++) {
    if (edge[x] < near) continue
    const start = x
    while (edge[x + 1] >= near && x + 1 < right) x++
    const size = x + 1 - start
    if (size >= (right - left) * .04) spans.push({ x: (start + size * .5) / width, width: size / width })
  }
  return {
    left: left / width, right: right / width, top: top / height, bottom: bottom / height,
    area: area / (width * height), spans,
    has: (u: number, v: number) => u >= 0 && u < 1 && v >= 0 && v < 1 &&
      !!filled[Math.floor(u * samples) + samples * Math.floor(v * samples)],
  }
}

export type Outline = NonNullable<ReturnType<typeof silhouette>>
export type Layer = {
  shape: Outline
  rect: Pick<DOMRect, 'width' | 'height' | 'left' | 'top'>
  depth: number
}

// Sample the rear character's actual painted upper body. Empty corners,
// wing arches, transparent gutters and passing weapons don't count.
export function obscures(front: Layer, rear: Layer, fraction = .24) {
  const f = front.rect, b = rear.rect, p = rear.shape
  if (front.depth <= rear.depth || f.left + f.width <= b.left || f.left >= b.left + b.width ||
      f.top + f.height <= b.top || f.top >= b.top + b.height) return false
  const w = p.right - p.left, h = p.bottom - p.top
  let seen = 0, hidden = 0
  for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) {
    const u = p.left + w * (.12 + i * .084)
    const v = p.top + h * (.13 + j * .082)
    if (!p.has(u, v)) continue
    seen++
    const dx = (b.left + u * b.width - f.left) / f.width
    const dy = (b.top + v * b.height - f.top) / f.height
    if (front.shape.has(dx, dy)) hidden++
  }
  return seen > 0 && hidden >= seen * fraction
}

export function anatomy(id = '', flying = false, fallen = false) {
  const material = creatureFinish(id)?.kind
  if (material === 'spectral' || material === 'wisp') return 'spirit'
  if (fallen) return 'fallen'
  const pose = monsterAnatomy(id)
  if (flying || pose === 'winged') return 'flying'
  if (pose === 'aquatic' || /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/.test(id)) return 'aquatic'
  if (material === 'gel' || material === 'water') return 'gel'
  if (pose === 'serpentine' || /^(snake-|slug-giant|leech-giant|centipede-giant)/.test(id)) return 'coil'
  if (pose === 'mounted' || pose === 'terrestrial' || pose === 'dragon' ||
      /^(bear|wolf|boar|dog|cat-|rat|lion|tiger|deer|badger|hellhound|fox|hound|goat|weasel|bison)/.test(id)) return 'beast'
  return pose === 'massive' || /^(ogre|troll|giant|skeleton-giant)$/.test(id) ? 'heavy' : 'feet'
}
