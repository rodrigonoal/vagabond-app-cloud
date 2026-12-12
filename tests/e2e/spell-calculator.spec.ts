import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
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
  const roller = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
  await expect(roller.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await roller.getByRole('button', { name: 'Fechar rolador' }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await open.tap()
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço' }), 'freeze')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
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
  await expect(castingRow.getByRole('button', { name: 'Cast', exact: true })).toHaveAttribute('title', 'Open Cast in the dice roller')
  await page.getByRole('button', { name: 'Open spell calculator' }).tap()
  const english = page.getByRole('dialog', { name: 'Spell Calculator' })
  await expectChoice(english.getByRole('combobox', { name: 'Spell', exact: true }), 'freeze')
  await expectChoice(english.getByRole('combobox', { name: 'Delivery', exact: true }), 'cone')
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
  await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'freeze')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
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

test('registra Imbuir e Glifo em Concentração sem abrir rolagem nem gastar Mana', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...advancedPlayClass('wizard', 1), tracking: { mana: 0, hp: 4, concentration: ['sleep'] } })
  await page.goto('/#ficha')
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  const focus = page.locator('#concentracao-jogo')
  const tracker = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  for (const [delivery, name] of [['imbue', 'Imbuir'], ['glyph', 'Glifo']]) {
    await page.getByRole('button', { name: 'Abrir calculadora de magia' }).tap()
    await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'burn')
    await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), delivery)
    await expect(calculator.getByRole('spinbutton')).toHaveCount(0)
    if (delivery === 'imbue') await expect(calculator.getByRole('status')).toContainText('encerra a Concentração anterior')
    await calculator.getByRole('button', { name: 'Conjurar', exact: true }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(focus).toContainText(`Combustão · ${name}`)
    await expect.poll(tracker).toMatchObject({ mana: 0, hp: 4, concentration: ['burn'], concentrationDeliveries: { burn: delivery } })
  }
  await page.reload()
  await expect(focus).toContainText('Combustão · Glifo')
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
  const header = spells.locator('.section-heading')
  const hex = header.getByRole('button', { name: 'Amaldiçoar', exact: true })
  const open = header.getByRole('button', { name: 'Abrir calculadora de magia' })
  await expect(card).toHaveCount(0)
  await expect(hex.locator('svg.lucide-skull')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await open.tap()
  await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'freeze')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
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
  await expect(card.getByText('Alvo amaldiçoado', { exact: true })).toBeVisible()
  await expect(card.getByText('Sentinela', { exact: true })).toBeVisible()
  const effects = card.locator('details')
  const summary = effects.getByText('Efeitos da Maldição', { exact: true })
  const activeSpells = card.locator('.play-hex-active')
  await expect(activeSpells).toHaveText('Congelar')
  await expect(effects.getByRole('list')).toBeHidden()
  await summary.tap()
  await expect(effects.getByText('Congelar · Cone', { exact: true })).toBeVisible()
  await expect(effects.locator('.mechanics-list').getByRole('listitem')).toHaveText(['O efeito fica contínuo, sem Concentração. Termina se você trocar de alvo, morrer ou o encerrar.'])
  await expect(effects.getByRole('button', { name: 'Concentração', exact: true })).toBeVisible()
  await summary.tap()
  await expect(effects.getByRole('list')).toBeHidden()
  await expect(card).not.toContainText('Efeitos contínuos sem Concentração')
  await expect(card.getByRole('button', { name: 'Transferir Maldição' })).toHaveCount(0)
  await expect(page.locator('#maleficio-jogo + #concentracao-jogo + #magia-jogo')).toBeVisible()
  await page.reload()
  await expect(activeSpells).toHaveText('Congelar')
  await expect(concentration).toContainText('Escudo Arcano')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.mana)).toBe(2)

  await hex.tap()
  const manual = page.getByRole('dialog', { name: 'Registrar Maldição' })
  await expect(manual.locator('input, select')).toHaveCount(2)
  await selectChoice(manual.getByRole('combobox', { name: 'Feitiço' }), 'sleep')
  await manual.getByRole('textbox', { name: 'Inimigo', exact: true }).fill('Guarda')
  await expect(manual.getByRole('status')).toContainText('O efeito anterior termina')
  await manual.getByRole('button', { name: 'Registrar Maldição' }).tap()
  await expect(card).toContainText('Guarda')
  await expect(card).not.toContainText('Congelar')
  await card.getByRole('button', { name: 'Encerrar Maldição', exact: true }).tap()
  await expect(card).toHaveCount(0)
  await expect(concentration).toContainText('Escudo Arcano')
  await hex.tap()
  await selectChoice(manual.getByRole('combobox', { name: 'Feitiço' }), 'freeze')
  await manual.getByRole('textbox', { name: 'Inimigo', exact: true }).fill('Sentinela')
  await manual.getByRole('button', { name: 'Registrar Maldição' }).tap()
  await expect(card).toContainText('Sentinela')
})

