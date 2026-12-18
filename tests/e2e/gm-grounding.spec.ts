import { expect, test } from '@playwright/test'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmCreatureFootprint } from '../../packages/domain/src/gm-size'
import { enableGmAccount } from './account-navigation'

test('grounding and crowded silhouettes in the snow', async ({ page, context }, info) => {
  test.setTimeout(110_000)
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  const map = table.sessions[0].encounters[0]
  map.surface = 'snow'
  map.columns = 14
  map.rows = 10
  map.tokens = []
  map.enemies = []
  map.heroIds = table.heroes.map(h => h.id)
  table.heroes.forEach(({ id, symbol, color }, i) => {
    map.tokens.push({ id: 100 + i, heroId: id, symbol, color, kind: 'hero', name: '', x: 2 + i * 2, y: 2 })
  })
  const rows = [
    ['ogre', 1, 3], ['troll', 3, 3], ['ogre', 5, 3], ['troll', 7, 3],
    ['goblin', 7, 2], ['giant', 10, 3], ['rat-giant', 11, 2],
    ['bear', 0, 7], ['wolf', 2, 7], ['bat', 4, 7], ['green-slime', 5, 7],
    ['snake-giant-constrictor', 6, 7], ['dragon-young', 10, 7],
  ] as const
  for (const [profileId, x, y] of rows) {
    const id = map.enemies.length + 1
    const base = gmCreatureFootprint({ profileId, variant: 0 })!
    map.enemies.push({ id, name: profileId, profileId, hp: 3, maxHp: 5, armor: 0, morale: 8, attacks: '', conditions: [] })
    map.tokens.push({ id, enemyId: id, x, y, ...base, facing: id % 2 ? 'west' : 'east', name: '', kind: 'enemy', color: 'red', symbol: 'skull' })
  }
  await page.addInitScript(([key, data]) => {
    localStorage.setItem(key, data)
    localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ health: false, names: false, conditions: false }))
  }, [gmStorageKey, gmBackup(table)])
  await page.setViewportSize({ width: 1720, height: 1100 })
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  await page.getByRole('button', { name: 'Restaurar zoom', exact: true }).first().evaluate((el: HTMLElement) => el.click())
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(map.tokens.length)
  await expect(grid.locator('canvas[data-art]')).toHaveCount(rows.length)
  await expect(grid.locator('[data-support]')).toHaveCount(map.tokens.length)
  await grid.screenshot({path: info.outputPath('snow.png'), animations:'disabled'})
  const opened = context.waitForEvent('page')
  await page.getByRole('button', {name:'Exibir aos jogadores'}).click()
  const player = await opened
  await player.setViewportSize({width:1720, height:1100})
  for (const [view, name] of [[page, 'desk'],[player, 'player']] as const) {
    const board = view.locator('.gm-grid')
    await expect(board.locator('[data-support]')).toHaveCount(map.tokens.length)
    await expect(board.locator('[data-support=flying]')).toHaveCount(1)
    await expect(board.locator('[data-support=gel]')).toHaveCount(1)
    await expect(board.locator('[data-stand-aside]')).toHaveCount(0)
    const giant = board.locator('canvas[data-profile=giant]')
    await expect(giant).toHaveCSS('mask-image', 'none')
    await expect(giant).toHaveCSS('opacity', '1')
    for (const zoom of [50,65,100,150]) {
      const style = await view.addStyleTag({content: '.gm-grid{--gm-cell:' + 72 * zoom / 100 + 'px!important}'})
      await view.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const infoAtZoom = await board.locator('.gm-marker[data-support]').evaluateAll(markers => markers.map(marker => {
        const c = marker.querySelector('canvas.pixel-sprite')!
        const box = marker.getBoundingClientRect()
        return { width: c.getBoundingClientRect().width, id: c.getAttribute('data-profile'),
          support: parseFloat(getComputedStyle(marker, '::before').top) / box.height }
      }))
      expect(infoAtZoom.every(m => m.support > 0 && m.support <= 1)).toBe(true)
      const width = (id: string) => infoAtZoom.find(a => a.id === id)!.width
      expect(width('ogre')).toBeGreaterThan(width('goblin'))
      expect(width('ogre')).toBeLessThan(width('troll'))
      await board.screenshot({path: info.outputPath(name + '-' + zoom + '.png'), animations:'disabled'})
      await style.evaluate(el => el.remove())
    }
    const rat = board.locator('.gm-marker:has(> canvas[data-profile=rat-giant])')
    const parent = board.locator('.gm-marker:has(> canvas[data-profile=giant])')
    const inspect = view.getByRole('button', {name:'Inspecionar mapa', exact:true})
    if (name === 'player') {
      await inspect.click()
      const box = await rat.boundingBox()
      await view.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)
      await expect(rat).toHaveAttribute('data-map-inspected', 'true')
    } else {
      await expect(rat.locator('.gm-covered-handle')).toBeVisible()
      await rat.hover()
      await expect(giant).toHaveCSS('opacity', '1')
      await rat.click()
      await expect(rat).toHaveAttribute('aria-pressed', 'true')
    }
    await expect(giant).toHaveCSS('opacity', '0.24')
    await expect(giant).toHaveCSS('mask-image', 'none')
    await expect(board.locator('[data-stand-aside]')).toHaveCount(1)
    await expect.poll(async () => board.evaluate(el => {
      const z = (id: string) => Number(getComputedStyle(el.querySelector('canvas[data-profile=' + id + ']')!).zIndex)
      return z('giant') > z('rat-giant')
    })).toBe(true)
    await board.screenshot({path: info.outputPath(name + '-inspect.png'), animations:'disabled'})
    if (name === 'player') await inspect.click()
    else {
      await parent.click()
      await expect(parent).toHaveAttribute('aria-pressed', 'true')
    }
    await expect(giant).toHaveCSS('opacity', '1')
  }
  const actor = grid.locator('[data-token="101"]')
  await actor.click()
  await expect(actor).toHaveAttribute('aria-pressed', 'true')
  await expect(grid.locator('[data-stand-aside] > [data-profile=troll]')).toHaveCount(1)
})
