import { expect, test } from '@playwright/test'
import { buyer } from '../fixtures/purchases'
import { openNavigation } from './account-navigation'

test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })

test('estima custos a 320 px nos dois idiomas sem registrar gasto de Mana', async ({ page }) => {
  const choices = {
    ...buyer,
    heroClass: 'wizard',
    trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'enchant', 'class-4': 'gust' },
    tracking: { hp: 4, mana: 1, luck: 4 },
  }
  await page.addInitScript((fixture) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, choices: fixture }))
  }, choices)
  await page.goto('/')

  const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
  const before = await draft()
  const open = page.getByRole('button', { name: 'Abrir calculadora de magia' })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(open).toHaveCount(1)
  const castingRow = page.locator('#combate .play-attack-magic')
  await expect(castingRow).toContainText('Arcanismo 14')
  await castingRow.getByRole('heading', { name: 'Conjurar', exact: true }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await open.tap()
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  await calculator.getByRole('combobox', { name: 'Feitiço' }).selectOption('freeze')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await expect(calculator.getByText('Comprimento · 6 m · 3 quadrados')).toBeVisible()
  await expect(calculator.getByRole('status')).toContainText('2 Mana')
  await expect(calculator.getByRole('alert')).toHaveText('Excede a Mana disponível.')
  await calculator.getByRole('button', { name: /Aumentar.*comprimento/i }).tap()
  await expect(calculator.getByText('Comprimento · 8 m · 4 quadrados')).toBeVisible()
  await expect(calculator.getByRole('status')).toContainText('4 Mana')
  await expect(calculator.getByRole('alert')).toHaveCount(1)
  await expect(calculator.getByRole('alert')).toHaveText('Excede o limite por Conjuração.')
  await expect(calculator.getByText('Regras do feitiço', { exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await openNavigation(page)
  await page.getByRole('button', { name: 'EN — English' }).tap()
  await page.getByRole('button', { name: 'Close menu' }).tap()
  await expect(castingRow.getByRole('heading', { name: 'Cast', exact: true })).toBeVisible()
  await expect(castingRow).toContainText('Arcana 14')
  await expect(castingRow.getByRole('button', { name: 'Cast', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open spell calculator' }).tap()
  const english = page.getByRole('dialog', { name: 'Spell Calculator' })
  await expect(english.getByRole('combobox', { name: 'Spell', exact: true })).toHaveValue('freeze')
  await expect(english.getByRole('combobox', { name: 'Delivery', exact: true })).toHaveValue('cone')
  await expect(english.getByRole('status')).toContainText('4 Mana')
  await expect(english.getByText('Exceeds the casting limit.')).toBeVisible()
  expect(await draft()).toEqual(before)
  await page.reload()
  await open.tap()
  await expect(calculator).toContainText('1 / 4')
  expect(await draft()).toEqual(before)
})

test('paga com Drenagem Vital, faz Pausa e restaura o máximo no Descanso', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...buyer, heroClass: 'sorcerer', trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'gust' },
    tracking: { hp: 3, mana: 4, luck: 1, fatigue: 1, inventory: [{ id: 'rations', quantity: 1 }] },
  })
  await page.goto('/#ficha')
  const resources = page.locator('#recursos-jogo')
  const hp = resources.locator('#play-hp-value')
  const mana = resources.locator('#play-mana-value')
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await page.getByRole('button', { name: 'Abrir calculadora de magia' }).tap()
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await expect(calculator.locator('option[value="imbue"], option[value="glyph"]')).toHaveCount(0)
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await calculator.getByRole('button', { name: /Aumentar.*Drenagem Vital/i }).tap()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).tap()
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('button', { name: 'Confirmar resultado' }).tap()
  await expect(hp).toHaveText('2 / 3')
  await expect(mana).toHaveText('3 / 4')
  await page.reload()
  await resources.getByRole('button', { name: 'Pausa', exact: true }).tap()
  await page.getByRole('button', { name: 'Confirmar Pausa' }).tap()
  await expect(hp).toHaveText('3 / 3')
  await expect(mana).toHaveText('3 / 4')
  await resources.getByRole('button', { name: 'Descanso', exact: true }).tap()
  await page.getByRole('button', { name: 'Confirmar Descanso' }).tap()
  await expect(hp).toHaveText('4 / 4')
  await expect(mana).toHaveText('4 / 4')
  const tracking = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(tracking).toMatchObject({ fatigue: 1, luck: 4, inventory: [{ id: 'rations', quantity: 1 }] })
  expect(tracking).not.toHaveProperty('castingHpSpent')
})

