import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { chooseCatalog } from './catalog'
import { downloadCharacter, openSheetFiles } from './export'

const draftKey = 'vagabond-character-draft'
const stored = (page: Page) => page.evaluate((key) => localStorage.getItem(key), draftKey)

test('registra a recompensa e um tesouro sem compra e preserva ambos no backup', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const choices = { ...advancedPlayClass('wizard', 10), name: 'Érica', tracking: { currency: 8_100 } }
  await page.addInitScript(({ key, choices }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { key: draftKey, choices })
  await page.goto('/')
  const inventory = page.locator('#inventario-jogo')
  await inventory.getByRole('button', { name: 'Ajustar saldo' }).click()
  const balance = page.getByRole('dialog', { name: 'Ajustar Saldo' })
  await expect(balance.getByLabel('Pratas')).toHaveValue('81')
  await balance.getByLabel('Ouros').fill('30')
  await balance.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(inventory.locator('.inventory-balance')).toHaveText('Saldo 30 o 81 p')
  const centers = await inventory.locator('.inventory-balance, .inventory-shop-actions > button').evaluateAll(
    (elements) => elements.map((element) => {
      const { y, height } = element.getBoundingClientRect()
      return y + height / 2
    }),
  )
  expect(centers).toHaveLength(3)
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(2)
  await inventory.locator('summary').filter({ hasText: /^Equipamento/ }).first().click()
  await inventory.getByRole('button', { name: '+ Item', exact: true }).click()
  const loot = page.getByRole('dialog', { name: 'Adicionar Item' })
  await loot.getByRole('button', { name: 'Personalizado' }).click()
  await loot.getByLabel('Nome', { exact: true }).fill('Manifesto')
  await loot.getByLabel('Espaços por unidade').fill('1000')
  await loot.getByRole('button', { name: 'Criar e adicionar' }).click()
  await expect(loot.getByRole('status')).toHaveText('Espaços insuficientes na carga.')
  await loot.getByLabel('Espaços por unidade').fill('1')
  await loot.getByLabel('Guardar fora da carga').check()
  await loot.getByRole('button', { name: 'Criar e adicionar' }).click()
  await expect(loot.getByRole('status')).toContainText('Item adicionado · 1 × Manifesto')
  await loot.getByRole('button', { name: 'Concluir' }).click()
  await page.reload()
  await expect(inventory.locator('.inventory-balance')).toHaveText('Saldo 30 o 81 p')
  const file = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(exported.estado.tracking).toMatchObject({
    currency: 308_100,
    customInventory: [{ name: 'Manifesto', quantity: 1, carried: 0, slots: 1 }],
  })
})

test('baixa uma cópia em jogo e restaura a mesma ficha em outro contexto no celular', async ({ browser, page }) => {
  const character = {
    ...advancedPlayClass('wizard', 10), name: 'Érica', gender: 'feminine',
    tracking: { hp: 4, mana: 3, luck: 4, currency: 8_100, temporarySpells: ['freeze'],
      customInventory: [{ id: 8, name: 'Brasão', quantity: 1, carried: 1, slots: 1, note: 'Família' }] },
  }
  await page.addInitScript(({ key, choices }) => localStorage.setItem(key, JSON.stringify({ version: 2, choices })),
    { key: draftKey, choices: character })
  await page.goto('/')
  await page.getByRole('button', { name: 'Diminuir · Mana', exact: true }).click()
  await expect(page.locator('#play-mana-value')).toHaveText('2 / 40')
  const file = await downloadCharacter(page)
  const exported = await readFile(await file.path())
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true })
  try {
    const restored = await context.newPage()
    await restored.goto(new URL('/', page.url()).href)
    const importButton = restored.getByRole('button', { name: 'Importar ficha', exact: true })
    const exportButton = restored.getByRole('button', { name: 'Exportar ficha', exact: true })
    await expect(importButton).toBeHidden()
    await openSheetFiles(restored)
    await expect(importButton).toHaveText('Importar ficha')
    await expect(exportButton).toHaveText('Exportar ficha')
    await importButton.tap()
    const dialog = restored.getByRole('dialog', { name: 'Importar Ficha' })
    const input = dialog.getByLabel('Arquivo JSON da ficha')
    const prior = JSON.parse(exported.toString('utf8'))
    expect(prior.rulesetVersion).toBe('Vagabond Core Rulebook v3 Alpha 6')
    prior.rulesetVersion = 'Vagabond Core Rulebook v3 Alpha 5'
    prior.estado.perks.initial = { id: 'patience' }
    await input.setInputFiles({ name: 'alpha5.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(prior)) })
    await expect(dialog.getByText('Esta cópia foi ajustada para retirar escolhas que saíram do catálogo.')).toBeVisible()
    await expect(dialog.getByText(/escolher as substituições/)).toBeVisible()
    expect(await stored(restored)).toBeNull()
    await input.setInputFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer: exported })
    await expect(dialog.getByText(/escolher as substituições/)).toHaveCount(0)
    await expect(dialog.locator('.backup-preview')).toContainText('Érica')
    await expect(dialog.locator('.backup-preview')).toContainText('Maga')
    await expect(dialog.locator('.backup-preview')).toContainText('10')
    if (process.env.UI_THEME_REVIEW === '1') {
      await restored.screenshot({ path: test.info().outputPath('importar-ficha-320.png'), animations: 'disabled' })
    }
    expect(await stored(restored)).toBeNull()
    await dialog.getByRole('button', { name: 'Confirmar importação', exact: true }).tap()
    await expect(dialog).toHaveCount(0)
    await expect(restored.getByRole('heading', { name: 'Érica', exact: true })).toBeVisible()
    await expect(restored.locator('#play-mana-value')).toHaveText('2 / 40')
    await expect(restored.locator('#play-hp-value')).toHaveText(/^4 \/ /)
    await expect(restored.getByRole('status').filter({ hasText: 'Ficha importada' })).toBeVisible()
    await restored.reload()
    await expect(restored.locator('#play-mana-value')).toHaveText('2 / 40')
    const again = await downloadCharacter(restored)
    expect(JSON.parse(await readFile(await again.path(), 'utf8'))).toEqual(JSON.parse(exported.toString('utf8')))
    expect(await restored.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  } finally { await context.close() }
})

