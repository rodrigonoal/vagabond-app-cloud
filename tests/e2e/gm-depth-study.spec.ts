import { test, expect, type Page } from '@playwright/test'
import { depthMaterials } from '../fixtures/gm-depth-study'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'

test('depth study compares excavations, landings and pier supports without grid or labels in both windows', async ({
  page,
  context,
}, info) => {
  test.setTimeout(120000)
  await enableGmAccount(context)
  const table = depthMaterials()
  await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table, false)])
  await page.setViewportSize({ width: 1700, height: 1110 })
  await page.goto('/#gm')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const opened = context.waitForEvent('page')
  await click('Exibir aos jogadores')
  const pub = await opened
  const grid = (p: Page) => p.locator('.gm-grid')
  const layer = (p: Page) => grid(p).locator('canvas.gm-cutaway[data-painted=true]')
  const samples = (p: Page) =>
    layer(p).evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data
      let hash = 0,
        opaque = 0
      for (let i = 3; i < pixels.length; i += 28) {
        if (pixels[i]) opaque++
        hash = Math.imul(
          hash ^ pixels[i - 1] ^ (pixels[i - 2] << 8) ^ (pixels[i - 3] << 16) ^ (pixels[i] << 24),
          16777619,
        )
      }
      return { width, height, hash, opaque }
    })
  const variants = new Set<number>()
  for (const [index, board] of table.sessions[0].encounters.entries()) {
    await test.step(board.name, async () => {
      if (index)
        await selectChoice(page.getByRole('combobox', { name: 'Encontro', exact: true }), { label: board.name })
      if ((await grid(page).getAttribute('data-diorama')) === null) await click('Diorama')
      await click('Ajustar e centralizar mapa')
      await page.mouse.move(0, 0)
      for (const win of [page, pub]) {
        await expect(grid(win)).toHaveAttribute('data-surface', board.surface!, { timeout: 15000 })
        await expect(grid(win).locator('.gm-relief-top')).toHaveCount(board.relief!.length)
        await expect(layer(win)).toHaveCount(1)
        if (index === 10) {
          for (const side of ['north', 'south', 'west', 'east']) {
            await expect(grid(win).locator('.gm-relief-access[data-side=' + side + ']')).toHaveCount(4)
          }
          await expect(grid(win).locator('.gm-relief-access[data-side=south] > b')).toHaveCount(7)
        }
        if (index === 11) {
          const pier = grid(win).locator('.gm-material-edges img[src$="/wharf.png"], [data-prop=wharf] > .gm-edge-face')
          await expect(pier.first()).toBeVisible()
          await expect(grid(win).locator('.gm-relief-access[data-access=ramp]')).toHaveCount(2)
        }
      }
      const result = await samples(page)
      expect(result.opaque).toBeGreaterThan(500)
      await expect.poll(() => samples(pub), { timeout: 15000 }).toEqual(result)
      variants.add(result.hash)
      await grid(page).screenshot({
        path: info.outputPath('depth-' + index + '.png'),
        style:
          '.gm-grid{--gm-line-color:transparent!important}.gm-marker-caption,.gm-relief-lines,.gm-elevation-overlay{visibility:hidden!important}',
      })
    })
  }
  expect(variants.size).toEqual(table.sessions[0].encounters.length)
})
