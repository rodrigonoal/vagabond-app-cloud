import { expect, type Page } from '@playwright/test'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import type { fixture } from './fixture'
const marker = (page: Page, id: number) => page.locator('.gm-grid > [data-token="' + id + '"]')
const now = () => Math.round(performance.now())
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
async function menu(page: Page, id: number, item: string) {
  await marker(page, id).press('Shift+F10')
  await page.getByRole('menuitem', { name: item, exact: true }).click()
}
export async function edits(gm: Page, player: Page, f: ReturnType<typeof fixture>, out: string) {
  const publicEnemy = f.board.tokens.find((t) => t.kind === 'enemy' && t.id !== f.privateId)!
  const ids = await player
    .locator('.gm-grid > [data-token]')
    .evaluateAll((markers) => markers.map((marker) => Number((marker as HTMLElement).dataset.token)))
  const first = now()
  await menu(gm, publicEnemy.id, 'Duplicar marcador')
  await expect.poll(() => player.locator('.gm-grid > [data-token]').count()).toBe(ids.length + 1)
  const duplicate = await player
    .locator('.gm-grid > [data-token]')
    .evaluateAll(
      (markers, previous) =>
        markers.map((marker) => Number((marker as HTMLElement).dataset.token)).find((id) => !previous.includes(id)),
      ids,
    )
  if (!duplicate) throw Error('Duplicated participant absent')
  const stage = player.locator('canvas[data-battlefield=ready]')
  const publicActors = async () => (await stage.getAttribute('data-actor-ids'))?.split(',').map(Number)
  await expect.poll(publicActors).toContain(duplicate)
  const participantAddMs = now() - first
  const begin = now()
  gm.once('dialog', (dialog) => dialog.accept())
  await menu(gm, duplicate, 'Retirar marcador')
  await expect(marker(player, duplicate)).toHaveCount(0)
  await expect.poll(publicActors).not.toContain(duplicate)
  const participantRemoveMs = now() - begin

  const lock = gm.locator('.gm-scenery-lock[aria-pressed="true"]')
  if (await lock.isVisible()) await lock.click()
  await button(gm, 'Objetos do mapa').click()
  const catalog = gm.getByRole('dialog', { name: 'Objetos do mapa' })
  await catalog.getByLabel('Buscar objeto').fill('barril')
  await catalog.locator('button:has(img[src$="/barrel.png"])').click()
  const free = new Set(f.free.map((p) => p.x + ',' + p.y))
  const point = f.free
    .filter((p) => free.has(p.x + 1 + ',' + p.y))
    .sort((a, b) => Math.hypot(a.x - 6, a.y - 6) - Math.hypot(b.x - 6, b.y - 6))[0]
  if (!point) throw Error('No furniture test cell')
  const grid = gm.locator('.gm-grid')
  const rect = (await grid.boundingBox())!
  const x = rect.x + (rect.width * (point.x + 0.5)) / f.board.columns,
    y = rect.y + (rect.height * (point.y + 0.5)) / f.board.rows
  await gm.mouse.move(x, y)
  await gm.waitForTimeout(330)
  await gm.screenshot({ path: out + '/placing.jpg', quality: 94 })
  const place = now()
  await gm.mouse.click(x, y)
  const barrel = player.locator('.gm-grid > [data-prop=barrel][data-x="' + point.x + '"][data-y="' + point.y + '"]')
  await expect(barrel).toHaveCount(1)
  const furnitureAddMs = now() - place
  const propId = Number(await barrel.getAttribute('data-token'))
  const moving = now()
  await marker(gm, propId).press('ArrowRight')
  await expect(marker(player, propId)).toHaveAttribute('data-x', String(point.x + 1))
  const furnitureMoveMs = now() - moving
  await player.waitForTimeout(300)
  await player.screenshot({ path: out + '/moved.jpg', quality: 94 })
  const removing = now()
  gm.once('dialog', (dialog) => dialog.accept())
  await menu(gm, propId, 'Retirar marcador')
  await expect(marker(player, propId)).toHaveCount(0)
  const furnitureRemoveMs = now() - removing
  await player.waitForTimeout(350)
  await player.screenshot({ path: out + '/equipment-before.png' })
  const equipmentMs = await changeEquipment(gm, player, f.paths[0].id)
  expect(await publicActors()).not.toContain(f.privateId)
  console.log({
    participantAddMs,
    participantRemoveMs,
    furnitureAddMs,
    furnitureMoveMs,
    furnitureRemoveMs,
    equipmentMs,
  })
  await player.waitForTimeout(300)
  await player.screenshot({ path: out + '/equipment-after.png' })
  const archive = await gm.evaluate((k) => localStorage.getItem(k), gmStorageKey)
  expect(archive).toContain('heavy-armor')
  await gm.reload()
  await gm.locator('.gm-grid > [data-token]').first().waitFor()
  if ((await button(gm, 'Diorama').getAttribute('aria-pressed')) !== 'true') await button(gm, 'Diorama').click()
  await gm.locator('canvas[data-battlefield=ready]').waitFor()
  await expect.poll(() => gm.evaluate((k) => localStorage.getItem(k), gmStorageKey)).toEqual(archive)
  await expect.poll(publicActors).not.toContain(f.privateId)
}

async function changeEquipment(gm: Page, player: Page, id: number) {
  const stage = player.locator('canvas[data-battlefield=ready]')
  const before = Number(await stage.getAttribute('data-uploads'))
  await marker(gm, id).press('Enter')
  const inspector = gm.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('tab', { name: 'Tático' }).click()
  await inspector.getByRole('button', { name: 'Equipar', exact: true }).click()
  const dialog = gm.getByRole('dialog', { name: /^Equipar/ })
  await dialog.getByLabel('Mão direita').selectOption('')
  await dialog.getByLabel('Adicionar ao inventário da mesa').selectOption('heavy-armor')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await dialog.getByLabel('Armadura', { exact: true }).selectOption('heavy-armor')
  const start = now()
  await dialog.getByRole('button', { name: 'Aplicar na mesa' }).click()
  await expect.poll(async () => Number(await stage.getAttribute('data-uploads'))).toBeGreaterThan(before)
  const time = now() - start
  return time
}
