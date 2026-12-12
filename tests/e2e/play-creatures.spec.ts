import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import type { Decisions } from '@vagabond/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'

async function openSheet(page: Page, choices: Decisions) {
  await page.addInitScript((fixture) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: fixture }))
  }, choices)
  await page.goto('/#ficha')
}

function creatureCatalog(page: Page) {
  return page.getByRole('dialog').and(page.locator('.catalog-chooser-dialog [role="dialog"]'))
}

async function chooseCreature(page: Page, field: Locator, id: string) {
  await field.locator('.catalog-chooser-trigger').click()
  await creatureCatalog(page).locator('[data-choice-id="' + id + '"] .reference-card-choose').click()
  await expect(creatureCatalog(page)).toBeHidden()
}

test('registra um companheiro e preserva os PV ajustados na ficha móvel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  const hero = advancedPlayClass('vanguard', 1)
  await openSheet(page, { ...hero, heroClass: 'hunter', perks: { ...hero.perks, 'class-hunter': { id: 'animal-companion' } } })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  await expect(creatures).toHaveCount(0)
  const perks = page.locator('#habilidades-jogo')
  await expect(perks.locator('.section-heading').getByRole('button', { name: 'Ritual', exact: true })).toHaveCount(0)
  const register = perks.locator('.section-heading').getByRole('button', { name: 'Companheiro Animal' })
  await register.click()
  const dialog = page.getByRole('dialog', { name: 'Registrar companheiro' })
  await chooseCreature(page, dialog, 'rat-giant')
  await dialog.getByRole('textbox', { name: 'Nome (opcional)' }).fill('Faísca')
  await dialog.getByRole('button', { name: 'Registrar companheiro' }).click()
  await expect(creatures).toContainText('Sobrevivência')
  await expect(creatures).toContainText('4/4 PV')
  await creatures.getByRole('button', { name: 'Reduzir PV: Faísca' }).click()
  await page.reload()
  await expect(creatures).toContainText('3/4 PV')
  await creatures.getByText('Ações e regras').click()
  await expect(creatures).toContainText('Mordida')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('invoca com Mana e preserva a escolha e os usos após encerrar a Concentração', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, perks: { initial: { id: 'conjurer' } } })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  const concentration = page.locator('#concentracao-jogo')
  const invoke = page.locator('#habilidades-jogo .section-heading').getByRole('button', { name: 'Ritual', exact: true })
  await expect(page.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  await invoke.click()
  const dialog = page.getByRole('dialog', { name: 'Invocar criatura' })
  await chooseCreature(page, dialog, 'rat-giant')
  await dialog.getByRole('button', { name: 'Guardar escolha do ritual' }).click()
  await expect(creatures).toHaveCount(0)
  await invoke.click()
  await dialog.getByRole('button', { name: 'Invocar · 1 Mana' }).click()
  await expect(creatures).toContainText('Ser invocado')
  await expect(page.locator('#play-mana-value')).toHaveText('3 / 4')
  await expect(creatures.getByRole('button', { name: /Manter invocação/ })).toHaveCount(0)
  await creatures.getByText('Ações e regras').click()
  await creatures.getByRole('textbox', { name: 'Usos e recargas' }).fill('1 uso restante')
  await concentration.getByRole('button', { name: /Encerrar concentração em Invocador/i }).click()
  await expect(creatures).toHaveCount(0)
  await page.reload()
  await invoke.click()
  await dialog.getByRole('button', { name: 'Invocar · 1 Mana' }).click()
  await creatures.getByText('Ações e regras').click()
  await expect(creatures.getByRole('textbox', { name: 'Usos e recargas' })).toHaveValue('1 uso restante')
})

