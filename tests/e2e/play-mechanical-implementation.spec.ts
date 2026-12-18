import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { Decisions } from '@vagabond/domain/choices'
import { closeNavigation } from './account-navigation'
import { selectChoice } from './selection'
import { advancedPlayClass } from '../fixtures/class-play'

async function openSheet(page: Page, choices: Decisions, theme = 'light') {
  await page.addInitScript(({ choices, theme }) => {
    localStorage.setItem('vagabond-color-mode', theme)
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { choices, theme })
  await page.goto('/#ficha')
}

const tracking = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)

async function calculator(page: Page, spell: string, delivery = 'touch') {
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await dialog.locator('[data-spell-id=' + spell + ']').click()
  await dialog.locator('[data-delivery-id=' + delivery + ']').click()
  return dialog
}

async function resolve(page: Page, action = 'Conjurar') {
  await page.getByRole('button', { name: action, exact: true }).click()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/ })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  return review
}

async function confirm(page: Page) {
  await page.getByRole('dialog', { name: /^Conjurar ·/ }).getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

for (const { width, theme } of [{ width: 1440, theme: 'light' }, { width: 320, theme: 'dark' }]) {
  test('Escudo Arcano e (Des)Acelerar afetam apenas o alvo local e são independentes em ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const hero = advancedPlayClass('wizard', 2)
    await openSheet(page, { ...hero, spells: { 'class-1': 'ward', 'class-2': 'tempo', 'class-3': 'sleep', 'class-4': 'beast' } }, theme)
    const armor = page.locator('#play-armor-value')
    const original = Number(await armor.textContent())
    const speeds = page.locator('#velocidades-jogo')
    const before = await speeds.textContent()
    let dialog = await calculator(page, 'ward')
    await dialog.getByRole('button', { name: 'Em mim' }).click()
    let review = await resolve(page)
    await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
    await confirm(page)
    await expect(armor).toHaveText(String(original + 1))

    dialog = await calculator(page, 'tempo')
    await dialog.getByRole('button', { name: 'Em mim' }).click()
    await dialog.getByRole('button', { name: /Desacelerar · 2 m/ }).click()
    review = await resolve(page)
    await review.getByRole('checkbox', { name: 'Crítico · 1 minuto' }).check()
    await expect(review.getByRole('checkbox', { name: 'Concentrar', exact: true })).toBeDisabled()
    await confirm(page)
    await expect(speeds).not.toHaveText(before!)
    await page.reload()
    await expect(armor).toHaveText(String(original + 1))
    await page.getByRole('button', { name: 'Encerrar concentração em Escudo Arcano' }).click()
    await expect(armor).toHaveText(String(original))
    await expect(speeds).not.toHaveText(before!)
    await page.getByRole('button', { name: 'Encerrar (Des)Acelerar' }).click()
    await expect(speeds).toHaveText(before!)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('Glifo desconta Mana no preparo real e consome o glifo somente ao confirmar o acionamento', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 2)
  await openSheet(page, hero)
  let dialog = await calculator(page, 'burn', 'glyph')
  await dialog.getByRole('button', { name: 'Preparar', exact: true }).click()
  await expect(dialog.getByRole('status')).toContainText('2 Mana')
  await dialog.getByRole('button', { name: 'Confirmar preparo' }).click()
  await expect.poll(async () => (await tracking(page)).mana).toBe(2)
  const trigger = page.getByRole('button', { name: /^Acionar Combustão$/ })
  await trigger.click()
  dialog = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await expect(dialog.getByRole('status')).toContainText('0 Mana')
  await resolve(page, 'Acionar')
  await confirm(page)
  await expect.poll(async () => (await tracking(page)).mana).toBe(2)
  await expect(trigger).toHaveCount(0)
})

test('Soltar a Fera escolhe a forma após sucesso e preserva a Concentração e os PV', async ({ page }, info) => {
  const hero = advancedPlayClass('druid', 6)
  await openSheet(page, { ...hero, tracking: { ...hero.tracking, concentration: ['burn'] } }, 'dark')
  const dialog = await calculator(page, 'polymorph')
  await dialog.getByRole('button', { name: 'Em mim' }).click()
  const review = await resolve(page)
  await expect(review.getByRole('button', { name: 'Confirmar resultado' })).toBeDisabled()
  await review.getByRole('button', { name: 'Escolher uma fera' }).click()
  const picker = page.getByRole('dialog', { name: 'Forma da fera' })
  await expect(page.getByRole('dialog')).toHaveCount(1)
  if (process.env.UI_EQUIPMENT_REVIEW === '1') await page.screenshot({ path: info.outputPath('formas.png'), animations: 'disabled' })
  await picker.locator('[data-choice-id=wolf] .reference-card-choose').click()
  await review.getByRole('checkbox', { name: 'Sou o único alvo · duração contínua' }).check()
  await confirm(page)
  await expect(page.locator('#forma-selvagem-jogo')).toContainText('Lobo')
  await expect(page.locator('#combate')).toContainText('Sobrevivência')
  await expect.poll(async () => await tracking(page)).toMatchObject({
    hp: 4, concentration: ['burn'], wildShape: 'wolf', polymorphEffect: { duration: 'continual', skill: 'survival' },
  })
  await page.reload()
  await expect(page.locator('#forma-selvagem-jogo')).toContainText('Lobo')
  await page.getByRole('button', { name: 'Voltar à forma original' }).click()
  await expect(page.locator('#forma-selvagem-jogo')).not.toContainText('Lobo')
  expect(await tracking(page)).toMatchObject({ hp: 4, concentration: ['burn'] })
})

test('Mestre dos Grimórios ensina e Disciplina Extracurricular registra outro efeito gastando um dado por escolha', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 6)
  await openSheet(page, { ...hero, tracking: { ...hero.tracking, counters: { study: 2 } } })
  await page.getByRole('button', { name: 'Estudar feitiço' }).click()
  const study = page.getByRole('dialog', { name: 'Mestre dos Grimórios' })
  await study.locator('.catalog-chooser-trigger').click()
  await page.getByRole('dialog', { name: 'Feitiço para esta Jornada' }).locator('[data-choice-id=tempo] .reference-card-choose').click()
  await study.getByRole('button', { name: 'Gastar 1 Dado de Estudo' }).click()
  await expect.poll(async () => (await tracking(page)).counters.study).toBe(1)
  await calculator(page, 'tempo')
  const review = await resolve(page)
  await review.getByRole('checkbox', { name: 'Disciplina Extracurricular · 1 Dado de Estudo' }).check()
  await review.getByRole('button', { name: 'Efeito adicional' }).click()
  await page.getByRole('dialog', { name: 'Efeito adicional' }).locator('[data-choice-id=ward] .reference-card-choose').click()
  await confirm(page)
  expect(await tracking(page)).toMatchObject({
    counters: { study: 0 }, lastSupplementalCast: { primary: 'tempo', extra: 'ward' }, temporarySpells: ['tempo'],
  })
  await page.getByRole('button', { name: 'Encerrar feitiços da Jornada' }).click()
  await page.getByRole('dialog',{name:'Encerrar feitiços da Jornada'}).getByRole('button',{name:'Confirmar'}).click()
  await expect(page.locator('#magia-jogo')).not.toContainText('(Des)Acelerar')
})

