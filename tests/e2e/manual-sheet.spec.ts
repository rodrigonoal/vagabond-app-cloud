import { selectChoice } from './selection'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buyer } from '../fixtures/purchases'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { downloadCharacter } from './export'
import { openNavigation } from './account-navigation'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

async function switchToEnglish(page: Page) {
  await expect(page.locator('.masthead-toggle')).toBeVisible()
  await openNavigation(page)
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await page.getByRole('button', { name: 'Close menu' }).tap()
}

function inventoryRowHeights(inventory: Locator) {
  return inventory.locator('.inventory-item-row').evaluateAll((rows) => rows.map((row) => ({
    height: row.getBoundingClientRect().height - parseFloat(getComputedStyle(row).borderBlockStartWidth),
    summary: row.querySelector(':scope > details > summary')!.getBoundingClientRect().height,
  })))
}

test.describe('inventário com mouse', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false })

  test('iguala a altura dos itens com e sem caixas de equipar no desktop', async ({ page }) => {
    await page.addInitScript((choices) => {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }, { ...buyer, pack: 'knight', tracking: { hp: 4, luck: 4 } })
    await page.goto('/#ficha')
    const inventory = page.locator('#equipamento-jogo')
    await inventory.locator(':scope > summary').click()
    const rows = inventory.locator('.inventory-item-row')
    await expect(rows.filter({ has: page.getByRole('checkbox') }).first()).toBeVisible()
    await expect(rows.filter({ hasNot: page.getByRole('checkbox') }).first()).toBeVisible()
    const heights = await inventoryRowHeights(inventory)
    expect(new Set(heights.map(({ height }) => height)).size).toBe(1)
  })
})

