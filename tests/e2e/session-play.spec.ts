import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'
import { openNavigation } from './account-navigation'
import { chooseCatalog } from './catalog'
import { downloadCharacter } from './export'

const layouts = [
  { width: 320, height: 800, touch: true },
  { width: 1024, height: 800, touch: false },
  { width: 1440, height: 900, touch: false },
]

const removedPortuguese = /^(Progresso|Editar recursos|Moedas|Condições e modificadores|Habilidades e usos|Formas, familiares e invocações|Regras da ancestralidade|Regras e progressão da classe|Trocas? de escolhas)/i
const removedEnglish = /^(Progress|Edit resources|Coins|Conditions and modifiers|Features and uses|Forms, familiars and summons|Ancestry rules|Class rules and advancement|Choice changes)/i

test('Forma Selvagem transforma as seções de Jogar e preserva recursos, estados e conjuração', async ({ page }) => {
  const hero = advancedPlayClass('druid', 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'changeling', resistance: '', armor: 'light-armor',
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'light-armor', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { ...hero.tracking, concentration: ['ability-doppelgang'], conditions: [{ id: 'prone', note: '' }] },
  })
  await page.goto('/#ficha')
  const wild = page.getByRole('region', { name: 'Forma Selvagem', exact: true })
  const forms = wild.getByRole('combobox', { name: 'Forma da fera' })
  const formOptions = page.getByRole('listbox')
  const option = (id: string) => formOptions.locator(`[data-option-id="${id}"]`)
  const selectForm = async (id: string) => {
    await forms.click()
    await option(id).click()
  }
  const focus = page.getByRole('region', { name: 'Concentração', exact: true })
  const attacks = page.locator('#combate')
  const saves = page.locator('#resistencias-jogo')
  const speeds = page.locator('#velocidades-jogo')
  const traits = page.locator('#habilidades-jogo')
  const states = page.locator('#estados-jogo')
  const armor = page.locator('#play-armor-value')
  const mana = page.locator('#play-mana-value')
  const dagger = attacks.getByRole('heading', { name: 'Adaga', exact: true })
  const originalMovement = await speeds.innerText()
  await expect(armor).toHaveText('1')
  await expect(dagger).toBeVisible()
  await expect(focus).toContainText('Tomar a Forma')
  await forms.click()
  await expect(option('wolf')).toHaveCount(0)
  await expect(option('cat')).toContainText('1 DV')
  await expect(option('cat').getByRole('img', { name: 'Visão no escuro' })).toBeVisible()
  await option('cat').click()
  await page.getByRole('dialog', { name: 'Assumir forma' }).getByRole('button', { name: 'Trocar concentração' }).click()
  await expect(focus).toContainText('Metamorfose')
  await expect(focus).not.toContainText('Tomar a Forma')
  await expect(forms).toHaveText('Gato')
  await expect(forms.getByRole('img')).toHaveCount(0)
  await expect(wild.locator('p:visible')).toHaveCount(0)
  await expect(attacks.getByRole('heading', { name: 'Garras' })).toBeVisible()
  await expect(attacks).toContainText('Sobrevivência')
  await expect(armor).toHaveText('0')
  await expect(saves).toContainText('Visão no escuro')
  await expect(speeds).toContainText('Escalada')
  await expect(speeds).toContainText('16 m')
  await expect(traits).toContainText(/reflexo de endireitamento/i)
  await expect(states).toContainText('Caído')
  await expect(dagger).toBeHidden()
  await attacks.getByText('Ataques próprios (se a forma permitir)', { exact: true }).click()
  await expect(dagger).toBeVisible()

  await selectForm('badger')
  await expect(saves).toContainText('Imunidades a condições · Enjoado')
  await expect(saves).not.toContainText('Visão no escuro')
  await selectForm('almiraj')
  await expect(attacks.getByRole('heading', { name: 'Chifrada' })).toBeVisible()
  await expect(armor).toHaveText('1')
  await expect(saves).not.toContainText('Imunidades a condições')
  await selectForm('cat')
  await page.reload()
  await expect(forms).toHaveText('Gato')
  await expect(dagger).toBeHidden()
  await expect(page.locator('#play-hp-value')).toContainText(/^4\b/)
  await expect(mana).toContainText(/^2\b/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)

  await page.getByRole('button', { name: 'Abrir calculadora de magia' }).click()
  const calculator = page.getByRole('dialog', { name: 'Calculadora de Magia' })
  await calculator.getByRole('combobox', { name: 'Feitiço', exact: true }).selectOption('burn')
  await calculator.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('touch')
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const cast = page.getByRole('dialog', { name: /Conjurar · Combustão/i })
  await cast.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await cast.getByRole('radio', { name: 'Funcionou' }).check()
  await cast.getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect(calculator).toBeHidden()
  await expect(focus).toContainText('Metamorfose')
  await expect(forms).toHaveText('Gato')
  await focus.getByRole('button', { name: 'Encerrar concentração em Metamorfose' }).click()
  await expect(forms).toHaveText('Escolha uma fera')
  await expect(attacks.getByRole('heading', { name: 'Garras' })).toHaveCount(0)
  await expect(dagger).toBeVisible()
  await expect.poll(() => speeds.innerText()).toBe(originalMovement)
  await expect(armor).toHaveText('1')
  await expect(saves).not.toContainText('Visão no escuro')
  await expect(states).toContainText('Caído')
})

test('registra a Marca do Caçador e prepara o Sopro do Dragão sem alterar o dano base', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const hero = { ...advancedPlayClass('barbarian', 1), heroClass: 'hunter',
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, hero)
  await page.goto('/#ficha')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const attacks = page.locator('#combate')
  const daggerDamage = attacks.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: 'Adaga', exact: true }),
  }).locator('.play-attack-damage')
  const baseDamage = await daggerDamage.innerText()
  const mark = page.getByRole('dialog', { name: 'Marca do Caçador' })
  await attacks.getByRole('button', { name: 'Marcar alvo' }).click()
  await expect(mark.getByRole('button', { name: 'Confirmar alvo' })).toBeDisabled()
  await mark.getByRole('textbox', { name: 'Alvo' }).fill('Sentinela')
  await mark.getByRole('button', { name: 'Confirmar alvo' }).click()
  await attacks.getByRole('button', { name: 'Preparar sopro' }).click()
  await page.reload()
  await expect(attacks).toContainText('Sentinela')
  await expect(attacks).toContainText('turno posterior da mesma Cena')
  const breathDetails = attacks.getByRole('button', { name: 'Detalhes de Sopro do Dragão' })
  await expect(breathDetails).toHaveAttribute('aria-expanded', 'false')
  await expect(attacks.getByRole('button', { name: 'Limpar preparo' })).toBeHidden()
  await breathDetails.click()
  await expect(attacks.getByRole('button', { name: 'Limpar preparo' })).toBeVisible()
  await breathDetails.click()
  await expect(daggerDamage).toHaveText(baseDamage)
  await attacks.getByRole('button', { name: 'Trocar alvo' }).click()
  await mark.getByRole('textbox', { name: 'Alvo' }).fill('Guarda')
  await mark.getByRole('button', { name: 'Confirmar alvo' }).click()
  await expect(attacks).toContainText('Guarda')
  await expect(attacks).not.toContainText('Sentinela')
  await attacks.getByRole('button', { name: 'Exalar sopro' }).click()
  await expect(attacks).toContainText('Sopro exalado')
  await expect(attacks.getByRole('button', { name: 'Exalar sopro' })).toHaveCount(0)
  await attacks.getByRole('button', { name: 'Remover marca' }).click()
  await expect(attacks).toContainText('Nenhum alvo')
})