test('Armadilha de Raízes preserva a Concentração e pode ser encerrada antes de acionar', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, perks: { initial: { id: 'snareroot-trapper' } },
    spells: { ...hero.spells, 'class-4': 'sprout' }, tracking: { ...hero.tracking, concentration: ['ward'] } })
  let dialog = await calculator(page, 'sprout', 'glyph')
  await dialog.getByRole('button', { name: 'Preparar', exact: true }).click()
  await dialog.getByRole('checkbox', { name: /^Armadilha de Raízes/ }).check()
  await expect(dialog.getByRole('status')).toContainText('0 Mana')
  await dialog.getByRole('button', { name: 'Confirmar preparo' }).click()
  await expect.poll(async () => await tracking(page)).toMatchObject({ mana: 4, concentration: ['ward'], snarerootGlyph: true })
  await page.reload()
  const end = page.getByRole('button', { name: 'Encerrar Armadilha de Raízes' })
  await expect(end).toBeVisible()
  await page.getByRole('button', { name: 'Acionar Armadilha de Raízes' }).click()
  dialog = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await expect(dialog.getByRole('button', { name: 'Acionar', exact: true })).toBeEnabled()
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await end.click()
  await expect(end).toHaveCount(0)
  expect(await tracking(page)).toMatchObject({ mana: 4, concentration: ['ward'] })
})

