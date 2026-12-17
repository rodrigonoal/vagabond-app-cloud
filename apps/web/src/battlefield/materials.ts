import { creatureFinish, finishInk } from '../art/creature-materials'
import { paint } from './plates'

// The material inventory describes the *art*. These additional cold accents
// have no spill radius. A staff gem, trail or rune is not a handheld light.
const accents = new Set(['archmage', 'blink-dog', 'stone-colossus'])
export function emission(id: string) {
  const kind = creatureFinish(id)?.kind
  if (kind === 'fire' || kind === 'molten')
    return {
      halo: '#ff792452',
      test: (r: number, g: number, b: number) => r >= 215 && g > 55 && g < r && b < 118 && g > b * 1.18,
    }
  if (kind === 'electric')
    return { halo: '#ffe36342', test: (r: number, g: number, b: number) => r > 216 && g > 180 && b < 145 }
  if (kind === 'crystal')
    return {
      halo: 'transparent',
      test: (r: number, g: number, b: number) => b > 210 && g > 160 && r < 215 && g > r + 16,
    }
  if (kind === 'wisp' || accents.has(id))
    return {
      halo: '#64faff54',
      test: (r: number, g: number, b: number) => b > 155 && g > 128 && b > r + 55 && g > r + 40,
    }
}

// One offline pass over a freshly composed appearance. Never read a WebGL
// frame back. Keep the ink layer sharp and blur only the low-alpha light.
export function finishMaterial(ctx: CanvasRenderingContext2D, id: string) {
  const material = creatureFinish(id)
  const light = emission(id)
  if (!material && !light) return
  const { width: w, height: h } = ctx.canvas
  const frame = ctx.getImageData(0, 0, w, h)
  if (material) {
    finishInk(frame, id, material.kind)
    ctx.putImageData(frame, 0, 0)
  }
  if (!light) return
  const d = frame.data
  let count = 0
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    if (!light.test(d[i], d[i + 1], d[i + 2])) d[i + 3] = 0
    else count++
  }
  if (!count) return
  const ink = paint(w, h),
    layer = paint(w, h)
  ink.putImageData(frame, 0, 0)
  layer.shadowBlur = Math.min(5, h * 0.045)
  layer.shadowColor = light.halo
  layer.drawImage(ink.canvas, 0, 0)
  return new Map([['emission', layer.canvas]])
}
