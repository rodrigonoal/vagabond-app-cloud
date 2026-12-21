// Compare the preserved renderer and the development gallery on the same
// catalog looks. Spread each set of seeds over the complete performance.
import { chromium } from 'playwright'
import { randomAppearance } from '@vagabond/domain/appearance'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const { examples } = JSON.parse(readFileSync('apps/web/src/art/modular/benchmarks.json'))
const { bindings } = JSON.parse(readFileSync('apps/web/src/art/modular/spellbooks.json'))
const browser = await chromium.launch()
try {
  const original = await browser.newPage()
  const current = await browser.newPage()
  await original.goto((process.env.ART_SERVER ?? 'http://127.0.0.1:6391') + '/spritomania.html')
  await current.goto((process.env.MODULAR_SERVER ?? 'http://127.0.0.1:6392') + '/modular-sprites.html')
  for (const { base } of examples) {
    const binding = bindings.find(b => b.base === base.name)
    const { ancestry, gender, outfit, rightProp } = base
    const looks = Array.from({ length: 256 }, (_, i) => ({
      ancestry, gender, appearance: { ...randomAppearance({ ancestry, gender }, 14731 + i), outfit },
      left: 'focus', right: rightProp ?? undefined, both: false,
    }))
    const raster = (page, frozen) => page.evaluate(async ({ frozen, name, looks }) => {
      const ctx = Object.assign(document.createElement('canvas'), { width: 192, height: 120 })
        .getContext('2d', { willReadFrequently: true })
      let frames, paint
      if (frozen) {
        const { default: entries } = await import('/src/art/atlas/equipped.json')
        const { stampDrawing, loadDrawing } = await import('/src/art/equipped.ts')
        const { pixels, headroom } = await import('/src/art/pixels.ts')
        frames = (await loadDrawing(entries.find(e => e.name === name))).frames
        paint = (look, frame, east) => {
          const brush = pixels(ctx, undefined, { top: headroom, packed: true })
          stampDrawing(brush, look, frame)
          brush.finish(east)
        }
      } else {
        const { examples, harpy } = await import('/src/art/modular/benchmarks.ts')
        const { paintPose } = await import('/src/art/modular/draw.ts')
        const { bookWardrobe } = await import('/src/art/modular/library.ts')
        frames = bookWardrobe()(examples.find(e => e.binding.name === name).base).frames
        paint = (look, frame, east) => paintPose(ctx, look, frame, east, harpy)
      }
      const hashes = []
      for (const [i, look] of looks.entries()) for (const east of [false, true]) {
        paint(look, frames[i % frames.length], east)
        const rgba = ctx.getImageData(0, 0, 192, 120).data
        hashes.push(crypto.subtle.digest('SHA-256', rgba).then(hash => new Uint8Array(hash).toHex()))
      }
      return Promise.all(hashes)
    }, { frozen, name: binding.name, looks })
    const [expected, results] = await Promise.all([raster(original, true), raster(current, false)])
    for (const [i, hash] of expected.entries()) {
      assert.equal(results[i], hash, binding.name + ' seed ' + (14731 + (i >> 1)) + (i % 2 ? ' east' : ' west'))
    }
    console.log(binding.name, results.length, 'matching renders')
  }
} finally {
  await browser.close()
}
