import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'
import { openNavigation, switchNavigationLanguage } from './account-navigation'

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
  const open = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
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
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=freeze]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
  await expect(calculator.locator('.casting-outcomes')).toContainText('6 m · 3 quadrados')
  await expect(calculator.locator('.casting-total strong')).toContainText('2 Mana')
  await expect(calculator.getByRole('alert')).toHaveText('Excede a Mana disponível.')
  await expect(calculator.getByRole('button', { name: /Aumentar.*comprimento/i })).toBeDisabled()
  await expect(calculator.getByLabel('Comprimento', { exact: true })).toHaveText('6 m')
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
  await page.locator('#magia-jogo').getByRole('button', { name: 'Cast', exact: true }).tap()
  const english = page.getByRole('dialog', { name: 'Cast', exact: true })
  await expect(english.locator('[data-spell-id=freeze]')).toHaveAttribute('aria-pressed', 'true')
  await expect(english.locator('[data-delivery-id=cone]')).toHaveAttribute('aria-pressed', 'true')
  await expect(english.locator('.casting-total strong')).toContainText('2 Mana')
  await expect(english.getByText('Exceeds available Mana.')).toBeVisible()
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
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).tap()
  await calculator.locator('[data-spell-id=freeze]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
  await calculator.getByRole('button', { name: /Aumentar.*Drenagem Vital/i }).tap()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).tap()
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('button', { name: 'Confirmar resultado' }).tap()
  await expect(hp).toHaveText('2 / 3')
  await expect(mana).toHaveText('3 / 4')
  await page.reload()
  await resources.getByRole('button', { name: 'Descansar', exact: true }).tap()
  await page.getByRole('button', { name: 'Tomar fôlego' }).tap()
  await page.getByRole('button', { name: 'Confirmar fôlego' }).tap()
  await expect(hp).toHaveText('3 / 3')
  await expect(mana).toHaveText('3 / 4')
  await resources.getByRole('button', { name: 'Descansar', exact: true }).tap()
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
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const focus = page.locator('#concentracao-jogo')
  const tracker = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  for (const [delivery, name] of [['imbue', 'Imbuir'], ['glyph', 'Glifo']]) {
    await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).tap()
    await calculator.locator('[data-spell-id=burn]').click()
    await calculator.locator('[data-delivery-id=' + delivery + ']').click()
    await expect(calculator.locator('.casting-stepper')).toHaveCount(0)
    if (delivery === 'imbue') {
      await expect(calculator.getByText('Isso encerra a Concentração anterior.')).toBeVisible()
      await expect(calculator.getByRole('button', { name: 'Preparar', exact: true })).toBeVisible()
      await expect(calculator.getByRole('button', { name: 'Acionar preparo', exact: true })).toHaveCount(0)
    }
    await calculator.getByRole('button', { name: delivery === 'imbue' ? 'Registrar preparo manual' : 'Conjurar', exact: true }).tap()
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
  const open = header.getByRole('button', { name: 'Conjurar', exact: true })
  await expect(card).toHaveCount(0)
  await expect(hex.locator('svg.lucide-skull')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await open.tap()
  await calculator.locator('[data-spell-id=freeze]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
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
  const open = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  const cast = calculator.getByRole('button', { name: 'Conjurar', exact: true })
  const confirm = review.getByRole('button', { name: 'Confirmar resultado' })
  const concentration = page.getByRole('region', { name: 'Concentração', exact: true })
  await open.tap()
  await calculator.locator('[data-spell-id=freeze]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
  await cast.tap()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await review.getByRole('button', { name: 'Voltar à configuração' }).tap()
  await expect(calculator.locator('[data-delivery-id=cone]')).toHaveAttribute('aria-pressed', 'true')
  await expect(await tracking()).toMatchObject({ mana: 4 })
  await cast.tap()
  await expect(review.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(review.getByLabel('Quantidade de d20', { exact: true })).toHaveText('1')
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(0)
  await expect(confirm).toBeDisabled()
  await review.getByRole('button', { name: 'Vantagem', exact: true }).tap()
  await review.getByRole('button', { name: 'Rolar dados', exact: true }).tap()
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(1)
  await expect(review.locator('[data-edge=favor].quick-dice-chip')).toBeVisible()
  await review.getByRole('button', { name: 'Desvantagem', exact: true }).tap()
  await review.getByRole('button', { name: 'Rolar dados', exact: true }).tap()
  await expect(review.locator('[data-edge=hinder].quick-dice-chip')).toBeVisible()
  await expect(confirm).toBeDisabled()
  await review.getByRole('button', { name: 'Voltar à configuração' }).tap()
  await expect(calculator.locator('[data-spell-id=freeze]')).toHaveAttribute('aria-pressed', 'true')
  await expect(await tracking()).toMatchObject({ mana: 4 })
  await cast.tap()
  await expect(review.locator('.quick-dice-result-die')).toHaveCount(0)
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar' }).check()
  await expect(await tracking()).toMatchObject({ mana: 4 })
  await confirm.tap()
  await expect(concentration).toContainText('Congelar · Cone')
  await expect(concentration.getByRole('listitem').filter({ hasText: 'Congelar · Cone' })).toHaveAttribute('data-tone', 'cold')
  await expect.poll(tracking).toMatchObject({ mana: 2, hp: 4, concentration: ['freeze'], concentrationDeliveries: { freeze: 'cone' } })

  await open.tap()
  await calculator.locator('[data-spell-id=ward]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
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

test('amplifica dano em Toque e Remota, preserva escolhas compatíveis e debita uma vez por Conjuração', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...advancedPlayClass('wizard', 3), tracking: { mana: 3, hp: 4 } })
  await page.goto('/#ficha')
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  const open = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
  const cast = calculator.getByRole('button', { name: 'Conjurar', exact: true })
  const mana = page.locator('#play-mana-value')
  const damage = calculator.getByLabel('Dados de dano', { exact: true })
  const extraTarget = calculator.getByLabel('Alvos', { exact: true })

  await open.tap()
  await calculator.locator('[data-spell-id=burn]').tap()
  await calculator.locator('[data-casting-mode=damage]').tap()
  await expect(calculator.locator('.casting-total strong')).toHaveText('0 Mana')
  await expect(calculator.locator('.casting-outcomes')).toContainText('1d6')
  await expect(extraTarget).toHaveCount(0)
  await calculator.getByRole('button', { name: /Aumentar.*Dados adicionais de dano/i }).tap()
  await expect(calculator.locator('.casting-outcomes')).toContainText('2d6')
  await calculator.locator('[data-delivery-id=remote]').tap()
  await expect(damage).toHaveText('2d6')
  await expect(extraTarget).toHaveText('1')
  await calculator.getByRole('button', { name: /Aumentar.*Alvos adicionais/i }).tap()
  await expect(calculator.locator('.casting-outcomes')).toContainText('Alvos · 2')
  await expect(calculator.locator('.casting-total strong')).toHaveText('2 Mana')
  await expect(mana).toContainText(/^3 /)
  await expect(page.locator('.casting-rule-view')).toHaveCount(0)
  await calculator.getByText('Diagrama da entrega').tap()
  await expect(page.locator('.spell-calculator-dialog .guide-diagram')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar à configuração' }).tap()
  await calculator.getByText('Descrição do feitiço').tap()
  await expect(page.locator('.casting-rule-view .spell-text')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar à configuração' }).tap()
  const viewport = page.viewportSize()!
  const castBounds = (await cast.boundingBox())!
  expect(castBounds.y + castBounds.height).toBeLessThanOrEqual(viewport.height)

  const confirmCast = async () => {
    await cast.tap()
    await expect(review.locator('.quick-dice-result-die')).toHaveCount(0)
    await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
    await review.getByRole('radio', { name: 'Funcionou' }).check()
    await review.getByRole('button', { name: 'Confirmar resultado' }).tap()
    await expect(calculator).toBeHidden()
  }
  await confirmCast()
  await expect(mana).toContainText(/^1 /)
  await open.tap()
  await calculator.locator('[data-delivery-id=touch]').tap()
  await expect(damage).toHaveText('2d6')
  await expect(extraTarget).toHaveCount(0)
  await expect(calculator.locator('.casting-total strong')).toHaveText('1 Mana')
  await confirmCast()
  await expect(mana).toContainText(/^0 /)
  await open.tap()
  await expect(cast).toBeDisabled()
  await expect(calculator.getByRole('alert')).toHaveText('Excede a Mana disponível.')
  await calculator.getByRole('button', { name: /Diminuir.*Dados adicionais de dano/i }).tap()
  await expect(calculator.locator('.casting-total strong')).toHaveText('0 Mana')
  await confirmCast()
  await expect(mana).toContainText(/^0 /)
  await open.tap()
  await calculator.locator('[data-spell-id=ward]').tap()
  await expect(damage).toHaveCount(0)
  await expect(calculator.locator('[data-casting-mode=effect]')).toHaveCount(0)
})
test('aplica a afinidade élfica em uma entrega e mantém a Conjuração disponível com zero Mana', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...advancedPlayClass('barbarian', 1),
    ancestry: 'elf', elfSkill: 'arcana', spells: { elf: 'zap' }, tracking: { mana: 0, hp: 4 },
  })
  await page.goto('/#ficha')
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).tap()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const cast = calculator.getByRole('button', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=zap]').tap()
  await calculator.locator('[data-delivery-id=cube]').tap()
  await expect(cast).toBeDisabled()
  await calculator.getByRole('checkbox', { name: /disponível.*Desconto|disponível.*Mana/i }).check()
  await expect(calculator.locator('.casting-summary-facts')).toContainText('−1')
  await expect(calculator.locator('.casting-total strong')).toHaveText('0 Mana')
  await cast.tap()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('button', { name: 'Confirmar resultado' }).tap()
  await expect(calculator).toBeHidden()
  const mana = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.mana)
  expect(mana ?? 0).toBe(0)
})
test('resolve uma Conjuração em inglês no tema escuro e cancela antes de pagar', async ({ page }, info) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-color-mode', 'dark')
    if (!localStorage.getItem('vagabond-character-draft')) {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }
  }, { ...advancedPlayClass('wizard', 3), tracking: { mana: 3, hp: 4 } })
  await page.goto('/#ficha')
  await expect(page.locator('.masthead')).toBeVisible()
  await switchNavigationLanguage(page)
  const open = page.locator('#magia-jogo').getByRole('button', { name: 'Cast', exact: true })
  await open.tap()
  const calculator = page.getByRole('dialog', { name: 'Cast', exact: true })
  await calculator.locator('[data-spell-id=burn]').tap()
  await calculator.locator('[data-delivery-id=cone]').tap()
  if (process.env.UI_EQUIPMENT_REVIEW === '1') await page.screenshot({ path: info.outputPath('spell-calculator-en-dark.png'), animations: 'disabled' })
  await calculator.getByRole('button', { name: 'Cast', exact: true }).tap()
  const review = page.getByRole('dialog', { name: 'Cast · Burn' })
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(review.locator('.casting-check')).toContainText('Arcana')
  await review.getByRole('button', { name: 'Resolve without rolling' }).tap()
  await review.getByRole('radio', { name: 'Failed' }).check()
  await expect(review.getByRole('button', { name: 'Confirm result' })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(review).toBeHidden()
  await expect(open).toBeFocused()
  await expect(page.locator('#play-mana-value')).toContainText(/^3 /)
})

