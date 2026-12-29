import { expect, type Locator, type Page } from '@playwright/test'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import type { GmTable } from '@vagabond/domain/gm-table'

export async function expectMapMiniature(token: Locator) {
  // The Three.js board paints actors on one canvas. Check the actual texture
  // used for picking this token, including its non-transparent pixels.
  await expect.poll(() => token.evaluate(async marker => {
    const modulePath = '/src/battlefield/scene.ts'
    const { actorBounds } = await import(modulePath)
    const board = marker.closest('.gm-grid')
    const id = Number(marker.getAttribute('data-token'))
    const image: HTMLCanvasElement | undefined = actorBounds.get(board)?.get(id)?.hit?.canvas
    return !!image?.getContext('2d')?.getImageData(0, 0, image.width, image.height).data
      .some((channel, index) => index % 4 === 3 && channel > 0)
  })).toBe(true)
}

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