test('invoca Familiar pelo cabeçalho móvel sem gastar Mana ou ocupar Concentração', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, heroClass: 'witch',
    perks: { initial: { id: 'conjurer' }, 'class-witch': { id: 'familiar' } },
    tracking: { ...hero.tracking, concentration: ['ward'] },
  })
  const header = page.locator('#habilidades-jogo .section-heading')
  const invoke = header.getByRole('button', { name: 'Ritual', exact: true })
  const picker = page.getByRole('dialog', { name: 'Ritual', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Invocar Familiar' })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  const mana = page.locator('#play-mana-value')
  await expect(header.getByRole('button', { name: /^Invocar (criatura|familiar)$/i })).toHaveCount(0)
  await expect(header.getByRole('button', { name: 'Companheiro Animal', exact: true })).toHaveCount(0)
  const priorMana = await mana.innerText()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  for (const [profileId, name] of [['rat', 'Faísca'], ['dog-small', 'Brasa']]) {
    await invoke.click()
    await expect(picker.getByRole('button', { name: 'Invocador', exact: true })).toBeVisible()
    await picker.getByRole('button', { name: 'Familiar', exact: true }).click()
    await dialog.locator('.catalog-chooser-trigger').click()
    const catalog = creatureCatalog(page)
    await expect(catalog.locator('[data-choice-id="dog-medium"], [data-choice-id="wolf"]')).toHaveCount(0)
    await catalog.locator('[data-choice-id="' + profileId + '"] .reference-card-choose').click()
    await expect(catalog).toBeHidden()
    await dialog.getByRole('textbox', { name: 'Nome (opcional)' }).fill(name)
    await dialog.getByRole('button', { name: 'Invocar familiar', exact: true }).click()
    await expect(creatures.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(creatures.getByRole('listitem')).toHaveCount(1)
  }
  await expect(mana).toHaveText(priorMana)
  await expect(page.locator('#concentracao-jogo')).toContainText('Escudo Arcano')
  await page.reload()
  await expect(creatures).toContainText('Brasa')
  await creatures.getByRole('button', { name: 'Reduzir PV: Brasa' }).click()
  await expect(creatures).toHaveCount(0)
})

test('o ritual de Reanimador não usa Concentração e um novo corpo substitui o anterior', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, perks: { initial: { id: 'reanimator' } },
    tracking: { ...hero.tracking, concentration: ['ward'] },
  })
  const register = page.locator('#habilidades-jogo .section-heading').getByRole('button', { name: 'Ritual', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Registrar Reanimador' })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  for (const [profileId, name] of [['rat', 'Primeiro'], ['rat-giant', 'Segundo']]) {
    await register.click()
    await chooseCreature(page, dialog, profileId)
    await dialog.getByRole('textbox', { name: 'Nome (opcional)' }).fill(name)
    await dialog.getByRole('button', { name: 'Registrar Reanimador' }).click()
    await expect(creatures.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(creatures.getByRole('listitem')).toHaveCount(1)
  await page.locator('#concentracao-jogo').getByRole('button', { name: /Encerrar concentração em Escudo Arcano/i }).click()
  await page.reload()
  await expect(creatures.getByRole('heading', { name: 'Segundo', exact: true })).toBeVisible()
})

test('a adaga do ritual precisa estar na carga e não precisa estar empunhada', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, trainings: { 0: 'arcana', 1: 'survival' },
    perks: { initial: { id: 'athame' } }, purchases: [{ id: 'dagger', quantity: 1 }], stored: { dagger: 1 },
  })
  const trigger = page.getByRole('button', { name: 'Ritual', exact: true })
  const dialog = page.getByRole('dialog', { name: /adaga ritual/i })
  await trigger.click()
  await expect(dialog.getByRole('button', { name: 'Criar Adaga Ritual' })).toBeDisabled()
  await expect(dialog.getByRole('status')).toContainText('Você precisa de uma adaga na carga.')
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await page.getByRole('region', { name: 'Inventário' }).getByRole('button', { name: '+ Item', exact: true }).click()
  const receive = page.getByRole('dialog', { name: 'Adicionar Item' })
  await receive.getByRole('searchbox').fill('adaga')
  await receive.getByRole('button', { name: 'Adicionar Adaga', exact: true }).click()
  await receive.getByRole('button', { name: 'Concluir' }).click()
  const dagger = inventory.locator('.inventory-item-row').filter({ hasText: 'Adaga' })
  await trigger.click()
  await expect(dialog.getByRole('spinbutton')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Criar Adaga Ritual' }).click()
  await expect(dialog).toBeHidden()
  const hand = dagger.getByRole('checkbox', { name: 'Equipar · Adaga Ritual · Mão direita' })
  await expect(hand).not.toBeChecked()
  await hand.check()
  await expect(page.getByRole('button', { name: 'Aviso de Conjuração' })).toHaveCount(0)
  const bond = dagger.getByRole('button', { name: 'Vinculado · Adaga Ritual' })
  const star = bond.locator('svg')
  await expect(dagger.getByRole('group', { name: 'Equipar · Adaga Ritual', exact: true }).getByRole('checkbox')).toHaveCount(2)
  await expect(bond).toHaveAttribute('aria-pressed', 'true')
  await expect(star).toHaveAttribute('fill', 'currentColor')
  const [starBox, leftHandBox] = await Promise.all([
    star.boundingBox(),
    dagger.getByRole('checkbox', { name: 'Equipar · Adaga Ritual · Mão esquerda' }).boundingBox(),
  ])
  if (!starBox || !leftHandBox) throw new Error('Os controles da Adaga Ritual precisam estar visíveis.')
  expect(starBox.x + starBox.width).toBeLessThan(leftHandBox.x)
  await expect(inventory.getByRole('checkbox', { name: /^Vinculado/ })).toHaveCount(0)
  await expect(inventory.getByRole('button', { name: 'Vinculado · Adaga', exact: true })).toHaveCount(0)
  const attack = page.locator('#combate').getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga Ritual', exact: true }) })
  await expect(attack).toContainText('Relíquia · Foco · Lealdade')
  await attack.getByRole('button', { name: 'Detalhes de Adaga Ritual' }).click()
  await expect(attack).toContainText('A adaga volta à sua mão após um ataque de arremesso.')
  await bond.click()
  await expect(bond).toHaveAttribute('aria-pressed', 'false')
  await expect(star).toHaveAttribute('fill', 'none')
  await expect(attack).not.toContainText('A adaga volta à sua mão após um ataque de arremesso.')
  await bond.press('Space')
  await page.reload()
  await inventory.locator(':scope > summary').click()
  await expect(bond).toHaveAttribute('aria-pressed', 'true')
})

