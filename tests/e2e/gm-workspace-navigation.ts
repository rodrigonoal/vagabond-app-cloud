import type { Page } from '@playwright/test'

export async function openSessionTool(page: Page, name = 'Relógios') {
  const dialog = page.getByRole('dialog', { name: /Ferramentas da Sessão/i })
  if (!(await dialog.isVisible())) await page.getByRole('button', { name: 'Ferramentas da sessão', exact: true }).click()
  await dialog.getByRole('tab', { name, exact: true }).click()
  return dialog
}

export async function closeSessionTools(page: Page) {
  await page.getByRole('dialog', { name: /Ferramentas da Sessão/i }).getByRole('button', { name: 'Fechar', exact: true }).click()
}