test('Surto Arcano só é oferecido ao acionar a arma vinculada e usa o Teste do ataque', async ({ page }) => {
  const hero = advancedPlayClass('druid', 4)
  await openSheet(page, { ...hero, heroClass: 'magus', spells: { 'class-1': 'burn', 'class-2': 'ward' },
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'right' }],
    tracking: { ...hero.tracking, mana: 4, details: { 'imbued-spell': 'burn', 'imbued-weapon': 'dagger-1' } } })
  const dialog = await calculator(page, 'burn', 'imbue')
  await expect(dialog.getByRole('button', { name: 'Preparar', exact: true })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Registrar preparo manual' })).toHaveCount(0)
  await expect(dialog.getByRole('status')).toContainText('1 Mana')
  await dialog.getByRole('checkbox', { name: /Surto Arcano/ }).check()
  await expect(dialog.getByRole('status')).toContainText('0 Mana')
  await dialog.getByRole('button', { name: 'Acionar preparo', exact: true }).click()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/ })
  await expect(review).toContainText('Use o Teste do ataque que acertou')
  await expect(review.getByRole('button', { name: 'Rolar dados' })).toHaveCount(0)
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await confirm(page)
  expect(await tracking(page)).toMatchObject({ mana: 4, details: { 'imbued-spell': 'burn' } })
})

test('Invocar Animais conserva PV individuais e dispensa o grupo ao encerrar Concentração', async ({ page }, info) => {
  const hero = advancedPlayClass('wizard', 2)
  await openSheet(page, { ...hero, spells: { ...hero.spells, 'class-4': 'beast' } })
  await calculator(page, 'beast')
  const review = await resolve(page)
  await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
  await review.getByRole('button', { name: 'Gerenciar feras invocadas' }).click()
  const selection = page.getByRole('dialog', { name: 'Criaturas conjuradas' })
  await expect(page.getByRole('dialog')).toHaveCount(1)
  if (process.env.UI_EQUIPMENT_REVIEW === '1') await page.screenshot({ path: info.outputPath('criaturas-selecao.png'), animations: 'disabled' })
  for (const id of ['rat', 'rat']) {
    await selection.locator('[data-choice-id=' + id + '] .reference-card-choose').click()
  }
  await expect(selection).toContainText('2/2')
  await expect(selection.locator('.catalog-chooser-inline')).toHaveCount(0)
  await selection.getByRole('button', { name: 'Voltar à resolução' }).click()
  await expect(review.getByRole('button', { name: 'Gerenciar feras invocadas · 2' })).toBeVisible()
  await confirm(page)
  const creatures = page.locator('#criaturas-jogo')
  await expect(creatures.getByText('Feras invocadas')).toBeVisible()
  await expect.poll(async () => (await tracking(page)).creatures?.beasts?.[0].creatures?.length).toBe(2)
  await page.reload()
  await expect(creatures.getByText('Fera invocada', { exact: false })).toHaveCount(2)
  if (process.env.UI_EQUIPMENT_REVIEW === '1') await creatures.screenshot({ path: info.outputPath('criaturas-ficha.png'), animations: 'disabled' })
  await creatures.getByRole('button', { name: 'Encerrar efeito' }).click()
  await expect(creatures).toHaveCount(0)
  expect((await tracking(page)).concentration).not.toContain('beast')
})

test('Toque de Midas mostra o bônus-base e o bônus efetivo no inventário', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 10)
  await openSheet(page, { ...hero, heroClass: 'merchant',
    weapons: [{ item: 'custom-gear-1', grip: '1h', copy: 1, hand: 'right' }],
    tracking: { ...hero.tracking, customInventory: [{
      id: 1, name: 'Sabre da estrela', carried: 1, quantity: 1, slots: 1, note: 'Relíquia da guarda',
      profile: { kind: 'weapon', price: 250, weapon: { skills: ['melee'], damage: 6, die: true, range: 'close', grip: '1h', properties: [] },
        relicProperties: [{ id: 'weapon-bonus', value: 2 }, { id: 'bane', value: 3 }] },
    }] },
  })
  const attacks = page.locator('#combate')
  await expect(attacks).toContainText('d6 + 3')
  const equipment = page.locator('#equipamento-jogo')
  await equipment.locator(':scope > summary').click()
  await equipment.locator('summary').filter({ hasText: 'Sabre da estrela' }).click()
  await expect(equipment).toContainText('Bônus de arma · +3 · base +2 · Toque de Midas')
  await expect(equipment).toContainText('Resolva o grau efetivo na mesa.')
})

