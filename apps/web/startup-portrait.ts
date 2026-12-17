import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { pixels, portraitHeight } from './src/art/pixels'
import type { Portrait } from '@vagabond/domain/sprite'

// Pre-render the catalog defaults so a blank sheet works without loading the editor or going online.
export async function startupPortrait() {
  const result = await build({
    stdin: {
      contents: "export { miniature, nativeSize } from './src/art/miniature'; export { ancestries } from '@vagabond/rulebook/people'",
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
    },
    bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.txt': 'text' },
  })
  const { miniature, nativeSize, ancestries }: typeof import('./src/art/miniature') & typeof import('@vagabond/rulebook/people') =
    await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
  return JSON.stringify(ancestries.flatMap(({ id }) => (['masculine', 'feminine'] as const).map(gender =>
    render({ ancestry: id, gender }))))

  function render(portrait: Portrait) {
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
    // Each pair encodes one horizontal run of palette indices, including transparent pixels.
    const runs: number[] = []
    for (let i = 0; i < indices.length;) {
      const color = indices[i]
      let count = 1
      while ((i + count) % width && indices[i + count] === color) count++
      runs.push(count, color)
      i += count
    }
    return { ...canvas, palette, runs: Buffer.from(runs).toString('base64') }
  }
}
