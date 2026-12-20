import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { livingFixture } from '../fixtures/gm-living'
import { stage } from './gm-native'

test('click a figure and use the arrow keys to move it in both map views', async ({ page, context }) => {
  test.setTimeout(120000)
  const { table, encounter } = livingFixture()
  encounter.tokens = encounter.tokens.filter(token => token.id === 1 || token.id === 2)
  encounter.tokens.forEach(token => { token.publication = { visible: true } })
  await page.setViewportSize({ width: 1540, height: 960 })
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  await button('Diorama').click()
  const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  await stage(player).waitFor()
  await page.bringToFront()
  const marker = (id: number) => page.locator(`.gm-grid button[data-token="${id}"]`)
  async function clickFigure(id: number, above = 0) {
    await expect(stage(page)).toHaveAttribute('data-actor-ids', /\b1\b/, { timeout: 30000 })
    const box = await marker(id).boundingBox()
    if (!box) throw Error('Missing map figure')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - above * box.width)
    await expect(marker(id)).toHaveAttribute('aria-pressed', 'true')
    await expect(marker(id)).toBeFocused()
  }
  async function step(id: number, arrow: string, x: number, y: number) {
    // Press on the page. A locator press would focus the button for us.
    await page.keyboard.press(arrow)
    await expect(marker(id)).toHaveAttribute('data-x', String(x))
    await expect(marker(id)).toHaveAttribute('data-y', String(y))
    await expect(marker(id)).toBeFocused()
    await expect(player.locator(`.gm-grid [data-token][data-x="${x}"][data-y="${y}"]`)).toHaveCount(1)
  }

  // The head is painted above the hero's tactical square in diorama view.
  await clickFigure(1, .48)
  await page.keyboard.press('Control+ArrowLeft')
  await expect(marker(1)).toHaveAttribute('data-x', '2')
  await step(1, 'ArrowRight', 3, 4)
  await step(1, 'ArrowUp', 3, 3)
  await step(1, 'ArrowLeft', 2, 3)
  await step(1, 'ArrowDown', 2, 4)
  await button('Tática').click()
  await clickFigure(2)
  await step(2, 'ArrowRight', 9, 4)
  await expect(marker(1)).toHaveAttribute('data-x', '2')
  await page.keyboard.press('Control+z')
  await expect(marker(2)).toHaveAttribute('data-x', '8')
})

test('wall blocks steps and drags without turn tracking until the GM allows a reposition', async ({ page, context }) => {
  test.setTimeout(90000)
  const { table, encounter } = livingFixture()
  const actor = encounter.tokens[0]
  actor.publication = { visible: true }
  encounter.tokens = [actor, {
    id: 50, kind: 'object', symbol: 'box', color: 'ink', name: 'Caixa', mapRole: 'obstacle',
    terrain: 'wall', x: 3, y: 4, publication: { visible: true },
  }]
  await page.setViewportSize({ width: 1540, height: 960 })
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const [player] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  await stage(player).waitFor()
  await page.bringToFront()
  const hero = page.locator('.gm-grid button[data-token="1"]')
  const mirror = player.locator('.gm-grid [data-token="1"]')
  const warning = page.locator('.gm-move-warning')
  const free = page.getByRole('checkbox', { name: 'Modo livre do Mestre' })
  async function checkPosition(x: number) {
    for (const token of [hero, mirror]) await expect(token).toHaveAttribute('data-x', String(x))
  }
  await expect(free).not.toBeChecked()
  await hero.click()
  await page.keyboard.press('ArrowRight')
  await expect(warning).toContainText('Caminho bloqueado')
  await checkPosition(2)
  await warning.getByRole('button', { name: 'Cancelar' }).click()
  const box = await hero.boundingBox()
  if (!box) throw Error('Missing hero')
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 2 * box.width, y, { steps: 10 })
  await page.mouse.up()
  await expect(warning).toContainText('Caminho bloqueado')
  await checkPosition(2)
  await warning.getByRole('button', { name: 'Cancelar' }).click()
  await free.check()
  await hero.click()
  await page.keyboard.press('ArrowRight')
  await expect(warning).toBeHidden()
  await checkPosition(3)
  await page.keyboard.press('ArrowRight')
  await checkPosition(4)
  await free.uncheck()
  await hero.click()
  await page.keyboard.press('ArrowLeft')
  await expect(warning).toContainText('Caminho bloqueado')
  await checkPosition(4)
})
