import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { pixels, portraitHeight } from './src/art/pixels'
import type { Portrait } from '@vagabond/domain/sprite'

// Draw the unchanged blank sheet with the actual compositor during the build.
// Only this one canvas is needed before the player makes their first choice.
export async function startupPortrait() {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('./src/art/miniature.ts', import.meta.url))],
    bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.txt': 'text' },
  })
  const { miniature, nativeSize }: typeof import('./src/art/miniature') =
    await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
  const portrait: Portrait = { ancestry: '', gender: 'masculine', both: false }
  const width = nativeSize(portrait)
  const palette = ['']
  const indices = Buffer.alloc(width * portraitHeight)
  const canvas = { width, height: portraitHeight }
  const ctx = {
    canvas, fillStyle: '', clearRect() {},
    fillRect(x: number, y: number) {
      let i = palette.indexOf(ctx.fillStyle)
      if (i < 0) i = palette.push(ctx.fillStyle) - 1
      if (i > 255) throw Error('Starting portrait exceeds its palette')
      indices[y * width + x] = i
    },
  }
  const brush = pixels(ctx as unknown as CanvasRenderingContext2D)
  miniature(brush, portrait)
  brush.finish(false)
  return JSON.stringify({ ...canvas, portrait, palette, indices: indices.toString('base64') })
}
