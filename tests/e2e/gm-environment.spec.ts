import { expect, test } from '@playwright/test'
import { sceneryDraft } from '../../packages/domain/src/gm-scenery'
import type { GmSceneryId } from '../../packages/domain/src/gm-scenery'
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
  const props: [GmSceneryId, number, number][] = [
    ['oak', 4, 4], ['pine', 1, 2], ['pine', 2, 3], ['bush', 1, 3], ['boulder', 2, 6],
    ['log', 7, 6], ['stump', 10, 5], ['bush', 9, 6], ['oak', 10, 2], ['bush', 6, 2],
    ['pine', 1, 7], ['pine', 10, 7], ['boulder', 7, 1],
  ]
  encounter.enemies[0].name = 'Lobo'
  encounter.enemies[1].name = 'Draco'
  encounter.tokens = [
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], name: 'Lobo', x: 6, y: 4, facing: 'west' },
    { ...encounter.tokens[2], name: 'Draco', x: 8, y: 2, width: 2, height: 2 },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 4+i, x, y, mirrored: i % 2 === 1})),
    ...[5, 5, 4, 4, 3, 3, 4, 4].map((x, y) => ({
      id: 30+y, name: '', kind: 'object' as const, color: 'ink' as const, symbol: 'box' as const,
      surface: 'dirt' as const, x, y, width: 2,
    })),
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
  const trees = grid.locator('.gm-prop-art')
  await expect(trees).toHaveCount(props.length)
  await trees.evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  const oak = grid.locator('[data-token="4"] img')
  const depth = (selector: string) => grid.locator(selector).evaluate(el => Number(getComputedStyle(el).zIndex))
  expect(await depth('[data-token="1"] canvas')).toBeLessThan(await depth('[data-token="4"] img'))
  await grid.screenshot({path:info.outputPath('woodland.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.click()
  await expect(oak).toHaveCSS('opacity', '0.3')
  await page.setViewportSize({width:1440, height:1200})
  await grid.screenshot({path:info.outputPath('selected.png')})
  await hero.press('ArrowLeft')
  await expect(hero).toHaveAttribute('data-x', '3')
  await hero.press('ArrowDown')
  await hero.press('ArrowDown')
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-y', '5')
  expect(await depth('[data-token="1"] canvas')).toBeGreaterThan(await depth('[data-token="4"] img'))
  await expect(oak).toHaveCSS('opacity', '1')
  await grid.screenshot({path:info.outputPath('front.png')})
  await hero.press('ArrowLeft')
  await page.reload()
  await expect(hero).toHaveAttribute('data-x', '3')
  await expect(grid).toHaveAttribute('data-surface', 'grass')
})

test('dungeon walls meet across separate markers and leave the passage open', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'stone'
  encounter.columns = 12
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'skeleton'
  encounter.enemies[0].name = 'Ossos'
  encounter.enemies[1].profileId = 'dragon-young'
  encounter.enemies[1].name = 'Draco'
  const walls = [[0,0,12,1], [0,7,12,1], [0,1,1,6], [11,1,1,6],
    [5,1,1,2], [5,4,1,3], [6,4,2,1], [9,4,2,1]]
  const props: [GmSceneryId, number, number][] = [
    ['pillar', 2, 2], ['pillar', 2, 5], ['chest', 9, 6], ['barrel', 1, 6],
    ['crate', 10, 5], ['barrel', 10, 6], ['pillar', 6, 2], ['broken', 6, 6],
  ]
  encounter.tokens = [
    ...walls.map(([x, y, width, height], i) => ({
      id: 20+i, x, y, width, height, name: '', kind: 'object' as const, color: 'steel' as const,
      symbol: 'wall' as const, terrain: 'wall' as const,
    })),
    { id: 4, name: '', x: 5, y: 3, kind: 'object', symbol: 'door', color: 'ink', door: 'open', mapRole: 'opening' },
    { id: 5, name: '', x: 8, y: 4, kind: 'object', symbol: 'door', color: 'ink', door: 'closed', terrain: 'wall' },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 6+i, x, y,
      terrain: id === 'pillar' || id === 'broken' ? 'wall' as const : undefined})),
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], x: 3, y: 5, facing: 'west' },
    { ...encounter.tokens[2], x: 8, y: 1, width: 2, height: 2 },
  ]
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1200})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(3, {timeout: 15000})
  await expect(grid.locator('[data-piece=arch]')).toHaveCount(1)
  await expect(grid.locator('[data-piece=door]')).toHaveCount(1)
  await expect(grid.locator('[data-joins="west east south"]')).toHaveCount(1)
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await grid.screenshot({path:info.outputPath('vault.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.click()
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-x', '5')
  await grid.screenshot({path:info.outputPath('passage.png')})
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-x', '6')
})
