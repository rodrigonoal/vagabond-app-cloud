import { expect, type Locator, type Page } from '@playwright/test'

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

export async function filterCatalog(page: Page, id: string, query: string) {
  const catalog = page.locator('.filterable-select').filter({ has: page.locator(`select#${id}, select#${id}-input`) })
  const search = catalog.getByRole('searchbox')
  if (!await search.isVisible()) await catalog.locator('summary').click()
  await search.fill(query)
}

export async function chooseCatalog(page: Page, id: string, option: string, query?: string) {
  await page.locator(`#${id}, select#${id}-input`).first().waitFor({ state: 'attached' })
  const native = page.locator(`select#${id}, select#${id}-input`)
  if (await native.count()) {
    if (query !== undefined) await filterCatalog(page, id, query)
    await native.selectOption(option)
    return
  }
  await openCatalog(page, id)
  await page.getByRole('option').and(page.locator(`[data-option-id="${option}"]`)).click()
}

export async function chooseCatalogName(page: Page, id: string, name: string) {
  await page.locator(`#${id}`).waitFor({ state: 'attached' })
  const native = page.locator(`select#${id}`)
  if (await native.count()) {
    await native.selectOption({ label: name })
    return
  }
  await openCatalog(page, id)
  await page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
}
