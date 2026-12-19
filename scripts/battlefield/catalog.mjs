import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const root = 'test-results/maps/'
const folder = 'docs/pixi/catalog/'
await mkdir(folder, { recursive: true })
const read = async (side) => JSON.parse(await readFile(root + side + '/catalog.json', 'utf8'))
const legacy = await read('legacy'),
  native = await read('native')
const browser = await chromium.launch()
const page = await browser.newPage()
const report = []
const batch = 12
const from = Number(process.argv[2] ?? 0)
try {
  for (let i = from; i < native.length; i++) {
    const m = native[i],
      ref = legacy.find((r) => r.name === m.name)
    if (!ref || m.width !== ref.width || m.seed !== ref.seed || m.errors.length || ref.errors.length || !m.actors)
      throw Error('Mismatched or failed ' + m.name)
    const images = await Promise.all(
      ['legacy', 'native'].map(
        async (side) =>
          'data:image/jpeg;base64,' + (await readFile(root + side + '/' + m.name + '.jpg')).toString('base64'),
      ),
    )
    const result = await page.evaluate(
      async ({ images, i, name, batch }) => {
        const w = 384,
          h = 256
        if (!window.sheet || i % batch === 0) {
          window.sheet = document.createElement('canvas')
          sheet.width = 4 * w
          sheet.height = (batch / 2) * (h + 26)
        }
        const grid = sheet.getContext('2d')
        const row = Math.floor((i % batch) / 2) * (h + 26),
          col = (i % 2) * 2 * w
        const samples = []
        for (const [j, url] of images.entries()) {
          const img = new Image()
          img.src = url
          await img.decode()
          grid.fillStyle = '#242237'
          grid.fillRect(col + j * w, row, w, 26)
          grid.fillStyle = '#fff0c8'
          grid.font = '14px sans-serif'
          grid.fillText(name + '  ·  ' + (j ? 'Three.js' : 'Legacy'), col + j * w + 9, row + 18)
          grid.drawImage(img, col + j * w, row + 26, w, h)
          const c = document.createElement('canvas')
          c.width = img.width
          c.height = img.height
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, 0)
          samples.push(ctx.getImageData(0, 0, c.width, c.height).data)
        }
        let sum = 0,
          large = 0
        for (let j = 0; j < samples[0].length; j += 4) {
          const d =
            Math.abs(samples[0][j] - samples[1][j]) +
            Math.abs(samples[0][j + 1] - samples[1][j + 1]) +
            Math.abs(samples[0][j + 2] - samples[1][j + 2])
          sum += d
          if (d > 180) large++
        }
        return {
          mean: +((sum * 4) / samples[0].length / 3).toFixed(2),
          over60: +((large * 400) / samples[0].length).toFixed(2),
        }
      },
      { images, i, name: m.name, batch },
    )
    report.push({ ...m, ...result })
    if (i % batch === batch - 1 || i === native.length - 1) {
      const encoded = await page.evaluate(() => sheet.toDataURL('image/jpeg', 0.91).split(',')[1])
      await writeFile(folder + Math.floor(i / batch) + '.jpg', Buffer.from(encoded, 'base64'))
    }
  }
  if (!from) await writeFile(folder + 'scenes.json', JSON.stringify(report, null, 2) + '\n')
  console.log(
    report.length,
    'pairs',
    report
      .sort((a, b) => b.mean - a.mean)
      .slice(0, 12)
      .map((m) => [m.name, m.mean, m.over60]),
  )
} finally {
  await browser.close()
}
