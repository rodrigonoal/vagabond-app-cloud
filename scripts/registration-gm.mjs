// Compare assets in Chromium with the same smooth scaling as single-cell GM sprites.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { api, sheet, render, out } from './sprite-render.mjs'
const ids = Object.keys(api.collections)
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1008, height: 768 } })
  for (let i = 0; i < ids.length; i += 3) {
    let html =
      '<style>body{display:flex;margin:0;background:#263743;color:white;font:16px sans-serif;text-align:center}img{display:block;width:336px}</style>'
    for (const id of ids.slice(i, i + 3)) {
      const cases = JSON.parse(readFileSync(out + '/' + id + '/cases.json'))
      const rows = []
      for (const gender of ['masculine', 'feminine']) {
        const by = (k) => cases[gender + '-' + k]
        const identity = { ancestry: id, gender }
        const { options: o, defaults } = api.catalog(identity)
        // The frozen catalog predates both armored outfits and the fifth orc cut.
        for (const outfit of api.armorStyles) {
          rows.push(
            Array.from({ length: 8 }, (_, n) => ({
              ...identity,
              ...(n >= 4 ? { right: 'sword', left: 'shield' } : {}),
              appearance: { ...defaults, beard: 'none', hair: o.hair[n % o.hair.length], outfit },
            }))
          )
        }
        for (let d = 0; d < o.detail.length; d += 2)
          rows.push(
            Array.from(
              { length: 8 },
              (_, n) => by('mark')[Math.floor(n / 2) * o.detail.length + ((d + (n % 2)) % o.detail.length)]
            )
          )
        if (o.beard.length > 1)
          for (let d = 1; d <= 4; d += 2)
            rows.push(
              Array.from(
                { length: 8 },
                (_, n) => by('beard')[Math.floor(n / 2) * o.beard.length + ((d + (n % 2)) % o.beard.length)]
              )
            )
        rows.push(by('contrast').slice(0, 8))
        for (let j = 0; j < 16; j += 8) rows.push(by('armor').slice(j, j + 8))
        rows.push(
          Array.from({ length: 8 }, (_, j) => by('eyes')[(j % o.eyes.length) + (j % 4) * o.eyes.length])
        )
        const indexes = [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44,
          45, 19, 21, 24, 29,
        ]
        for (let j = 0; j < 32; j += 8)
          rows.push(indexes.slice(j, j + 8).map((v, n) => by('grips')[v + (n % 4) * 46]))
      }
      sheet(
        id + '/gm-source',
        rows.map((row, j) => row.map((p, n) => render(p, !!((n + j) % 2))))
      )
      html +=
        '<div>' +
        id +
        '<img src="data:image/png;base64,' +
        readFileSync(out + '/' + id + '/gm-source.png', 'base64') +
        '"></div>'
    }
    await page.setContent(html)
    await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())))
    await page.screenshot({ fullPage: true, path: out + '/gm-' + i + '.png' })
  }
} finally {
  await browser.close()
}