test('vincula o Imbuir à arma certa e exibe Ataque Furtivo no Ladino', async ({ page }) => {
  const hero = { ...advancedPlayClass('rogue', 1), heroClass: 'magus',
    spells: { 'class-1': 'burn', 'class-2': 'ward' },
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, hero)
  await page.goto('/#ficha')
  const attacks = page.locator('#combate')
  const imbue = page.getByRole('dialog', { name: 'Arma Imbuída' })
  const dagger = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) })
  const details = dagger.getByRole('button', { name: 'Detalhes de Adaga' })
  const register = dagger.getByRole('button', { name: 'Registrar arma imbuída' })
  const change = dagger.getByRole('button', { name: 'Trocar feitiço imbuído' })
  await expect(register).toBeHidden()
  await details.click()
  await register.click()
  await expect(imbue.getByRole('combobox', { name: 'Arma' })).toHaveValue('dagger-1')
  await imbue.getByRole('combobox', { name: 'Feitiço' }).selectOption('burn')
  await imbue.getByRole('button', { name: 'Confirmar imbuimento' }).click()
  await page.reload()
  await expect(dagger.getByRole('status')).toHaveText('Imbuída: Combustão')
  await expect(change).toBeHidden()
  await dagger.getByRole('button', { name: 'Ocultar Adaga' }).click()
  await expect(attacks.getByText('Arma Imbuída · Combustão', { exact: true })).toBeVisible()
  await attacks.getByRole('button', { name: 'Mostrar ataques ocultos' }).click()
  await dagger.getByRole('button', { name: 'Mostrar Adaga' }).click()
  await details.click()
  await change.click()
  await imbue.getByRole('combobox', { name: 'Feitiço' }).selectOption('ward')
  await imbue.getByRole('button', { name: 'Confirmar imbuimento' }).click()
  await expect(dagger.getByRole('status')).toHaveText('Imbuída: Escudo Arcano')
  await dagger.getByRole('button', { name: 'Encerrar imbuimento' }).click()
  await expect(dagger.getByRole('status')).toHaveCount(0)
  await page.evaluate((choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })), {
    ...hero, heroClass: 'rogue', spells: {},
  })
  await page.reload()
  await expect(attacks).toContainText('Ataque Furtivo · +1d4')
  await expect(attacks).toContainText('Primeiro acerto do turno com Vantagem')
})

test('confirma Imposição de Mãos e só libera Retomar o Fôlego em nova Jornada', async ({ page }) => {
  const hero = advancedPlayClass('revelator', 6)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, perks: { initial: { id: 'second-wind' } },
    tracking: { ...hero.tracking, conditions: [{ id: 'blinded', note: '' }] },
  })
  await page.goto('/#ficha')
  const resources = page.locator('#recursos-jogo')
  const lay = page.getByRole('dialog', { name: 'Imposição de Mãos' })
  const layButton = resources.getByRole('button', { name: 'Imposição de Mãos' })
  await layButton.click()
  await expect(lay).toContainText('Cego, Paralisado e Enjoado')
  await lay.getByRole('radio', { name: 'Outro ser Imediato' }).check()
  await lay.getByRole('button', { name: /Rolar cura · d6 \+ 6/ }).click()
  await expect(resources.locator('#play-mana-value')).toContainText(/^2\b/)
  await lay.getByRole('button', { name: 'Confirmar cura' }).click()
  await expect(resources.locator('#play-hp-value')).toContainText(/^4\b/)
  await expect(resources.locator('#play-mana-value')).toContainText(/^1\b/)
  await layButton.click()
  await lay.getByRole('button', { name: /Rolar cura/ }).click()
  await lay.getByRole('button', { name: 'Confirmar cura' }).click()
  await expect(resources.getByRole('status')).toContainText('Recuperou')
  await expect(page.locator('#estados-jogo')).not.toContainText('Cego')
  await layButton.click()
  await expect(lay.getByRole('button', { name: /Rolar cura/ })).toBeDisabled()
  await expect(lay).toContainText('Mana insuficiente')
  await page.keyboard.press('Escape')
  const secondButton = resources.getByRole('button', { name: 'Retomar o Fôlego' })
  await secondButton.click()
  const second = page.getByRole('dialog', { name: 'Retomar o Fôlego' })
  await second.getByRole('button', { name: /Rolar cura/ }).click()
  await second.getByRole('button', { name: 'Confirmar cura' }).click()
  await page.reload()
  await expect(secondButton).toBeDisabled()
  await resources.getByRole('button', { name: 'Pausa', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar Pausa' }).click()
  await expect(secondButton).toBeDisabled()
  await resources.getByRole('button', { name: 'Descanso', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar Descanso' }).click()
  await expect(secondButton).toBeDisabled()
  await resources.getByRole('button', { name: 'Nova Jornada' }).click()
  await page.getByRole('button', { name: 'Confirmar nova Jornada' }).click()
  await expect(secondButton).toBeEnabled()
})

test('avisa o Hobbit sobre a Sorte adicional e a inclui no Descanso', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, ancestry: 'halfling', resistance: '', tracking: { ...hero.tracking, luck: 1 } })
  await page.goto('/#ficha')
  const resources = page.locator('#recursos-jogo')
  await resources.getByRole('button', { name: 'Descanso', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Descanso', exact: true })
  await expect(dialog).toContainText('Astucioso: você ganha 1 ponto adicional de Sorte ao Descansar. Sorte após o Descanso: 5.')
  await dialog.getByRole('button', { name: 'Confirmar Descanso' }).click()
  await expect(resources.locator('#play-luck-value')).toContainText(/^5\b/)
})

test('registra os benefícios de Virtuoso para Bardo e Arlequim quando adquire a habilidade', async ({ page }) => {
  const hero = advancedPlayClass('bard', 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#ficha')
  const card = page.locator('#virtuoso-jogo')
  const setHero = async (choices: typeof hero) => {
    await page.evaluate((value) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: value })), choices)
    await page.reload()
  }
  await setHero(hero)
  await expect(page.locator('#virtuoso-jogo + #habilidades-jogo')).toBeVisible()
  const dialog = page.getByRole('dialog', { name: 'Virtuoso' })
  for (const [benefit, text] of [
    ['inspiration', '+d6 nas rolagens de cura'],
    ['resolve', 'Vantagem nos testes de resistência'],
    ['valor', 'Vantagem nos testes de ataque e conjuração'],
  ]) {
    await card.getByRole('button', { name: 'Tocar' }).click()
    await expect(dialog.getByRole('button', { name: 'Confirmar sucesso' })).toBeDisabled()
    await dialog.getByRole('combobox', { name: 'Benefício' }).selectOption(benefit)
    await expect(dialog).toContainText(text)
    await dialog.getByRole('button', { name: 'Confirmar sucesso' }).click()
    await expect(card.getByRole('status')).toContainText(text)
  }
  await page.reload()
  await expect(card.getByRole('status')).toContainText('Valor')
  await expect(page.locator('#combate')).toContainText('Valor · Vantagem')
  await card.getByRole('button', { name: 'Encerrar' }).click()
  await expect(card).toContainText('Nenhum benefício ativo.')
  await expect(page.locator('#combate')).not.toContainText('Valor · Vantagem')
  const jester = { ...hero, heroClass: 'jester', classTrainings: { 0: 'influence', 1: 'medicine' } }
  await setHero({ ...jester, jesterPath: 'sneak-attack' })
  await expect(card).toHaveCount(0)
  await setHero({ ...jester, jesterPath: 'virtuoso' })
  await expect(card).toBeVisible()
  await setHero({ ...advancedPlayClass('bard', 6), ...jester, jesterPath: 'sneak-attack',
    progress: advancedPlayClass('bard', 6).progress })
  await expect(card).toBeVisible()
})

