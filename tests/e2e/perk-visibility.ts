import type { Page } from '@playwright/test'

export async function consultPerks(page: Page, show: boolean) {
  await page.getByRole('button', { name: 'Gerenciar habilidades' }).click()
  await page.getByRole('dialog', { name: 'Gerenciar Habilidades' })
    .getByRole('button', { name: show ? 'Consultar todas na ficha' : 'Voltar à seleção' }).click()
}
