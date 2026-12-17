import { test, expect } from '@playwright/test'
import { collections } from '@vagabond/domain/appearance'
import { changeGrapple } from '@vagabond/domain/gm-grapple'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { board, bullyTable } from '../fixtures/gm-bully'

const origins = Object.keys(collections)
const columns = 7
const rows = Math.ceil(origins.length / columns)

for (const gender of ['masculine', 'feminine'] as const) for (const prisoner of ['goblin', 'hero']) {
  for (const pose of ['grapple', 'wield'] as const) {
    test(pose + ' across all ' + gender + ' portraits holding a ' + prisoner + ', facing both ways', async ({ page }, info) => {
      let table = bullyTable()
      const b = board(table)
      const [hero] = table.heroes, [enemy] = b.enemies
      const [carrier, held] = b.tokens
      b.tokens = []
      b.enemies = []
      b.heroIds = []
      table.heroes = []
      b.columns = columns * 3
      b.rows = rows * 6 + 1
      b.gridStyle = { ...b.gridStyle!, visible: false }
      for (const east of [false, true]) {
        origins.forEach((ancestry, i) => {
          const id = i + 1 + (east ? origins.length : 0)
          const x = 1 + i % columns * 3, y = 2 + (Math.floor(i / columns) + (east ? rows : 0)) * 3
          const loadout = gender === 'masculine'
            ? { right: 'axe', both: true, armor: 'heavy' } as const
            : { right: 'sword', left: 'shield', armor: 'light' } as const
          b.heroIds.push(id)
          table.heroes.push({ ...hero, id, cloudHeroId: undefined, name: ancestry,
            combat: { ...hero.combat!, sprite: { ancestry, gender, ...loadout } } })
          b.tokens.push({ ...carrier, id: 2 * id, heroId: id, x, y, facing: east ? 'east' : 'west' })
          const target = { id: 2 * id + 1, x: x + (east ? 1 : -1), y }
          if (prisoner === 'hero') {
            const other = id + origins.length * 2
            const captive = origins[(i + 1) % origins.length]
            b.heroIds.push(other)
            table.heroes.push({ ...hero, id: other, cloudHeroId: undefined, name: captive,
              combat: { ...hero.combat!, perks: [], sprite: { ancestry: captive, gender } } })
            b.tokens.push({ ...carrier, ...target, heroId: other })
          } else {
            b.enemies.push({ ...enemy, id, profileId: 'goblin', name: 'Goblin', goblinRole: undefined })
            b.tokens.push({ ...held, ...target, enemyId: id, name: 'Goblin', size: 'small' })
          }
        })
      }
      const count = origins.length * 2
      for (let id = 1; id <= count; id++) {
        const pair = { by: 2 * id, target: 2 * id + 1 }
        table = changeGrapple(table, 1, 1, { ...pair, mode: 'grapple' })
        if (pose === 'wield') table = changeGrapple(table, 1, 1, { ...pair, mode: pose })
      }
      await page.setViewportSize({ width: 1850, height: 1250 })
      await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
      await page.goto('/mesa-local/gm')
      await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
      const grid = page.locator('.gm-grid').first()
      const holders = grid.locator(pose === 'wield' ? '[data-carry=front]' : '[data-grappling]')
      const captives = grid.locator(pose === 'wield' ? '[data-held-by]' : '[data-grappled-by]')
      await expect(captives.locator(prisoner === 'hero' ? 'canvas[data-grounded]' : 'canvas[data-profile=goblin]')).toHaveCount(count)
      await expect(holders.locator('canvas.pixel-sprite:visible')).toHaveCount(count)
      for (const east of [true, false]) {
        await expect(holders.locator('canvas[data-mirrored="' + east + '"]')).toHaveCount(origins.length)
      }
      await expect(grid.locator('.gm-grapple-arm, .gm-carry-grip, .gm-grapple-body')).toHaveCount(0)
      if (pose === 'wield') {
        await expect(grid.locator('[data-held-by][style*="--hold-angle"]')).toHaveCount(count)
        const angles = await captives.evaluateAll(nodes => nodes.map(n => getComputedStyle(n).getPropertyValue('--hold-angle')))
        expect(angles).toEqual([...origins.map(() => '-62deg'), ...origins.map(() => '62deg')])
        await expect(grid.locator('[data-held-by][style*="--anatomy-scale: 0.9"]')).toHaveCount(count)
        await expect(grid.locator('[data-carry][style*="--grip-x"]')).toHaveCount(count)
      } else {
        await expect(grid.locator('[data-grappled-by][style*="transform: translate"]')).toHaveCount(count)
        await grid.evaluate(async el => Promise.all(el.getAnimations({ subtree: true })
          .filter(a => a.id === 'gm-grapple').map(a => a.finished)))
      }
      await page.addStyleTag({ content: '.gm-grid .gm-marker-caption, .gm-grid .gm-map-conditions {visibility:hidden!important}' })
      await grid.screenshot({ path: info.outputPath(pose + '-' + gender + '-' + prisoner + '.png') })
    })
  }
}
