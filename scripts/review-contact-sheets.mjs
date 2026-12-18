import { chromium } from '@playwright/test'
import { readdirSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [, , out, ...sources] = process.argv
mkdirSync(out, { recursive: true })
const names = readdirSync(sources[0])
  .filter((n) => n.endsWith('.jpg'))
  .sort()
const root = sources.map((n) => pathToFileURL(n + '/').href)
const columns = sources.length === 1 ? 6 : 3
const rows = 6
const width = Number(process.env.THUMB_WIDTH || 220)
const height = Math.ceil(width * 0.73)
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  for (let i = 0; i < names.length; i += rows * columns) {
    const items = names.slice(i, i + columns * rows)
    const file = out + '/' + (1 + i / (rows * columns))
    const tiles = items
      .map(
        (name) =>
          '<div><b>' +
          name.replace('.jpg', '') +
          '</b>' +
          root.map((r) => '<img src="' + r + name + '">').join('') +
          '</div>',
      )
      .join('')
    const css =
      '*{margin:0}body{display:grid;grid-template-columns:repeat(' +
      columns +
      ',1fr);font:13px Arial;color:white;background:#20212b}img{width:' +
      width +
      'px;height:' +
      height +
      'px;object-fit:contain}b{display:block;height:20px;text-align:center}'
    await page.setViewportSize({
      width: columns * width * sources.length,
      height: Math.ceil(items.length / columns) * (height + 20),
    })
    writeFileSync(file + '.html', '<style>' + css + '</style>' + tiles)
    await page.goto(pathToFileURL(file + '.html').href)
    await page.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((el) => el.decode())))
    await page.screenshot({ path: file + '.jpg', quality: 92 })
    unlinkSync(file + '.html')
  }
} finally {
  await browser.close()
}