test('Artesão Arcano fabrica com 1 Mana após cancelar uma primeira tentativa', async ({ page }) => {
  const hero = advancedPlayClass('alchemist', 4)
  const advances = hero.progress!.advances!.map((advance, index) => index === 1
    ? { ...advance, choices: { ...advance.choices, perk: { id: 'secret-of-mana' } } } : advance)
  await openSheet(page, { ...hero, ancestry: 'elf', elfSkill: 'arcana', spells: { elf: 'burn' },
    perks: { initial: { id: 'arcane-artisan' } }, progress: { ...hero.progress!, advances },
    purchases: [{ id: 'alchemy-tools', quantity: 1 }], tracking: { ...hero.tracking, mana: 2, currency: 300 } })
  const craft = page.locator('#alquimia-jogo').getByRole('button', { name: 'Fabricar' })
  for (const confirm of [false, true]) {
    await craft.click()
    const dialog = page.getByRole('dialog', { name: 'Fabricar' })
    await selectChoice(dialog.getByRole('combobox', { name: 'Fórmula' }), 'acid-basic')
    const submit = dialog.getByRole('button', { name: 'Fabricar', exact: true })
    await expect(submit).toBeDisabled()
    await dialog.getByRole('checkbox', { name: /Substituir 5 pratas/ }).check()
    await expect(submit).toBeEnabled()
    if (confirm) await submit.click()
    else {
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      expect(await tracking(page)).toMatchObject({ mana: 2, currency: 300 })
    }
  }
  await expect.poll(async () => await tracking(page)).toMatchObject({
    mana: 1, currency: 300, inventory: [{ id: 'acid-basic', quantity: 1 }],
  })
})

test('Life-Giver applies only to the eligible English-language casting review', async ({ page }) => {
  const hero = advancedPlayClass('luminary', 10)
  const choices = { ...hero, spells: { ...hero.spells, 'class-1': 'life' } }
  await page.setViewportSize({ width: 390, height: 850 })
  await openSheet(page, choices, 'dark')
  const useEnglish = async () => {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('button', { name: 'EN — English' }).click()
    await closeNavigation(page)
  }
  await useEnglish()
  const reviewForLife = async () => {
    await page.locator('#magia-jogo').getByRole('button', { name: 'Cast', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Cast', exact: true })
    await dialog.getByRole('searchbox', { name: 'Search spells' }).fill('Life')
    await dialog.locator('[data-spell-id=life]').click()
    await dialog.locator('[data-delivery-id=touch]').click()
    await dialog.getByRole('button', { name: 'Cast', exact: true }).click()
    return page.getByRole('dialog', { name: /^Cast ·/ })
  }
  await expect(await reviewForLife()).toContainText('They return with 4 and gain no Fatigue from the spell.')
  await page.evaluate((other) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: other })),
    { ...advancedPlayClass('wizard', 10), spells: { ...advancedPlayClass('wizard', 10).spells, 'class-1': 'life' } })
  await page.reload()
  await useEnglish()
  await expect(await reviewForLife()).not.toContainText('Life-Giver')
})