test('oculta um ataque sem desequipá-lo e permite reexibi-lo após recarregar', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] })
  await page.goto('/#ficha')
  const attacks = page.locator('#combate')
  const dagger = attacks.getByRole('heading', { name: 'Adaga' })
  const reveal = attacks.getByRole('button', { name: 'Mostrar ataques ocultos' })
  await attacks.getByRole('button', { name: 'Ocultar Adaga' }).click()
  await expect(dagger).toHaveCount(0)
  await expect(attacks).toContainText('1/2 mãos')
  await page.setViewportSize({ width: 320, height: 800 })
  await page.reload()
  await expect(dagger).toHaveCount(0)
  await reveal.click()
  await expect(dagger).toBeVisible()
  await attacks.getByRole('button', { name: 'Mostrar Adaga' }).click()
  await expect(reveal).toHaveCount(0)
  await expect(dagger).toBeVisible()
  await attacks.getByRole('button', { name: 'Ocultar Adaga' }).click()
  await expect(dagger).toHaveCount(0)
})

test('ativa e encerra Fúria acima de Talentos e atualiza os ataques', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { ...hero.tracking, concentration: ['ability-telepath'], conditions: [{ id: 'prone', note: '' }] },
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#ficha')
  const rage = page.locator('#furia-jogo')
  const conditions = page.locator('#estados-jogo')
  const dagger = page.locator('#combate').getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) }).locator('.play-attack-damage')
  await expect(page.locator('#furia-jogo + #habilidades-jogo')).toBeVisible()
  await expect(dagger).toHaveText('d4')
  await rage.getByRole('button', { name: 'Entrar em Fúria' }).click()
  await expect(conditions).toContainText('Em Fúria')
  await expect(dagger).toHaveText('d6')
  await expect(page.locator('.play-saves')).toContainText('−1 por dado recebido · Fúria')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.concentration)).toEqual([])
  await page.reload()
  await expect(dagger).toHaveText('d6')
  await rage.getByRole('button', { name: 'Encerrar Fúria' }).click()
  await expect(conditions).not.toContainText('Em Fúria')
  await expect(conditions.getByRole('button', { name: /Remover/ })).toHaveCount(1)
  await expect(page.locator('.play-saves')).not.toContainText('−1 por dado recebido · Fúria')
  await expect(dagger).toHaveText('d4')
})

test('transfigura sem ferramentas na carga e atualiza o inventário sem cobrar moedas', async ({ page }) => {
  const hero = advancedPlayClass('alchemist', 1)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, tracking: { ...hero.tracking, currency: 900, inventory: [
      { id: 'materials', materialValue: 500, quantity: 1 },
    ] },
  })
  await page.goto('/#ficha')
  const card = page.getByRole('region', { name: 'Fórmulas Alquímicas' })
  const trigger = card.getByRole('button', { name: 'Transfigurar' })
  const dialog = page.getByRole('dialog', { name: 'Transfigurar' })
  const confirm = dialog.getByRole('button', { name: 'Transfigurar' })
  expect((await trigger.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await trigger.click()
  await expect(confirm).toBeDisabled()
  await expect(dialog).toContainText('Custo em materiais · 5 p')
  await dialog.getByRole('combobox', { name: 'Fórmula' }).selectOption('acid-basic')
  await confirm.click()
  await expect(card.getByRole('status')).toContainText('adicionado ao inventário')
  await page.reload()
  await expect(page.locator('#inventario-jogo')).toContainText(/ácido básico/i)
  await trigger.click()
  await dialog.getByRole('combobox', { name: 'Fórmula' }).selectOption('acid-basic')
  await expect(dialog.getByRole('status')).toHaveText('Materiais insuficientes na carga.')
  await expect(confirm).toBeDisabled()
  const tracking = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(tracking.currency).toBe(900)
  expect(tracking.inventory).toEqual([{ id: 'acid-basic', quantity: 1 }])
})

test('exibe velocidades de modos concedidos pela ancestralidade, habilidade geral e classe', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 2)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/#ficha')
  const loadHero = async (choices: Decisions) => {
    await page.evaluate((value) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: value })), choices)
    await page.reload()
  }
  const speeds = page.locator('#velocidades-jogo')
  const mode = (name: string) => speeds.locator('dl > div').filter({ has: page.getByText(name, { exact: true }) })
  await loadHero({ ...hero, ancestry: 'water-kindled', resistance: '', perks: { initial: { id: 'climber' } } })
  const speed = await mode('Combate').locator('strong').innerText()
  await expect(mode('Escalada').locator('strong')).toHaveText(speed)
  await expect(mode('Natação').locator('strong')).toHaveText(speed)
  await expect(mode('Voo')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await loadHero({ ...hero, heroClass: 'hunter' })
  const hunterSpeed = await mode('Combate').locator('strong').innerText()
  await expect(mode('Escalada').locator('strong')).toHaveText(hunterSpeed)
  await expect(mode('Natação').locator('strong')).toHaveText(hunterSpeed)
  await loadHero({ ...advancedPlayClass('barbarian', 1), heroClass: 'hunter' })
  await expect(mode('Escalada')).toHaveCount(0)
  await expect(mode('Natação')).toHaveCount(0)
})

