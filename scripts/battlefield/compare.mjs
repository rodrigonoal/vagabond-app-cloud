import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
const browser = await chromium.launch()
const page = await browser.newPage()
const base = 'docs/pixi/'
const lights = process.argv.includes('--lights')
try {
  const differences = {}
  for (const view of lights ? ['lights'] : ['gm', 'player']) {
    const pairs = []
    for (const key of lights
      ? ['light-lit', 'light-dim', 'light-dark', 'door-open', 'door-closed']
      : [7, 19, 32, 49, 81, 106].map((seed) => seed + '-' + view)) {
      const pair = await Promise.all(
        ['legacy', 'native'].map(
          async (name) =>
            'data:image/png;base64,' + (await readFile(base + name + '/' + key + '.png')).toString('base64'),
        ),
      )
      differences[key] = await page.evaluate(async (pair) => {
        const canvas = document.createElement('canvas')
        canvas.width = 1440
        canvas.height = 960
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        const [a, b] = await Promise.all(
          pair.map(async (src) => {
            const image = new Image()
            image.src = src
            await image.decode()
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(0, 0, 1440, 960).data
          }),
        )
        let total = 0,
          big = 0
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
          total += d
          if (d >= 3 * 48) big++
        }
        return {
          meanChannelDelta: +(total / (1440 * 960 * 3)).toFixed(2),
          percentOver48: +((big / (1440 * 960)) * 100).toFixed(2),
        }
      }, pair)
      pairs.push(...pair)
    }
    await page.setViewportSize({ width: 1152, height: 192 * pairs.length })
    await page.setContent(
      '<style>body{margin:0}img{width:576px;vertical-align:top}</style>' +
        pairs.map((src) => '<img src="' + src + '">').join(''),
    )
    await page.screenshot({ path: base + view + '.jpg', quality: 92 })
  }
  console.table(differences)
  await writeFile(base + (lights ? 'lighting' : 'comparison') + '.json', JSON.stringify(differences, null, 2) + '\n')
} finally {
  await browser.close()
}
