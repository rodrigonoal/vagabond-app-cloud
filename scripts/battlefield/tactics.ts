import { chromium, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { livingFixture } from '../../tests/fixtures/gm-living'
const native = process.argv.includes('--native')
const out = 'docs/pixi/' + (native ? 'native' : 'legacy')
const browser = await chromium.launch({ args: ['--enable-gpu'] })
const errors: string[] = []
try {
  const context = await browser.newContext({ viewport: { width: 1550, height: 1010 }, hasTouch: true })
  const { table, encounter } = livingFixture('dual')
  const board = gmBackup(table)
  context.on('page', (p) =>
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    }),
  )
  await context.addInitScript({ content: 'window.__name=fn=>fn' })
  await context.addInitScript(
    ([k, v]) => {
      if (location.protocol === 'http:' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, board],
  )
  const gm = await context.newPage()
  const url = process.env.URL ?? 'http://127.0.0.1:5221'
  await gm.goto(url + '/mesa-local/gm?battlefield=' + (native ? 'pixi' : 'legacy'))
  const button = (name: string) => gm.getByRole('button', { name, exact: true }).first()
  await button('Diorama').click()
  const grid = gm.locator('.gm-grid')
  const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  const map = player.locator('.gm-public-map')
  await map.locator('[data-token]').first().waitFor()
  const canvas = map.locator('canvas[data-battlefield=ready]')
  const surface = grid.locator('canvas[data-battlefield=ready]')
  if (native) for (const c of [surface, canvas]) await c.waitFor()
  const persisted = () => gm.evaluate((k) => localStorage.getItem(k), gmStorageKey)
  const tool = (name: string) =>
    gm.getByRole('group', { name: 'Ferramentas do mapa' }).getByRole('button', { name, exact: true }).click()
  const cell = async (x: number, y: number) => {
    const box = (await grid.boundingBox())!
    await gm.mouse.click(
      box.x + ((x + 0.5) * box.width) / encounter.columns,
      box.y + ((y + 0.5) * box.height) / encounter.rows,
    )
  }
  const hero = grid.locator('[data-kind=hero]').first()
  await hero.click()
  await expect(hero).toHaveAttribute('aria-pressed', 'true')
  if (native) {
    await expect(surface).toHaveAttribute('data-reach', /^[1-9]/)
    await expect(grid.locator('.gm-tactical-cell')).toHaveCount(0)
  }
  await gm.waitForTimeout(300)
  await gm.screenshot({ path: out + '/reach.jpg', quality: 94 })
  const initial = await persisted()
  for (const [name, shape, kind] of [
    ['Esfera', 'sphere', 'fire'],
    ['Cone', 'cone', 'cold'],
    ['Aura', 'aura', 'acid'],
    ['Linha', 'line', 'shock'],
  ]) {
    await tool(name)
    await cell(shape === 'sphere' ? 12 : 4, 4)
    if (shape === 'line' || shape === 'cone') await cell(9, 4)
    const preview = async (visible: boolean) => {
      if (native) {
        if (visible) await expect(canvas).toHaveAttribute('data-areas', new RegExp(shape))
        else await expect(canvas).not.toHaveAttribute('data-areas', new RegExp(shape))
        await expect(map.locator('.gm-map-area')).toHaveCount(0)
      } else await expect(map.locator('.gm-map-area[data-tool=' + shape + ']').first()).toHaveCount(+visible)
    }
    await preview(true)
    if (shape === 'sphere') {
      await button('Ocultar área').click()
      await preview(false)
      await button('Exibir área').click()
      await preview(true)
    }
    await gm.getByLabel('Efeito visual').selectOption(kind)
    await player.waitForTimeout(170)
    await player.screenshot({ path: out + '/guide-' + shape + '.jpg', quality: 92 })
    for (const wall of shape === 'line' ? [false, true] : [false]) {
      if (wall) await gm.getByLabel('Muralha', { exact: true }).check()
      await button('Reproduzir efeito').click()
      const effect = player.locator(native ? 'canvas[data-effects]' : '.gm-wave').first()
      await effect.waitFor({ state: 'attached', timeout: 4500 })
      await player.waitForTimeout(190)
      await player.screenshot({ path: out + '/wave-' + (wall ? 'wall' : shape) + '.jpg', quality: 92 })
      await effect.waitFor({ state: 'detached' })
      await preview(true)
    }
  }
  expect(await persisted()).toEqual(initial)
  console.log('reach, public templates, hidden preview, five field playbacks, unchanged archive')
  await player.reload()
  await expect(map.locator('[data-token]').first()).toBeVisible({ timeout: 20000 })
  if (native) await canvas.waitFor()
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