test('exige mãos livres e no máximo meia carga para iniciar Voo de Harpia', async ({ page }) => {
  const hero: Decisions = { ...advancedPlayClass('barbarian', 1), ancestry: 'harpy', ancestryCastSkill: 'performance',
    resistance: '', perks: {}, purchases: [{ id: 'dagger', quantity: 5 }] }
  expect(deriveCharacter(hero).gear).toMatchObject({ occupied: 6, capacity: 12, hands: 0 })
  await page.goto('/#ficha')
  const card = page.getByRole('region', { name: 'Concentração', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Concentrar', exact: true })
  const picker = dialog.getByRole('combobox', { name: 'Em que você vai concentrar?' })
  const flight = picker.locator('option[value="ability-harpy-flight"]')
  const speeds = page.locator('#velocidades-jogo')
  const flySpeed = speeds.locator('dl > div').filter({ has: page.getByText('Voo', { exact: true }) }).locator('strong')
  const loadHero = async (choices: typeof hero) => {
    await page.evaluate((value) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: value })), choices)
    await page.reload()
    await card.getByRole('button', { name: 'Concentrar', exact: true }).click()
  }

  const blockedCases: [Partial<Decisions>, string][] = [
    [{ purchases: [{ id: 'dagger', quantity: 6 }] }, 'reduza a carga'],
    [{ weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }, 'libere as duas mãos'],
    [{ purchases: [{ id: 'trinket', quantity: 1 }], heldFocus: 'trinket' }, 'libere as duas mãos'],
    [{ purchases: [{ id: 'sack', quantity: 1 }] }, 'confirme os espaços ocupados'],
  ]
  for (const [changes, reason] of blockedCases) {
    await loadHero({ ...hero, ...changes })
    await expect(flight).toHaveCount(0)
    await expect(dialog.getByRole('status')).toContainText(reason)
    await expect(picker.locator('option[value="charm"]')).toHaveCount(1)
  }

  await loadHero(hero)
  await expect(flySpeed).toHaveCount(0)
  await picker.selectOption('ability-harpy-flight')
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  const endFlight = card.getByRole('button', { name: /Encerrar concentração em Voo de Harpia/i })
  await expect(endFlight).toBeVisible()
  const groundSpeed = await speeds.locator('dl > div').filter({ has: page.getByText('Combate', { exact: true }) }).locator('strong').innerText()
  await expect(flySpeed).toHaveText(groundSpeed)
  await endFlight.click()
  await expect(flySpeed).toHaveCount(0)
  await loadHero({ ...hero, weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { ...hero.tracking, concentration: ['ability-harpy-flight'] } })
  await expect(flySpeed).toHaveCount(0)
})

test('registra concentração em talentos e feitiços pelo bloco de Jogar', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 3)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, array: 4, base: { might: 4, dexterity: 5, awareness: 4, reason: 7, presence: 3, luck: 3 },
    trainings: { ...hero.trainings, 2: 'detect', 3: 'craft' },
    perks: { initial: { id: 'telepath' } },
    progress: { ...hero.progress!, advances: [
      hero.progress!.advances![0], { method: 'quick', choices: { perk: { id: 'witchsight' }, spell: 'aqua' } },
    ] },
  })
  await page.goto('/#ficha')
  const card = page.getByRole('region', { name: 'Concentração', exact: true })
  const traits = page.getByRole('region', { name: 'Habilidades', exact: true })
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(page.locator('#magia-jogo + #concentracao-jogo')).toBeVisible()
    await expect.poll(async () => {
      const [above, below] = await Promise.all([card.boundingBox(), traits.boundingBox()])
      return !!above && !!below && Math.abs(above.x - below.x) < 1 && below.y >= above.y + above.height
    }).toBe(true)
  }
  const open = card.getByRole('button', { name: 'Concentrar', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Concentrar', exact: true })
  const picker = dialog.getByRole('combobox', { name: 'Em que você vai concentrar?' })
  await expect(page.getByRole('heading', { name: 'Estados', exact: true }).locator('svg')).toHaveCount(0)
  await open.click()
  await expect(picker.locator('option[value="burn"]')).toHaveCount(0)
  await expect(picker.locator('option[value="ability-doppelgang"]')).toHaveCount(0)
  await expect(picker.getByRole('option', { name: /Visão verdadeira/i })).toHaveCount(1)
  await picker.selectOption('ability-telepath')
  await expect(dialog.getByText('percebe por Telepatia', { exact: false })).toBeVisible()
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  await expect(card).toContainText('Telepata')
  await page.reload()
  await expect(card).toContainText('Telepata')
  await open.click()
  await picker.selectOption('ward')
  await dialog.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('touch')
  await dialog.getByRole('button', { name: 'Trocar concentração' }).click()
  await expect(card.getByText('Telepata', { exact: true })).toHaveCount(0)
  await expect(card).toContainText('Escudo Arcano · Toque')
  await open.click()
  await picker.selectOption('light')
  await dialog.getByRole('combobox', { name: 'Forma de Entrega' }).selectOption('aura')
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  await expect(card.getByRole('button', { name: /Encerrar concentração em / })).toHaveCount(2)
  await card.getByRole('button', { name: /Encerrar concentração em Luz/i }).click()
  await expect(card.getByRole('button', { name: /Encerrar concentração em / })).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking))
    .toMatchObject({ concentration: ['ward'], mana: 4, hp: 4 })
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(saved.concentrationDeliveries).toEqual({ ward: 'touch' })
})

