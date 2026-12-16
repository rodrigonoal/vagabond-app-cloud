import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'
import { expect, test } from '@playwright/test'
import { party } from '../fixtures/gm-expedition'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { reviewBoard } from './expedition-review'
import { enableGmAccount } from './account-navigation'
import { environmentRecipes, recipeIds } from '../../packages/domain/src/gm-environment-recipes'

for (const environment of recipeIds) {
  test('study ' + environment, async ({ page, context }, info) => {
    test.setTimeout(180000)
    await enableGmAccount(context)
    await page.setViewportSize({ width: 1720, height: 1180 })
    const table = initialGmTable()
    table.heroes = party()
    for (const seed of [32, 7, 19, 49, 81, 106]) {
      const capture = reviewBoard(table, environment, seed)
      // The expedition test captures the populated benchmark immediately before play.
      if (seed !== environmentRecipes[environment].benchmark) await capture(page, info, true)
      await capture(page, info, false)
    }
  })
}

for (const [id, label, prop, ground] of [
  ['woodlandCamp', 'Acampamento nevado', 'snow-pine', 'snow'],
  ['sailingShip', 'Barco de pesca', 'creel', 'wood'],
] as const) {
  test('publish variant ' + label, async ({ context, page }) => {
    test.setTimeout(90000)
    await enableGmAccount(context)
    const table = initialGmTable()
    table.heroes = party()
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
      key: gmStorageKey,
      value: gmBackup(table),
    })
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/#gm')
    await page.getByLabel('Encontros', { exact: true }).click()
    await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
    const dialog = page.getByRole('dialog')
    await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), id)
    await dialog.getByRole('checkbox', { name: label }).check()
    await dialog.getByText('Semente e reprodução', { exact: true }).click()
    await dialog.getByLabel('Semente', { exact: true }).fill('32')
    await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
    await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
    await expect(dialog.locator('[data-prop="' + prop + '"]').first()).toBeVisible({ timeout: 30000 })
    await dialog.getByRole('button', { name: 'Criar novo encontro' }).click()
    await expect(dialog).toBeHidden()
    await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[1]?.surface).toBe(ground)
    await expect(page.locator('.gm-grid [data-prop="' + prop + '"]').first()).toBeVisible()
    await expect(page.locator('.gm-grid [data-prop=mainmast],.gm-grid [data-prop=oak]')).toHaveCount(0)
  })
}
