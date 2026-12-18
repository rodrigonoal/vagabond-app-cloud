import { test, expect } from '@playwright/test'
import { chooseCatalog, openCatalog, catalogEntry } from './catalog'
import { selectChoice } from './selection'
import { battleFixture } from '../fixtures/gm-battle'
import { advancedPlayClass } from '../fixtures/class-play'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { savedGmTable } from './gm-workspace-navigation'

test('homebrew appears with traits in creation', async ({ page }) => {
  await page.goto('/mesa-local/ficha')
  const catalog = await openCatalog(page, 'ancestry')
  const rat = catalogEntry(catalog, 'ratman')
  await expect(rat).toContainText('Ratazana')
  await expect(rat).not.toContainText('Homebrew')
  const icon = rat.getByRole('button', { name: 'Conteúdo caseiro' })
  await icon.click()
  await expect(page.getByRole('tooltip')).toContainText('Conteúdo adicional criado para o Vagabond Codex.')
  await icon.click()
  await page.keyboard.press('Escape')
  await chooseCatalog(page, 'ancestry', 'ratman')
  await expect(page.locator('#habilidades')).toContainText(/Mordida imunda/i)
  await expect(page.locator('#habilidades')).toContainText(/Faro aguçado/i)
})
test.describe('homebrew details on touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('a tap on the flask explains the source without opening or choosing the entry', async ({ page }, info) => {
    await page.goto('/mesa-local/ficha')
    const catalog = await openCatalog(page, 'ancestry')
    const rat = catalogEntry(catalog, 'ratman')
    const mark = rat.getByRole('button', { name: 'Conteúdo caseiro' })
    await mark.scrollIntoViewIfNeeded()
    await mark.tap()
    await expect(page.getByRole('tooltip')).toContainText('Conteúdo adicional criado para o Vagabond Codex.')
    await expect(rat).toBeVisible()
    await expect(mark.locator('svg')).toHaveCSS('width', '15px')
    await expect(page.getByRole('tooltip').locator('.helper-text')).toHaveCSS('opacity', '1')
    await page.screenshot({ path: info.outputPath('flask.png') })
    await mark.tap()
    await expect(page.getByRole('tooltip')).toBeHidden()
    await expect(rat).toBeVisible()
  })
})
test('Ratman can spend Filthy Bite and undo the damage, countdown and use together', async ({ page }) => {
  const { table, hero } = battleFixture()
  hero.combat = gmHeroCombat(deriveCharacter({ ...advancedPlayClass('rogue', 1), ancestry: 'ratman' }))
  hero.ancestry = 'Homem-rato'
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.locator('.gm-grid [data-token="1"]').first().press('Enter')
  const panel = page.getByRole('region', { name: 'Participante selecionado' })
  await expect(panel).toContainText('Ratazana')
  await selectChoice(panel.getByLabel('Ação para consultar'), 'weapon-0')
  await panel.getByLabel(/Ao causar dano/).check()
  await panel.getByRole('button', { name: 'Acertou', exact: true }).click()
  await panel.getByLabel('Dano informado', { exact: true }).fill('4')
  await panel.getByRole('button', { name: 'Confirmar ataque', exact: true }).click()
  const board = async () => (await savedGmTable(page))!.sessions[0].encounters[0]
  await expect.poll(async () => (await board()).enemies[0].conditions).toContain('sickened')
  expect((await board()).tokens[0].biteSpent).toBe(true)
  await page
    .getByRole('button', { name: /^Desfazer/ })
    .first()
    .click()
  await expect.poll(async () => (await board()).tokens[0].biteSpent).toBeUndefined()
  expect((await board()).enemies[0].conditions).toEqual([])
})
