import type { Portrait } from '@vagabond/domain/sprite'
import { miniature, nativeSize } from '../../apps/web/src/art/miniature'
import { pixels, portraitHeight, type Brush, type Layer } from '../../apps/web/src/art/pixels'

const hands = ['left', 'right'] as const
export const light = (p: string | undefined) => p === 'torch' || p === 'lantern'
const idx = (x: number, y: number) => (y + 24) * 128 + x + 16
function lamp(p: Portrait, tone?: 'warm' | 'cold' | 'off') {
  const handLight: Brush['handLight'] = {},
    litHands: Brush['litHands'] = {}
  if (tone)
    for (const hand of hands)
      if (light(p[hand])) {
        handLight[hand] = tone
        litHands[hand] = hand === 'left' ? 1 : 2
      }
  return { handLight, litHands }
}

// Observe the actual brush calls before mirroring. The sleeve pass precedes
// the prop and fingers. Distinguish the torso from the hair silhouette.
export function probe(p: Portrait, tone?: 'warm' | 'cold' | 'off') {
  let layer: Layer = 'body',
    hand = 'right',
    outside = 0,
    size = 0,
    gripCount = 0,
    weapon = 0
  const body = new Uint8Array(128 * 120),
    all = new Uint8Array(body.length)
  const sleeves: { hand: string; ink: number[] }[] = []
  const grips: number[][] = []
  const bounds = nativeSize(p),
    inset = (bounds - 96) / 2
  let region = 0
  miniature(
    {
      rise: 24,
      inset,
      ...lamp(p, tone),
      stamp() {
        throw Error('Unexpected non-raster brush')
      },
      finish() {
        throw Error('Unexpected early finish')
      },
      layer(name) {
        layer = name
        if (name === 'sleeve') sleeves.push({ hand, ink: [] })
      },
      onHand(right) {
        hand = right ? 'right' : 'left'
      },
      grips(points) {
        gripCount += points.length
        grips.push(...points)
      },
      weapon(_slot, x, y) {
        weapon++
        all[idx(x, y)] |= 4
      },
      box(x, y, w, h, color) {
        if (x < -inset || x >= 96 + inset || y < -24 || y >= 96) {
          if (layer === 'sleeve' || layer === 'equipment') outside++
          return
        }
        if (!color || w !== 1 || h !== 1) throw Error('Invalid painted pixel')
        const index = idx(x, y)
        size++
        all[index] |= 1
        if (layer === 'body') body[index] = 1
        if (layer === 'sleeve') {
          sleeves[sleeves.length - 1].ink.push(index)
          all[index] |= 2
        }
      },
    },
    p,
  )
  const seams = sleeves.map(({ hand, ink }) => {
    let overlap = 0,
      edge = 0
    for (const i of ink) {
      if (body[i]) overlap++
      else if (body[i - 1] || body[i + 1] || body[i - 128] || body[i + 128]) edge++
    }
    return { hand, pixels: ink.length, overlap, edge }
  })
  for (const [x, y] of grips) {
    const center = idx(x, y)
    for (const offset of [0, 1, -1, 128, -128, 127, -127, 129, -129]) region |= all[center + offset]
  }
  return { seams, size, outside, gripCount, weapon, region }
}
const inks = new Map<string, number>()
export function raster(p: Portrait) {
  const w = nativeSize(p),
    values = new Uint32Array(w * portraitHeight)
  const brush = pixels({
    canvas: { width: w, height: portraitHeight },
    fillStyle: '',
    clearRect() {
      values.fill(0)
    },
    fillRect(this: { fillStyle: string }, x: number, y: number) {
      let shade = inks.get(this.fillStyle)
      if (shade === undefined) {
        if (!/^#[a-f0-9]{6}$/i.test(this.fillStyle)) throw Error('Invalid pigment ' + this.fillStyle)
        shade = Number.parseInt(this.fillStyle.slice(1), 16)
        inks.set(this.fillStyle, shade)
      }
      values[y * w + x] = shade
    },
  } as unknown as CanvasRenderingContext2D)
  miniature(brush, p)
  brush.finish(false)
  const west = values.slice()
  brush.finish(true)
  for (let i = 0; i < west.length; i++)
    if (values[i] !== west[i + w - 1 - 2 * (i % w)]) throw Error('Reflection failed ' + JSON.stringify(p))
  return { west, east: values, w }
}
