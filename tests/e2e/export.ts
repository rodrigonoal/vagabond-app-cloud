import { expect, type Page } from '@playwright/test'

const exportName = /^(Exportar ficha|Export sheet)$/

export async function openSheetFiles(page: Page) {
  const files = page.getByRole('dialog', { name: /^(Arquivos da Ficha|Sheet Files)$/i })
  if (!await files.isVisible()) await page.getByRole('button', { name: /^(Arquivos da ficha|Sheet files)$/i }).click()
  await files.waitFor()
  return files
}

export async function downloadCharacter(page: Page, format = 'JSON (.json)') {
  const files = await openSheetFiles(page)
  await files.getByRole('button', { name: exportName }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: format, exact: true }).click(),
  ])
  await files.waitFor({ state: 'hidden' })
  return download
}

export async function expectSheetExport(page: Page, enabled = true) {
  const files = await openSheetFiles(page)
  const button = files.getByRole('button', { name: exportName })
  if (enabled) await expect(button).toBeEnabled()
  else await expect(button).toBeDisabled()
  await files.getByRole('button', { name: /^(Fechar|Close)$/ }).click()
  await expect(files).toBeHidden()
}
