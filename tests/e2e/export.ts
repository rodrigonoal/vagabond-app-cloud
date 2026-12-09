import type { Page } from '@playwright/test'
import { openNavigation } from './account-navigation'

export async function downloadCharacter(page: Page, format = 'JSON (.json)') {
  await openNavigation(page)
  await page.getByRole('button', { name: /^(Exportar ficha|Export sheet)$/ }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: format, exact: true }).click(),
  ])
  return download
}
