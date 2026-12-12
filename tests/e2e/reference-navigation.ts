import { expect, type Page } from '@playwright/test'

const label = /^(Categorias|Categories)$/

export async function chooseReferenceCategory(page: Page, name: string) {
  const tabs = page.getByRole('navigation', { name: /^(Catálogos de regras|Rules catalogs)$/ })
  const trigger = page.getByRole('button', { name: /^(Categorias|Categories) / })
  await expect(tabs.or(trigger).first()).toBeVisible()
  if (await tabs.isVisible()) {
    await tabs.getByRole('link', { name, exact: true }).click()
    return
  }
  await trigger.click()
  const menu = page.getByRole('menu', { name: label })
  await menu.getByRole('menuitem', { name, exact: true }).click()
  await expect(menu).toBeHidden()
}