test('administra inventário no celular e conserva os recursos já registrados', async ({ page }) => {
  const tracking = {
    hp: 2, hpMaxOffset: -1, mana: 1, luck: 8, fatigue: 2, currency: 10_802,
    conditions: [{ id: 'frightened', note: 'Caverna' }],
    modifiers: [{ kind: 'armor', amount: 2, note: '' }],
    counters: { study: 3 }, temporarySpells: ['aqua'], concentration: ['aqua'],
  }
  const wizard = {
    ...buyer,
    heroClass: 'wizard',
    trainings: { 0: 'brawl', 1: 'survival' },
    spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'rations', quantity: 2 }],
    tracking,
  }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, wizard)
  await page.goto('/')
  await expect(page.locator('.character-heading-play')).toBeVisible()
  await expect(page.locator('.metric-hp dd')).toHaveText('2 / 3')
  await expect(page.locator('.metric-mana dd')).toHaveText('1 / 4')
  await expect(page.locator('.metric-luck dd')).toHaveText('8 / 4')
  await expect(page.locator('.metric-fatigue dd')).toHaveText('2 / 5')
  await expect(page.locator('.metric-armor dd')).toHaveText('3')
  await expect(page.locator('#magia-jogo').getByText('Hidrocinese', { exact: true })).toBeVisible()

  const inventory = page.locator('#equipamento-jogo')
  const balance = page.locator('#inventario-jogo .inventory-balance')
  await expect(balance).toHaveText('Saldo 1 o 8 p 2 c')
  await inventory.locator('summary').first().tap()
  const groups = inventory.locator('.inventory-item-group')
  const daggerSummary = groups.first().locator('.manual-entry-details > summary')
  await expect(daggerSummary).toContainText('Adaga')
  await expect(groups.last().locator('.manual-entry-details > summary')).toHaveText([/Bolsa/, /Rações de Viagem/])
  const separators = [groups.last(), groups.last().locator('.inventory-item-row').nth(1)] as const
  const [betweenGroups, betweenItems] = await Promise.all(separators.map((line) =>
    line.evaluate((element) => getComputedStyle(element).borderBlockStart)))
  expect(betweenGroups).toBe(betweenItems)
  for (const { height, summary } of await inventoryRowHeights(inventory)) {
    expect(summary).toBeGreaterThanOrEqual(44)
    expect(height).toBeCloseTo(summary)
  }
  const equipDagger = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda', exact: true })
  const daggerRight = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão direita', exact: true })
  const [nameBox, rightBox, slotsBox] = await Promise.all([
    daggerSummary.locator('span').boundingBox(), daggerRight.boundingBox(), daggerSummary.locator('small').boundingBox(),
  ])
  expect(nameBox!.x + nameBox!.width).toBeLessThan(rightBox!.x)
  expect(rightBox!.x + rightBox!.width).toBeLessThan(slotsBox!.x)
  await equipDagger.check()
  await expect(groups.first().locator('.manual-entry-details')).not.toHaveAttribute('open', '')
  await daggerSummary.locator('span').tap()
  await expect(groups.first().locator('.manual-entry-details')).toHaveAttribute('open', '')
  await daggerSummary.locator('span').tap()
  await daggerRight.check()
  await expect(equipDagger).not.toBeChecked()
  await equipDagger.check()
  await expect(daggerRight).not.toBeChecked()
  await expect(inventory.locator('.inventory-item-row').filter({ hasText: /Rações de Viagem/ }).getByRole('checkbox')).toHaveCount(0)
  const rations = inventory.locator('.manual-entry-details').filter({ hasText: /Rações de Viagem/ }).first()
  await rations.locator('summary').first().tap()
  await rations.getByRole('button', { name: 'Retirar 1 consumível da carga' }).tap()
  await expect(rations.locator('summary').first()).toHaveText(/1 × Rações de Viagem/)
  const shop = page.getByRole('button', { name: 'Loja', exact: true })
  await shop.tap()
  const catalog = page.getByRole('dialog', { name: 'Loja', exact: true })
  await expect(catalog.getByRole('button', { name: /personalizado|custom/i })).toHaveCount(0)
  const rows = catalog.getByRole('list')
  const scrollTop = await rows.evaluate((list) => {
    const scrollArea = list.scrollHeight > list.clientHeight ? list : list.parentElement!
    scrollArea.scrollTop = 320
    scrollArea.scrollTop = 75
    return scrollArea.scrollTop
  })
  expect(scrollTop).toBe(75)
  const toolbar = catalog.locator('.inventory-shop-toolbar')
  const searchBottom = await toolbar.evaluate((filters) => filters.getBoundingClientRect().bottom)
  expect(await rows.evaluate((list) => list.getBoundingClientRect().top)).toBeGreaterThanOrEqual(searchBottom)
  await catalog.getByRole('button', { name: 'Armas', exact: true }).tap()
  await catalog.getByRole('searchbox', { name: 'Buscar itens' }).fill('dagger')
  await catalog.getByRole('button', { name: 'Comprar Adaga', exact: true }).tap()
  await expect(catalog.getByRole('status')).toContainText('Compra registrada')
  await expect(catalog.getByRole('status')).toHaveAttribute('data-severity', 'success')
  await catalog.getByRole('button', { name: 'Concluir' }).tap()
  await expect(shop).toBeFocused()
  await expect(balance).toHaveText('Saldo 98 p 2 c')
  const daggers = inventory.locator('.manual-entry-details').filter({ hasText: /2 × Adaga/ })
  await daggers.locator(':scope > summary > span').tap()
  await expect(daggers.getByLabel(/quantidade na carga|fora da carga/i)).toHaveCount(0)

  const readDraft = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!))
  const recorded = await readDraft()
  expect(recorded).toMatchObject({
    version: 3,
    choices: {
      tracking: { ...tracking, currency: tracking.currency - 1_000, inventory: [{ id: 'rations', quantity: -1 }, { id: 'dagger', quantity: 1 }] },
      weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    },
  })
  await daggerRight.check()
  await expect(equipDagger).toBeChecked()
  expect((await readDraft()).choices.weapons).toEqual([
    { item: 'dagger', copy: 1, grip: '1h', hand: 'left' },
    { item: 'dagger', copy: 2, grip: '1h', hand: 'right' },
  ])
  await daggerRight.uncheck()
  expect(await readDraft()).toEqual(recorded)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await switchToEnglish(page)
  await expect(balance).toHaveText('Balance 98 s 2 c')
  await expect(inventory.locator('summary').first()).toContainText('Equipment')
  expect(await readDraft()).toEqual(recorded)
  await page.reload()
  await switchToEnglish(page)
  await expect(page.locator('.metric-hp dd')).toHaveText('2 / 3')
  await expect(page.locator('.metric-mana dd')).toHaveText('1 / 4')
  await expect(page.locator('.metric-luck dd')).toHaveText('8 / 4')
  await expect(page.locator('.metric-armor dd')).toHaveText('3')
  await inventory.locator('summary').first().tap()
  await expect(inventory.locator('.manual-entry-details > summary').filter({ hasText: /2 × Dagger/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /record attack|end turn|roll d\d/i })).toHaveCount(0)
  expect(await readDraft()).toEqual(recorded)
})

