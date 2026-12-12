import { expect, type Locator, type Page } from '@playwright/test'
import { selectChoice } from './selection'

export const reasonTraining = (page: Page, skill: string) =>
  page.locator(`#skill-training-table input[value="${skill}"]`)

export async function openCreationShop(page: Page) {
  await page.locator('#compras').getByRole('button', { name: 'Loja', exact: true }).click()
  return page.getByRole('dialog', { name: 'Loja', exact: true })
}

export const shopItem = (shop: Locator, id: string) => shop.locator(`[data-item-id="${id}"]`)

export async function buyCreationItem(page: Page, id: string, query?: string) {
  const shop = await openCreationShop(page)
  if (query !== undefined) await shop.getByRole('searchbox').fill(query)
  await shopItem(shop, id).getByRole('button', { name: /^Comprar/ }).click()
  await expect(shop.getByRole('status')).toContainText('Compra registrada')
  await shop.getByRole('button', { name: 'Concluir' }).click()
}

const catalogDialog = (page: Page) => page.locator('.catalog-chooser-dialog').getByRole('dialog')

export const catalogTrigger = (page: Page, id: string) =>
  page.locator(`#${id}-chooser .catalog-chooser-trigger, #${id}-input-chooser .catalog-chooser-trigger`)

export async function openCatalog(page: Page, id: string) {
  await catalogTrigger(page, id).click()
  const dialog = catalogDialog(page)
  await expect(dialog).toBeVisible()
  return dialog
}

export const catalogEntry = (catalog: Locator, id: string) => catalog.locator(`[data-choice-id=${JSON.stringify(id)}]`)

export async function inspectCatalogEntry(page: Page, field: string, option: string) {
  const dialog = await openCatalog(page, field)
  await catalogEntry(dialog, option).locator('.reference-card-read').click()
  return dialog.locator('.catalog-detail')
}

export async function chooseCatalog(page: Page, id: string, option: string, query?: string) {
  const trigger = catalogTrigger(page, id)
  const field = page.locator(`#${id}[role="combobox"], #${id}-input[role="combobox"]`)
  await trigger.or(field).waitFor()
  if (!await trigger.count()) {
    await selectChoice(field, option)
    return
  }
  if (!option) {
    const clear = trigger.locator('xpath=../..').locator('.catalog-chooser-clear')
    if (await clear.count()) await clear.click()
    return
  }
  const dialog = await openCatalog(page, id)
  if (query !== undefined) await dialog.getByRole('searchbox').fill(query)
  const card = catalogEntry(dialog, option)
  if (await card.getAttribute('data-selected') === 'true') await page.keyboard.press('Escape')
  else await card.locator('.reference-card-choose').click()
  await expect(dialog).toBeHidden()
}