test('substitui escolhas removidas do Alpha 5 sem perder a ficha ao cancelar', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/')
  await page.getByLabel('Nome do personagem').fill('Rascunho existente')
  await expect.poll(() => stored(page)).toContain('Rascunho existente')
  const before = await stored(page)
  const estado = { ...advancedPlayClass('wizard', 3), name: 'Siena' }
  estado.perks.initial = { id: 'patience' }
  estado.spells['class-1'] = 'control'
  estado.progress!.advances![1].choices.spell = 'exalt'
  const buffer = Buffer.from(JSON.stringify({ schemaVersion: 2, rulesetVersion: 'Vagabond Core Rulebook v3 Alpha 5', estado }))
  const repair = page.getByRole('dialog', { name: /Substituir escolhas removidas/i })
  const load = async () => {
    await page.getByRole('button', { name: 'Importar ficha', exact: true }).click()
    await page.getByLabel('Arquivo JSON da ficha').setInputFiles({ name: 'siena.json', mimeType: 'application/json', buffer })
    await page.getByRole('button', { name: 'Substituir ficha' }).click()
    await expect(repair).toContainText('Patience')
    await expect(repair).toContainText('Control')
    await expect(repair).toContainText('Exalt')
  }
  await openSheetFiles(page)
  await load()
  await repair.getByRole('button', { name: 'Cancelar' }).click()
  expect(await stored(page)).toBe(before)
  await load()
  const submit = repair.getByRole('button', { name: 'Aplicar e importar' })
  await expect(submit).toBeDisabled()
  await page.screenshot({ path: test.info().outputPath('substituicoes.png'), animations: 'disabled' })
  await chooseCatalog(page, 'repair-spell-class-1', 'burn')
  await chooseCatalog(page, 'repair-perk-initial', 'pack-mule')
  await chooseCatalog(page, 'repair-level-3-spell', 'aqua')
  await submit.click()
  await expect(repair).toBeHidden()
  await expect.poll(() => stored(page)).toContain('Siena')
  await page.reload()
  const saved = await stored(page)
  expect(saved).toContain('pack-mule')
  expect(saved).toContain('aqua')
  expect(saved).toContain('burn')
  expect(saved).not.toMatch(/patience|control|exalt/)
})

