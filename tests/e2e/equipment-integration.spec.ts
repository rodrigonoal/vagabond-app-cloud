import { expect, test } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'

async function openHero(page: Page, width: number, theme: 'light' | 'dark' = 'light',
  extra: { id: string; quantity: number; materialValue?: number }[] = [], stored: Record<string, number> = {}) {
  await page.setViewportSize({ width, height: 900 })
  const wizard = advancedPlayClass('wizard', 5)
  const choices = { ...wizard, spells: { ...wizard.spells, 'class-1': 'enchant', 'class-2': 'missile' },
    purchases: [{ id: 'longsword', quantity: 1 }, { id: 'medium-armor', quantity: 1 }, ...extra.filter(({ id }) => !['spell-scroll', 'materials'].includes(id))], weapons: [], stored,
    tracking: { mana: 9, hp: 6, inventory: extra.filter(({ id }) => ['spell-scroll', 'materials'].includes(id)) },
  }
  await page.addInitScript(({ choices, theme }) => {
    localStorage.setItem('vagabond-color-mode', theme)
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { choices, theme })
  await page.goto('/#ficha')
}

async function capture(page: Page, info: TestInfo, image: string) {
  if (process.env.UI_EQUIPMENT_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(image + '.png'), animations: 'disabled' })
  }
}

const tracking = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)

for (const width of [1440, 390]) {
  test('Encantar · ' + width + ' px', async ({ page }, info) => {
    await openHero(page, width, width === 1440 ? 'light' : 'dark')
    await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
    const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
    await calculator.locator('[data-spell-id=enchant]').click()
    await calculator.getByRole('combobox', { name: 'Equipamento' }).click()
    await page.getByRole('option', { name: /espada longa/i }).click()
    await expect(calculator.getByText('Selecionar poderes')).toHaveCount(0)
    const increase = calculator.getByRole('button', { name: 'Aumentar · Amplificação dos poderes' })
    await increase.click()
    const originalBounds = (await calculator.boundingBox())!
    await calculator.getByRole('button', { name: 'Selecionar poderes', exact: true }).click()
    const powers = page.getByRole('dialog', { name: 'Poderes de Relíquia' })
    await expect(page.getByRole('dialog')).toHaveCount(1)
    expect((await powers.boundingBox())!.width).toBe(originalBounds.width)
    await expect(powers.getByRole('button', { name: 'Voltar à configuração' })).toBeInViewport()
    const back = powers.getByRole('button', { name: 'Voltar à configuração' })
    const editPowers = () => calculator.getByRole('button', { name: /^Selecionar poderes/ }).click()
    const weapon = powers.getByRole('button', { name: /bônus de arma \+1/i }).first()
    await weapon.click()
    await back.click()
    await increase.click()
    await editPowers()
    const piercing = powers.getByRole('button', { name: /Penetração I.*Ignora/i })
    await expect(piercing).toBeDisabled()
    await back.click()
    await increase.click()
    await editPowers()
    await piercing.click()
    await capture(page, info, 'poderes')
    await back.click()
    await capture(page, info, 'calculadora')
    const decrease = calculator.getByRole('button', { name: 'Diminuir · Amplificação dos poderes' })
    await decrease.click()
    await expect(calculator.getByRole('button', { name: 'Conjurar', exact: true })).toBeDisabled()
    await expect(calculator.getByText(/exigem 3 Mana/)).toBeVisible()
    await increase.click()
    await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
    const resolution = page.getByRole('dialog', { name: 'Conjurar · Encantar' })
    await capture(page, info, 'resolucao')
    await resolution.getByRole('button', { name: 'Resolver sem rolar' }).click()
    await resolution.getByRole('radio', { name: 'Funcionou' }).check()
    await resolution.getByRole('button', { name: 'Confirmar resultado' }).click()
    await expect.poll(async () => (await tracking(page)).localSpellEffects?.enchant?.relicPowers).toEqual([
      { id: 'weapon-bonus', value: 1 }, { id: 'piercing', value: 1 },
    ])
    await expect.poll(async () => (await tracking(page)).mana).toBe(6)
    await page.reload()
    await expect.poll(async () => (await tracking(page)).localSpellEffects?.enchant?.target).toEqual({ item: 'longsword', copy: 1 })
  })
}

test('Míssil Mágico só pede Teste de Conjuração em Dano', async ({ page }) => {
  await openHero(page, 1440)
  for (const mode of ['effect', 'damage', 'both']) {
    await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
    const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
    await calculator.locator('[data-spell-id=missile]').click()
    await calculator.locator('[data-casting-mode=' + mode + ']').click()
    await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
    const result = page.getByRole('dialog', { name: /Conjurar · Míssil Mágico/ })
    await expect(result.getByText('Sem Teste de Conjuração', { exact: true })).toHaveCount(mode === 'damage' ? 0 : 1)
    await expect(result.getByRole('button', { name: 'Resolver sem rolar' })).toHaveCount(mode === 'damage' ? 1 : 0)
    await result.getByRole('button', { name: 'Fechar' }).click()
  }
})

