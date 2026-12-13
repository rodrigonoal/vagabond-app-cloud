import { expect, test } from '@playwright/test'
import { selectChoice } from './selection'
import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'

test('pré-visualiza a planta e o movimento antes de criar um encontro separado', async ({ context, page }, testInfo) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  const original = table.sessions[0].encounters[0]
  original.name = 'Acampamento'
  await page.addInitScript(({ key, content }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, content)
  }, { key: gmStorageKey, content: gmBackup(table) })
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await page.getByLabel('Encontros', { exact: true }).click()
  await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Semente', { exact: true }).fill('63')
  await dialog.getByRole('button', { name: 'Adicionar criatura' }).click()
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await expect(dialog.getByRole('img', { name: /Mapa gerado/ })).toBeVisible({ timeout: 15_000 })
  await expect(dialog.locator('[data-tactical="movement"]').first()).toBeVisible()
  expect((await savedGmTable(page)).sessions[0].encounters).toHaveLength(1)
  await dialog.screenshot({ path: testInfo.outputPath('previa-e-movimento.png') })

  await dialog.getByRole('button', { name: 'Criar novo encontro' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.gm-grid .gm-marker[data-kind="enemy"]')).toHaveCount(2)
  const creature = page.locator('.gm-grid .gm-marker[data-kind="enemy"]').first()
  await creature.click()
  await expect(page.locator('.gm-grid [data-tactical="movement"]').first()).toBeVisible()
  await page.locator('.gm-grid').screenshot({ path: testInfo.outputPath('mapa-do-mestre-e-movimento.png') })
  await expect.poll(async () => (await savedGmTable(page)).sessions[0].encounters.length).toBe(2)
  const session = (await savedGmTable(page)).sessions[0]
  expect(session.encounters[0]).toMatchObject({ id: 1, name: 'Acampamento', tokens: [], enemies: [] })
  expect(session.encounters[1]).toMatchObject({ id: session.activeEncounter, heroIds: [1, 2, 3], prepared: { heroIds: [1, 2, 3] } })
  expect(session.encounters[1].enemies.map(({ hp, maxHp }) => hp === maxHp)).toEqual([true, true])
})

test('usa posições de referência em uma passagem estreita com início distante', async ({ context, page }, testInfo) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await page.getByLabel('Encontros', { exact: true }).click()
  await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Semente', { exact: true }).fill('67')
  await dialog.getByLabel('Início distante intencional').check()
  await selectChoice(dialog.getByLabel('Tamanho', { exact: true }), 'large')
  await selectChoice(dialog.getByLabel('Terreno', { exact: true }), 'choke')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  const map = dialog.getByRole('img', { name: /Mapa gerado/ })
  await expect(map).toBeVisible({ timeout: 20_000 })
  await expect(map.locator('[data-terrain="wall"]')).toHaveCount(2)
  await expect(map.locator('[data-tactical="movement"]').first()).toBeVisible()
  await dialog.screenshot({ path: testInfo.outputPath('passagem-estreita.png') })
  await dialog.getByRole('button', { name: 'Criar novo encontro' }).click()
  await expect.poll(async () => (await savedGmTable(page)).sessions[0].encounters.length).toBe(2)
  const encounter = (await savedGmTable(page)).sessions[0].encounters[1]
  expect(encounter.heroIds).toEqual([])
  expect(encounter.tokens.filter((token) => token.symbol === 'flag')).toHaveLength(3)
  expect(encounter.tokens.some((token) => token.heroId !== undefined)).toBe(false)
})

test('mantém a criatura acessível sobre o terreno alagado no mapa da Mesa', async ({ context, page }, testInfo) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await page.getByLabel('Encontros', { exact: true }).click()
  await page.getByRole('button', { name: 'Gerar encontro tático' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Semente', { exact: true }).fill('67')
  await selectChoice(dialog.getByLabel('Criatura', { exact: true }), 'shark-great-white')
  await selectChoice(dialog.getByLabel('Terreno', { exact: true }), 'flooded')
  await dialog.getByRole('button', { name: 'Gerar prévia' }).click()
  await dialog.getByRole('button', { name: 'Criar novo encontro' }).click({ timeout: 15_000 })
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('[data-terrain="water"]')).toBeVisible()
  await grid.locator('.gm-marker[data-kind="enemy"]').click()
  await expect(grid.locator('[data-tactical="movement"]').first()).toBeVisible()
  await grid.screenshot({ path: testInfo.outputPath('mapa-alagado.png') })
})
