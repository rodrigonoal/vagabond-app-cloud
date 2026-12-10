import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { Decisions } from '@vagabond/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'

async function openSheet(page: Page, choices: Decisions) {
  await page.addInitScript((fixture) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: fixture }))
  }, choices)
  await page.goto('/#ficha')
}

test('registra um companheiro e preserva os PV ajustados na ficha móvel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  const hero = advancedPlayClass('vanguard', 1)
  await openSheet(page, { ...hero, heroClass: 'hunter', perks: { ...hero.perks, 'class-hunter': { id: 'animal-companion' } } })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  await expect(creatures).toHaveCount(0)
  const perks = page.locator('#habilidades-jogo')
  await expect(perks.locator('.section-heading').getByRole('button', { name: /Invocar/ })).toHaveCount(0)
  const register = perks.locator('.section-heading').getByRole('button', { name: 'Companheiro Animal' })
  await register.click()
  const dialog = page.getByRole('dialog', { name: 'Registrar companheiro' })
  await dialog.getByRole('combobox', { name: 'Criatura', exact: true }).click()
  await page.locator('[data-option-id="rat-giant"]').click()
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
  const invoke = page.locator('#habilidades-jogo .section-heading').getByRole('button', { name: 'Invocar criatura', exact: true })
  await expect(page.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  await invoke.click()
  const dialog = page.getByRole('dialog', { name: 'Invocar criatura' })
  await dialog.getByRole('combobox', { name: 'Criatura', exact: true }).click()
  await page.locator('[data-option-id="rat-giant"]').click()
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
  const invoke = header.getByRole('button', { name: 'Invocar familiar', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Invocar Familiar' })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  const mana = page.locator('#play-mana-value')
  await expect(header.getByRole('button', { name: 'Invocar criatura', exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Companheiro Animal', exact: true })).toHaveCount(0)
  const priorMana = await mana.innerText()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  for (const [profileId, name] of [['rat', 'Faísca'], ['dog-small', 'Brasa']]) {
    await invoke.click()
    await dialog.getByRole('combobox', { name: 'Criatura', exact: true }).click()
    await expect(page.locator('[data-option-id="dog-medium"], [data-option-id="wolf"]')).toHaveCount(0)
    await page.locator(`[data-option-id="${profileId}"]`).click()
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
  await page.locator('#habilidades-jogo summary').filter({ hasText: 'Reanimador' }).click()
  const register = page.getByRole('button', { name: 'Registrar Reanimador', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Registrar Reanimador' })
  const creatures = page.getByRole('region', { name: 'Criaturas', exact: true })
  for (const [profileId, name] of [['rat', 'Primeiro'], ['rat-giant', 'Segundo']]) {
    await register.click()
    await dialog.getByRole('combobox', { name: 'Criatura', exact: true }).click()
    await page.locator(`[data-option-id="${profileId}"]`).click()
    await dialog.getByRole('textbox', { name: 'Nome (opcional)' }).fill(name)
    await dialog.getByRole('button', { name: 'Registrar Reanimador' }).click()
    await expect(creatures.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(creatures.getByRole('listitem')).toHaveCount(1)
  await page.locator('#concentracao-jogo').getByRole('button', { name: /Encerrar concentração em Escudo Arcano/i }).click()
  await page.reload()
  await expect(creatures.getByRole('heading', { name: 'Segundo', exact: true })).toBeVisible()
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
  await expect(calculator.getByRole('combobox', { name: 'Feitiço', exact: true })).toHaveValue('raise')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('cone')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/ })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('checkbox', { name: 'Concentrar', exact: true }).check()
  for (const id of ['wolf', 'rat']) {
    await review.getByRole('combobox', { name: 'Corpo', exact: true }).click()
    await page.locator(`[data-option-id="${id}"]`).click()
    await review.getByRole('button', { name: 'Adicionar corpo', exact: true }).click()
  }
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