test('descarta Encantar cancelado ou falho e mantém a resolução externa disponível', async ({ page }) => {
  await openHero(page, 1440)
  async function selectEnchant(withLocalTarget: boolean) {
    await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
    const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
    await calculator.locator('[data-spell-id=enchant]').click()
    if (withLocalTarget) {
      await calculator.getByRole('combobox', { name: 'Equipamento' }).click()
      await page.getByRole('option', { name: /espada longa/i }).click()
    } else await calculator.getByRole('button', { name: 'Outro alvo' }).click()
    await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
    return page.getByRole('dialog', { name: 'Conjurar · Encantar' })
  }
  const cancelled = await selectEnchant(true)
  await cancelled.getByRole('button', { name: 'Fechar' }).click()
  expect((await tracking(page)).localSpellEffects?.enchant).toBeUndefined()
  const failed = await selectEnchant(true)
  await failed.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await failed.getByRole('radio', { name: 'Falhou' }).check()
  await failed.getByRole('button', { name: 'Confirmar resultado' }).click()
  expect((await tracking(page)).localSpellEffects?.enchant).toBeUndefined()
  const external = await selectEnchant(false)
  await external.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await external.getByRole('radio', { name: 'Funcionou' }).check()
  await external.getByRole('button', { name: 'Confirmar resultado' }).click()
  expect((await tracking(page)).localSpellEffects?.enchant).toBeUndefined()
})

test('uma varinha usa suas próprias cargas e a cura só consome após confirmação', async ({ page }, info) => {
  await openHero(page, 1440, 'light', [{ id: 'wand-of-missiles', quantity: 1 }, { id: 'potion-healing-i', quantity: 1 }])
  const inventory = page.locator('#inventario-jogo')
  await inventory.locator('summary').filter({ hasText: /^Equipamento/ }).first().click()
  const potion = inventory.locator('details.manual-entry-details').filter({ has: page.getByText('1 × Poção de Cura I', { exact: true }) }).first()
  await potion.locator('summary').first().click()
  await potion.getByRole('button', { name: 'Usar', exact: true }).click()
  const use = page.getByRole('dialog', { name: /Usar · Poção de Cura I/ })
  await use.getByLabel('Total de recuperação declarado').fill('4')
  await capture(page, info, 'usar-item')
  expect((await tracking(page)).hp).toBe(6)
  await use.getByRole('button', { name: 'Confirmar uso' }).click()
  await expect.poll(async () => (await tracking(page)).hp).toBe(10)
  const wand = inventory.locator('details.manual-entry-details').filter({ has: page.getByText(/^1 × Varinha de Projéteis$/i) }).first()
  await wand.locator('summary').first().click()
  await wand.getByRole('button', { name: 'Conjurar com o item' }).click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await expect(calculator.getByText('Cargas disponíveis')).toBeVisible()
  await capture(page, info, 'varinha')
  await calculator.locator('[data-casting-mode=both]').click()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const result = page.getByRole('dialog', { name: 'Conjurar · Míssil Mágico' })
  await result.getByRole('radio', { name: 'Funcionou' }).check()
  await result.getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect.poll(async () => (await tracking(page)).equipmentState?.find((row: { item: string }) => row.item === 'wand-of-missiles')?.resources?.charges).toBe(4)
  expect((await tracking(page)).mana).toBe(9)
})

test('pergaminho preserva a Entrega inscrita e consome a cópia sem Teste ou Mana', async ({ page }) => {
  await openHero(page, 1440, 'light', [{ id: 'spell-scroll', quantity: 1 }])
  const inventory = page.locator('#inventario-jogo')
  await inventory.locator('summary').filter({ hasText: /^Equipamento/ }).first().click()
  const scroll = inventory.locator('details.manual-entry-details').filter({ has: page.getByText(/^1 × Pergaminho de Feitiço$/i) }).first()
  await scroll.locator('summary').first().click()
  await scroll.getByRole('button', { name: 'Registrar inscrição' }).click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.getByRole('searchbox', { name: 'Buscar feitiços' }).fill('Míssil')
  await calculator.locator('[data-spell-id=missile]').click()
  await calculator.locator('[data-casting-mode=both]').click()
  await calculator.locator('[data-delivery-id=remote]').click()
  await calculator.getByRole('button', { name: 'Registrar configuração' }).click()
  await scroll.getByRole('button', { name: 'Conjurar', exact: true }).click()
  await expect(calculator.locator('[data-delivery-id]')).toHaveCount(1)
  await expect(calculator.locator('[data-delivery-id=remote]')).toHaveAttribute('aria-pressed', 'true')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const result = page.getByRole('dialog', { name: 'Conjurar · Míssil Mágico' })
  await expect(result.getByText('Sem Teste de Conjuração', { exact: true })).toBeVisible()
  await result.getByRole('radio', { name: 'Funcionou' }).check()
  await result.getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect(scroll).toHaveCount(0)
  expect((await tracking(page)).mana).toBe(9)
})