test('exibe modificadores de resistência e permite consultar traços e habilidades ocultos', async ({ page }) => {
  const hero = advancedPlayClass('sorcerer', 8)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'goblin', resistance: '',
    trainings: { 0: 'finesse', 1: 'survival' },
    perks: { initial: { id: 'advancement', variant: 'reason' } },
    purchases: [{ id: 'shield', quantity: 1 }],
    weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }],
    tracking: { ...hero.tracking, modifiers: [{ kind: 'reflex', amount: 2, note: 'Bênção da mesa' }],
      conditions: [{ id: 'confused', note: '' }] },
  })
  await page.goto('/')
  const saves = page.getByRole('list', { name: 'Modificadores de resistência' })
  await expect(saves).toContainText('Ignore Desvantagem em testes de resistência de Reflexos.')
  await expect(saves.getByRole('listitem').first()).toHaveText('Fortitude · Vantagem em testes de resistência contra ficar Enjoado.')
  await expect(saves).toContainText('Reduza em 2 o limiar de crítico nas resistências contra conjurações.')
  await expect(saves).toContainText('Dificuldade −2 · Bênção da mesa')
  await expect(saves).toContainText('Seus testes de perícia e de resistência têm Desvantagem.')
  await expect(saves).toContainText('Defesa · Pode fazer um teste de ataque no lugar de Reflexos')
  await expect(saves).toContainText('maior dado das armas equipadas com Defesa')
  const traits = page.locator('#habilidades-jogo')
  const hidden = traits.locator('summary').filter({ hasText: /Catador|Noturno|Magia Inata|Aprimorar Atributo/ })
  const visibility = traits.getByRole('button', { name: 'Mostrar habilidades ocultas' })
  const sacrifice = traits.locator('details').filter({ has: page.getByText('Sacrifício Vital', { exact: true }) })
  await expect(hidden).toHaveCount(0)
  await expect(traits.getByText('Visão Noturna', { exact: true })).toBeVisible()
  await sacrifice.locator('summary').click()
  await expect(visibility).toHaveText('')
  await expect(visibility).toHaveAttribute('aria-pressed', 'false')
  await visibility.press('Enter')
  await expect(visibility).toHaveAttribute('aria-pressed', 'true')
  await expect(hidden).toHaveCount(4)
  await expect(sacrifice).toHaveAttribute('open', '')
  await visibility.click()
  await expect(hidden).toHaveCount(0)
  await expect(sacrifice).toHaveAttribute('open', '')
  await expect(page.locator('#magia-jogo').getByText('Hidrocinese', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'EN — English' }).click()
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
  const savesInEnglish = page.getByRole('list', { name: 'Save modifiers' })
  await expect(savesInEnglish).toContainText('Endure · Favor on Saves against becoming Sickened.')
  await expect(savesInEnglish).toContainText('Reduce the critical threshold by 2 on Saves against Casts.')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Editar', exact: true })).toBeVisible()
})

test('destaca os rótulos de Bênção e Resiliência anã sem alterar os efeitos', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...advancedPlayClass('revelator', 10), ancestry: 'dwarf', resistance: '' })
  await page.goto('/')
  const notes = page.getByRole('list', { name: 'Modificadores de resistência' }).getByRole('listitem')
  await expect(notes.filter({ hasText: 'Bênção · +d4 na rolagem de resistência.' }).locator('strong')).toHaveText('Bênção')
  await expect(notes.filter({ hasText: 'Vantagem em testes de resistência contra ficar Amedrontado' }).locator('strong'))
    .toHaveText('Resiliência anã')
})

test('mostra Resistência Dracônica na seção de resistências e permite consultar o traço', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...advancedPlayClass('sorcerer', 1), resistance: 'fire' })
  await page.goto('/')

  const saves = page.getByRole('list', { name: 'Modificadores de resistência' })
  await expect(saves).toContainText(/Resistência Dracônica · Metade do dano de fogo, arredondada para baixo\./i)
  const traits = page.locator('#habilidades-jogo')
  const resilience = traits.getByText('Resistência Dracônica', { exact: true })
  const visibility = traits.getByRole('button', { name: 'Mostrar habilidades ocultas' })
  await expect(resilience).toHaveCount(0)
  await visibility.click()
  await resilience.click()
  await expect(traits.getByText('Você sofre metade do dano de fogo, arredondada para baixo.')).toBeVisible()
  await visibility.click()
  await expect(resilience).toHaveCount(0)
  await expect(saves).toBeVisible()
})

test('mantém regras operacionais e recolhe efeitos duplicados na ficha de um Bárbaro Ifrite', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'flame-kindled', resistance: '', ancestryCastSkill: 'brawl',
    perks: { initial: { id: 'new-training', variant: 'influence' } },
  })
  await page.goto('/#ficha')

  const traits = page.locator('#habilidades-jogo')
  const visibility = traits.getByRole('button', { name: 'Mostrar habilidades ocultas' })
  const redundant = traits.locator('summary strong').filter({
    hasText: /^(Afinidade com o Fogo|Forma Flamejante|Treinamento Adicional · Influência)$/i,
  })
  await expect(traits.getByText('Fúria', { exact: true })).toBeVisible()
  await expect(redundant).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Modificadores de resistência' })).toContainText('Redução de dano · −1 · Fogo')
  await expect(page.locator('#pericias-jogo')).toContainText('Influência')
  await expect(page.locator('#combate .play-attack-magic')).toContainText('Conjurar Combustão')
  const burn = page.locator('#magia-jogo').getByText('Combustão', { exact: true })
  await burn.click()
  await expect(page.locator('#magia-jogo')).toContainText('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.')

  await visibility.click()
  await expect(redundant).toHaveCount(3)
  await visibility.click()
  await expect(redundant).toHaveCount(0)
  await expect(burn).toBeVisible()

  const edit = page.getByRole('button', { name: 'Editar', exact: true })
  await edit.click()
  const skill = page.getByLabel('Perícia de conjuração ancestral')
  await expect(skill).toHaveValue('brawl')
  await skill.selectOption('melee')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  await page.getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
  await expect(page.locator('#combate .play-attack-magic')).toContainText('Armas Brancas 12')
  await expect(redundant).toHaveCount(0)

  await edit.click()
  const identity = page.locator('#identidade .identity-extra')
  await identity.locator(':scope > summary').click()
  await expect(identity.getByText('Afinidade com o Fogo', { exact: true })).toBeVisible()
  await expect(identity.getByText('Forma Flamejante', { exact: true })).toBeVisible()
  await page.goto('/#referencia-ancestralidades')
  await page.getByRole('button', { name: 'Ver ancestralidade Ifrite' }).click()
  const reference = page.getByRole('dialog').getByRole('article')
  await expect(reference.getByText('Afinidade com o Fogo', { exact: true })).toBeVisible()
  await expect(reference.getByText('Forma Flamejante', { exact: true })).toBeVisible()
})

