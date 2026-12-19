import { chromium, expect } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openDisplay, viewport } from './workload'

const folder = 'docs/pixi/scales/'
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-gpu'] })
const errors: string[] = []
try {
  const sheet = await browser.newPage()
  for (const mobile of [false, true])
    for (const count of [0, 6, 60]) {
      const label = (mobile ? 'phone' : 'desktop') + '-' + count
      if (process.env.ONLY && !label.includes(process.env.ONLY)) continue
      const frames: string[] = []
      const zooms = [0.5, 0.65, 1, 1.5]
      const levels = ['lit', 'dim', 'dark', 'dim'] as const
      for (const native of [false, true]) {
        const page = await browser.newPage(viewport(mobile))
        page.on('pageerror', (e) => errors.push(e.message))
        await openDisplay(page, count, native)
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(600)
        const board = page.locator('.gm-public-map')
        const width = (await board.boundingBox())!.width
        for (const [i, zoom] of zooms.entries()) {
          const ambient = levels[(i + (count === 60 ? 2 : count ? 1 : 0)) % 4]
          await page.evaluate(
            ({ zoom, ambient }) => {
              const s = window.testScene
              window.emitScene({
                ...s,
                camera: { zoom, centerX: 0.5, centerY: 0.5 },
                lighting: { ...s.lighting!, ambient },
              })
            },
            { zoom, ambient },
          )
          await expect.poll(async () => Math.abs((await board.boundingBox())!.width - width * zoom)).toBeLessThan(1)
          if (native) await expect(board.locator('canvas[data-battlefield]')).toHaveAttribute('data-ambient', ambient)
          await page.waitForTimeout(290)
          const path = 'test-results/' + label + '-' + (native ? '3d' : 'legacy') + '-' + zoom + '.jpg'
          if (!native || !process.env.REUSE) await page.screenshot({ path, quality: 94 })
          frames.push('data:image/jpeg;base64,' + (await readFile(path)).toString('base64'))
        }
        await page.close()
      }
      const result = await sheet.evaluate(
        async ({ frames, mobile, zooms, levels, count }) => {
          const w = mobile ? 390 : 850,
            h = mobile ? 844 : 567
          const canvas = document.createElement('canvas')
          canvas.width = mobile ? 4 * w : 2 * w
          canvas.height = (mobile ? 2 : 4) * (h + 28)
          const ctx = canvas.getContext('2d')!
          ctx.fillStyle = '#201c2b'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.font = '15px Arial'
          ctx.fillStyle = 'white'
          for (const [j, src] of frames.entries()) {
            const img = new Image()
            img.src = src
            await img.decode()
            const i = j % 4,
              x = (mobile ? i : +(j >= 4)) * w,
              y = (mobile ? +(j >= 4) : i) * (h + 28)
            ctx.fillText(
              [
                j >= 4 ? 'Three.js' : 'Legacy',
                zooms[i] * 100 + '%',
                levels[(i + (count === 60 ? 2 : count ? 1 : 0)) % 4],
                count + ' actors',
              ].join('    ·    '),
              x + 12,
              y + 19,
            )
            ctx.drawImage(img, x, y + 28, w, h)
          }
          return canvas.toDataURL('image/jpeg', 0.94).split(',')[1]
        },
        { frames, mobile, zooms, levels, count },
      )
      await writeFile(folder + label + '.jpg', Buffer.from(result, 'base64'))
      console.log(label, 'ok')
    }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