test('adiciona itens do catálogo com saldo zerado sem cobrar pela carga', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...buyer, tracking: { currency: 0 } })
  await page.goto('/#ficha')
  const inventory = page.getByRole('region', { name: 'Inventário' })
  const add = inventory.getByRole('button', { name: '+ Item', exact: true })
  const shop = inventory.getByRole('button', { name: 'Loja', exact: true })
  await expect(add).toBeVisible()
  const balance = inventory.locator('.inventory-balance')
  const [balanceBox, shopBox, addBox] = await Promise.all([balance.boundingBox(), shop.boundingBox(), add.boundingBox()])
  expect(balanceBox).not.toBeNull()
  expect(shopBox).not.toBeNull()
  expect(addBox).not.toBeNull()
  expect(Math.abs((balanceBox!.y + balanceBox!.height / 2) - (shopBox!.y + shopBox!.height / 2))).toBeLessThan(2)
  expect(shopBox!.x).toBeGreaterThanOrEqual(balanceBox!.x + balanceBox!.width)
  expect(Math.abs(shopBox!.y - addBox!.y)).toBeLessThan(2)
  expect(addBox!.x).toBeGreaterThanOrEqual(shopBox!.x + shopBox!.width)
  await add.tap()
  const dialog = page.getByRole('dialog', { name: 'Adicionar Item' })
  await dialog.getByRole('button', { name: 'Armas', exact: true }).tap()
  await dialog.getByRole('searchbox').fill('adaga')
  await dialog.getByRole('button', { name: 'Adicionar Adaga', exact: true }).tap()
  await expect(dialog.getByRole('status')).toContainText('Item adicionado · 1 × Adaga')
  await dialog.getByRole('button', { name: 'Concluir' }).tap()
  await expect(add).toBeFocused()
  await page.reload()
  await expect(inventory.locator('.inventory-balance')).toHaveText('Saldo 0 c')
  await inventory.locator('#equipamento-jogo > summary').tap()
  await expect(inventory.getByText('1 × Adaga', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('cria arma e armadura personalizadas equipáveis e restaura seus perfis pelo backup', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...buyer, tracking: { currency: 0 } })
  await page.goto('/#ficha')
  const inventory = page.getByRole('region', { name: 'Inventário' })
  await inventory.getByRole('button', { name: '+ Item', exact: true }).tap()
  const dialog = page.getByRole('dialog', { name: 'Adicionar Item' })
  await dialog.getByRole('button', { name: 'Personalizado' }).tap()
  await dialog.getByLabel('Nome', { exact: true }).fill('Azagaia da Guarda')
  await selectChoice(dialog.getByRole('combobox', { name: 'Tipo de item' }), 'weapon')
  await dialog.getByLabel('Pratas').fill('24')
  await selectChoice(dialog.getByRole('combobox', { name: 'Material', exact: true }), 'adamant')
  await selectChoice(dialog.getByRole('combobox', { name: 'Dano base' }), '8')
  await selectChoice(dialog.getByRole('combobox', { name: 'Empunhadura' }), 'versatile')
  await selectChoice(dialog.getByRole('combobox', { name: 'Alcance', exact: true }), 'near')
  await dialog.getByRole('checkbox', { name: 'Arremessável', exact: true }).check()
  await dialog.getByRole('button', { name: 'Criar e adicionar' }).tap()
  await expect(dialog.getByRole('status')).toContainText('1 × Azagaia da Guarda')
  await dialog.getByLabel('Nome', { exact: true }).fill('Colete Glacial')
  await selectChoice(dialog.getByRole('combobox', { name: 'Tipo de item' }), 'armor')
  await selectChoice(dialog.getByRole('combobox', { name: 'Categoria da armadura' }), 'medium')
  await dialog.getByLabel('Valor de Armadura').fill('3')
  await dialog.getByLabel('Força requerida').fill('4')
  await selectChoice(dialog.getByRole('combobox', { name: 'Material', exact: true }), 'other')
  await dialog.getByLabel('Nome do material').fill('Couro glacial')
  await dialog.getByRole('button', { name: 'Criar e adicionar' }).tap()
  await expect(dialog.getByRole('status')).toContainText('1 × Colete Glacial')
  await dialog.getByRole('button', { name: 'Concluir' }).tap()
  await expect(inventory.locator('.inventory-balance')).toHaveText('Saldo 0 c')
  await inventory.locator('#equipamento-jogo > summary').tap()
  const weapon = inventory.getByRole('checkbox', { name: /Equipar · Azagaia da Guarda · Adamante · Mão direita/ })
  const armor = inventory.getByRole('checkbox', { name: 'Equipar · Colete Glacial', exact: true })
  const armorValue = page.locator('#play-armor-value')
  const baseArmor = Number(await armorValue.textContent())
  await weapon.check()
  await armor.check()
  await expect(armorValue).toHaveText(String(baseArmor + 3))
  const attack = page.locator('#combate li').filter({ has: page.getByRole('heading', { name: 'Azagaia da Guarda', exact: true }) })
  await expect(attack.locator('.play-attack-damage')).toHaveText('d8 + 1')
  await inventory.getByText(/1 × Azagaia da Guarda/).tap()
  await expect(inventory.getByText('Preço unitário · 24 p')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.reload()
  await inventory.locator('#equipamento-jogo > summary').tap()
  await expect(weapon).toBeChecked()
  await expect(armor).toBeChecked()
  const file = await downloadCharacter(page)
  const parsed = readCharacterBackup(await readFile(await file.path(), 'utf8'))
  if (!parsed.backup) throw new Error(`Backup não restaurado: ${parsed.error}`)
  expect(parsed.backup.character.gear.wornArmor?.item).toMatchObject({ armor: { rating: 3, might: 4 }, materialName: 'Couro glacial' })
  expect(parsed.backup.character.gear.equipped[0]?.line.item).toMatchObject({ price: 2_400, weapon: { damage: 8, properties: ['thrown'] } })
})