test('mostra só conjurações distintas da classe e identifica o tipo da redução infernal em Jogar', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'fiend', resistance: '',
    spells: { ...hero.spells, ancestry: 'frostburn' },
  })
  await page.goto('/#ficha')

  const casting = page.locator('#combate .play-attack-magic')
  await expect(casting.getByRole('heading')).toHaveText(['Conjurar'])
  await expect(casting).toContainText('Arcanismo 14')
  const saves = page.getByRole('list', { name: 'Modificadores de resistência' })
  await expect(saves).toContainText('Redução de dano · −1 · Frio')
  await saves.getByRole('button', { name: 'Frio', exact: true }).click()
  await expect(page.getByRole('tooltip')).toHaveText('Apenas contra dano de Fogo Frio.')

  const edit = page.getByRole('button', { name: 'Editar', exact: true })
  await edit.click()
  const skill = page.getByLabel('Perícia de conjuração ancestral')
  await expect(skill).toHaveValue('arcana')
  await skill.selectOption('brawl')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  await page.getByRole('button', { name: 'Salvar e jogar', exact: true }).click()

  await expect(casting.getByRole('heading')).toHaveText(['Conjurar', 'Conjurar Fogo Frio'])
  await expect(casting.last()).toContainText('Briga 12')
  const traits = page.locator('#habilidades-jogo')
  await expect(traits.getByText('Magia Abissal', { exact: true })).toHaveCount(0)
  await expect(traits.getByText('Noturno', { exact: true })).toBeVisible()
  await page.locator('#magia-jogo').getByText('Fogo Frio', { exact: true }).click()
  await expect(page.locator('#magia-jogo')).toContainText('1 Mana de desconto na Forma de Entrega.')

  await page.reload()
  await expect(casting.getByRole('heading', { name: 'Conjurar Fogo Frio', exact: true })).toBeVisible()
  await edit.click()
  await expect(skill).toHaveValue('brawl')
  await skill.selectOption('')
  await expect(skill).toHaveValue('arcana')
  await chooseCatalog(page, 'heroClass', 'sorcerer')
  await expect(skill).toHaveValue('influence')
  await skill.selectOption('brawl')
  await chooseCatalog(page, 'heroClass', 'wizard')
  await expect(skill).toHaveValue('brawl')
})

const ancestralSpells = [
  { ancestry: 'elf', choice: 'elf', spell: 'aqua', title: 'Hidrocinese' },
  { ancestry: 'harpy', spell: 'charm', title: 'Enfeitiçar' },
  { ancestry: 'fiend', choice: 'ancestry', spell: 'gas', title: 'Gás Tóxico', resistance: 'Veneno' },
  { ancestry: 'fiend', choice: 'ancestry', spell: 'frostburn', title: 'Fogo Frio', resistance: 'Frio' },
  { ancestry: 'fiend', choice: 'ancestry', spell: 'burn', title: 'Combustão', resistance: 'Fogo' },
  { ancestry: 'water-kindled', spell: 'aqua', title: 'Hidrocinese' },
  { ancestry: 'flame-kindled', spell: 'burn', title: 'Combustão', resistance: 'Fogo' },
  { ancestry: 'frost-kindled', spell: 'freeze', title: 'Congelar', resistance: 'Frio' },
  { ancestry: 'spark-kindled', spell: 'zap', title: 'Relâmpago', resistance: 'Choque' },
  { ancestry: 'acid-kindled', spell: 'goop', title: 'Gosma', resistance: 'Ácido' },
  { ancestry: 'air-kindled', spell: 'gust', title: 'Brisa' },
]

for (const { ancestry, choice, spell, title, resistance } of ancestralSpells) {
  for (const heroClass of ['druid', 'barbarian'] as const) {
    test(`valida a conjuração ancestral no resumo e em Jogar: ${ancestry} · ${title} · ${heroClass}`, async ({ page }) => {
      const hero = advancedPlayClass(heroClass, 1)
      const isCaster = heroClass === 'druid'
      const elf = ancestry === 'elf'
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, {
        ...hero, spells: isCaster ? { 'class-1': 'babble' } : {},
        trainings: elf ? { 0: 'brawl', 1: 'craft' } : hero.trainings,
      })
      await page.goto('/#ficha')

      const edit = page.getByRole('button', { name: 'Editar', exact: true })
      const saveAndPlay = async () => {
        await page.getByRole('button', { name: 'Jogar', exact: true }).click()
        await page.getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
      }
      await edit.click()
      await chooseCatalog(page, 'ancestry', ancestry)
      if (elf) await page.locator('#ancestryTraining').selectOption('finesse')
      if (choice) await chooseCatalog(page, `spell-${choice}`, spell)
      const skill = page.locator(elf ? '#elfSkill' : '#ancestryCastSkill')
      await expect(skill).toHaveValue(isCaster ? 'survival' : '')
      await skill.selectOption(elf ? 'craft' : 'brawl')

      const namedCast = `Conjurar ${title}`
      const headings = isCaster ? ['Conjurar', namedCast] : [namedCast]
      const expectedCheck = elf ? 'Ofício 14' : 'Briga 12'
      const summary = page.locator('.editor-summary')
      const summaryHeadings = summary.getByRole('rowheader', { name: /^Conjurar(?: |$)/ })
      await expect(summaryHeadings).toHaveText(headings)
      const summaryCast = summary.getByRole('row').filter({
        has: page.getByRole('rowheader', { name: namedCast, exact: true }),
      })
      await expect(summaryCast).toContainText(expectedCheck)
      await saveAndPlay()

      const casting = page.locator('#combate .play-attack-magic')
      await expect(casting.getByRole('heading')).toHaveText(headings)
      await expect(casting.last().locator('.play-magic-checks')).toHaveText(expectedCheck)
      if (isCaster) await expect(casting.first().locator('.play-magic-checks')).toHaveText('Sobrevivência 8')
      const spellSummary = page.locator('#magia-jogo summary').filter({ has: page.getByText(title, { exact: true }) })
      await expect(spellSummary).toHaveCount(1)
      if (resistance) {
        const saves = page.getByRole('list', { name: 'Modificadores de resistência' })
        await expect(saves.getByRole('listitem').filter({ hasText: 'Redução de dano' })).toHaveText(`Redução de dano · −1 · ${resistance}`)
      }

      await page.setViewportSize({ width: 360, height: 800 })
      await page.reload()
      await expect(casting.getByRole('heading')).toHaveText(headings)
      await expect(casting.last().locator('.play-magic-checks')).toHaveText(expectedCheck)
      if (isCaster) {
        await edit.click()
        await page.getByRole('button', { name: 'Sortear perícia', exact: true }).click()
        await expect(skill).toHaveValue('survival')
        await summary.locator(':scope > details > summary').click()
        await expect(summaryHeadings).toHaveText(['Conjurar'])
        await saveAndPlay()
        await expect(casting.getByRole('heading')).toHaveText(['Conjurar'])
        await expect(spellSummary).toBeVisible()
      }
    })
  }
}

test('lembra a exceção de alcance do Atirador de Facas sem uma arma equipada', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, trainings: { ...hero.trainings, 0: 'finesse' },
    perks: { initial: { id: 'knife-juggler' } },
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [],
  })
  await page.goto('/#ficha')

  await expect(page.locator('#combate').getByRole('heading', { name: 'Adaga', exact: true })).toHaveCount(0)
  const trait = page.locator('#habilidades-jogo').getByText('Atirador de Facas', { exact: true })
  await trait.click()
  await expect(page.locator('#habilidades-jogo')).toContainText('Atacar com elas a alcance Distante não impõe Desvantagem.')
})

