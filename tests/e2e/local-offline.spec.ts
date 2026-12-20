import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey, initialGmTable } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'

test('prepare without an account and run the sheet, GM tools, projection and solo offline', async ({ context, page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1490, height: 1090 })
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  table.sessions[0].encounters[0] = board
  board.notes = 'PRIVATE_NOTES'
  board.enemies[1].name = 'SECRET_CREATURE'
  board.tokens.find(t => t.enemyId === board.enemies[1].id)!.publication = { visible: false }
  await page.goto('/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.getByRole('button', { name: 'Instalar mesa offline' }).click()
  const launch = page.getByRole('link', { name: 'Abrir mesa local offline' })
  await expect(launch).toBeVisible({ timeout: 90000 })

  const errors: string[] = []
  context.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) errors.push(request.url()) })
  context.on('requestfailed', request => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(request.url())
  })
  context.on('weberror', err => errors.push(err.error().message))
  await context.setOffline(true)
  await launch.click()
  await expect(page.locator('.gm-workspace')).toBeVisible()
  const actors = board.tokens.filter(token => token.kind !== 'object')
  const ids = (tokens: typeof actors) => tokens.map(token => token.id).sort((a, b) => a - b).join(',')
  const stage = 'canvas[data-engine=three3d][data-battlefield=ready][data-draws]'
  await expect(page.locator(stage)).toHaveAttribute('data-actor-ids', ids(actors), { timeout: 20000 })
  await expect(page.locator('.gm-grid canvas[data-art=fallback]')).toHaveCount(0)
  const [display] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const verify = async () => {
    await expect(display.locator('.gm-public-map')).toBeVisible({ timeout: 10000 })
    await expect(display.locator('.gm-workspace')).toHaveCount(0)
    await expect(display.locator('body')).not.toContainText(/PRIVATE_NOTES|SECRET_CREATURE/)
    await expect(display.locator(stage)).toHaveAttribute('data-actor-ids',
      ids(actors.filter(token => token.publication?.visible !== false)), { timeout: 20000 })
  }
  await verify()
  await display.reload()
  await verify()
  await display.evaluate(() => { location.hash = 'gm' })
  await expect(display.locator('.gm-view-status')).toBeVisible()
  await expect(display.locator('.gm-workspace')).toHaveCount(0)
  await display.reload()
  await expect(display.locator('.gm-view-status')).toBeVisible()
  await expect(display.locator('.gm-workspace')).toHaveCount(0)
  await display.close()

  const second = await context.newPage()
  await second.setViewportSize({ width: 1490, height: 1090 })
  await second.goto('/mesa-local/gm')
  const increment = { name: 'Aumentar Rodada' }
  await second.getByRole('button', increment).waitFor()
  await page.getByRole('button', increment).click()
  await page.getByRole('button', increment).click()
  const persisted = await page.evaluate(key => localStorage.getItem(key), gmStorageKey)
  await second.getByRole('button', increment).click()
  await expect(second.getByText(/Outra janela alterou a mesa/)).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), gmStorageKey)).toEqual(persisted)
  await second.close()

  await page.goto('/mesa-local/ficha')
  await expect(page.locator('.character-portrait-display canvas')).toBeVisible()
  await page.getByRole('button', { name: 'Adicionar retrato' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/mesa-local/referencia-bestiario')
  await expect(page.locator('.reference-page').first()).toBeVisible()
  await page.locator('.main-nav').getByRole('button', { name: 'Biblioteca' }).click()
  await page.getByRole('link', { name: 'Referência do Mestre' }).click()
  await expect(page.locator('.gm-library-reference').getByRole('heading', { name: 'Referência do Mestre', level: 1 })).toBeVisible({ timeout: 20000 })
  await page.goto('/liga-ruinosa/index.html?local=1')
  // A timed toast may expire before navigation completes. Verify the
  // offline route loaded its real controls while the network is disabled.
  expect(await page.evaluate(() => navigator.onLine)).toBe(false)
  await expect(page.getByRole('region', { name: 'Preparar o grupo' }).getByRole('button', { name: 'Importar ficha' })).toBeVisible({ timeout: 15000 })
  await expect(page.locator('.main-nav').getByRole('link', { name: 'Mesa', exact: true })).toHaveAttribute('href', '/mesa-local/gm')
  await page.locator('.masthead-brand-trigger').click()
  await expect(page.locator('.character-portrait-display canvas')).toBeVisible()
  expect(errors).toEqual([])
})
