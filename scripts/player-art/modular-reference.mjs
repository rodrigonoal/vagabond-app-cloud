// Capture the original renderer only. Never regenerate expected pixels from
// the candidate compositor. The PNG is review evidence, not a game asset.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'

const dir = 'apps/web/src/art/modular/'
const { examples } = JSON.parse(readFileSync(dir + 'benchmarks.json'))
const { bindings } = JSON.parse(readFileSync(dir + 'spellbooks.json'))
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto((process.env.ART_SERVER ?? 'http://127.0.0.1:6391') + '/spritomania.html')
  const data = await page.evaluate(async names => {
    const { default: entries } = await import('/src/art/atlas/equipped.json')
    const { stampDrawing, loadDrawing } = await import('/src/art/equipped.ts')
    const { pixels, headroom, portraitHeight } = await import('/src/art/pixels.ts')
    const shots = []
    for (const name of names) {
      const entry = entries.find(d => d.name === name)
      const { frames, ancestry, gender, outfit, rightProp, leftProp, both } = await loadDrawing(entry)
      const portrait = { ancestry, gender, appearance: { outfit }, left: leftProp, right: rightProp ?? undefined, both }
      for (const frame of frames) {
        const canvas = Object.assign(document.createElement('canvas'), { width: 192, height: portraitHeight })
        const brush = pixels(canvas.getContext('2d'), undefined, { top: headroom, packed: true })
        stampDrawing(brush, portrait, frame)
        const box = brush.finish()
        if (box.left <= 0 || box.right >= 192 || box.top <= 0 || box.bottom >= portraitHeight)
          throw Error('Clipped reference ' + name)
        shots.push(canvas)
      }
    }
    const sheet = Object.assign(document.createElement('canvas'), {
      width: 192 * 8, height: portraitHeight * Math.ceil(shots.length / 8),
    })
    shots.forEach((canvas, i) => sheet.getContext('2d').drawImage(canvas, i % 8 * 192, Math.floor(i / 8) * portraitHeight))
    return sheet.toDataURL().split(',')[1]
  }, examples.map(e => (e.archived ?? bindings.find(b => b.base === e.base.name)).name))
  const file = dir + 'reference.png'
  const image = PNG.sync.read(Buffer.from(data, 'base64'))
  if (process.argv.includes('--write')) writeFileSync(file, PNG.sync.write(image, { filterType: 0, deflateStrategy: 0, deflateLevel: 9 }))
  else assert(PNG.sync.read(readFileSync(file)).data.equals(image.data), 'Reference pixels changed')
  console.log('Original render', image.width, image.height)
} finally {
  await browser.close()
}