test('mostra as perícias do Segredo Arcano sem duplicar a conjuração da classe', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, perks: { initial: { id: 'magical-secret', variant: 'freeze' } } })
  await page.goto('/#ficha')
  await page.setViewportSize({ width: 320, height: 800 })

  const casting = page.locator('#combate .play-attack-magic')
  await expect(casting.getByRole('heading')).toHaveText(['Conjurar', 'Conjurar Congelar'])
  await expect(casting.first()).toContainText('Arcanismo 14')
  await expect(casting.last().locator('.play-magic-checks > div')).toHaveText(['Influência 17', 'Misticismo 8'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  const traits = page.locator('#habilidades-jogo')
  const secret = traits.getByText('Segredo Arcano · Congelar', { exact: true })
  await expect(secret).toHaveCount(0)
  await traits.getByRole('button', { name: 'Mostrar habilidades ocultas' }).click()
  await expect(secret).toBeVisible()
})

for (const { width, height, touch } of layouts) {
  test.describe(`Ficha de jogo a ${width} px`, () => {
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch })

    test('exibe a ficha de consulta sem os blocos removidos e conserva o avanço salvo', async ({ page }) => {
      const fixture = advancedPlayClass('druid', 4)
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, fixture)
      await page.goto('/')
      await expect(page.locator('.character-heading-play')).toBeVisible()
      const sheet = page.locator('#ficha')
      await expect(sheet.locator('summary, h2, h3').filter({ hasText: removedPortuguese })).toHaveCount(0)
      await expect(sheet.getByRole('region', { name: /Trocas? de escolhas/i })).toHaveCount(0)
      await expect(sheet.getByRole('button', { name: /preparar nível|confirmar avanço|registrar troca|finalizar turno|rolar ataque/i })).toHaveCount(0)
      await expect(sheet.locator('.character-edition')).toHaveText('Nível 4')
      await expect(sheet.locator('.metric-hp dd')).toHaveText('4 / 24')
      await expect(sheet.locator('.metric-mana dd')).toHaveText('2 / 8')
      await expect(sheet.getByRole('heading', { name: 'Ataques', exact: true })).toBeVisible()
      await expect(sheet.getByRole('heading', { name: 'Perícias', exact: true })).toBeVisible()
      await expect(sheet.locator('#magia-jogo').getByText('Metamorfose', { exact: true })).toBeVisible()
      await expect(sheet.getByRole('heading', { name: 'Inventário', exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const position = (id: string) => sheet.locator(`#${id}`).evaluate((node) => {
        const { top, bottom, left, right, height } = node.getBoundingClientRect()
        return { top: top + window.scrollY, bottom: bottom + window.scrollY, left, right, height }
      })
      const skillsList = sheet.locator('.play-skill-list')
      const stats = sheet.locator('#atributos-jogo')
      await expect(stats.locator('dl')).toBeHidden()
      if (touch) {
        const positions = await Promise.all(['recursos-jogo', 'resistencias-jogo', 'combate', 'pericias-jogo',
          'magia-jogo', 'habilidades-jogo', 'atributos-jogo', 'inventario-jogo'].map(position))
        expect(positions.map(({ left }) => left)).toEqual(Array(8).fill(positions[0].left))
        expect(positions.map(({ top }) => top)).toEqual(positions.map(({ top }) => top).sort((a, b) => a - b))
        await expect(skillsList).toBeHidden()
        await sheet.getByText('Todas as perícias', { exact: true }).click()
      } else {
        const wide = width >= 1440
        const board = sheet.locator('.play-board')
        await expect(board).toHaveAttribute('data-layout', wide ? 'wide' : 'compact')
        await expect(board.locator('.play-column')).toHaveCount(wide ? 3 : 2)
        await expect(skillsList).toBeVisible()
        await expect(sheet.getByText('Todas as perícias', { exact: true })).toHaveCount(0)
        const [resources, saves, attacks, skills, spells, inventory, traits] = await Promise.all(['recursos-jogo',
          'resistencias-jogo', 'combate', 'pericias-jogo', 'magia-jogo', 'inventario-jogo', 'habilidades-jogo'].map(position))
        expect(resources.top).toBe((await position('velocidades-jogo')).top)
        expect(saves.top).toBeGreaterThan((await position('velocidades-jogo')).bottom)
        expect(attacks.left).toBe(resources.left)
        expect(skills.left).toBe(saves.left)
        expect((await position('atributos-jogo')).left).toBe(saves.left)
        expect(resources.right).toBeLessThan(saves.left)
        expect(inventory.left).toBe(attacks.left)
        expect(inventory.top).toBeGreaterThan(attacks.bottom)
        await expect(board.locator('.play-column > #combate + #inventario-jogo:last-child')).toBeVisible()
        expect(spells.left).toBe(traits.left)
        if (wide) expect(spells.left).toBeGreaterThan(saves.right)
        else expect(spells.left).toBe(saves.left)
        await sheet.locator('#equipamento-jogo > summary').click()
        const expandedInventory = await position('inventario-jogo')
        expect(expandedInventory.height).toBeGreaterThan(inventory.height)
        expect(await position('habilidades-jogo')).toEqual(traits)
        expect(await position('pericias-jogo')).toEqual(skills)
        expect(await position('combate')).toEqual(attacks)
        await skillsList.locator('summary').first().click()
        expect(await position('inventario-jogo')).toEqual(expandedInventory)
        await expect(sheet.locator('#inventario-jogo .inventory-overview-load')).toContainText('espaços')
      }
      await expect(skillsList.getByRole('listitem')).toHaveCount(14)
      await expect(sheet.locator('.character-monogram')).toHaveCount(0)
      await stats.locator('summary').click()
      await expect(stats.locator('dl')).toBeVisible()
      await expect(stats.getByText('Carisma', { exact: true })).toBeVisible()
      await expect(skillsList.getByText('[CHA]', { exact: true }).first()).toBeVisible()
      await expect(sheet.getByText('Alpha 4', { exact: false })).toHaveCount(0)
      await expect(sheet.locator('a').filter({ hasText: /^(Recursos|Resistências|Ataques|Feitiços|Perícias)$/ })).toHaveCount(0)

      await openNavigation(page)
      await page.getByRole('button', { name: 'EN — English' }).click()
      await expect(sheet.locator('summary, h2, h3').filter({ hasText: removedEnglish })).toHaveCount(0)
      await expect(sheet.getByRole('region', { name: 'Choice changes', exact: true })).toHaveCount(0)
      await expect(sheet.getByRole('button', { name: /prepare level|confirm advancement|record exchange|end turn|roll attack/i })).toHaveCount(0)
      await expect(sheet.locator('.character-edition')).toHaveText('Level 4')
      await expect(sheet.getByRole('heading', { name: 'Inventory', exact: true })).toBeVisible()
      await openNavigation(page)
      const download = await downloadCharacter(page)
      const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
      expect(exported.identidade).toMatchObject({ nivel: 4, xp: fixture.progress?.xp })
      expect(exported.progressao.avancos).toEqual(fixture.progress?.advances)

      await page.reload()
      await expect(sheet.locator('.character-edition')).toHaveText('Nível 4')
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices)
      expect(saved.progress).toEqual(fixture.progress)
      expect(saved.tracking).toEqual(fixture.tracking)
    })

    test('seleciona vários estados, conserva a ficha e remove cada estado separadamente', async ({ page }) => {
      await page.addInitScript((choices) => {
        const key = 'vagabond-character-draft'
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
      }, advancedPlayClass('druid', 4))
      await page.goto('/')

      const states = page.getByRole('region', { name: 'Estados', exact: true })
      const open = states.getByRole('button', { name: 'Adicionar estados' })
      await expect(states.getByText('Nenhum estado ativo.')).toBeVisible()
      const resources = (await page.locator('#recursos-jogo').boundingBox())!
      const panel = (await states.boundingBox())!
      expect(panel.x).toBe(resources.x)
      expect(panel.width).toBe(resources.width)
      expect(panel.y - resources.y - resources.height).toBeLessThan(12)

      await open.click()
      const dialog = page.getByRole('dialog', { name: 'Adicionar Estados' })
      const burning = dialog.getByRole('checkbox', { name: 'Em Chamas', exact: true })
      const prone = dialog.getByRole('checkbox', { name: 'Caído', exact: true })
      const confirm = dialog.getByRole('button', { name: 'Adicionar', exact: true })
      await expect(confirm).toBeDisabled()
      await expect(dialog.getByRole('checkbox', { name: 'Fadiga' })).toHaveCount(0)
      const burningHelp = page.getByRole('tooltip').filter({ hasText: 'No início dos seus turnos, sofra o dano' })
      if (!touch) {
        await dialog.getByText('Em Chamas', { exact: true }).hover()
        await expect(burningHelp).toBeVisible()
        await dialog.getByRole('heading').hover()
      }
      await burning.check()
      await page.keyboard.press('Escape')
      await expect(open).toBeFocused()
      await expect(states.getByRole('listitem')).toHaveCount(0)

      await open.click()
      await expect(burning).not.toBeChecked()
      await burning.check()
      await prone.check()
      await confirm.click()
      await expect(open).toBeFocused()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas', 'Caído'])
      const activeBurning = states.getByText('Em Chamas', { exact: true })
      if (touch) await activeBurning.tap()
      else await activeBurning.hover()
      await expect(burningHelp).toBeVisible()
      await open.click()
      await expect(burning).toHaveCount(0)
      await expect(prone).toHaveCount(0)
      await dialog.getByRole('button', { name: 'Fechar' }).click()

      await page.reload()
      await expect(states.getByRole('listitem')).toHaveCount(2)
      await states.getByRole('button', { name: 'Remover Caído' }).click()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas'])
      await expect(open).toBeFocused()
      await openNavigation(page)
      await page.getByRole('button', { name: 'EN — English' }).click()
      const englishStates = page.getByRole('region', { name: 'Conditions', exact: true })
      await expect(englishStates.getByRole('listitem')).toHaveText(['Burning'])
      await englishStates.getByText('Burning', { exact: true }).focus()
      await expect(page.getByRole('tooltip')).toContainText('Take the damage in parentheses at the start of your Turns')
      await englishStates.getByRole('button', { name: 'Remove Burning' }).click()
      await expect(englishStates.getByText('No active conditions.')).toBeVisible()
      await page.reload()
      await expect(states.getByText('Nenhum estado ativo.')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  })
}

test('ajusta os cinco recursos sem ultrapassar os limites e conserva os valores após recarregar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const hero = advancedPlayClass('druid', 4)
  await page.addInitScript((draft) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: draft }))
  }, { ...hero, tracking: { ...hero.tracking, hpMaxOffset: -1, fatigue: 4, luck: 6, counters: { study: 2, deadeye: 1 } } })
  await page.goto('/')

  const resources = page.getByRole('region', { name: 'Recursos', exact: true })
  const dialog = page.getByRole('dialog')
  const open = async (label: string, title = label) => {
    const trigger = resources.getByRole('button', { name: `Ajustar ${label}`, exact: true })
    await trigger.click()
    await expect(dialog).toHaveAccessibleName(title)
    return trigger
  }
  const amount = dialog.getByRole('spinbutton', { name: 'Valor' })
  const decrease = dialog.getByRole('button', { name: 'Diminuir · Valor' })
  const increase = dialog.getByRole('button', { name: 'Aumentar · Valor' })
  const save = dialog.getByRole('button', { name: 'Salvar' })

  const hp = await open('Pontos de Vida', 'Pontos de Vida')
  await increase.click()
  await expect(amount).toHaveValue('5')
  await increase.click()
  await expect(amount).toHaveValue('6')
  await decrease.click()
  await expect(amount).toHaveValue('5')
  await amount.fill('6')
  await decrease.click()
  await expect(amount).toHaveValue('5')
  await expect(save).toBeDisabled()
  await amount.fill('24')
  await expect(save).toBeDisabled()
  await amount.fill('23')
  await expect(increase).toBeDisabled()
  await save.click()
  await expect(hp).toBeFocused()
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')
  await open('Pontos de Vida', 'Pontos de Vida')
  await amount.fill('22')
  await page.keyboard.press('Escape')
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')

  await open('Mana')
  await decrease.click()
  await page.keyboard.press('Escape')
  await open('Fadiga')
  await increase.click()
  await expect(increase).toBeDisabled()
  await expect(dialog.locator('.quantity-stepper')).toBeFocused()
  await page.keyboard.press('Escape')
  await open('Sorte')
  await expect(increase).toBeDisabled()
  await decrease.click()
  await page.keyboard.press('Escape')
  await expect(resources.locator('.metric-luck dd')).toHaveText('5 / 4')
  await open('Dados de Estudo', 'Dados de Estudo')
  await amount.fill('0')
  await expect(decrease).toBeDisabled()
  await increase.click()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Abrir calculadora de magia' }).click()
  await expect(page.getByRole('dialog', { name: 'Calculadora de Magia' })).toContainText('1 / 8')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(resources.locator('.metric-hp dd')).toHaveText('23 / 23')
  await expect(resources.locator('.metric-mana dd')).toHaveText('1 / 8')
  await expect(resources.locator('.metric-fatigue dd')).toHaveText('5 / 5')
  await expect(resources.locator('.metric-luck dd')).toHaveText('5 / 4')
  await expect(resources.locator('.metric-study dd')).toHaveText('1')
  const tracking = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(tracking).toMatchObject({ hp: 23, hpMaxOffset: -1, mana: 1, fatigue: 5, luck: 5, counters: { study: 1, deadeye: 1 } })
})