test('preserva itens personalizados e anotações já salvos ao trocar de idioma e exportar', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...buyer,
    purchases: [{ id: 'dagger', quantity: 1 }],
    tracking: { customInventory: [{ id: 1, name: 'Selo de prata', quantity: 11, carried: 2, slots: 0, note: 'Marca de Windara' }] },
  })
  await page.goto('/#ficha')
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator('summary').first().tap()

  const dagger = inventory.locator('.manual-entry-details').filter({ hasText: /1 × Adaga/ })
  const leftHand = inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' })
  await expect(leftHand).not.toBeChecked()
  await dagger.getByText('1 × Adaga', { exact: true }).tap()
  await expect(leftHand).not.toBeChecked()
  await dagger.locator('.inventory-item-note > summary').tap()
  await dagger.getByRole('textbox', { name: 'Anotação do item' }).fill('Adaga vinculada ao herói.')

  const recorded = inventory.locator('.manual-entry-details').filter({ hasText: /11 × Selo de prata/ })
  await expect(inventory.getByText('Registrar item da mesa', { exact: true })).toHaveCount(0)
  await expect(recorded.locator('summary').first()).toHaveText(/2 na carga · 1 esp\./)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.reload()
  await switchToEnglish(page)
  await inventory.locator('summary').first().tap()
  await expect(recorded.locator('summary').first()).toHaveText(/Selo de prata.*2 carried · 1 slot/)
  await recorded.locator('summary').first().tap()
  await recorded.locator('.inventory-item-note > summary').tap()
  await expect(recorded.getByText('Marca de Windara', { exact: true })).toBeVisible()
  const englishDagger = inventory.locator('.manual-entry-details').filter({ hasText: /1 × Dagger/ })
  await englishDagger.getByText('1 × Dagger', { exact: true }).tap()
  await englishDagger.locator('.inventory-item-note > summary').tap()
  await expect(englishDagger.getByRole('textbox', { name: 'Item note' })).toHaveValue('Adaga vinculada ao herói.')

  const download = await downloadCharacter(page)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.inventario.itensPersonalizados).toEqual([{
    id: 1, nome: 'Selo de prata', quantidade: 11, quantidadeCarregada: 2,
    espacosPorUnidade: 0, espacosOcupados: 1, anotacao: 'Marca de Windara',
  }])
  expect(exported.inventario.itens.find(({ id }: { id: string }) => id === 'dagger')).toMatchObject({
    nome: 'Dagger', anotacao: 'Adaga vinculada ao herói.',
  })
})