test('impede o quarto vínculo e usa a vaga liberada para criar a Adaga Ritual', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, trainings: { 0: 'arcana', 1: 'survival' },
    perks: { initial: { id: 'athame' } }, purchases: [{ id: 'dagger', quantity: 1 }],
    tracking: { ...hero.tracking, inventory: [{ id: 'spellbook', quantity: 3 }],
      boundRelics: [1, 2, 3].map((copy) => ({ item: 'spellbook', copy })) },
  })
  const trigger = page.getByRole('button', { name: 'Ritual', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Adaga Ritual', exact: true })
  const create = dialog.getByRole('button', { name: 'Criar Adaga Ritual' })
  await trigger.click()
  await expect(create).toBeDisabled()
  await expect(dialog.getByRole('status')).toContainText('Desvincule uma Relíquia')
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  const book = inventory.getByRole('button', { name: /^Vinculado 3 · Livro de Feitiços$/i })
  await expect(book.locator('svg')).toHaveAttribute('fill', 'currentColor')
  await book.click()
  await expect(book.locator('svg')).toHaveAttribute('fill', 'none')
  await trigger.click()
  await create.click()
  const dagger = inventory.getByRole('button', { name: 'Vinculado · Adaga Ritual', exact: true })
  await expect(dagger).toHaveAttribute('aria-pressed', 'true')
  await expect(book).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('registra e reveste uma arma pelo ritual sem consumir o óleo', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, trainings: { 0: 'craft', 1: 'mysticism' },
    perks: { initial: { id: 'salbenist' } },
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'oil-anointing', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
  })
  const trigger = page.getByRole('button', { name: 'Ritual', exact: true })
  const dialog = page.getByRole('dialog', { name: /mestre dos óleos/i })
  await trigger.click()
  await dialog.getByRole('button', { name: 'Confirmar ritual' }).click()
  const attack = page.locator('#combate').getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) })
  await expect(attack).toContainText('Ofício')
  await trigger.click()
  await dialog.getByRole('button', { name: 'Revestir arma' }).click()
  await expect(attack.getByText('Revestida · Óleo de Unção', { exact: true })).toBeVisible()
  await page.reload()
  await expect(attack.getByText('Revestida · Óleo de Unção', { exact: true })).toBeVisible()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await expect(inventory.getByText(/1 × Óleo de Unção/i)).toBeVisible()
  await trigger.click()
  await dialog.getByRole('button', { name: 'Encerrar revestimento' }).click()
  await expect(attack.getByText(/Revestida/)).toHaveCount(0)
  await expect(attack).toContainText('Ofício')
})

