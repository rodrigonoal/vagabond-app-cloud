import { expect, test } from '@playwright/test'
import { enableGmAccount, openNavigation } from './account-navigation'

test('mostra Mesa Solo no menu superior e permite o link direto para administradores', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.goto('/#ficha')
  await openNavigation(page)
  const link = page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Mesa Solo', exact: true })
  await expect(link).toBeVisible()
  await link.click()
  await expect(page.getByRole('heading', { name: 'Mesa Solo', exact: true })).toBeVisible()
  await expect(link).toHaveAttribute('aria-current', 'page')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mesa Solo', exact: true })).toBeVisible()
})

for (const role of ['visitante', 'jogador', 'mestre'] as const) {
  test(`bloqueia o menu e o link direto da Mesa Solo para ${role}`, async ({ page }) => {
    await page.route('**/api/v1/auth/config', route => route.fulfill({ json: { enabled: true } }))
    await page.route('**/api/v1/auth/get-session', route => route.fulfill({
      json: { user: role === 'visitante' ? null : { id: '00000000-0000-4000-8000-000000000001', username: role } },
    }))
    await page.route('**/api/v1/account/hero-directory', route => route.fulfill({
      json: { canReadAllHeroes: false, canUseGmTools: role === 'mestre' },
    }))
    await page.goto('/#solo')
    await expect(page).toHaveURL(/#ficha$/)
    await openNavigation(page)
    const nav = page.getByRole('navigation', { name: 'Navegação principal' })
    await expect(nav.getByRole('link', { name: 'Mesa Solo', exact: true })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Mesa Solo', exact: true })).toHaveCount(0)
    if (role === 'mestre') await expect(nav.getByRole('link', { name: 'Mesa', exact: true })).toBeVisible()
  })
}