test('valida o arquivo e preserva o rascunho ao cancelar ou quando não consegue salvar', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Nome do personagem').fill('Rascunho existente')
  const importButton = page.getByRole('button', { name: 'Importar ficha', exact: true })
  await expect.poll(() => stored(page)).toContain('Rascunho existente')
  const saved = await stored(page)
  await openSheetFiles(page)
  await importButton.click()
  const dialog = page.getByRole('dialog', { name: 'Importar Ficha' })
  const picker = dialog.getByRole('button', { name: 'Selecionar arquivo JSON' })
  await expect(picker).toBeVisible()
  const offset = await picker.evaluate((button) => {
    const control = button.getBoundingClientRect()
    const panel = button.closest('[role="dialog"]')!.getBoundingClientRect()
    return Math.abs(control.x + control.width / 2 - (panel.x + panel.width / 2))
  })
  expect(offset).toBeLessThan(1)
  const input = dialog.getByLabel('Arquivo JSON da ficha')
  const confirm = dialog.getByRole('button', { name: 'Substituir ficha' })
  await input.setInputFiles({ name: 'quebrado.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(dialog.getByRole('alert')).toContainText('JSON está incompleto ou ilegível')
  await expect(confirm).toBeDisabled()
  expect(await stored(page)).toBe(saved)
  await input.setInputFiles('tests/fixtures/example-hazel.json')
  await expect(dialog.locator('.backup-preview')).toContainText('Hazel')
  await expect(dialog.getByText(/Cópia no formato anterior/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(importButton).toBeFocused()
  expect(await stored(page)).toBe(saved)

  await importButton.click()
  await input.setInputFiles('tests/fixtures/example-hazel.json')
  await page.evaluate(() => {
    document.documentElement.dataset.blockBackupWrite = 'true'
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (document.documentElement.dataset.blockBackupWrite && key === 'vagabond-character-draft') throw new DOMException('blocked', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await confirm.click()
  await expect(dialog.getByRole('alert')).toContainText('não conseguiu salvar')
  expect(await stored(page)).toBe(saved)
  await page.evaluate(() => { delete document.documentElement.dataset.blockBackupWrite })
  await confirm.click()
  await expect(page.getByRole('heading', { name: 'Hazel', exact: true })).toBeVisible()
  expect(await stored(page)).toContain('Hazel')
})

test('reúne importação e exportação no contexto da ficha em paisagem', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.addInitScript(({ key, choices }) => localStorage.setItem(key, JSON.stringify({ version: 2, choices })),
    { key: draftKey, choices: advancedPlayClass('wizard', 4) })
  await page.goto('/')
  await openSheetFiles(page)
  for (const name of ['Importar ficha', 'Exportar ficha', 'Resetar ficha']) {
    const action = page.getByRole('button', { name, exact: true })
    await action.scrollIntoViewIfNeeded()
    await expect(action).toBeInViewport({ ratio: 1 })
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(844)
})

test('mantém ícones e rótulos dentro dos botões de arquivos no celular', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 560 })
  await page.goto('/')
  await openSheetFiles(page)
  await expect(page.getByRole('button', { name: 'Exportar ficha', exact: true })).toBeDisabled()
  for (const name of ['Importar ficha', 'Exportar ficha']) {
    const action = page.getByRole('button', { name, exact: true })
    await action.scrollIntoViewIfNeeded()
    await expect(action).toBeInViewport({ ratio: 1 })
    expect(await action.evaluate((button) => {
      const contents = document.createRange()
      contents.selectNodeContents(button)
      const { left, right, top, bottom } = contents.getBoundingClientRect()
      const bounds = button.getBoundingClientRect()
      return left >= bounds.left && right <= bounds.right && top >= bounds.top && bottom <= bounds.bottom
    }), `${name} deve conter o ícone e o rótulo`).toBe(true)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('preserva um rascunho de versão desconhecida até confirmar a substituição', async ({ page }) => {
  const future = JSON.stringify({ version: 99, choices: { name: 'Cópia futura' } })
  await page.addInitScript(({ key, future }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, future)
  }, { key: draftKey, future })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('rascunho incompatível ou ilegível')
  await page.getByLabel('Nome do personagem').fill('Tentativa local')
  await openSheetFiles(page)
  expect(await stored(page)).toBe(future)
  await page.getByRole('button', { name: 'Importar ficha', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Importar Ficha' })
  await dialog.getByLabel('Arquivo JSON da ficha').setInputFiles('tests/fixtures/example-hazel.json')
  await expect(dialog.locator('.backup-preview')).toContainText('Hazel')
  expect(await stored(page)).toBe(future)
  await dialog.getByRole('button', { name: 'Substituir ficha' }).click()
  await expect(page.getByRole('heading', { name: 'Hazel', exact: true })).toBeVisible()
  expect(await stored(page)).toContain('Hazel')
})