test('desmonta o objeto escolhido e registra os materiais recuperados', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await openSheet(page, { ...hero, trainings: { 0: 'arcana', 1: 'craft' }, perks: { initial: { id: 'arcane-artisan' } },
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'wood-stake', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
  })
  await page.getByRole('button', { name: 'Ritual', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /artífice arcano/i })
  const items = dialog.getByRole('combobox', { name: 'Objeto' })
  await expect(items.getByRole('option', { name: /estaca de madeira/i })).toHaveCount(0)
  await selectChoice(items, 'dagger')
  await expect(dialog).toContainText('Materiais recuperados · 5 p')
  await dialog.getByRole('button', { name: 'Destruir 1 unidade' }).click()
  await expect(page.locator('#combate').getByRole('heading', { name: 'Adaga' })).toHaveCount(0)
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await expect(inventory.getByText(/Materiais.*5 p/i)).toBeVisible()
})

test('registra o grupo no Feitiço, explode só o Zumbi e limpa o restante ao perder Concentração', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 3)
  await openSheet(page, {
    ...hero, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    progress: { ...hero.progress!,
      advances: [hero.progress!.advances![0], { method: 'quick', choices: { spell: 'raise', perk: { id: 'infesting-burst' } } }],
    },
  })
  await page.locator('#magia-jogo summary').filter({ hasText: /Despertar os mortos/i }).click()
  const open = page.getByRole('button', { name: 'Conjurar e registrar mortos' })
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  await expect(open).toBeDisabled()
  await expect(calculator).toBeHidden()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' }).uncheck()
  await open.click()
  await expectChoice(calculator.getByRole('combobox', { name: 'Feitiço', exact: true }), 'raise')
  await selectChoice(calculator.getByRole('combobox', { name: 'Forma de Entrega' }), 'cone')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/ })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
  await chooseCreature(page, review, 'wolf')
  await expect(review).toContainText('2/3')
  await review.locator('.catalog-chooser-trigger').click()
  await expect(creatureCatalog(page).locator('[data-choice-id="wolf"]')).toHaveCount(0)
  await creatureCatalog(page).locator('[data-choice-id="rat"] .reference-card-choose').click()
  await expect(review).toContainText('3/3')
  await expect(review.getByRole('button', { name: 'Adicionar corpo' })).toHaveCount(0)
  await review.getByRole('checkbox', { name: 'Erguer como Zumbi explosivo' }).first().check()
  await review.getByRole('button', { name: 'Confirmar resultado' }).click()
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  await expect(creatures).toContainText('13/13 PV')
  await creatures.getByRole('button', { name: 'Explodir' }).click()
  const explosion = page.getByRole('dialog', { name: 'Explodir' })
  await expect(explosion).toContainText('Reflexo')
  await explosion.getByRole('button', { name: 'Confirmar e remover zumbi' }).click()
  await expect(creatures.getByRole('heading', { name: /Zumbi explosivo/i })).toHaveCount(0)
  await expect(creatures.getByRole('heading', { name: 'Rato', exact: true })).toBeVisible()
  await page.reload()
  await page.locator('#concentracao-jogo').getByRole('button', { name: /Encerrar concentração em Despertar os mortos/i }).click()
  await expect(creatures).toHaveCount(0)
})
