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

export async function openCatalog(page: Page, id: string) {
  const field = page.locator(`#${id}[role="combobox"], #${id}-input[role="combobox"]`)
  await field.click()
  await expect(field).toHaveAttribute('aria-expanded', 'true')
  return page.getByRole('listbox')
}

export async function chooseCatalog(page: Page, id: string, option: string, query?: string) {
  const target = page.locator(`#${id}[role="combobox"], #${id}-input[role="combobox"], #${id} .catalog-chooser-trigger`)
  await target.waitFor()
  if (await target.getAttribute('aria-haspopup') === 'dialog') {
    await target.click()
    const dialog = page.locator('.catalog-chooser-dialog').getByRole('dialog')
    if (query !== undefined) await dialog.getByRole('searchbox').fill(query)
    await dialog.locator(`[data-choice-id=${JSON.stringify(option)}] .reference-card-choose`).click()
    await expect(dialog).toBeHidden()
  } else await selectChoice(target, option)
}

export async function chooseCatalogName(page: Page, id: string, name: string) {
  await selectChoice(page.locator(`#${id}[role="combobox"], #${id}-input[role="combobox"]`), { label: name })
}