test('fabricação comum exige ferramentas e registra materiais e item juntos', async ({ page }, info) => {
  await openHero(page, 1440, 'light', [
    { id: 'blacksmithing-tools', quantity: 1 }, { id: 'materials', quantity: 1, materialValue: 1_000 },
  ])
  const inventory = page.locator('#inventario-jogo')
  await inventory.locator('summary').filter({ hasText: /^Equipamento/ }).first().click()
  await inventory.getByRole('button', { name: 'Fabricar', exact: true }).click()
  const craft = page.getByRole('dialog', { name: 'Fabricar equipamento' })
  const item = craft.getByRole('combobox', { name: 'Item' })
  await expect(craft.getByText(/Materiais na carga/)).toContainText('10 p')
  await expect(craft.getByRole('button', { name: 'Configurar Relíquia personalizada' })).toHaveCount(0)
  await item.press('ArrowDown')
  await expect(page.locator('[data-option-id=tally-ho]')).toHaveCount(0)
  await item.fill('Adaga')
  await page.getByRole('option').and(page.locator('[data-option-id="dagger"]')).click()
  await craft.getByRole('checkbox', { name: 'Usei as ferramentas ou a oficina apropriadas' }).check()
  const quantity = craft.getByRole('spinbutton', { name: 'Quantidade' })
  const confirm = craft.getByRole('button', { name: 'Registrar fabricação concluída' })
  await quantity.fill('3')
  await expect(craft.getByRole('status')).toContainText('Materiais insuficientes')
  await expect(confirm).toBeDisabled()
  await quantity.fill('1')
  await capture(page, info, 'fabricacao')
  await confirm.click()
  await expect.poll(async () => (await tracking(page)).inventory).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: 'materials', materialSpent: 500 }),
    expect.objectContaining({ id: 'dagger', quantity: 1 }),
  ]))
})

test('esconde Fabricar se faltam ferramentas na carga ou materiais para qualquer item', async ({ browser }) => {
  const materials = { id: 'materials', quantity: 1, materialValue: 1_000 }
  const tools = { id: 'blacksmithing-tools', quantity: 1 }
  const cases = [
    { name: 'sem ferramentas', extra: [materials], stored: {} },
    { name: 'ferramentas guardadas', extra: [tools, materials], stored: { [tools.id]: 1 } },
    { name: 'materiais guardados', extra: [tools, materials], stored: { 'materials:1000': 1 } },
  ]
  for (const { name, extra, stored } of cases) {
    await test.step(name, async () => {
      const page = await browser.newPage()
      try {
        await openHero(page, 390, 'dark', extra, stored)
        const equipment = page.locator('#equipamento-jogo')
        await equipment.locator(':scope > summary').click()
        await expect(equipment.getByRole('button', { name: 'Fabricar', exact: true })).toHaveCount(0)
      } finally {
        await page.close()
      }
    })
  }
})

test('confirma Regeneração física com Potência, preserva a duração e encerra no Cd4', async ({ page }, info) => {
  const hero = { ...advancedPlayClass('alchemist', 4),
    purchases: [{ id: 'potion-regeneration-i', quantity: 1 }], tracking: { hp: 1 },
  }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, hero)
  await page.goto('/#ficha')

  const inventory = page.locator('#inventario-jogo')
  const openEquipment = () => inventory.locator('summary').filter({ hasText: /^Equipamento/ }).first().click()
  await openEquipment()
  const potion = inventory.locator('details.manual-entry-details')
    .filter({ has: page.getByText('1 × Poção de Regeneração I', { exact: true }) }).first()
  await potion.locator('summary').first().click()
  await potion.getByRole('button', { name: 'Usar', exact: true }).click()
  const use = page.getByRole('dialog', { name: 'Usar · Poção de Regeneração I' })
  await use.getByRole('button', { name: 'Fechar' }).click()
  await expect(potion).toBeVisible()
  await potion.getByRole('button', { name: 'Usar', exact: true }).click()
  await use.getByRole('button', { name: 'Confirmar uso' }).click()
  await expect(potion).toHaveCount(0)

  const summary = inventory.getByText('Regeneração · Cd4', { exact: true })
  const effect = inventory.locator('details.reference').filter({ has: page.getByText('Regeneração · Cd4', { exact: true }) }).last()
  const faces = effect.getByRole('textbox', { name: 'Faces em ordem, separadas por vírgula' })
  const record = effect.getByRole('button', { name: 'Registrar', exact: true })
  await summary.click()
  await faces.fill('4')
  await expect(record).toBeDisabled()
  await faces.fill('4, 4, 1')
  await capture(page, info, 'regeneracao')
  await record.click()
  await expect.poll(async () => (await tracking(page)).hp).toBe(11)
  await expect(summary).toBeVisible()

  await page.reload()
  await openEquipment()
  await summary.click()
  await faces.fill('1')
  await record.click()
  await expect(summary).toHaveCount(0)
  await expect.poll(async () => (await tracking(page)).hp).toBe(13)
})
