import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test'

export async function enableGmAccount(context: BrowserContext) {
  await context.route('**/api/v1/auth/config', (route) => route.fulfill({ json: { enabled: true } }))
  await context.route('**/api/v1/auth/get-session', (route) => route.fulfill({
    json: { user: { id: '00000000-0000-4000-8000-000000000001', username: 'admin' } },
  }))
  await context.route('**/api/v1/account/hero-directory', (route) => route.fulfill({ json: { canReadAllHeroes: true, canUseGmTools: true } }))
}

export async function openNavigation(page: Page) {
  await page.locator('.masthead-inner').waitFor()
  const toggle = page.locator('.masthead-toggle')
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
}

export async function closeNavigation(page: Page) {
  const menu = page.getByRole('dialog', { name: /^(Menu do site|Site menu)$/ })
  if (await menu.isVisible()) {
    await menu.getByRole('button', { name: /^(Fechar menu|Close menu)$/ }).click()
    await expect(menu).toBeHidden()
  }
}

export async function switchNavigationLanguage(page: Page, language: 'pt' | 'en' = 'en') {
  await openNavigation(page)
  await page.getByRole('button', { name: language === 'en' ? 'EN — English' : 'PT — Português' }).click()
  await closeNavigation(page)
}

export async function openLogin(page: Page) {
  await openNavigation(page)
  await page.getByRole('button', { name: 'Entrar na conta', exact: true }).click()
  return page.getByRole('dialog', { name: 'Entrar na Conta', exact: true })
}

export async function withSessionNotes(page: Page, action: (notes: Locator) => Promise<void>) {
  await page.getByRole('button', { name: 'Ferramentas da sessão', exact: true }).click()
  const tools = page.getByRole('dialog', { name: /^Ferramentas da sessão$/i })
  await tools.getByRole('tab', { name: 'Notas', exact: true }).click()
  await tools.getByRole('group', { name: 'Escopo das notas', exact: true })
    .getByRole('button', { name: 'Sessão', exact: true }).click()
  await action(tools.getByRole('textbox', { name: 'Anotações da sessão', exact: true }))
  await tools.getByRole('button', { name: 'Fechar', exact: true }).click()
}

export async function logout(page: Page) {
  await openNavigation(page)
  await page.getByRole('button', { name: 'Sair da conta', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Sair da Conta?', exact: true })
  await confirmation.getByRole('button', { name: 'Sair', exact: true }).click()
  await expect(confirmation).toBeHidden()
}
