import { test, expect, type Page } from '@playwright/test'
import { expeditionTable } from '../fixtures/gm-expedition'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'

test('weather covers both viewports independently of zoom, pan, fullscreen and grid size', async ({
  page,
  context,
}, info) => {
  test.setTimeout(150000)
  const table = expeditionTable()
  const board = table.sessions[0].encounters[0]
  board.weather = { snow: true, rain: true, fog: true, publicShelter: true, sheltered: [{ x: 2, y: 3 }] }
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
    const canvas = p.locator('.gm-weather[data-snow][data-fog][data-rain]')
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
        // Check real ink beyond the board, including all four bands. A
        // full-size but empty canvas must fail the same as a clipped one.
        const edges = await p.locator('.gm-weather').evaluate((c: HTMLCanvasElement) => {
          const board = c.closest('.gm-grid')!.getBoundingClientRect()
          const rect = c.getBoundingClientRect()
          const { width: w, height: h } = c
          const pixels = c.getContext('2d')!.getImageData(0, 0, w, h).data
          const bands = [0, 0, 0, 0]
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              if (pixels[4 * (y * w + x) + 3] < 100) continue
              if (x < w * 0.075) bands[0]++
              if (x > w * 0.925) bands[1]++
              if (y < h * 0.075) bands[2]++
              if (y > h * 0.925) bands[3]++
            }
          return { small: board.width < rect.width && board.height < rect.height, ink: Math.min(...bands) }
        })
        expect(edges.small).toBe(true)
        expect(edges.ink).toBeGreaterThan(0)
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
