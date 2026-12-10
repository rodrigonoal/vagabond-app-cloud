import { expect, type Page } from '@playwright/test'

const label = /^(Categorias|Categories)$/

export async function chooseReferenceCategory(page: Page, name: string) {
  const tabs = page.getByRole('navigation', { name: /^(Catálogos de regras|Rules catalogs)$/ })
  if (await tabs.isVisible()) {
    await tabs.getByRole('link', { name, exact: true }).click()
    return
  }
  await page.getByRole('button', { name: /^(Categorias|Categories) / }).click()
  const menu = page.getByRole('menu', { name: label })
  await menu.getByRole('menuitem', { name, exact: true }).click()
  await expect(menu).toBeHidden()
}
