import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey } from '../../packages/domain/src/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'
import { enableGmAccount } from './account-navigation'

test('woodland skirmish', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'grass'
  encounter.columns = 12
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'wolf'
  encounter.enemies[1].profileId = 'dragon-young'
  encounter.tokens = [
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], name: 'Lobo', x: 6, y: 4, facing: 'west' },
    { ...encounter.tokens[2], name: 'Draco', x: 8, y: 2, width: 2, height: 2 },
  ]
  await page.addInitScript(({key, value}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:940})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(3, {timeout: 15000})
  await expect(grid).toHaveAttribute('data-surface', 'grass')
  await expect(grid).toHaveCSS('background-image', /grass.png/)
  await grid.screenshot({path:info.outputPath('woodland.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.click()
  await hero.press('ArrowLeft')
  await expect(hero).toHaveAttribute('data-x', '3')
  await page.reload()
  await expect(hero).toHaveAttribute('data-x', '3')
  await expect(grid).toHaveAttribute('data-surface', 'grass')
})
