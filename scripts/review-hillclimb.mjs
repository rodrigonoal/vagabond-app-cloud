import { chromium } from '@playwright/test'
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
const [, , url, input, out, filter = '', scales = '100,65,50,150', guides = 'off,on'] = process.argv
mkdirSync(out, { recursive: true })
const queue = readdirSync(input)
  .filter((n) => n.endsWith('.json') && new RegExp(filter).test(n))
  .sort((a, b) => Number(b.startsWith('snowStreet')) - Number(a.startsWith('snowStreet')))
const browser = await chromium.launch()
try {
  await Promise.all(
    [0, 1].map(async () => {
      const page = await browser.newPage({ viewport: { width: 1600, height: 1040 }, reducedMotion: 'reduce' })
      const issues = []
      page.on('pageerror', (err) => issues.push(err.message))
      page.setDefaultTimeout(20000)
      const grid = page.locator('.gm-grid').first(),
        frame = page.locator('.gm-map-scroll').first()
      const button = (name) => page.getByRole('button', { name, exact: true }).first()
      for (let n; (n = queue.shift());) {
        const { key, value } = JSON.parse(readFileSync(input + '/' + n, 'utf8'))
        for (const flag of guides.split(',')) {
          const labels = flag === 'on',
            board = JSON.parse(value)
          const file = out + '/' + n.slice(0, -5) + '-' + flag + '-'
          if (scales.split(',').every((z) => existsSync(file + z + '.jpg'))) continue
          const enc = board.table.sessions[0].encounters[0]
          enc.gridStyle = { ...enc.gridStyle, visible: labels }
          const data = { key, save: JSON.stringify(board), labels }
          function init({ key, save, labels }) {
            localStorage.setItem(key, save)
            localStorage.setItem(
              'vagabond-gm-map-labels',
              JSON.stringify({ names: labels, conditions: labels, health: labels }),
            )
          }
          if (page.url() === 'about:blank') {
            await page.goto(url + '/mesa-local/ficha')
          }
          await page.evaluate(init, data)
          await page.goto(url + '/mesa-local/gm')
          await grid.waitFor()
          if (!(await grid.getAttribute('data-diorama'))) await button('Diorama').click()
          await grid.locator('canvas.pixel-sprite').first().waitFor()
          await grid.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((el) => el.decode())))
          await page.mouse.move(0, 0)
          for (const z of scales.split(',')) {
            const target = Number(z) / 100
            await button('Restaurar zoom').click()
            await page.mouse.move(0, 0)
            for (let i = 0; i < 8; i++) {
              const actual = parseInt(await page.locator('.gm-map-zoom-level output').first().textContent()) / 100
              if (actual === target) break
              const step = Math.max(-1, Math.min(1, Math.log(actual / target) / Math.log(1.15)))
              await frame.evaluate((el, dy) => {
                const r = el.getBoundingClientRect()
                el.dispatchEvent(
                  new WheelEvent('wheel', {
                    deltaY: dy,
                    clientX: r.x + r.width / 2,
                    clientY: r.y + r.height / 2,
                    bubbles: true,
                    cancelable: true,
                  }),
                )
              }, step * 100)
              await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
            }
            const zoom = await page.locator('.gm-map-zoom-level output').first().textContent()
            if (zoom !== z + '%') throw Error('Zoom ' + zoom + ' vs ' + z)
            await frame.evaluate((el) =>
              el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 2),
            )
            const clip = await frame.boundingBox()
            await page.screenshot({ path: file + z + '.jpg', type: 'jpeg', quality: 90, clip })
          }
          if (issues.length) throw Error(n + ' ' + issues.join('\n'))
          console.log(n, flag)
        }
      }
    }),
  )
} finally {
  await browser.close()
}