test('registra Maldição na Conjuração sem ocupar a concentração', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...buyer, heroClass: 'witch', trainings: { 0: 'brawl', 1: 'detect' },
    perks: { ...buyer.perks, 'class-witch': { id: 'familiar' } },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'gust' },
    tracking: { hp: 4, mana: 4, luck: 4, concentration: ['ward'] },
  })
  await page.goto('/#ficha')
  const card = page.locator('#maleficio-jogo')
  const concentration = page.locator('#concentracao-jogo')
  const spells = page.locator('#magia-jogo')
  await expect(page.locator('#maleficio-jogo + #magia-jogo + #concentracao-jogo')).toBeVisible()
  await expect.poll(async () => {
    const [hex, magic, focus] = await Promise.all([card.boundingBox(), spells.boundingBox(), concentration.boundingBox()])
    return !!hex && !!magic && !!focus && magic.y >= hex.y + hex.height && focus.y >= magic.y + magic.height
  }).toBe(true)
  const open = page.getByRole('button', { name: 'Abrir calculadora de magia' })
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await open.tap()
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).tap()
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Falhou' }).check()
  await expect(review.getByRole('checkbox', { name: 'Aplicar Maldição' })).toHaveCount(0)
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Aplicar Maldição' }).check()
  const confirm = review.getByRole('button', { name: 'Confirmar resultado' })
  await expect(confirm).toBeDisabled()
  await review.getByRole('textbox', { name: 'Inimigo', exact: true }).fill('Sentinela')
  await confirm.tap()
  await expect(card).toContainText('Congelar · Cone')
  await expect(card).toContainText('Sentinela')
  await page.reload()
  await expect(card).toContainText('Congelar · Cone')
  await expect(concentration).toContainText('Escudo Arcano')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.mana)).toBe(2)

  await card.getByRole('button', { name: 'Registrar' }).tap()
  const manual = page.getByRole('dialog', { name: 'Registrar Maldição' })
  await expect(manual.locator('input, select')).toHaveCount(2)
  await manual.getByRole('combobox', { name: 'Feitiço' }).selectOption('sleep')
  await manual.getByRole('textbox', { name: 'Inimigo', exact: true }).fill('Guarda')
  await expect(manual.getByRole('status')).toContainText('O efeito anterior termina')
  await manual.getByRole('button', { name: 'Registrar Maldição' }).tap()
  await expect(card).toContainText('Guarda')
  await expect(card).not.toContainText('Congelar')
  await card.getByRole('button', { name: /Encerrar Maldição/ }).tap()
  await expect(card).toContainText('Nenhum alvo amaldiçoado.')
  await expect(concentration).toContainText('Escudo Arcano')
})

test('Conjura com 1d20, registra Mana uma vez e leva o efeito à concentração', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, choices }))
  }, {
    ...buyer, heroClass: 'wizard', trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'burn', 'class-4': 'gust' },
    tracking: { hp: 4, mana: 4, luck: 4 },
  })
  await page.goto('/#ficha')
  const tracking = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  const open = page.getByRole('button', { name: 'Abrir calculadora de magia' })
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  const cast = calculator.getByRole('button', { name: 'Conjurar', exact: true })
  const confirm = review.getByRole('button', { name: 'Confirmar resultado' })
  const concentration = page.getByRole('region', { name: 'Concentração', exact: true })
  await open.tap()
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('freeze')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await cast.tap()
  await expect(review.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(review.getByLabel('Quantidade de d20', { exact: true })).toHaveText('1')
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(0)
  await expect(confirm).toBeDisabled()
  await review.getByRole('button', { name: 'Rolar', exact: true }).tap()
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(1)
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar' }).check()
  await expect(await tracking()).toMatchObject({ mana: 4 })
  await confirm.tap()
  await expect(concentration).toContainText('Congelar · Cone')
  await expect(concentration.getByRole('listitem').filter({ hasText: 'Congelar · Cone' })).toHaveAttribute('data-tone', 'cold')
  await expect.poll(tracking).toMatchObject({ mana: 2, hp: 4, concentration: ['freeze'], concentrationDeliveries: { freeze: 'cone' } })

  await open.tap()
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('ward')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await cast.tap()
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Falhou' }).check()
  await expect(review.getByRole('checkbox', { name: 'Concentrar' })).toHaveCount(0)
  await expect(review.getByRole('checkbox', { name: 'Gastar 2 Mana' })).toBeChecked()
  await review.getByRole('checkbox', { name: 'Gastar 2 Mana' }).uncheck()
  await confirm.tap()
  await expect(calculator).toBeHidden()
  expect(await tracking()).toMatchObject({ mana: 2, concentration: ['freeze'] })

  await open.tap()
  await cast.tap()
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Falhou' }).check()
  await confirm.tap()
  await expect.poll(tracking).toMatchObject({ mana: 0, concentration: ['freeze'] })
  await page.reload()
  await expect(concentration).toContainText('Congelar · Cone')
})