test('Mira Letal atualiza a faixa de crítico e encerra os acúmulos manualmente', async ({ page }) => {
  const hero = advancedPlayClass('gunslinger', 4)
  await page.setViewportSize({ width: 320, height: 800 })
  await openSheet(page, { ...hero, purchases: [{ id: 'handgun', quantity: 1 }],
    weapons: [{ item: 'handgun', copy: 1, grip: '1h', hand: 'right' }] })
  const attacks = page.locator('#combate')
  const pistol = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Pistola', exact: true }) })
  const deadeye = attacks.getByRole('group', { name: 'Mira Letal' })
  const count = deadeye.locator('output')
  const increase = deadeye.getByRole('button', { name: 'Aumentar Mira Letal' })
  const decrease = deadeye.getByRole('button', { name: 'Diminuir Mira Letal' })
  const reset = deadeye.getByRole('button', { name: 'Zerar Mira Letal' })
  await expect(decrease).toBeDisabled()
  await expect(decrease).toHaveCSS('cursor', 'default')
  await expect(count).toHaveText('0/3')
  const damageDie = await pistol.locator('.play-attack-damage strong').boundingBox()
  for (const control of [increase, decrease, reset]) {
    const bounds = await control.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(24)
    expect(bounds!.width).toBeCloseTo(bounds!.height)
    expect(bounds!.height).toBeLessThanOrEqual(damageDie!.height + 1)
    await expect(control).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  }
  const incrementGap = await increase.evaluate((button) => button.getBoundingClientRect().left - button.previousElementSibling!.getBoundingClientRect().right)
  expect(incrementGap).toBeGreaterThanOrEqual(0)
  expect(incrementGap).toBeLessThan(8)
  const [modifier, counter, resetButton] = await Promise.all([deadeye.boundingBox(), count.boundingBox(), reset.boundingBox()])
  expect(Math.abs(counter!.x + counter!.width / 2 - (modifier!.x + modifier!.width / 2))).toBeLessThan(3)
  expect(resetButton!.x).toBeGreaterThan(counter!.x + counter!.width)
  await expect(deadeye).toHaveCSS('border-inline-start-color', await deadeye.evaluate((element) => {
    const area = document.createElement('span')
    area.style.color = 'var(--c-awareness)'
    element.append(area)
    const color = getComputedStyle(area).color
    area.remove()
    return color
  }))
  await expect(pistol).toContainText('Crítico 19')
  await increase.click()
  await expect(count).toHaveText('1/3')
  await expect(pistol).toContainText('Crítico 18')
  await page.reload()
  await expect(pistol).toContainText('Crítico 18')
  await decrease.click()
  await expect(count).toHaveText('0/3')
  await increase.click()
  await reset.click()
  await expect(pistol).toContainText('Crítico 19')
})

test('Arma Letal habilita explosões da arma e dos dados furtivos somente no Ataque Furtivo', async ({ page }) => {
  const hero = advancedPlayClass('rogue', 10)
  await openSheet(page, { ...hero, purchases: [{ id: 'dagger', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'right' }] }, 'dark')
  const attacks = page.locator('#combate')
  const roller = page.getByRole('dialog', { name: 'Rolar dados' })
  await attacks.getByRole('button', { name: 'Adaga', exact: true }).click()
  await expect(roller.getByRole('button', { name: 'Dado explosivo d4' })).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  const sneak = attacks.getByRole('button', { name: /^Preparar Ataque Furtivo com Adaga/ })
  const sneakBanner = attacks.locator('.play-attack-modifier[data-tone="sneak"]')
  const reflexColor = await page.locator('[data-save="reflex"] .save-icon').evaluate((icon) => getComputedStyle(icon).color)
  await expect(sneakBanner).toHaveCSS('border-inline-start-color', reflexColor)
  await expect(sneak).toHaveCSS('background-color', await sneak.evaluate((element) => {
    const sample = document.createElement('span')
    sample.style.backgroundColor = 'color-mix(in srgb, var(--save-reflex) 13%, var(--paper))'
    element.append(sample)
    const color = getComputedStyle(sample).backgroundColor
    sample.remove()
    return color
  }))
  await sneak.click()
  const dice = roller.getByRole('button', { name: 'Dado explosivo d4' })
  await expect(dice).toHaveCount(2)
  await expect(dice.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(dice.last()).toHaveAttribute('aria-pressed', 'true')
})

test('Potência pré-configura a poção com cura fixa e dado explosivo', async ({ page }) => {
  const hero = advancedPlayClass('alchemist', 8)
  await openSheet(page, { ...hero, purchases: [{ id: 'potion-healing-i', quantity: 1 }] })
  const equipment = page.locator('#equipamento-jogo')
  await equipment.locator(':scope > summary').click()
  await equipment.locator('summary').filter({ hasText: /poção de cura/i }).click()
  await equipment.getByRole('button', { name: 'Potência · d6! + 3' }).click()
  const roller = page.getByRole('dialog', { name: 'Rolar dados' })
  await expect(roller.getByRole('button', { name: 'Dado explosivo d6' })).toHaveAttribute('aria-pressed', 'true')
  await roller.getByRole('button', { name: 'Rolar dados', exact: true }).click()
  await expect(roller.locator('.quick-dice-result')).toContainText('Cura')
})
