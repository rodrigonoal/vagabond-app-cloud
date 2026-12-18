import { test, expect } from '@playwright/test'
import { gmStorageKey, gmBackup } from '@vagabond/domain/gm-table'
import { board, bullyTable } from '../fixtures/gm-bully'

test('a vertical enemy grab preserves the hero’s cell, follows a step and releases in both windows', async ({page,context}, info) => {
  const table = bullyTable()
  table.heroes[0].combat!.perks = []
  const b = board(table)
  b.tokens.length = 2
  Object.assign(b.tokens[1], { x:3, y:2 })
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [players] = await Promise.all([context.waitForEvent('page'),page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const inspector = page.getByRole('region', {name:'Participante selecionado'})
  const hero = (view = page) => view.locator('.gm-grid .gm-marker[data-token="1"]')
  const enemy = (view = page) => view.locator('.gm-grid .gm-marker[data-token="2"]')
  await hero(players).waitFor()
  // The hero stands directly in front of this marker until the grab.
  await enemy().press('Enter')
  await inspector.locator('summary').filter({hasText:/^Agarrar$/}).click()
  const start = (await enemy().boundingBox())!
  await inspector.getByRole('button',{name:'Registrar agarrão'}).click()
  for (const view of [page, players]) {
    await expect(hero(view)).toHaveAttribute('data-grappled-by','2')
    await expect(hero(view)).toHaveAttribute('data-y','3')
    await expect(hero(view)).toHaveCSS('transform', /matrix/)
    await expect(enemy(view)).not.toHaveAttribute('data-carry')
    await view.locator('.gm-grid').screenshot({path:info.outputPath(view===page?'gm.png':'players.png'),animations:'disabled'})
    const a = (await hero(view).boundingBox())!, b = (await enemy(view).boundingBox())!
    expect(Math.abs(a.y - b.y)).toBeLessThan(b.height * .6)
    expect(Math.abs(a.x - b.x)).toBeGreaterThan(b.width * .1)
    expect(Math.abs(a.x - b.x)).toBeLessThan(b.width * .45)
  }
  expect((await enemy().boundingBox())!.x).toBeCloseTo(start.x,0)
  await hero().click()
  await expect(inspector.getByText('Agarrado por Goblin', { exact:true })).toBeVisible()
  await enemy().click()
  await enemy().press('ArrowRight')
  for (const view of [page, players]) {
    await expect(hero(view)).toHaveAttribute('data-x','4')
    await expect(enemy(view)).toHaveAttribute('data-x','4')
  }
  await inspector.getByRole('button',{name:'Soltar',exact:true}).click()
  for (const view of [page, players]) {
    await expect(hero(view)).not.toHaveAttribute('data-grappled-by')
    await expect(hero(view)).toHaveCSS('transform','none')
    await expect(hero(view)).toHaveAttribute('data-y','3')
  }
})
