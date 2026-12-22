import type { Page } from '@playwright/test'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import type { GmTable } from '@vagabond/domain/gm-table'

export async function savedGmTable(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').table as GmTable | undefined, gmStorageKey)
}

export async function openSessionTool(page: Page, name = 'Relógios') {
  const dialog = page.getByRole('dialog', { name: /Ferramentas da Sessão/i })
  if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'Ferramentas da sessão', exact: true }).click()
  await dialog.getByRole('tab', { name, exact: true }).click()
  return dialog
}

export async function closeSessionTools(page: Page) {
  await page.getByRole('dialog', { name: /Ferramentas da Sessão/i }).getByRole('button', { name: 'Fechar', exact: true }).click()
}

export async function openCompactMapTools(page: Page) {
  const tools = page.getByRole('button', { name: 'Ferramentas do mapa', exact: true })
  if (await tools.getAttribute('aria-expanded') === 'false') await tools.tap()
}

export async function pickMapArea(page: Page, name: string, touch = false) {
  const action = touch ? 'tap' : 'click'
  await page.getByRole('button', { name: 'Áreas do mapa', exact: true })[action]()
  await page.getByRole('menuitem', { name, exact: true })[action]()
}
