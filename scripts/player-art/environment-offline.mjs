// node --import tsx scripts/player-art/environment-offline.mjs [filter]
// Use a disposable browser profile. No request goes to an account or a hosted campaign.
import { preview } from 'vite'
import { resolve } from 'node:path'
import { chromium, expect } from '@playwright/test'
import { party } from '../../tests/fixtures/gm-expedition.ts'
import { gmStorageKey, gmBackup, initialGmTable } from '../../packages/domain/src/gm-table.ts'
import { gmEnvironments } from '../../packages/domain/src/gm-encounter-layout.ts'
import { recipeFor } from '../../packages/domain/src/gm-environment-recipes.ts'
import { selectChoice } from '../../tests/e2e/selection.ts'
import { enableGmAccount } from '../../tests/e2e/account-navigation.ts'
import { savedGmTable } from '../../tests/e2e/gm-workspace-navigation.ts'
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const url = host.resolvedUrls.local[0]
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1540, height: 1040 } })
const page = await context.newPage()
const dialog = page.getByRole('dialog')
const builder = async () => {
  const generator = page.getByRole('button', { name: 'Gerar encontro tático' })
  if (!await generator.isVisible()) await page.getByLabel('Encontros', { exact: true }).click()
  await generator.click()
}
const choose = (label, choice) => selectChoice(dialog.getByLabel(label, { exact: true }), choice)
const press = (name) => dialog.getByRole('button', { name, exact: true }).click()
page.setDefaultTimeout(35000)
try {
  await enableGmAccount(context)
  await page.goto(url + '#gm')
  await builder()
  await press('Instalar mesa offline')
  const launch = dialog.getByRole('link', { name: 'Abrir mesa local offline' })
  await launch.waitFor({ timeout: 90000 })
  const table = initialGmTable()
  table.heroes = party()
  await page.evaluate(([key, save]) => localStorage.setItem(key, save), [gmStorageKey, gmBackup(table)])
  await context.unrouteAll()
  await context.setOffline(true)
  let calls = 0
  page.on('request', (req) => {
    if (req.url().includes('/api/')) calls++
  })
  await launch.click()
  await page.waitForSelector('.gm-workspace')
  if (process.argv[2] === '--discoveries') {
    const { inspectDiscoveries } = await import('./discovery-review.mjs')
    await inspectDiscoveries(page, builder, press, choose)
  }
  let index = 0
  for (const name of [...gmEnvironments, 'snow', 'fishing'].filter((n) => new RegExp(process.argv[2] || '.').test(n))) {
    try {
      const variant = ['snow', 'fishing'].includes(name)
      const environment = variant ? (name === 'snow' ? 'woodlandCamp' : 'sailingShip') : name
      const recipe = recipeFor(environment, variant ? name : undefined)
      await builder()
      const full = !recipe || index % 3 === 0
      if (!full) await dialog.getByText('Só mapa', { exact: true }).click()
      else await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
      if (recipe?.profile) await choose('Cenário', 'laurewind')
      const key =
        recipe?.sanctuary === 'temple' ? 'oneTemple' : recipe?.sanctuary === 'shrine' ? 'oneShrine' : environment
      await choose('Ambiente', key)
      if (recipe?.sanctuary) await choose('Tradição', environment)
      if (variant) await dialog.getByLabel(name === 'snow' ? 'Acampamento nevado' : 'Barco de pesca').check()
      if (recipe && index % 4 === 0) {
        await dialog.getByText('Geometria e terreno', { exact: true }).click()
        await dialog.getByLabel('Colunas', { exact: true }).fill('25')
        await dialog.getByLabel('Linhas', { exact: true }).fill('20')
        await choose('Densidade', 'dense')
      }
      const ambient = ['lit', 'dim', 'dark'][index % 3]
      const natural = dialog.getByRole('radiogroup', { name: 'Luz natural' })
      await natural.getByText(['Luz plena', 'Luz limitada', 'Escuridão total'][index % 3], { exact: true }).click()
      await expect(natural.locator('input:checked')).toHaveValue(ambient)
      await dialog.getByText('Semente e reprodução', { exact: true }).click()
      await dialog.getByLabel('Semente', { exact: true }).fill('19')
      await press('Gerar prévia')
      if (!index) {
        await press('Ajustar configuração')
        await dialog.getByLabel('Semente', { exact: true }).fill('32')
        await press('Gerar prévia')
      }
      await press('Criar novo encontro')
      await expect(dialog).toBeHidden()
      const grid = page.locator('.gm-grid')
      await page.getByRole('button', { name: 'Diorama', exact: true }).click()
      const marker = grid.locator(recipe ? '[data-prop="' + recipe.required[0] + '"]' : 'button.gm-marker').first()
      await marker.press('Shift+F10')
      await page.getByRole('menuitem', { name: 'Editar marcador' }).click()
      await dialog.getByLabel('Nota privada do mapa').fill('offline-' + name)
      await press('Salvar')
      await expect(dialog).toBeHidden()
      const current = async () => (await savedGmTable(page)).sessions[0].encounters.at(-1)
      await expect.poll(async () => JSON.stringify(await current())).toContain('offline-' + name)
      const saved = await current()
      expect(saved.lighting?.ambient).toBe(ambient)
      await expect(grid.locator('.gm-atmosphere')).toHaveAttribute('data-ambient', ambient)
      await page.reload()
      await page.waitForSelector('.gm-grid')
      const board = await current()
      expect(JSON.stringify(board)).toContain('offline-' + name)
      expect(board.discoveries).toEqual(saved.discoveries)
      expect(board.lighting).toEqual(saved.lighting)
      expect(board.relief).toEqual(saved.relief)
      expect(board.enemies.length > 0).toBe(full)
      if (recipe && index % 4 === 0) expect([board.columns, board.rows]).toEqual([25, 20])
      console.log(name, board.columns, board.rows, board.enemies.length)
    } catch (error) {
      console.log('FAILED', name, error.message.slice(0, 200))
      process.exitCode = 1
      await page.screenshot({ path: 'test-results-art/offline-error-' + name + '.png' })
      await page.reload()
    }
    index++
  }
  expect(calls).toBe(0)
} catch (e) {
  await page.screenshot({ path: 'test-results-art/offline-error.png' })
  throw e
} finally {
  await browser.close()
  host.httpServer.close()
}
