import { test, expect } from '@playwright/test'
import { gmStorageKey, gmBackup, initialGmTable } from '@vagabond/domain/gm-table'
import { livingFixture } from '../fixtures/gm-living'
import { stage } from './gm-native'

test('a hero in front of a campfire occludes its flame and casts a shadow in both windows', async ({ page, context }, info) => {
  test.setTimeout(150000)
  const table = initialGmTable()
  const { hero } = livingFixture('dual')
  table.heroes = [hero]
  const board = table.sessions[0].encounters[0]
  Object.assign(board, {
    columns: 11, rows: 10, heroIds: [hero.id], surface: 'snow', gridStyle: { visible: false },
    lighting: { profile: 'snow', ambient: 'dim', level: 'atmospheric', windows: 'off' },
  })
  const prop = { kind: 'object', name: '', color: 'ink', symbol: 'box', publication: { visible: true } } as const
  board.tokens = [
    { ...prop, id: 1, x: 5, y: 4, scenery: 'fire', terrain: 'wall', mapRole: 'obstacle' },
    { ...prop, id: 2, x: 4, y: 4, scenery: 'cookpot' },
    { ...prop, id: 3, x: 6, y: 2, scenery: 'barrel', terrain: 'wall' },
    { ...prop, id: 4, x: 7, y: 5, scenery: 'log', width: 2, terrain: 'wall' },
    { id: 5, kind: 'hero', heroId: hero.id, x: 5, y: 5, name: hero.name, facing: 'east', symbol: 'shield', color: 'steel' },
  ]
  await page.setViewportSize({ width: 1540, height: 960 })
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [player] = await Promise.all([
    context.waitForEvent('page'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click(),
  ])
  for (const p of [page, player]) {
    await p.bringToFront()
    await expect(stage(p)).toHaveAttribute('data-actor-ids', /\b5\b/, { timeout: 30000 })
    await p.emulateMedia({ reducedMotion: 'reduce' })
    const grid = p.locator('.gm-grid').first()
    const frame = await grid.screenshot({ path: info.outputPath(p === page ? 'gm.png' : 'players.png') })
    const sample = await p.evaluate(async frame => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + frame
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      function region(x: number, y: number, w: number, h: number) {
        const u = canvas.width / 11, v = canvas.height / 10
        const { data } = ctx.getImageData(x * u, y * v, w * u, h * v)
        let green = 0, peak = 0
        for (let i = 1; i < data.length; i += 4) {
          green += data[i]
          peak = Math.max(peak, data[i])
        }
        return { green: green * 4 / data.length, peak }
      }
      return {
        fire: region(5.35, 3.47, .3, .65),
        hair: region(5.41, 4.31, .18, .24),
        shade: region(5.3, 6.74, .4, .26),
        snow: region(6.7, 6.74, .4, .26),
      }
    }, frame.toString('base64'))
    expect(sample.fire.peak, JSON.stringify(sample)).toBeGreaterThan(210)
    expect(sample.hair.peak, JSON.stringify(sample)).toBeLessThan(160)
    expect(sample.shade.green, JSON.stringify(sample)).toBeLessThan(sample.snow.green - 8)
  }
})