for (const { viewport, theme } of [
  { viewport: { width: 1440, height: 900 }, theme: 'dark' },
  { viewport: { width: 320, height: 480 }, theme: 'light' },
]) {
  test.describe(`Rolador contextual · ${theme} · ${viewport.width}`, () => {
    test.use({ viewport, hasTouch: viewport.width < 500, isMobile: viewport.width < 500 })

    test('reutiliza todos os dados e mantém os resultados na etapa de resolução', async ({ page }) => {
      await page.addInitScript((choices) => {
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }, {
        ...advancedPlayClass('wizard', 3),
        spells: { 'class-1': 'burn', 'class-2': 'freeze' },
        tracking: { hp: 4, mana: 4 },
      })
      await page.addInitScript((mode) => localStorage.setItem('vagabond-color-mode', mode), theme)
      await page.goto('/#ficha')
      await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
      const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
      await calculator.locator('[data-spell-id=freeze]').click()
      await calculator.locator('[data-delivery-id=touch]').click()
      const simpleBox = (await calculator.boundingBox())!
      await calculator.locator('[data-spell-id=burn]').click()
      await calculator.locator('[data-delivery-id=line]').click()
      const combinedMode = calculator.locator('[data-casting-mode=both]')
      if (viewport.width >= 700) {
        await calculator.locator('[data-casting-mode=damage]').click()
        await page.keyboard.press('Tab')
        await expect(combinedMode).toBeFocused()
        await expect(combinedMode).toHaveCSS('outline-width', '2px')
        await calculator.locator('[data-casting-mode=damage]').click()
      }
      await combinedMode.click()
      if (viewport.width >= 700) await expect(combinedMode).toHaveCSS('outline-style', 'none')
      await expect(calculator.getByLabel('Largura', { exact: true })).toHaveText('2 m')
      await expect(calculator.locator('.casting-outcomes')).toContainText('1d6')
      const complexBox = (await calculator.boundingBox())!
      expect(complexBox.width).toBe(simpleBox.width)
      if (viewport.width >= 700) {
        expect(complexBox.width).toBeGreaterThanOrEqual(650)
        expect(complexBox.width).toBeLessThanOrEqual(720)
        expect(simpleBox.height).toBeLessThanOrEqual(440)
        expect(complexBox.height).toBeLessThanOrEqual(620)
        expect(await calculator.locator('.MuiDialogContent-root').evaluate((node) =>
          node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1)
      }
      const descriptionButton = calculator.getByRole('button', { name: 'Descrição do feitiço' })
      const diagramButton = calculator.getByRole('button', { name: 'Diagrama da entrega', exact: true })
      await expect(calculator.locator('.casting-spells .casting-selection-heading')).toContainText('Descrição do feitiço')
      await expect(calculator.locator('.casting-deliveries .casting-selection-heading')).toContainText('Diagrama da entrega')
      await descriptionButton.click()
      await expect(page.getByRole('dialog')).toHaveCount(1)
      await expect(descriptionButton).toBeHidden()
      const description = page.locator('.casting-rule-view [data-editorial-spell]')
      await expect(description).toBeVisible()
      await expect(description.locator('[data-spell-fact=duration]')).toBeVisible()
      await expect(description).toContainText('Fogo')
      expect((await page.getByRole('dialog').boundingBox())!.width).toBe(complexBox.width)
      await expect(page.getByRole('button', { name: 'Voltar à configuração' })).toBeInViewport()
      const inspection = page.locator('.casting-rule-view')
      await expect(inspection).toBeVisible()
      if (viewport.width >= 700) {
        await page.keyboard.press('Escape')
        await expect(inspection).toHaveCount(0)
        await expect(descriptionButton).toBeFocused()
      } else {
        await page.getByRole('button', { name: 'Voltar à configuração' }).click()
      }
      await diagramButton.click()
      await expect(page.getByRole('img', { name: 'A área segue em faixa reta a partir do conjurador.' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Voltar à configuração' })).toBeInViewport()
      expect((await page.getByRole('dialog').boundingBox())!.width).toBe(complexBox.width)
      await page.getByRole('button', { name: 'Voltar à configuração' }).click()
      await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()

      const review = page.getByRole('dialog', { name: 'Conjurar · Combustão' })
      await expect(page.getByRole('dialog')).toHaveCount(1)
      const dieTypes = review.getByRole('group', { name: 'Tipos de dado' })
      await expect(dieTypes.getByRole('button')).toHaveCount(8)
      await expect(dieTypes.getByRole('button', { name: 'd20', exact: true })).toHaveAttribute('aria-pressed', 'true')
      await dieTypes.getByRole('button', { name: 'd6', exact: true }).click()
      await review.getByRole('button', { name: 'Aumentar quantidade de d6' }).click()
      const exploding = review.getByRole('button', { name: 'Dado explosivo d6' })
      await exploding.click()
      await expect(exploding).toHaveAttribute('aria-pressed', 'true')
      await review.getByRole('button', { name: 'Desvantagem', exact: true }).click()
      await page.evaluate(() => { Math.random = () => 0 })
      await review.getByRole('button', { name: 'Rolar dados', exact: true }).click()

      const result = review.locator('.casting-review-result')
      const tray = review.locator('.casting-review-roller .quick-dice-result')
      await expect(tray.locator('.quick-dice-chip[data-sides="6"]')).toHaveCount(2)
      await expect(tray.locator('.quick-dice-chip[data-edge=hinder]')).toHaveCount(1)
      await expect(result.locator('.quick-dice-result')).toHaveCount(0)
      await expect(review.locator('.casting-check')).toContainText(/Arcanismo.*Dificuldade.*Mana/)
      const rollerBox = (await review.locator('.casting-review-roller').boundingBox())!
      const resultBox = (await result.boundingBox())!
      if (viewport.width >= 500) expect(resultBox.x).toBeGreaterThan(rollerBox.x + rollerBox.width)
      else expect(resultBox.y).toBeGreaterThan(rollerBox.y + rollerBox.height)
      const successBox = (await review.locator('[data-outcome=success]').boundingBox())!
      const failureBox = (await review.locator('[data-outcome=failure]').boundingBox())!
      expect(Math.abs((successBox.x + failureBox.x + failureBox.width) / 2 - (resultBox.x + resultBox.width / 2))).toBeLessThan(2)
      const success = review.getByRole('radio', { name: 'Funcionou' })
      const failure = review.getByRole('radio', { name: 'Falhou' })
      const confirm = review.getByRole('button', { name: 'Confirmar resultado' })
      await expect(tray.locator('.quick-dice-chip[data-total] .quick-dice-chip-value')).toHaveText('0')
      await expect(success).not.toBeChecked()
      await expect(failure).not.toBeChecked()
      await expect(confirm).toBeDisabled()
      expect(await review.locator('.casting-outcome-choices label').evaluateAll((choices) =>
        new Set(choices.map((choice) => getComputedStyle(choice).color)).size)).toBe(1)
      await success.click()
      await expect(success).toBeChecked()
      await expect(confirm).toBeEnabled()
      if (viewport.width >= 700) {
        await expect(review.locator('[data-outcome=success]')).toHaveCSS('outline-style', 'none')
        await success.press('ArrowRight')
        await expect(failure).toBeFocused()
        await expect(review.locator('[data-outcome=failure]')).toHaveCSS('outline-width', '2px')
      } else {
        await failure.check()
      }
      await expect(failure).toBeChecked()
      await expect(confirm).toBeEnabled()
      await review.getByRole('button', { name: 'Voltar à configuração' }).click()
      await expect(calculator.locator('[data-spell-id=burn]')).toHaveAttribute('aria-pressed', 'true')
      await expect(calculator.locator('[data-delivery-id=line]')).toHaveAttribute('aria-pressed', 'true')
    })
  })
}
test('cobra a Concentração de Escudo Arcano pelos alvos mantidos', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript(choices => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, hero)
  await page.goto('/#ficha')
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=ward]').click()
  await calculator.locator('[data-delivery-id=remote]').click()
  await calculator.getByRole('button', { name: /Aumentar.*Alvos adicionais/i }).click()
  await expect(calculator.locator('.casting-total strong')).toHaveText('1 Mana')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
  await expect(review).toContainText('Concentração por rodada · 1 Mana')
  const unwilling = review.getByRole('checkbox', { name: 'Há alvo involuntário' })
  await unwilling.check()
  await expect(review).toContainText('Concentração por rodada · 2 Mana e Teste de Conjuração')
  await unwilling.uncheck()
  await review.getByRole('button', { name: 'Diminuir alvos em Concentração' }).click()
  await expect(review).toContainText('Concentração por rodada · 0 Mana')
  await review.getByRole('button', { name: 'Aumentar alvos em Concentração' }).click()
  await page.screenshot({ path: test.info().outputPath('concentracao.png'), animations: 'disabled' })
  await review.getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking))
    .toMatchObject({ mana: 2, concentration: ['ward'] })
})

