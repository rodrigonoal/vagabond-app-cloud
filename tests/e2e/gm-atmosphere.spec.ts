import { test, expect, type Page } from '@playwright/test'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'
import { expeditionTable } from '../fixtures/gm-expedition'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'

test('weather covers both viewports independently of zoom, pan, fullscreen and grid size', async ({
  page,
  context,
}, info) => {
  test.setTimeout(150000)
  const table = expeditionTable()
  const board = table.sessions[0].encounters[0]
  board.atmosphere = { ...clearAtmosphere, climate: 'snow', intensity: 100 }
  board.weather = { snow: true, publicShelter: true, sheltered: [{ x: 2, y: 3 }] }
  board.gridStyle = { visible: false }
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1550, height: 1010 })
  await page.goto('/mesa-local/gm')
  const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
  await button(page, 'Diorama').click()
  const [player] = await Promise.all([context.waitForEvent('page'), button(page, 'Exibir aos jogadores').click()])
  const verify = async (p: Page) => {
    const canvas = p.locator('canvas[data-engine="three3d"][data-battlefield="ready"]')
    await expect(canvas).toBeVisible()
    await expect
      .poll(() =>
        canvas.evaluate((c: HTMLCanvasElement) => {
          const el = c.closest('.gm-map-scroll,.gm-public-viewport')!
          const a = el.getBoundingClientRect(),
            b = c.getBoundingClientRect()
          return Math.max(
            Math.abs(a.x + el.clientLeft - b.x),
            Math.abs(a.y + el.clientTop - b.y),
            Math.abs(el.clientWidth - b.width),
            Math.abs(el.clientHeight - b.height),
          )
        }),
      )
      .toBeLessThan(1.1)
  }
  for (const p of [page, player]) {
    await p.bringToFront()
    const view = p.locator(p === page ? '.gm-map-scroll' : '.gm-public-viewport')
    if (p === page) await button(p, 'Restaurar zoom').click()
    for (const z of [100, 75, 50, 150]) {
      for (let i = 0; i < 4; i++) {
        const actual = parseInt(await p.locator('output[aria-label="Zoom"]').first().innerText())
        if (actual === z) break
        await button(p, actual < z ? 'Aumentar zoom' : 'Diminuir zoom').click()
      }
      await expect(p.locator('output[aria-label="Zoom"]').first()).toHaveText(z + '%')
      await verify(p)
      if (z === 50) {
        // Compare rendered frames. A full-size canvas with static scenery beyond
        // the grid must fail just like a clipped weather layer.
        const first = await view.screenshot()
        await p.waitForTimeout(300)
        const second = await view.screenshot()
        const edges = await view.evaluate(async (el, frames) => {
          const board = el.querySelector('.gm-grid')!.getBoundingClientRect()
          const rect = el.getBoundingClientRect()
          const canvas = document.createElement('canvas')
          const images = await Promise.all(frames.map(async frame => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + frame
            await img.decode()
            return img
          }))
          const w = canvas.width = images[0].width
          const h = canvas.height = images[0].height
          const ctx = canvas.getContext('2d')!
          const [a, b] = images.map(img => {
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, w, h).data
          })
          const bands = [0, 0, 0, 0]
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const i = 4 * (y * w + x)
              if (Math.abs(a[i + 1] - b[i + 1]) < 40) continue
              if (x < w * 0.075) bands[0]++
              if (x > w * 0.925) bands[1]++
              if (y < h * 0.075) bands[2]++
              if (y > h * 0.925) bands[3]++
            }
          return { small: board.width < rect.width && board.height < rect.height, bands }
        }, [first.toString('base64'), second.toString('base64')])
        expect(edges.small).toBe(true)
        expect(Math.min(...edges.bands), String(edges.bands)).toBeGreaterThan(5)
      }
      if (z === 150) {
        await view.evaluate((el) => el.scrollTo(el.scrollWidth, el.scrollHeight))
        await verify(p)
      }
      await view.screenshot({ path: info.outputPath((p === page ? 'gm-' : 'player-') + z + '.png') })
    }
    await p.setViewportSize({ width: 1180, height: 700 })
    await verify(p)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await view.evaluate((el) => el.scrollTo(0, 0))
    await verify(p)
  }
  await player.bringToFront()
  await button(player, 'Alternar tela cheia').click()
  await expect.poll(() => player.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await verify(player)
})
