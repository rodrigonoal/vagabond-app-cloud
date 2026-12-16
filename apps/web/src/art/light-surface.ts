import type { GmPoint } from '@vagabond/domain/gm-grid'

export type HandSource = GmPoint & {
  grip: GmPoint
  lantern: boolean
  cold: boolean
  index: number
}
export type HandSurface = {
  sources: HandSource[]
  mask: Uint8Array
  soft: boolean
  daylight?: boolean
  shade: number
}

// The same optical treatment for a pane, fixture or piece of equipment.
// Apply only to the transparent cutout, never to the carrier or the shaft.
export function emissionFilter(soft: boolean, color: string, glass = false) {
  const size = (soft ? 0.058 : 0.104) * (glass ? 0.79 : 1)
  return 'drop-shadow(0 0 calc(var(--gm-cell) * ' + size + ') ' + color + ')'
}

export function paintMask(ctx: CanvasRenderingContext2D, original: ImageData, mask: Uint8Array, index: number) {
  const image = ctx.createImageData(original.width, original.height)
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== index + 1) continue
    const start = 4 * i
    image.data.set(original.data.subarray(start, start + 4), start)
  }
  ctx.putImageData(image, 0, 0)
}

// Shade only visible material on the assembled, mirrored portrait. Dark
// contours, transparent pixels and the independently lit cores stay intact.
export function lightSurface(image: ImageData, { sources, mask, soft, daylight, shade }: HandSurface) {
  const { width, data } = image
  const gain = (soft ? 0.68 : 1) * (daylight ? 0.65 : 1)
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3] || mask[i / 4]) continue
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2]
    const pigment = Math.min(1, (Math.max(r, g, b) - 48) / 55)
    if (pigment <= 0) continue
    const x = ((i / 4) % width) + 0.5,
      y = Math.floor(i / 4 / width) + 0.5
    let warm = 0,
      cool = 0
    for (const source of sources) {
      const { grip, lantern } = source
      const dx = x - source.x,
        dy = y - source.y
      const reach = lantern ? 42 : 48
      const local = Math.max(0, 1 - (dx * dx + dy * dy) / (reach * reach))
      // Give the gripping fingers a little bounce on the side facing
      // the flame above the shaft or the glass below the loop.
      const gx = x - grip.x,
        gy = y - grip.y
      const fingers = Math.max(0, 1 - (gx * gx + gy * gy) / 165)
      const incident = Math.max(local * local, fingers * (0.8 + Math.sign(source.y - grip.y) * gy * 0.024))
      const facing = (x - width / 2) * Math.sign(source.x - width / 2)
      const bounce = incident * Math.max(0, Math.min(1, 0.59 + facing * 0.046)) * pigment * gain
      if (source.cold) cool += bounce
      else warm += bounce
    }
    const shadow = shade * (1 - Math.min(1, warm + cool))
    const amber = Math.min(1, warm),
      ice = Math.min(1, cool)
    data[i] = r * (1 - shadow) + amber * 75 + ice * 14
    data[i + 1] = g * (1 - shadow * 0.92) + amber * 30 + ice * 46
    data[i + 2] = b * (1 - shadow * 0.58) - amber * 12 + ice * 79
  }
}