test('registra efeitos em si e no inventário sem ocupar a vaga de habilidade de Mente Múltipla', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 2)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'dagger', quantity: 2 }],
    spells: { 'class-1': 'bless', 'class-2': 'enchant', 'class-3': 'fade', 'class-4': 'ward' },
    tracking: { ...hero.tracking, concentration: ['ability-telepath'] },
  })
  await page.goto('/#ficha')
  const focus = page.getByRole('region', { name: 'Concentração', exact: true })
  await expect(focus.getByText('0/2')).toBeVisible()
  const magic = page.locator('#magia-jogo')
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  const targets = calculator.getByRole('group', { name: 'Registrar efeito' })
  const openSpell = async (id: string, self = false) => {
    await magic.getByRole('button', { name: 'Conjurar', exact: true }).click()
    await calculator.locator(`[data-spell-id=${id}]`).click()
    if (self) await targets.getByRole('button', { name: 'Em mim' }).click()
  }
  const confirm = async (result: 'Funcionou' | 'Falhou', concentrate = false) => {
    await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
    await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
    await review.getByRole('radio', { name: result }).check()
    if (concentrate) await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
    await review.getByRole('button', { name: 'Confirmar resultado' }).click()
  }
  await openSpell('bless', true)
  await expect(targets.getByRole('button', { name: 'Em mim' })).toHaveAttribute('aria-pressed', 'true')
  expect(await targets.getByRole('button').evaluateAll((buttons) =>
    new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top))).size)).toBe(1)
  await confirm('Funcionou', true)
  await expect(focus.getByText('1/2')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Resistências', exact: true })).toContainText('+d4 em Testes de Resistência')

  await openSpell('fade', true)
  await confirm('Falhou')
  const conditions = page.getByRole('region', { name: 'Estados', exact: true })
  await expect(conditions.getByRole('button', { name: 'Invisível', exact: true })).toHaveCount(0)
  await openSpell('fade')
  await expect(targets.getByRole('button', { name: 'Outro alvo' })).toHaveAttribute('aria-pressed', 'true')
  await confirm('Funcionou')
  await expect(conditions.getByRole('button', { name: 'Invisível', exact: true })).toHaveCount(0)
  await openSpell('fade', true)
  await confirm('Funcionou', true)
  await expect(focus.getByText('2/2')).toBeVisible()
  await expect(conditions.getByRole('button', { name: 'Invisível', exact: true })).toBeVisible()
  await page.reload()
  await expect(focus.getByText('2/2')).toBeVisible()
  await conditions.getByRole('button', { name: 'Remover Invisível' }).click()
  await expect(focus.getByText('1/2')).toBeVisible()
  await openSpell('fade', true)
  await confirm('Funcionou', true)
  await expect(focus.getByText('2/2')).toBeVisible()
  await openSpell('ward')
  await confirm('Falhou')
  await expect(conditions.getByRole('button', { name: 'Invisível', exact: true })).toHaveCount(0)
  await expect(focus.getByText('1/2')).toBeVisible()
  await expect(focus.getByRole('button', { name: /encerrar concentração em.*telepat/i })).toBeVisible()

  await openSpell('enchant')
  await targets.getByRole('button', { name: 'Adaga', exact: true }).click()
  await calculator.getByRole('button', { name: 'Aumentar · Cópia' }).click()
  await expect(calculator.getByRole('spinbutton', { name: 'Cópia' })).toHaveValue('2')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await confirm('Funcionou')
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await expect(inventory.getByText('Encantar · Relíquia temporária', { exact: true })).toBeVisible()
  await conditions.getByRole('button', { name: 'Encerrar Encantar' }).click()
  await expect(inventory.getByText('Encantar · Relíquia temporária', { exact: true })).toHaveCount(0)
  await expect(focus.getByText('1/2')).toBeVisible()

  await focus.getByRole('button', { name: /encerrar concentração em bênção/i }).click()
  await openSpell('bless')
  await targets.getByRole('button', { name: 'Adaga', exact: true }).click()
  await confirm('Funcionou')
  await expect(inventory.getByText('Bênção · Prateada', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Resistências', exact: true })).not.toContainText('+d4 em Testes de Resistência')

  await page.setViewportSize({ width: 1440, height: 900 })
  await openSpell('ward', true)
  await expect(targets.getByRole('button', { name: 'Em mim' })).toHaveAttribute('aria-pressed', 'true')
  await expect(calculator.getByRole('button', { name: 'Conjurar', exact: true })).toBeEnabled()
})
for (const { theme, viewport } of [
  { theme: 'light', viewport: { width: 1440, height: 900 } },
  { theme: 'dark', viewport: { width: 320, height: 480 } },
] as const) {
  test.describe(`Alvos contextuais · ${theme} · ${viewport.width}`, () => {
    test.use({ viewport, hasTouch: viewport.width < 500, isMobile: viewport.width < 500 })

    test('registra um alvo local sem limitar a área e usa a lista personalizada para muitas armas', async ({ page }) => {
      await page.addInitScript(({ choices, mode }) => {
        localStorage.setItem('vagabond-color-mode', mode)
        localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
      }, {
        choices: {
          ...advancedPlayClass('wizard', 2),
          purchases: ['dagger', 'handgun', 'longsword', 'mace', 'shortsword', 'backpack'].map((id) => ({ id, quantity: 1 })),
          spells: { 'class-1': 'bless', 'class-2': 'enchant', 'class-3': 'fade', 'class-4': 'ward' },
        },
        mode: theme,
      })
      await page.goto('/#ficha')
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
      await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
      const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
      const targets = calculator.getByRole('group', { name: 'Registrar efeito' })
      const other = targets.getByRole('button', { name: 'Outro alvo' })
      const self = targets.getByRole('button', { name: 'Em mim' })
      const equipment = targets.getByRole('combobox', { name: 'Equipamento' })
      const chooseSpell = (id: string) => calculator.locator(`[data-spell-id=${id}]`).click()
      const chooseDelivery = (id: string) => calculator.locator(`[data-delivery-id=${id}]`).click()

      await chooseSpell('bless')
      await chooseDelivery('touch')
      await expect(other).toHaveAttribute('aria-pressed', 'true')
      await expect(targets.locator('select')).toHaveCount(0)
      await expect(targets.getByRole('button', { name: 'Adaga' })).toHaveCount(0)
      await equipment.click()
      const menu = page.getByRole('listbox')
      await expect(menu.getByRole('option', { name: 'Adaga', exact: true })).toBeVisible()
      await expect(menu.getByRole('option', { name: 'Mochila', exact: true })).toHaveCount(0)
      const menuBounds = (await menu.boundingBox())!
      expect(menuBounds.x + menuBounds.width).toBeLessThanOrEqual(viewport.width)
      await menu.getByRole('option', { name: 'Adaga', exact: true }).click()
      await expect(other).toHaveAttribute('aria-pressed', 'false')
      await expect(equipment).toContainText('Adaga')
      if (viewport.width >= 700) {
        expect((await calculator.boundingBox())!.width).toBeLessThanOrEqual(720)
        expect(await calculator.locator('.MuiDialogContent-root').evaluate((node) =>
          node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width)

      await chooseDelivery('cone')
      await expect(targets).toHaveCount(0)
      await chooseDelivery('glyph')
      await expect(targets).toHaveCount(0)
      await chooseDelivery('remote')
      await expect(targets).toHaveCount(0)
      await calculator.getByRole('button', { name: /Aumentar.*Alvos adicionais/i }).click()
      await expect(calculator.locator('.casting-outcomes')).toContainText('Alvos · 2')

      await chooseSpell('ward')
      await chooseDelivery('touch')
      await expect(other).toHaveAttribute('aria-pressed', 'true')
      await expect(self).toBeVisible()
      await expect(equipment).toHaveCount(0)
      await chooseSpell('fade')
      await expect(equipment).toHaveCount(0)
      await expect(self).toHaveAttribute('aria-pressed', 'false')
      await chooseSpell('enchant')
      await expect(self).toHaveCount(0)
      await selectChoice(equipment, 'backpack')
      await expect(equipment).toContainText('Mochila')

      await chooseSpell('bless')
      await chooseDelivery('aura')
      await expect(other).toHaveAttribute('aria-pressed', 'true')
      await self.click()
      await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
      const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
      await expect(review.locator('.casting-check')).toContainText('Registrar efeito · Em mim')
      await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
      await review.getByRole('radio', { name: 'Funcionou' }).check()
      await expect(review).toContainText('Resolva os demais alvos na mesa.')
      const resistance = page.locator('#resistencias-jogo')
      await expect(resistance).not.toContainText('+d4 em Testes de Resistência')
      await review.getByRole('button', { name: 'Confirmar resultado' }).click()
      await expect(resistance).toContainText('+d4 em Testes de Resistência')
    })
  })
}