test('compra uma montaria fora da carga pessoal e protege o saldo quando um lote excede a capacidade', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...buyer, tracking: { currency: 100_000 } })
  await page.goto('/')
  const load = page.locator('#equipamento-jogo > summary small')
  const initialLoad = await load.innerText()
  await expect(page.locator('#equipamento-jogo')).not.toHaveAttribute('open', '')
  await page.getByRole('button', { name: 'Loja', exact: true }).tap()
  const shop = page.getByRole('dialog', { name: 'Loja', exact: true })
  const search = shop.getByRole('searchbox', { name: 'Buscar itens' })
  await shop.getByRole('button', { name: 'Animais e transporte', exact: true }).tap()
  await search.fill('Mula')
  await expect(shop.getByRole('button', { name: /Mula.*11 espaços.*12 km\/jornada/ })).toBeVisible()
  await shop.getByRole('button', { name: 'Comprar Mula', exact: true }).tap()
  await expect(shop.locator('.inventory-shop-balance')).toHaveText('Saldo 7 o')
  await shop.getByRole('button', { name: 'Armas', exact: true }).tap()
  await search.fill('Adaga')
  await shop.getByRole('button', { name: /^Adaga ·|^Adaga Armas/ }).tap()
  await shop.getByRole('spinbutton', { name: 'Quantidade' }).fill('50')
  await shop.getByRole('button', { name: 'Comprar Adaga', exact: true }).tap()
  await expect(shop.getByRole('status')).toHaveText('Carga insuficiente para essa compra.')
  await expect(shop.locator('.inventory-shop-balance')).toHaveText('Saldo 7 o')
  await shop.getByRole('button', { name: 'Concluir' }).tap()
  await expect(load).toHaveText(initialLoad)
  await page.locator('#equipamento-jogo > summary').tap()
  await expect(page.getByText('1 × Mula', { exact: true })).toBeVisible()
  await expect(page.getByText('50 × Adaga', { exact: true })).toHaveCount(0)
})