test.describe('Maldição no desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false })

  test('transfere Maldição com Rancor ao registrar um feitiço em outro inimigo', async ({ page }) => {
    const hero = advancedPlayClass('wizard', 4)
    await page.addInitScript((choices) => {
      const key = 'vagabond-character-draft'
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
    }, {
      ...hero, heroClass: 'witch', perks: { ...hero.perks, 'class-witch': { id: 'familiar' } },
      tracking: { ...hero.tracking, hex: { target: 'Sentinela', effects: [{ spellId: 'ward', delivery: 'cone' }] } },
    })
    await page.goto('/#ficha')
    const card = page.locator('[data-play-panel="hex"] #maleficio-jogo')
    const header = page.locator('#magia-jogo .section-heading')
    await expect(header.getByRole('button')).toHaveCount(2)
    await expect(header.getByRole('button', { name: 'Amaldiçoar' })).toBeVisible()
    const fitsHeader = header.evaluate((heading) => {
      const bounds = heading.getBoundingClientRect()
      return Array.from(heading.querySelectorAll('button')).every((button) => {
        const rect = button.getBoundingClientRect()
        return rect.left >= bounds.left && rect.right <= bounds.right
      })
    })
    expect(await fitsHeader).toBe(true)
    const transfer = card.getByRole('button', { name: 'Transferir Maldição' })
    const buttons = card.locator('.section-heading').getByRole('button')
    await expect(buttons).toHaveCount(2)
    const end = buttons.last()
    await expect(end).toHaveAccessibleName('Encerrar Maldição')
    const effects = card.locator('details')
    await effects.getByText('Efeitos da Maldição', { exact: true }).click()
    const rules = effects.locator('.mechanics-list').getByRole('listitem')
    await expect(rules).toHaveCount(3)
    await expect(rules.filter({ hasText: 'Contracorrente' })).toContainText('+1')
    await expect(rules.filter({ hasText: 'Rancor' })).toContainText('Até 2 Feitiços contínuos')
    const activeSpells = card.locator('.play-hex-active')
    await expect(activeSpells).toHaveText('Escudo Arcano')
    const dialog = page.getByRole('dialog', { name: 'Transferir Maldição' })
    const target = dialog.getByRole('textbox', { name: 'Inimigo' })
    const spell = dialog.getByRole('combobox', { name: 'Feitiço' })
    const confirm = dialog.getByRole('button', { name: 'Transferir Maldição' })
    await transfer.click()
    await target.fill('Guarda')
    await expect(confirm).toBeDisabled()
    await target.fill('sentinela')
    await selectChoice(spell, 'sleep')
    await expect(dialog.getByRole('status')).toContainText('Escolha um alvo diferente')
    await expect(confirm).toBeDisabled()
    await target.fill('Guarda')
    await expect(confirm).toBeEnabled()
    await confirm.click()
    await expect(card).toContainText('Guarda')
    await expect(card).toContainText('Escudo Arcano · Cone')
    await expect(activeSpells).toHaveText('Escudo Arcano - Sono')
    await transfer.click()
    await target.fill('Vigia')
    await selectChoice(spell, 'burn')
    await expect(dialog.getByRole('status')).toContainText('Limite de efeitos atingido')
    await expect(confirm).toBeDisabled()
    await page.keyboard.press('Escape')
    await page.reload()
    await expect(card).toContainText('Guarda')
    await expect(activeSpells).toHaveText('Escudo Arcano - Sono')
    await end.click()
    await expect(card).toHaveCount(0)
    await page.reload()
    await expect(card).toHaveCount(0)
  })
})

test('mostra apenas os efeitos da Maldição desbloqueados no nível do Bruxo', async ({ page }) => {
  await page.goto('/#ficha')
  const card = page.locator('#maleficio-jogo')
  for (const { level, bonus, limit, cruelty } of [
    { level: 6, bonus: 2, limit: 2, cruelty: false },
    { level: 10, bonus: 3, limit: 3, cruelty: true },
  ]) {
    const hero = advancedPlayClass('wizard', level)
    await page.evaluate((choices) => {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }, { ...hero, heroClass: 'witch', perks: { ...hero.perks, 'class-witch': { id: 'familiar' } },
      tracking: { ...hero.tracking, hex: { target: 'Sentinela', effects: [{ spellId: 'ward' }] } },
    })
    await page.reload()
    const effects = card.locator('details')
    await expect(effects.getByRole('list')).toBeHidden()
    await effects.getByText('Efeitos da Maldição', { exact: true }).tap()
    const rules = effects.locator('.mechanics-list').getByRole('listitem')
    await expect(rules.filter({ hasText: 'Contracorrente' })).toContainText(`+${bonus} no dano dos efeitos de Feitiços e no nível efetivo`)
    await expect(rules.filter({ hasText: 'Rancor' })).toContainText(`Até ${limit} Feitiços contínuos`)
    await expect(rules.filter({ hasText: /Vínculo de Almas/i })).toContainText('Uma vez por Ação')
    const miseryBusiness = rules.filter({ hasText: 'Crueldade' })
    if (cruelty) await expect(miseryBusiness).toContainText('Fraqueza ao dano que você causar')
    else await expect(miseryBusiness).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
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
  await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'freeze')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
  await cast.tap()
  await expect(review.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(review.getByLabel('Quantidade de d20', { exact: true })).toHaveText('1')
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(0)
  await expect(confirm).toBeDisabled()
  await review.getByRole('button', { name: 'Rolar dados', exact: true }).tap()
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(1)
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar' }).check()
  await expect(await tracking()).toMatchObject({ mana: 4 })
  await confirm.tap()
  await expect(concentration).toContainText('Congelar · Cone')
  await expect(concentration.getByRole('listitem').filter({ hasText: 'Congelar · Cone' })).toHaveAttribute('data-tone', 'cold')
  await expect.poll(tracking).toMatchObject({ mana: 2, hp: 4, concentration: ['freeze'], concentrationDeliveries: { freeze: 'cone' } })

  await open.tap()
  await selectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'ward')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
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
