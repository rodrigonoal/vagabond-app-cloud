import { expectChoice, selectChoice, withSelectionOptions } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { advancedPlayClass } from '../fixtures/class-play'
import { switchNavigationLanguage } from './account-navigation'
import { inspectCatalogEntry, chooseCatalog, reasonTraining } from './catalog'
import { downloadCharacter } from './export'
import { consultPerks } from './perk-visibility'

const layouts = [
  { width: 320, height: 800, touch: true },
  { width: 1024, height: 800, touch: false },
  { width: 1440, height: 900, touch: false },
]

const removedPortuguese = /^(Progresso|Editar recursos|Moedas|Condições e modificadores|Habilidades e usos|Formas, familiares e invocações|Regras da ancestralidade|Regras e progressão da classe|Trocas? de escolhas)/i
const removedEnglish = /^(Progress|Edit resources|Coins|Conditions and modifiers|Features and uses|Forms, familiars and summons|Ancestry rules|Class rules and advancement|Choice changes)/i

function themeColor(locator: Locator, token: string) {
  return locator.evaluate((element, key) => {
    const swatch = document.createElement('span')
    swatch.style.color = getComputedStyle(element).getPropertyValue(`--${key}`).trim()
    return swatch.style.color
  }, token)
}

test('só encerra a Invisibilidade de Fade quando o ataque é rolado', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript(choices => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'dagger', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    spells: { ...hero.spells, 'class-3': 'fade' },
    tracking: { ...hero.tracking, concentration: ['fade'], localSpellEffects: { fade: { target: 'self', sustained: true } } },
  })
  await page.goto('/#ficha')
  const invisible = page.getByRole('region', { name: 'Estados', exact: true }).getByRole('button', { name: 'Invisível', exact: true })
  await expect(invisible).toBeVisible()
  const attack = page.locator('#combate').getByRole('button', { name: 'Adaga', exact: true })
  const roll = page.getByRole('button', { name: 'Rolar dados' })
  await attack.click()
  await expect(roll).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(invisible).toBeVisible()
  await attack.click()
  await roll.click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.concentration)).toEqual([])
  await page.reload()
  await expect(attack).toBeVisible()
  await expect(invisible).toHaveCount(0)
})

test('mostra o ataque da mão direita antes do ataque da esquerda', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'shield', quantity: 1 }, { id: 'longsword', quantity: 1 }],
    weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' },
      { item: 'longsword', copy: 1, grip: '1h', hand: 'right' }],
  })
  await page.goto('/#ficha')
  const attacks = page.getByRole('list', { name: 'Ataques disponíveis' }).getByRole('heading')
  await expect(attacks).toHaveText(['Espada Longa', 'Escudo', 'Sopro do Dragão'])
  await page.getByRole('button', { name: 'Detalhes de Escudo' }).click()
  const details = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Escudo', exact: true }) }).locator('.play-attack-details')
  await expect(details.getByText('Defesa', { exact: true })).toBeVisible()
  await expect(details).not.toContainText('Treinada')
  expect(await details.evaluate((element) => {
    const sizes = [...element.querySelectorAll('p, div, .quiet, strong')].map((part) => getComputedStyle(part).fontSize)
    return new Set(sizes).size
  })).toBe(1)
})

test('Forma Selvagem transforma as seções de Jogar e preserva recursos, estados e Conjuração', async ({ page },info) => {
  const hero = advancedPlayClass('druid', 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'changeling', resistance: '', armor: 'light-armor',
    purchases: [{ id: 'dagger', quantity: 1 }, { id: 'light-armor', quantity: 1 }, { id: 'trinket', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    heldFocus: 'trinket', focusHand: 'right',
    tracking: { ...hero.tracking, concentration: ['ability-doppelgang'], conditions: [{ id: 'prone', note: '' }] },
  })
  await page.goto('/#ficha')
  const wild = page.getByRole('region', { name: 'Forma Selvagem', exact: true })
  const forms = wild.locator('.catalog-chooser-trigger')
  const formOptions = page.getByRole('dialog', { name: /^Forma da fera$/i })
  const option = (id: string) => formOptions.locator('[data-choice-id="' + id + '"]')
  const selectForm = async (id: string) => {
    await forms.click()
    await option(id).locator('.reference-card-choose').click()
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
  const portrait = page.locator('.character-portrait-display')
  const portraitData = () => portrait.locator('canvas.pixel-sprite').evaluate(el => (el as HTMLCanvasElement).toDataURL())
  const initialPortrait = await portraitData()
  const originalMovement = await speeds.innerText()
  await expect(armor).toHaveText('1')
  await expect(dagger).toBeVisible()
  await expect(focus).toContainText('Tomar a Forma')
  await forms.click()
  await expect(option('wolf')).toHaveCount(0)
  await expect(option('cat')).toContainText('1 DV')
  await expect(option('cat').getByRole('img', { name: 'Visão no escuro' })).toBeVisible()
  await option('cat').locator('.reference-card-read').click()
  await expect(formOptions.getByRole('heading', { name: 'Gato', exact: true })).toBeVisible()
  await expect(formOptions.locator('.catalog-detail')).toContainText(/Garras/i)
  await formOptions.getByRole('button', { name: 'Escolher Gato', exact: true }).click()
  await page.getByRole('dialog', { name: 'Assumir forma' }).getByRole('button', { name: 'Trocar concentração' }).click()
  await expect(portrait.locator('.form-smoke')).toHaveCount(1)
  await expect(portrait.locator('.form-smoke')).toHaveCSS('z-index','2')
  await expect(portrait.locator('[data-profile=cat]')).toHaveCount(1)
  await expect(portrait.locator('.form-smoke')).toHaveCount(0)
  await portrait.screenshot({path:info.outputPath('cat.png')})
  await expect(focus).toContainText('Metamorfose')
  await expect(focus).not.toContainText('Tomar a Forma')
  await expect(forms).toHaveText('Gato')

  await expect(wild.locator('p:visible')).toHaveCount(0)
  await expect(attacks.getByRole('heading', { name: 'Garras' })).toBeVisible()
  const claws = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Garras' }) })
  await expect(claws.locator('.play-attack-damage')).toHaveText('1')
  await expect(claws.locator('.play-attack-checks')).toContainText('Sobrevivência')
  await expect(armor).toHaveText('0')
  await expect(saves).toContainText('Visão no escuro')
  await expect(speeds).toContainText('Escalada')
  await expect(speeds).toContainText('16 m')
  await expect(page.locator('#forma-selvagem-jogo')).toContainText(/reflexo de endireitamento/i)
  await expect(traits).not.toContainText(/reflexo de endireitamento/i)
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

  const openCalculator = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
  await expect(openCalculator).toBeEnabled()
  await openCalculator.click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=burn]').click()
  await calculator.locator('[data-delivery-id=touch]').click()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const cast = page.getByRole('dialog', { name: /Conjurar · Combustão/i })
  await cast.getByRole('button', { name: 'Resolver sem rolar' }).click()
  await cast.getByRole('radio', { name: 'Funcionou' }).check()
  await cast.getByRole('button', { name: 'Confirmar resultado' }).click()
  await expect(calculator).toBeHidden()
  await expect(focus).toContainText('Metamorfose')
  await expect(forms).toHaveText('Gato')
  await wild.getByRole('button', { name: 'Voltar à forma original' }).click()
  await expect(portrait.locator('.form-smoke')).toHaveCount(1)
  await expect(portrait.locator('.form-smoke')).toHaveCount(0)
  expect(await portraitData()).toBe(initialPortrait)
  await portrait.screenshot({path:info.outputPath('reverted.png')})
  await expect(forms).toContainText('Escolher uma fera')
  await expect(attacks.getByRole('heading', { name: 'Garras' })).toHaveCount(0)
  await expect(dagger).toBeVisible()
  await expect.poll(() => speeds.innerText()).toBe(originalMovement)
  await expect(armor).toHaveText('1')
  await expect(saves).not.toContainText('Visão no escuro')
  await expect(states).toContainText('Caído')
})

test('Metamorfose abre o catálogo de feras e filtra pelos Dados de Vida', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const hero = advancedPlayClass('wizard', 3)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, spells: { ...hero.spells, 'class-1': 'polymorph' } })
  await page.goto('/#ficha')

  const section = page.getByRole('region', { name: 'Metamorfose', exact: true })
  const trigger = section.locator('.catalog-chooser-trigger')
  const picker = page.getByRole('dialog', { name: /^Forma da fera$/i })
  const wolf = picker.locator('[data-choice-id="wolf"]')
  await trigger.click()
  await picker.getByRole('button', { name: 'Dados de Vida', exact: true }).click()
  await page.getByRole('menuitemcheckbox', { name: /^2 DV/ }).click()
  await page.keyboard.press('Escape')
  await expect(picker.locator('[data-choice-id="cat"]')).toHaveCount(0)
  await wolf.locator('.reference-card-read').click()
  await expect(picker.locator('.catalog-detail').getByRole('heading', { name: 'Lobo', exact: true })).toBeVisible()
  await picker.locator('.catalog-detail').getByRole('button', { name: 'Escolher Lobo' }).click()
  await expect(trigger).toHaveText('Lobo')
  await expect(section.locator('.play-shape-size')).toHaveCount(0)
  await expect(page.locator('#velocidades-jogo')).not.toContainText('Tamanho')
  await expect(section).not.toContainText('Selvageria')
  await trigger.click()
  await expect(wolf).toHaveAttribute('data-selected', 'true')
})

for (const width of [1440, 320]) {
  test(`Forma Selvagem em ${width} px mantém o tamanho junto à forma e aplica Selvageria nos ataques`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const hero = advancedPlayClass('druid', 7)
    await page.addInitScript((choices) => {
      localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
    }, {
      ...hero,
      tracking: { ...hero.tracking, concentration: ['polymorph'], wildShape: 'bear' },
    })
    await page.goto('/#ficha')

    const section = page.getByRole('region', { name: 'Forma Selvagem', exact: true })
    const trigger = section.locator('.catalog-chooser-trigger')
    const speeds = page.locator('#velocidades-jogo')
    const saves = page.locator('#resistencias-jogo')
    const actions = page.locator('#combate')
    const picker = page.getByRole('dialog', { name: /^Forma da fera$/i })
    const choose = async (id: string) => {
      await trigger.click()
      await picker.locator('[data-choice-id="' + id + '"] .reference-card-choose').click()
    }

    await expect(trigger).toHaveText('Urso')
    await expect(section.locator('.play-shape-size')).toHaveCount(0)
    await expect(speeds).not.toContainText('Médio')
    await expect(saves).not.toContainText('Tamanho')
    await expect(actions.getByText('Selvageria · Relíquia').first()).toBeVisible()
    await expect(actions.locator('.play-attack-damage').first()).toContainText('+ 1')
    await expect(section.getByText('Selvageria', { exact: true })).toHaveCount(0)

    await choose('wolf-dire')
    await expect(section.locator('.section-heading .play-shape-size')).toContainText('Grande')
    await expect(speeds).not.toContainText('Grande')
    await choose('dog')
    await expect(section.locator('.section-heading .play-shape-size')).toContainText('Pequeno ou médio')
    const walk = speeds.locator('[data-scale=turn]')
    await expect(walk.locator('dd')).toHaveCount(2)
    await expect(walk.locator('dd').first()).toContainText('12 m')
    await expect(walk.locator('dd').last()).toContainText('16 m')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

test('o Sopro do Dragão só rola depois de preparado e o preparo é gasto ao rolar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, advancedPlayClass('barbarian', 1))
  await page.goto('/#ficha')
  const attacks = page.locator('#combate')
  const breath = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Sopro do Dragão' }) })
  const roll = breath.getByRole('button', { name: 'Sopro do Dragão', exact: true })
  const prepare = attacks.locator('.section-heading').getByRole('button', { name: 'Preparar', exact: true })
  await expect(breath).toHaveAttribute('data-locked', 'true')
  await expect(roll).toBeDisabled()
  await expect(breath.locator('.play-attack-tags span')).toHaveText(['Cone de 6 metros', 'Ação ou pular o Movimento'])
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({width,height:900})
    await expect(breath).toBeVisible()
    const lines = await breath.locator('.play-attack-tags span').evaluateAll(nodes => nodes.flatMap(n => [...n.getClientRects()].map(r=>r.top)))
    expect(new Set(lines).size).toBe(1)
    await breath.screenshot({path:test.info().outputPath('breath-' + width + '.png')})
  }
  await expect(breath.locator('.play-breath-button')).toHaveCount(0)
  await prepare.click()
  await expect(roll).toBeEnabled()
  await expect(attacks.locator('.section-heading .play-breath-button')).toHaveText('Disparar')
  await attacks.getByRole('button', { name: 'Gerenciar ataques' }).click()
  const visibility = page.getByRole('dialog', { name: 'Gerenciar Ataques' })
  await visibility.getByRole('button', { name: 'Ocultar Sopro do Dragão' }).click()
  await visibility.getByRole('button', { name: 'Fechar' }).click()
  await expect(breath).toBeVisible()
  await expect(breath).not.toHaveAttribute('data-locked')
  await roll.click()
  await page.getByRole('button', { name: 'Rolar dados' }).click()
  await expect(prepare).toBeVisible()
  await expect(breath).toHaveCount(0)
})

test('registra a Marca do Caçador e prepara o Sopro do Dragão sem alterar o dano base', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const hero = { ...advancedPlayClass('barbarian', 1), heroClass: 'hunter',
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, tracking: { ...hero.tracking, modifiers: [{ kind: 'will', amount: 3, note: 'Bênção' }] } })
  await page.goto('/#ficha')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const attacks = page.locator('#combate')
  const breath = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Sopro do Dragão' }) })
  const actions = page.locator('#habilidades-jogo .section-heading')
  const markTarget = actions.getByRole('button', { name: 'Marcar alvo', exact: true })
  const markPanel = page.getByRole('region', { name: 'Marca do Caçador', exact: true })
  const prepare = attacks.locator('.section-heading').getByRole('button', { name: 'Preparar', exact: true })
  const exhale = attacks.locator('.section-heading').getByRole('button', { name: 'Disparar', exact: true })
  const inactiveBackground = await prepare.evaluate((button) => getComputedStyle(button).backgroundColor)
  await expect(breath.locator('.play-attack-checks')).toHaveText('Vontade 11')
  await expect(breath.getByText(/^Cone de/)).toBeVisible()
  await expect(actions.getByRole('button', { name: /^(Preparar|Disparar)$/ })).toHaveCount(0)
  const daggerRow = attacks.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: 'Adaga', exact: true }),
  })
  const daggerDamage = daggerRow.locator('.play-attack-damage')
  const baseDamage = await daggerDamage.innerText()
  const baseCritical = await daggerRow.getByText(/^Crítico/).innerText()
  const attackMark = attacks.locator('.play-attack-modifier[data-tone="mark"]')
  const markedProperty = daggerRow.locator('.play-attack-mark')
  const mark = page.getByRole('dialog', { name: 'Marca do Caçador' })
  await expect(markPanel).toHaveCount(0)
  await expect(attackMark).toHaveCount(0)
  await expect(markedProperty).toHaveCount(0)
  await expect(attacks.getByRole('button', { name: 'Marcar alvo' })).toHaveCount(0)
  await markTarget.click()
  await expect(mark.getByRole('button', { name: 'Confirmar alvo' })).toBeDisabled()
  await mark.getByRole('textbox', { name: 'Alvo' }).fill('Sentinela')
  await mark.getByRole('button', { name: 'Confirmar alvo' }).click()
  await prepare.click()
  await page.reload()
  await expect(markPanel).toContainText('Alvo marcado')
  await expect(markPanel).toContainText('Sentinela')
  await expect(markPanel.locator('.play-effect-target')).toHaveCSS('border-inline-start-color', await themeColor(markPanel, 'mech-mark'))
  await expect(page.locator('#marca-do-cacador-jogo + #habilidades-jogo')).toBeVisible()
  const markRules = markPanel.locator('details')
  const markSummary = markRules.getByText('Efeitos da Marca', { exact: true })
  await expect(markSummary).toBeVisible()
  await expect(markRules.getByRole('list')).toBeHidden()
  await markSummary.click()
  await expect(markRules.getByRole('listitem')).toHaveCount(3)
  await expect(markRules.getByRole('button', { name: 'Afiada', exact: true })).toBeVisible()
  await expect(markRules.getByRole('button', { name: 'Brutal', exact: true })).toBeVisible()
  await expect(markRules.getByRole('listitem').last()).toContainText('role 2d20 e use o maior')
  await markSummary.click()
  await expect(markRules.getByRole('list')).toBeHidden()
  await expect(attackMark).toContainText('Marca do Caçador · Sentinela')
  await expect(markedProperty).toHaveText('Contra a Marca · Brutal')
  await expect(daggerRow.getByText(/^Crítico/)).toHaveText(baseCritical)
  await expect(breath.locator('.play-attack-mark')).toHaveCount(0)
  await expect(page.locator('#concentracao-jogo')).toHaveCount(0)
  await expect(exhale).toHaveAccessibleDescription('Abra o rolador com 2d6! para exalar.')
  await expect(exhale).toHaveAttribute('data-tone', 'acid')
  await expect(exhale).toHaveCSS('background-color', await themeColor(exhale, 'markerAcid'))
  await expect(exhale).not.toBeFocused()
  await expect(exhale).not.toHaveCSS('background-color', inactiveBackground)
  await expect(prepare).toHaveCount(0)
  const breathDetails = attacks.getByRole('button', { name: 'Detalhes de Sopro do Dragão' })
  await expect(breathDetails).toHaveAttribute('aria-expanded', 'false')
  await expect(attacks.getByRole('button', { name: 'Limpar preparo' })).toBeHidden()
  await breathDetails.click()
  await expect(attacks.getByRole('button', { name: 'Limpar preparo' })).toBeVisible()
  await expect(breath.getByText(/turno posterior da mesma Cena/)).toBeVisible()
  await breathDetails.click()
  await expect(daggerDamage).toHaveText(baseDamage)
  await markTarget.click()
  await mark.getByRole('textbox', { name: 'Alvo' }).fill('Guarda')
  await expect(mark.getByRole('status')).toContainText('A nova Marca substitui a anterior.')
  await mark.getByRole('button', { name: 'Confirmar alvo' }).click()
  await expect(markPanel).toContainText('Guarda')
  await expect(markPanel).not.toContainText('Sentinela')
  await expect(attackMark).toContainText('Guarda')
  await expect(attackMark).not.toContainText('Sentinela')
  await exhale.click()
  const roller = page.getByRole('dialog', { name: 'Rolar dados' })
  await expect(roller.getByLabel('Quantidade de d6', { exact: true })).toHaveText('2')
  await expect(roller.getByRole('button', { name: 'Dado explosivo d6' })).toHaveAttribute('aria-pressed', 'true')
  await roller.getByRole('button', { name: 'Fechar rolador' }).click()
  await expect(exhale).toHaveAttribute('aria-pressed', 'true')
  await expect(breath.locator('.play-attack-tags span')).toHaveText(['Cone de 6 metros', 'Ação ou pular o Movimento'])
  await breath.locator('.play-attack-tags button').click()
  await expect(roller.getByLabel('Quantidade de d6', { exact: true })).toHaveText('2')
  await roller.getByRole('button', { name: 'Fechar rolador' }).click()
  await breathDetails.click()
  await attacks.getByRole('button', { name: 'Limpar preparo' }).click()
  await expect(exhale).toHaveCount(0)
  await expect(prepare).toHaveAttribute('aria-pressed', 'false')
  await page.mouse.move(0, 0)
  await page.reload()
  await expect(prepare).toHaveCSS('background-color', inactiveBackground)
  await attacks.getByRole('button', { name: 'Gerenciar ataques' }).click()
  const visibility = page.getByRole('dialog', { name: 'Gerenciar Ataques' })
  await visibility.getByRole('button', { name: 'Ocultar Sopro do Dragão' }).click()
  await visibility.getByRole('button', { name: 'Fechar' }).click()
  await expect(breath).toHaveCount(0)
  await expect(prepare).toBeVisible()
  await page.setViewportSize({ width: 320, height: 844 })
  await expect(markTarget).toBeVisible()
  await expect(markPanel).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const states = page.locator('#estados-jogo')
  await states.getByRole('button', { name: 'Adicionar estados' }).click()
  const picker = page.getByRole('dialog', { name: 'Adicionar Estados' })
  await picker.getByRole('checkbox', { name: 'Incapacitado', exact: true }).check()
  await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(markTarget).toBeDisabled()
  await expect(markPanel).toContainText('Guarda')
  await states.getByRole('button', { name: 'Remover Incapacitado', exact: true }).click()
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('[data-play-panel="hunter-mark"]:has(#marca-do-cacador-jogo) + [data-play-panel="traits"]')).toBeVisible()
  }
  await expect(page.locator('[data-play-panel="hunter-mark"] > #marca-do-cacador-jogo h2')).toHaveAttribute('draggable', 'true')
  await markPanel.getByRole('button', { name: 'Remover marca' }).click()
  await expect(markPanel).toHaveCount(0)
  await expect(markTarget).toBeFocused()
  await expect(attackMark).toHaveCount(0)
  await expect(markedProperty).toHaveCount(0)
  await page.reload()
  await expect(markPanel).toHaveCount(0)
})

test('vincula o Imbuir à arma certa e exibe Ataque Furtivo no Ladino', async ({ page }) => {
  const base = advancedPlayClass('rogue', 1)
  const hero = { ...base, heroClass: 'magus', tracking: { ...base.tracking, mana: 2, concentration: ['ward'] },
    spells: { 'class-1': 'burn', 'class-2': 'ward' },
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, hero)
  await page.goto('/#ficha')
  const attacks = page.locator('#combate')
  const actions = page.locator('#magia-jogo .play-spell-actions')
  const imbue = page.getByRole('dialog', { name: /^Imbuir contínuo$/i })
  const dagger = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) })
  const details = dagger.getByRole('button', { name: 'Detalhes de Adaga' })
  const register = actions.getByRole('button', { name: 'Imbuir contínuo', exact: true })
  const change = actions.getByRole('button', { name: 'Arma Imbuída', exact: true })
  await expect(actions.getByRole('button').last()).toHaveAccessibleName('Conjurar')
  await expect(register).toBeVisible()
  await details.click()
  await expect(dagger.getByRole('button', { name: /imbuir/i })).toHaveCount(0)
  await register.click()
  await expect(imbue).toContainText('Para trocar o feitiço, abra mão do Movimento.')
  await expectChoice(imbue.getByRole('combobox', { name: 'Arma' }), 'dagger-1')
  await selectChoice(imbue.getByRole('combobox', { name: 'Feitiço' }), 'burn')
  await imbue.getByRole('button', { name: 'Confirmar imbuimento' }).click()
  await page.reload()
  await expect(dagger.getByRole('status')).toHaveText('Imbuída (contínua): Combustão')
  await expect(dagger.getByRole('status')).toHaveCSS('font-weight', '700')
  await expect(page.locator('#concentracao-jogo')).toContainText('Escudo Arcano')
  await expect(page.locator('#concentracao-jogo')).not.toContainText('Combustão')
  await expect(page.locator('#play-mana-value')).toHaveText('2 / 2')
  await expect(change).toBeVisible()
  const manage = attacks.getByRole('button', { name: 'Gerenciar ataques' })
  const visibility = page.getByRole('dialog', { name: 'Gerenciar Ataques' })
  await manage.click()
  await visibility.getByRole('button', { name: 'Ocultar Adaga' }).click()
  await visibility.getByRole('button', { name: 'Fechar' }).click()
  await change.click()
  await expect(imbue.getByRole('status')).toContainText('Adaga · Combustão')
  await page.keyboard.press('Escape')
  await expect(change).toBeFocused()
  await manage.click()
  await visibility.getByRole('button', { name: 'Mostrar Adaga' }).click()
  await visibility.getByRole('button', { name: 'Fechar' }).click()
  await change.click()
  await selectChoice(imbue.getByRole('combobox', { name: 'Feitiço' }), 'ward')
  await imbue.getByRole('button', { name: 'Confirmar imbuimento' }).click()
  await expect(dagger.getByRole('status')).toHaveText('Imbuída (contínua): Escudo Arcano')
  await change.click()
  await imbue.getByRole('button', { name: 'Encerrar imbuimento' }).click()
  await expect(dagger.getByRole('status')).toHaveCount(0)
  await expect(register).toBeVisible()
  await page.evaluate((choices) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices })), {
    ...hero, heroClass: 'rogue', spells: {},
  })
  await page.reload()
  await expect(attacks).toContainText('Ataque Furtivo · +1d4')
  await expect(attacks).toContainText('Primeiro acerto do turno com Vantagem')
})

test('o Paladino gerencia Imbuir contínuo ao lado da Calculadora no celular', async ({ page }) => {
  const hero = advancedPlayClass('revelator', 1)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [],
    tracking: { ...hero.tracking, conditions: [{ id: 'dazed', note: '' }] },
  })
  await page.goto('/#ficha')
  const actions = page.locator('#magia-jogo .play-spell-actions')
  await expect(actions.getByRole('button').last()).toHaveAccessibleName('Conjurar')
  const button = actions.getByRole('button', { name: 'Imbuir contínuo', exact: true })
  const dialog = page.getByRole('dialog', { name: /^Imbuir contínuo$/i })
  const confirm = dialog.getByRole('button', { name: 'Confirmar imbuimento' })
  await button.click()
  await expect(dialog).toContainText('Seu desconto é aplicado à Entrega Aura.')
  await expect(dialog).not.toContainText('abra mão do Movimento')
  await expect(confirm).toBeDisabled()
  await page.keyboard.press('Escape')
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' }).check()
  await button.click()
  await selectChoice(dialog.getByRole('combobox', { name: 'Feitiço' }), 'burn')
  await confirm.click()
  await expect(actions.getByRole('button', { name: 'Arma Imbuída', exact: true })).toBeVisible()
  await expect(page.locator('#combate').getByRole('status')).toHaveText('Imbuída (contínua): Combustão')
  await expect(page.locator('#concentracao-jogo')).toHaveCount(0)
  expect(await actions.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
})

test('mantém as regras de cura sem botões ou modais automáticos em Jogar', async ({ page }) => {
  const hero = advancedPlayClass('revelator', 6)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, perks: { initial: { id: 'second-wind' } },
    tracking: { ...hero.tracking, counters: { 'second-wind': 1 }, conditions: [{ id: 'blinded', note: '' }] },
  })
  await page.goto('/#ficha')
  const resources = page.locator('#recursos-jogo')
  await expect(resources.locator('.section-heading .play-recovery-actions > button')).toHaveText(['Estudar', 'Descansar'])
  await expect(page.getByRole('button', { name: /Imposição de Mãos|Retomar o Fôlego|Nova Jornada/i })).toHaveCount(0)
  const traits = page.locator('#habilidades-jogo')
  for (const name of [/Imposição de Mãos/i, /Retomar o Fôlego/i]) {
    const rule = traits.locator('details').filter({ has: page.locator('summary').filter({ hasText: name }) })
    await rule.locator('summary').click()
    await expect(rule.locator('.ability-copy')).toBeVisible()
  }
  await expect(page.getByRole('dialog', { name: /Imposição de Mãos|Retomar o Fôlego|Nova Jornada/i })).toHaveCount(0)
  await expect(resources.locator('#play-hp-value')).toContainText(/^4\b/)
  await expect(resources.locator('#play-mana-value')).toContainText(/^2\b/)
  await resources.getByRole('button', { name: 'Descansar', exact: true }).click()
  await page.getByRole('button', { name: 'Tomar fôlego' }).click()
  await page.getByRole('button', { name: 'Confirmar fôlego' }).click()
  await expect(resources.locator('#play-hp-value')).not.toContainText(/^4\b/)
})

test('oculta Sortudo quando o Descanso informa e aplica a Sorte adicional do Hobbit', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, ancestry: 'halfling', resistance: '', tracking: { ...hero.tracking, luck: 1 } })
  await page.goto('/#ficha')
  const sortudo = page.locator('#habilidades-jogo summary').filter({ hasText: 'Sortudo' })
  await expect(sortudo).toHaveCount(0)
  await consultPerks(page, true)
  await expect(sortudo).toBeVisible()
  await consultPerks(page, false)
  await expect(sortudo).toHaveCount(0)
  const resources = page.locator('#recursos-jogo')
  await resources.getByRole('button', { name: 'Descansar', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Descanso', exact: true })
  await expect(dialog).toContainText('Sortudo: você ganha 1 ponto adicional de Sorte ao Descansar. Sorte após o Descanso: 5.')
  await dialog.getByRole('button', { name: 'Confirmar Descanso' }).click()
  await expect(resources.locator('#play-luck-value')).toContainText(/^5\b/)
  const addFatigue = resources.getByRole('button', { name: 'Aumentar · Fadiga', exact: true })
  for (let i = 0; i < 5; i++) await addFatigue.click()
  await page.getByRole('button', { name: 'Confirmar Fadiga 5' }).click()
  await expect(sortudo).toBeVisible()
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
    ['resolve', 'Vantagem nos Testes de Resistência'],
    ['valor', 'Vantagem nos Testes de ataque e Conjuração'],
  ]) {
    await card.getByRole('button', { name: 'Tocar' }).click()
    await expect(dialog.getByRole('button', { name: 'Confirmar sucesso' })).toBeDisabled()
    await selectChoice(dialog.getByRole('combobox', { name: 'Benefício' }), benefit)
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

test('mostra propriedades e Crítico no resumo sem repetir informações nos detalhes', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'greataxe', quantity: 1 }, { id: 'greatsword', quantity: 1 }],
    weapons: [{ item: 'greataxe', copy: 1, grip: '2h' }],
  })
  await page.goto('/#ficha')
  const attacks = page.locator('#combate')
  const attack = (name: string) => attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name, exact: true }) })
  const axe = attack('Machado Grande')
  const axeTags = axe.locator('.play-attack-tags')
  const expandAxe = axe.getByRole('button', { name: 'Detalhes de Machado Grande' })
  await expect(expandAxe).toHaveAttribute('aria-expanded', 'false')
  await expect(axeTags.getByText('Golpe Amplo', { exact: true })).toBeVisible()
  await expect(axeTags).not.toContainText('Brutal')
  await expect(axeTags.getByText('Crítico 20 + d10', { exact: true })).toBeVisible()
  await expandAxe.click()
  await expect(axe.locator('.play-attack-details').getByText('Brutal', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Entrar em Fúria', exact: true }).click()
  await expect(axeTags.getByText('Crítico 20 + d12', { exact: true })).toBeVisible()

  await page.setViewportSize({ width: 320, height: 800 })
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  await inventory.getByRole('checkbox', { name: /Equipar · Espada grande · Mão esquerda/i }).check()
  const sword = attack('Espada Grande')
  const swordTags = sword.locator('.play-attack-tags')
  const expandSword = sword.getByRole('button', { name: 'Detalhes de Espada Grande' })
  await expect(expandSword).toHaveAttribute('aria-expanded', 'false')
  await expect(swordTags).not.toContainText('Afiada')
  const critical = swordTags.getByText('Crítico 19', { exact: true })
  await expect(critical).toHaveCSS('color', await swordTags.evaluate((tag) => getComputedStyle(tag).color))
  await expect(critical).toHaveCSS('font-weight', '400')
  await expandSword.click()
  await expect(critical).toBeVisible()
  await expect(sword.locator('.play-attack-checks')).toContainText('Armas Brancas')
  const swordDetails = sword.locator('.play-attack-details')
  await expect(swordDetails).toContainText('Duas mãos')
  await expect(swordDetails.getByText('Afiada', { exact: true })).toBeVisible()
  await expect(swordDetails).not.toContainText(/Crítico 19|Armas Brancas/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await switchNavigationLanguage(page)
  const swordInEnglish = attack('Greatsword').locator('.play-attack-tags')
  await expect(swordInEnglish).not.toContainText('Keen')
  await expect(swordInEnglish.getByText('Critical 19', { exact: true })).toBeVisible()
})

test('exibe a munição apenas nos detalhes do ataque', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, pack: 'highwayman',
    weapons: [{ item: 'sawn-off-shotgun', copy: 1, grip: '1h' }],
  })
  await page.goto('/#ficha')
  const attack = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Espingarda de Cano Serrado', exact: true }) })
  const expand = attack.getByRole('button', { name: 'Detalhes de Espingarda de Cano Serrado' })
  const ammo = attack.getByText('Caixa de Cartuchos', { exact: true })
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await expect(ammo).toBeHidden()
  await expand.click()
  await expect(ammo).toBeVisible()
  await expand.click()
  await expect(ammo).toBeHidden()
})

test('combina o dado de Brutal com um limiar de Crítico reduzido', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 3)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, heroClass: 'fighter',
    perks: { ...hero.perks, 'class-fighter': { id: 'heavy-arms' } },
    purchases: [{ id: 'greataxe', quantity: 1 }], weapons: [{ item: 'greataxe', copy: 1, grip: '2h' }],
  })
  await page.goto('/#ficha')
  await expect(page.locator('#combate').getByText('Crítico 19 + d10', { exact: true })).toBeVisible()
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
  const manage = attacks.getByRole('button', { name: 'Gerenciar ataques' })
  const visibility = page.getByRole('dialog', { name: 'Gerenciar Ataques' })
  const close = visibility.getByRole('button', { name: 'Fechar' })
  const row = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) })
  const details = row.getByRole('button', { name: 'Detalhes de Adaga' })
  const grip = row.getByText('Uma mão', { exact: false })
  await expect(attacks.getByRole('button', { name: 'Ocultar Adaga' })).toHaveCount(0)
  await expect(grip).toBeHidden()
  await details.click()
  await expect(grip).toBeVisible()
  await details.click()
  await manage.click()
  await visibility.getByRole('button', { name: 'Ocultar Adaga' }).click()
  await close.click()
  await expect(dagger).toHaveCount(0)
  await expect(attacks).toContainText('1/2 mãos')
  await page.setViewportSize({ width: 320, height: 800 })
  await page.reload()
  await expect(dagger).toHaveCount(0)
  await manage.click()
  await visibility.getByRole('button', { name: 'Mostrar Adaga' }).click()
  await close.click()
  await expect(dagger).toBeVisible()
  await manage.click()
  await expect(visibility.getByRole('button', { name: 'Ocultar Adaga' })).toBeVisible()
})

test('Fadiga 5 zera PV e velocidade e não é removida por Descanso', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, tracking: { ...hero.tracking, fatigue: 4 } })
  await page.goto('/#ficha')
  const speeds = page.locator('#velocidades-jogo')
  const resources = page.locator('#recursos-jogo')
  const movementNotes = speeds.getByRole('list', { name: 'Modificadores de movimento' })
  await expect(movementNotes.getByRole('listitem')).toHaveText('Fadiga · Não pode Correr.')
  await resources.getByRole('button', { name: 'Aumentar · Fadiga' }).click()
  const review = page.getByRole('dialog', { name: 'Atingir 5 de Fadiga' })
  await expect(review).toContainText('4 → 5')
  await expect(review).toContainText('4/4 → 0/0')
  await review.getByRole('button', { name: 'Cancelar' }).click()
  await expect(resources.locator('#play-hp-value')).toHaveText('4 / 4')
  await resources.getByRole('button', { name: 'Aumentar · Fadiga' }).click()
  await review.getByRole('button', { name: 'Confirmar Fadiga 5' }).click()
  await resources.getByRole('button', { name: 'Diminuir · Sorte' }).click()
  await resources.getByRole('button', { name: 'Desfazer Fadiga 5' }).click()
  await expect(resources.locator('#play-hp-value')).toHaveText('4 / 4')
  await expect(resources.locator('#play-luck-value')).toHaveText('3 / 4')
  await resources.getByRole('button', { name: 'Aumentar · Fadiga' }).click()
  await review.getByRole('button', { name: 'Confirmar Fadiga 5' }).click()
  await expect(resources.locator('#play-hp-value')).toHaveText('0 / 0')
  await expect(speeds.locator('.speed-grid strong').first()).toHaveText('0 m')
  await expect(movementNotes).toHaveCount(0)
  await resources.getByRole('button', { name: 'Descansar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Confirmar Descanso' })).toBeDisabled()
  await page.reload()
  await expect(resources.locator('#play-hp-value')).toHaveText('0 / 0')
})

test('estados derivados zeram o movimento e somem ao remover sua origem', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, ancestry: 'changeling', resistance: '', tracking: { ...hero.tracking, concentration: ['ability-doppelgang'] } })
  await page.goto('/#ficha')
  const states = page.locator('#estados-jogo')
  const focus = page.getByRole('region', { name: 'Concentração', exact: true })
  const speeds = page.locator('#velocidades-jogo .speed-grid strong')
  await expect(speeds.first()).toBeVisible()
  await expect(focus).toContainText('Tomar a Forma')
  const startingSpeeds = await speeds.allTextContents()
  const addState = async (name: string) => {
    await states.getByRole('button', { name: 'Adicionar estados' }).click()
    const picker = page.getByRole('dialog')
    await picker.getByRole('checkbox', { name, exact: true }).check()
    await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
  }
  await addState('Atordoado')
  await expect(focus).toHaveCount(0)
  const open = page.locator('#habilidades-jogo .section-heading').getByRole('button', { name: 'Concentrar', exact: true })
  await expect(open).toBeDisabled()
  await expect(page.getByText('Atordoado · Não pode manter Concentração.', { exact: true })).toHaveCount(0)
  const movementNotes = page.getByRole('list', { name: 'Modificadores de movimento' })
  await expect(movementNotes.getByRole('listitem')).toHaveText('Atordoado · Mover exige uma Ação.')
  await expect(speeds).toHaveText(startingSpeeds)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.concentration)).toEqual([])
  await addState('Paralisado')
  await expect(states).toContainText('Incapacitado')
  await expect(states).toContainText('Vulnerável')
  await expect(states.getByRole('button', { name: 'Remover Incapacitado' })).toHaveCount(0)
  await expect(speeds).toHaveText(startingSpeeds.map(() => /^0\b/))
  await expect(movementNotes).toHaveCount(0)
  await expect(page.locator('#resistencias-jogo').getByRole('button', { name: 'Reflexo Falha' })).toBeVisible()
  await page.reload()
  await expect(speeds).toHaveText(startingSpeeds.map(() => /^0\b/))
  await states.getByRole('button', { name: 'Remover Paralisado' }).click()
  await expect(states).not.toContainText('Incapacitado')
  await expect(speeds).toHaveText(startingSpeeds)
  await states.getByRole('button', { name: 'Remover Atordoado' }).click()
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Concentrar', exact: true })
  await selectChoice(dialog.getByRole('combobox', { name: 'Em que você vai concentrar?' }), 'ability-doppelgang')
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  await focus.getByRole('button', { name: 'Encerrar concentração em Tomar a Forma' }).click()
  await expect(focus).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('recolhe a anotação do item por padrão e preserva o texto após recarregar', async ({ page }) => {
  const hero = advancedPlayClass('vanguard', 1)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, purchases: [{ id: 'rations', quantity: 5 }] })
  await page.goto('/#ficha')
  const equipment = page.locator('#equipamento-jogo')
  const item = equipment.locator('.manual-entry-details').filter({ has: page.getByText(/× Rações de Viagem/i) })
  const note = item.getByRole('textbox', { name: 'Anotação do item' })
  const showNote = item.locator('summary').filter({ hasText: /^Anotação do item$/ })
  const openItem = async () => {
    await equipment.locator(':scope > summary').click()
    await item.locator(':scope > summary').click()
  }
  await openItem()
  await expect(note).toBeHidden()
  await expect(item.getByRole('spinbutton', { name: 'Quantidade total' })).toBeVisible()
  await showNote.click()
  await note.fill('Separadas para a próxima Jornada.')
  await page.reload()
  await openItem()
  await expect(note).toBeHidden()
  await showNote.click()
  await expect(note).toHaveValue('Separadas para a próxima Jornada.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('o seletor de estados omite imunidades completas sem omitir Vulnerável', async ({ page }) => {
  const hero = advancedPlayClass('revelator', 6)
  const choices: Decisions = {
    ...hero, trainings: { ...hero.trainings, 0: 'detect' },
    progress: { ...hero.progress!, advances: hero.progress!.advances!.map((advance, index) => index === 0
      ? { ...advance, choices: { stat: 'awareness' } }
      : index === 1 ? { ...advance, choices: { perk: { id: 'situational-awareness' } } } : advance) },
  }
  expect(deriveCharacter(choices).countPerk('situational-awareness')).toBe(1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, choices)
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Adicionar estados' }).click()
  const picker = page.getByRole('dialog')
  for (const name of ['Cego', 'Paralisado', 'Enjoado']) {
    await expect(picker.getByRole('checkbox', { name, exact: true })).toHaveCount(0)
  }
  await expect(picker.getByRole('checkbox', { name: 'Vulnerável', exact: true })).toBeEnabled()
})

for (const level of [4,8]) test('Dilacerar altera só o dado e bônus no nível '+level, async ({page},info) => {
  const hero = advancedPlayClass('barbarian',level)
  const choices = { ...hero, purchases:[{ id:'dagger',quantity:1 }], weapons:[{item:'dagger',copy:1,grip:'1h'}] }
  await page.addInitScript(c=>localStorage.setItem('vagabond-character-draft',JSON.stringify({ version:2, choices:c })),choices)
  await page.goto('/#ficha')
  const panel = page.locator('#combate')
  await expect(panel.locator('.rage-delta')).toHaveCount(0)
  await page.getByRole('button',{name:'Entrar em Fúria',exact:true}).click()
  await expect(panel.locator('.rage-delta')).toHaveText(['d6!', '+ '+level/4])
  await expect(page.locator('.character-portrait-display .gm-rage')).toBeVisible()
  await page.locator('.character-portrait-display').screenshot({path:info.outputPath('barbarian.png'),animations:'disabled'})
  await expect(page.locator('.app-toast')).toHaveCount(0,{timeout:10000})
  await panel.screenshot({path:info.outputPath('rage-'+level+'.png')})
  await page.locator('.play-rage-button').click()
  await expect(panel.locator('.rage-delta')).toHaveCount(0)
})

test('ativa e encerra Fúria no cabeçalho de Habilidades e atualiza os ataques', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { ...hero.tracking, concentration: ['ability-telepath'], conditions: [{ id: 'prone', note: '' }, { id: 'frightened', note: '' }] },
  })
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/#ficha')
  const traits = page.getByRole('region', { name: 'Habilidades', exact: true })
  const header = traits.locator('.section-heading')
  const rage = header.getByRole('button', { name: 'Entrar em Fúria', exact: true })
  const endRage = header.getByRole('button', { name: 'Em Fúria', exact: true })
  const breath = page.locator('#combate').getByRole('button', { name: 'Preparar', exact: true })
  const eye = header.getByRole('button', { name: 'Gerenciar habilidades' })
  const conditions = page.locator('#estados-jogo')
  const attacks = page.locator('#combate')
  const attackHeading = attacks.locator('.section-heading')
  const idleAttacks = await attackHeading.evaluate((header) => getComputedStyle(header).backgroundColor)
  const dagger = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Adaga', exact: true }) }).locator('.play-attack-damage')
  await expect(page.getByRole('region', { name: 'Fúria', exact: true })).toHaveCount(0)
  await expect(rage).toBeVisible()
  await expect(header.getByRole('button', { name: 'Agarrar Inimigo', exact: true })).toHaveCount(0)
  await expect(breath).toBeVisible()
  await expect(rage.locator('svg')).toBeVisible()
  await expect(breath.locator('svg')).toBeVisible()
  await expect(eye).toBeVisible()
  const inactiveBackground = await rage.evaluate((button) => getComputedStyle(button).backgroundColor)
  await expect.poll(async () => {
    const [rageButton, breathButton, eyeButton] = await Promise.all([rage.boundingBox(), breath.boundingBox(), eye.boundingBox()])
    return !!rageButton && !!breathButton && !!eyeButton && rageButton.x + rageButton.width <= eyeButton.x &&
      breathButton.x + breathButton.width <= 320 && eyeButton.x + eyeButton.width <= 320 &&
      breathButton.y !== rageButton.y &&
      Math.abs(rageButton.y + rageButton.height / 2 - eyeButton.y - eyeButton.height / 2) < 1
  }).toBe(true)
  const rules = traits.locator('details').filter({ has: page.getByText('Fúria', { exact: true }) })
  await rules.locator('summary').click()
  await expect(rules.getByText(/A Fúria termina se/)).toBeVisible()
  await expect(dagger).toHaveText('d4')
  await expect(conditions).toContainText('Amedrontado')
  await rage.click()
  await expect(attacks.locator('.rage-delta')).toHaveText(['d6'])
  await expect(attackHeading).toHaveCSS('background-color', idleAttacks)
  await expect(dagger.locator('.rage-delta')).toHaveCSS('font-weight','800')
  await expect(conditions).toContainText('Em Fúria')
  await expect(conditions).not.toContainText('Amedrontado')
  await conditions.getByRole('button', { name: 'Adicionar estados' }).click()
  await expect(page.getByRole('dialog').getByRole('checkbox', { name: 'Amedrontado', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dagger).toHaveText('d6')
  await expect(page.locator('.play-saves')).toContainText('−1 por dado recebido · Fúria')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking.concentration)).toEqual([])
  await page.reload()
  await expect(attacks.locator('.rage-delta')).toHaveText(['d6'])
  await expect(dagger).toHaveText('d6')
  await expect(endRage).toHaveAccessibleDescription('Ative para encerrar a Fúria.')
  await expect(endRage).toHaveCSS('background-color', await themeColor(endRage, 'mech-rage'))
  await expect(endRage).not.toBeFocused()
  await expect(endRage).not.toHaveCSS('background-color', inactiveBackground)
  await endRage.click()
  await expect(attacks.locator('.rage-delta')).toHaveCount(0)
  await expect(attackHeading).toHaveCSS('background-color', idleAttacks)
  await page.mouse.move(0, 0)
  await expect(rage).toHaveCSS('background-color', inactiveBackground)
  await expect(conditions).not.toContainText('Em Fúria')
  await expect(conditions.getByRole('button', { name: /Remover/ })).toHaveCount(1)
  await expect(page.locator('.play-saves')).not.toContainText('−1 por dado recebido · Fúria')
  await expect(dagger).toHaveText('d4')
})

test('empunha a Marreta Orgânica com Brutamontes e larga sem reempunhar arma', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'orc', resistance: '', perks: { ...hero.perks, 'ancestry-beefy': { id: 'bully' } },
    purchases: [{ id: 'javelin', quantity: 1 }], weapons: [{ item: 'javelin', copy: 1, grip: '1h' }],
  })
  await page.goto('/#ficha')
  const sizeNote = 'Grande para Agarrar e Empurrar.'
  const saveNotes = page.getByRole('list', { name: 'Modificadores de Resistência' })
  await expect(saveNotes.getByRole('listitem').filter({ hasText: sizeNote })).toHaveText(`Imponente · ${sizeNote}`)
  await expect(page.locator('#velocidades-jogo')).not.toContainText(sizeNote)
  await expect(page.locator('#velocidades-jogo summary')).toHaveCount(0)
  const header = page.locator('#habilidades-jogo .section-heading')
  const grab = header.getByRole('button', { name: 'Agarrar Inimigo', exact: true })
  const release = header.getByRole('button', { name: 'Largar Inimigo', exact: true })
  const attacks = page.locator('#combate')
  const javelin = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Azagaia', exact: true }) })
  const unarmed = attacks.getByRole('heading', { name: 'Desarmado', exact: true })
  const maul = attacks.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Marreta Orgânica', exact: true }) })
  const load = attacks.locator('.play-attack-load')
  await expect(header.getByRole('button').filter({ hasText: /Agarrar Inimigo|Entrar em Fúria/ }))
    .toHaveText(['Agarrar Inimigo', 'Entrar em Fúria'])
  await expect(grab.locator('svg.lucide-biceps-flexed')).toBeVisible()
  await expect(grab).toHaveAttribute('data-active', 'false')
  await expect(javelin.locator('.play-attack-tags').getByText('Crítico 20', { exact: true })).toBeVisible()
  await grab.click()
  await page.mouse.move(0, 0)
  await expect(release).toBeVisible()
  await expect(release).toHaveCSS('background-color', await themeColor(release, 'mech-brawl'))
  await expect(javelin).toHaveCount(0)
  await expect(unarmed).toHaveCount(0)
  await expect(load).toHaveText('2/2 mãos · 0/3 espaços')
  await expect(maul.locator('.play-attack-damage')).toHaveText(/^1?d4$/)
  await expect(maul.locator('.play-attack-tags').getByText('Crítico 20', { exact: true })).toBeVisible()
  await expect(maul.locator('.play-attack-checks')).toContainText('Briga')
  await maul.getByRole('button', { name: 'Detalhes de Marreta Orgânica' }).click()
  await expect(maul.getByText(/Duas mãos/)).toBeVisible()
  await expect(maul.locator('.play-attack-details strong', { hasText: /^Defesa$/ }).first()).toBeVisible()
  await page.reload()
  await expect(maul).toBeVisible()
  await release.click()
  await expect(maul).toHaveCount(0)
  await expect(unarmed).toBeVisible()
  await expect(javelin).toHaveCount(0)
  await expect(load).toHaveText('0/2 mãos · 0/3 espaços')
  await grab.click()
  const states = page.locator('#estados-jogo')
  await states.getByRole('button', { name: 'Adicionar estados' }).click()
  const picker = page.getByRole('dialog', { name: 'Adicionar Estados' })
  await picker.getByRole('checkbox', { name: 'Inconsciente', exact: true }).check()
  await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(grab).toBeDisabled()
  await expect(maul).toHaveCount(0)
  await states.getByRole('button', { name: 'Remover Inconsciente' }).click()
  await expect(grab).toBeEnabled()
  await expect(unarmed).toBeVisible()
  await grab.click()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  const equipJavelin = inventory.getByRole('checkbox', { name: 'Equipar · Azagaia · Mão esquerda', exact: true })
  await expect(equipJavelin).not.toBeChecked()
  await equipJavelin.check()
  await expect(grab).toBeEnabled()
  await expect(javelin).toBeVisible()
  await equipJavelin.uncheck()
  await expect(unarmed).toBeVisible()
  await expect(maul).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('Inconsciente encerra Fúria e bloqueia Sopro sem alargar a falha automática em Perícias', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, resistance: 'fire', tracking: { ...hero.tracking, conditions: [{ id: 'unconscious', note: '' }] } })
  await page.goto('/#ficha')
  const traits = page.getByRole('region', { name: 'Habilidades', exact: true })
  const rage = traits.getByRole('button', { name: 'Entrar em Fúria' })
  const endRage = traits.getByRole('button', { name: 'Em Fúria', exact: true })
  const prepare = page.locator('#combate').getByRole('button', { name: 'Preparar', exact: true })
  const exhale = page.locator('#combate').getByRole('button', { name: 'Disparar', exact: true })
  const states = page.locator('#estados-jogo')
  const addStates = states.getByRole('button', { name: 'Adicionar estados' })
  const picker = page.getByRole('dialog')
  const unconscious = states.getByRole('button', { name: 'Remover Inconsciente' })
  const skills = page.getByRole('region', { name: 'Perícias', exact: true })
  const melee = skills.getByRole('listitem').filter({ hasText: 'Armas Brancas' })
  const fail = melee.getByRole('img', { name: 'Falha automática' })
  await expect(rage).toBeDisabled()
  await expect(prepare).toBeDisabled()
  const disabledBackground = await prepare.evaluate((button) => getComputedStyle(button).backgroundColor)
  await expect(fail).toBeVisible()
  const [icon, cell] = await Promise.all([fail.boundingBox(), melee.locator('.skill-difficulty').boundingBox()])
  expect(cell!.x).toBeLessThanOrEqual(icon!.x)
  expect(icon!.x + icon!.width).toBeLessThanOrEqual(cell!.x + cell!.width)
  await expect(skills.getByRole('listitem').filter({ hasText: 'Detecção' }).getByRole('img')).toHaveCount(0)
  const breath = page.locator('#combate').getByRole('heading', { name: /Sopro do Dragão/ })
  await expect(breath.getByRole('img', { name: 'Dano: Fogo' })).toBeVisible()
  await addStates.click()
  await expect(picker.getByRole('checkbox', { name: 'Em Fúria', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await unconscious.click()
  await expect(rage).toBeEnabled()
  await expect(fail).toHaveCount(0)
  await rage.click()
  await prepare.click()
  await page.mouse.move(0, 0)
  await expect(exhale).toHaveAttribute('data-tone', 'fire')
  await expect(endRage).toHaveCSS('background-color', await themeColor(endRage, 'mech-rage'))
  await expect(exhale).toHaveCSS('background-color', await themeColor(exhale, 'markerFire'))
  await addStates.click()
  await picker.getByRole('checkbox', { name: 'Inconsciente', exact: true }).check()
  await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(states).not.toContainText('Em Fúria')
  await expect(rage).toBeDisabled()
  await expect(exhale).toBeDisabled()
  await expect(rage).toHaveCSS('background-color', disabledBackground)
  await expect(exhale).toHaveCSS('background-color', disabledBackground)
  await unconscious.click()
  await expect(rage).toBeEnabled()
  await expect(states).not.toContainText('Em Fúria')
  await expect(exhale).not.toHaveCSS('background-color', disabledBackground)
  await exhale.click()
  await page.getByRole('button', { name: 'Rolar dados', exact: true }).click()
  await expect(prepare).toBeEnabled()
})

for (const width of [390, 1280]) test(`o Mercador combina itens diferentes pelo valor e cria um único resultado (${width}px)`, async ({ page }) => {
  const hero = { ...advancedPlayClass('vanguard', 1), heroClass: 'merchant' }
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, purchases: [{ id: 'materials', quantity: 1 }, { id: 'spyglass', quantity: 1 }],
    tracking: { ...hero.tracking, luck: 1, currency: 42 } })
  await page.setViewportSize({ width, height: 844 })
  await page.goto('/#ficha')
  const abilities = page.getByRole('region', { name: 'Habilidades' })
  const ability = abilities.locator('details').filter({ has: page.locator('summary', { hasText: 'Transmutação Mercantil' }) })
  const trigger = abilities.locator('.section-heading').getByRole('button', { name: 'Transmutar', exact: true })
  await expect(ability).toHaveJSProperty('open', false)
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Transmutação Mercantil' })
  const compact = width === 390
  const inputs = compact ? dialog.getByRole('tabpanel', { name: 'Depositar' }) : dialog.getByRole('region', { name: 'Na sua carga' })
  const result = compact ? dialog.getByRole('tabpanel', { name: 'Escolher resultado' }) : dialog.getByRole('region', { name: 'Resultado único' })
  const material = inputs.getByRole('button', { name: /Depositar · Materiais de fabricação/i })
  const spyglass = inputs.getByRole('button', { name: /Depositar · Luneta/i })
  const periscope = result.getByRole('button', { name: 'Escolher · Periscópio' })
  const depositTab = dialog.getByRole('tab', { name: 'Depositar' })
  const resultTab = dialog.getByRole('tab', { name: 'Escolher resultado' })
  const confirm = dialog.getByRole('button', { name: 'Confirmar transmutação' })
  const tracking = () => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  await expect(confirm).toBeDisabled()
  if (compact) await resultTab.click()
  await expect(result.getByText('Deposite um item para ver o que pode criar.')).toBeVisible()
  if (compact) await depositTab.click()
  await material.click()
  await expect(material).toBeDisabled()
  await expect(dialog.getByRole('status')).toContainText('Valor depositado: 1 o')
  if (compact) await resultTab.click()
  await expect(periscope).toHaveCount(0)
  if (compact) await depositTab.click()
  await spyglass.click()
  await expect(dialog.getByRole('status')).toContainText('Valor depositado: 2 o')
  await inputs.getByRole('button', { name: /Devolver · Luneta/i }).click()
  await expect(dialog.getByRole('status')).toContainText('Valor depositado: 1 o')
  await spyglass.click()
  if (compact) {
    await resultTab.click()
    await expect(inputs).toBeHidden()
  } else {
    expect((await result.boundingBox())!.x).toBeGreaterThan((await inputs.boundingBox())!.x)
  }
  const search = result.getByRole('searchbox', { name: 'Buscar no catálogo' })
  await search.fill('luneta')
  const first = result.getByRole('button', { name: 'Escolher · Luneta' })
  await first.click()
  await expect(dialog.getByText('Sem troco')).toBeVisible()
  await search.fill('periscopio')
  await periscope.click()
  await expect(periscope).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByText('Custa 1 Sorte')).toBeVisible()
  const filters = result.getByRole('button', { name: /^Filtrar por categoria/ })
  const categoryPicker = page.getByRole('menu', { name: 'Filtrar por categoria' })
  const weapons = categoryPicker.getByRole('menuitemcheckbox', { name: 'Armas', exact: true })
  const gear = categoryPicker.getByRole('menuitemcheckbox', { name: 'Equipamentos', exact: true })
  const dagger = result.getByRole('button', { name: 'Escolher · Adaga', exact: true })
  await filters.click()
  await weapons.click()
  await categoryPicker.getByRole('menuitem', { name: 'Concluir' }).click()
  await expect(filters).toHaveAccessibleName('Filtrar por categoria (1)')
  await expect(periscope).toHaveCount(0)
  await expect(result.getByText('Nenhum resultado encontrado.')).toBeVisible()
  await expect(confirm).toBeEnabled()
  await search.clear()
  await expect(dagger).toBeVisible()
  await filters.click()
  await expect(weapons).toHaveAttribute('aria-checked', 'true')
  await gear.click()
  await gear.press('Escape')
  await expect(filters).toBeFocused()
  await expect(dagger).toBeVisible()
  await expect(periscope).toHaveAttribute('aria-pressed', 'true')
  await filters.click()
  await weapons.click()
  await gear.click()
  await categoryPicker.getByRole('menuitem', { name: 'Concluir' }).click()
  await expect(filters).toHaveAccessibleName('Filtrar por categoria')
  await search.fill('luneta')
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  expect(await tracking()).toMatchObject({ luck: 1, currency: 42 })
  await confirm.click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(ability).toHaveJSProperty('open', false)
  await expect(page.getByRole('status').filter({ hasText: 'Periscópio adicionado ao inventário.' })).toBeVisible()
  await page.reload()
  expect(await tracking()).toMatchObject({ luck: 0, currency: 42,
    inventory: expect.arrayContaining([{ id: 'materials', quantity: -1 }, { id: 'spyglass', quantity: -1 }, { id: 'periscope', quantity: 1 }]) })
})

test('compra materiais por valor e ingredientes por punhado na loja', async ({ page }) => {
  const hero = advancedPlayClass('alchemist', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, tracking: { ...hero.tracking, currency: 10_000 } })
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Loja', exact: true }).click()
  const shop = page.getByRole('dialog', { name: 'Loja' })
  const search = shop.getByRole('searchbox', { name: 'Buscar itens' })
  for (const [name, label, input, receipt] of [
    ['Materiais de Fabricação', 'Valor do lote (em ouro)', '0,5', '50 p ·'],
    ['Ingredientes de Cozinha', 'Punhados', '5', '5 ×'],
  ]) {
    await search.fill(name)
    await shop.getByRole('button', { name: new RegExp(`^${name}`, 'i') }).click()
    const lot = shop.getByLabel(label, { exact: true })
    const buy = shop.getByRole('button', { name: new RegExp(`^Comprar ${name}$`, 'i') })
    await lot.fill('0')
    await expect(buy).toBeDisabled()
    await lot.fill(input)
    await expect(buy.locator('..')).toContainText('50 p')
    await buy.click()
    await expect(shop.getByRole('status')).toContainText(new RegExp(`${receipt} ${name}`, 'i'))
  }
  await shop.getByRole('button', { name: 'Concluir' }).click()
  await page.reload()
  await expect(page.locator('#inventario-jogo .inventory-balance')).toHaveText('Saldo 0 c')
  const equipment = page.locator('#equipamento-jogo')
  await equipment.locator(':scope > summary').click()
  await expect(equipment.locator('.manual-entry-details > summary').filter({ hasText: /materiais de fabricação/i })).toContainText('0 esp.')
  await expect(equipment.locator('.manual-entry-details > summary').filter({ hasText: /ingredientes de cozinha/i })).toContainText('0 esp.')
})

test('exibe zero espaços abaixo de um ouro em materiais e fabrica sem cobrar moedas', async ({ page }) => {
  const hero = advancedPlayClass('alchemist', 1)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, purchases: [{ id: 'alchemy-tools', quantity: 1 }], tracking: { ...hero.tracking, currency: 900, inventory: [
      { id: 'materials', materialValue: 500, quantity: 1 },
    ] },
  })
  await page.goto('/#ficha')
  const equipment = page.locator('#equipamento-jogo')
  await equipment.locator(':scope > summary').click()
  const materials = equipment.locator('details').filter({ hasText: 'Materiais de fabricação' })
  const lot = materials.locator(':scope > summary')
  await expect(lot).toContainText('0 esp.')
  await lot.click()
  await expect(materials.getByText('1 espaço por ouro completo na carga, somado por tipo de insumo')).toBeVisible()
  await expect(materials.getByLabel('Espaços por unidade · decisão da mesa')).toHaveCount(0)
  const card = page.getByRole('region', { name: 'Fórmulas Alquímicas' })
  const trigger = card.getByRole('button', { name: 'Fabricar' })
  const dialog = page.getByRole('dialog', { name: 'Fabricar' })
  const confirm = dialog.getByRole('button', { name: 'Fabricar' })
  expect((await trigger.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await trigger.click()
  await expect(confirm).toBeDisabled()
  await expect(dialog).toContainText('Custo em materiais · 5 p')
  await selectChoice(dialog.getByRole('combobox', { name: 'Fórmula' }), 'acid-basic')
  await confirm.click()
  await expect(page.getByRole('status').filter({ hasText: /ácido básico adicionado ao inventário/i })).toBeVisible()
  await expect(trigger).toHaveCount(0)
  await page.reload()
  await expect(page.locator('#inventario-jogo')).toContainText(/ácido básico/i)
  await expect(card.getByText('Ácido Básico', { exact: true })).toBeVisible()
  await expect(trigger).toHaveCount(0)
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
  const open = page.locator('#habilidades-jogo .section-heading').getByRole('button', { name: 'Concentrar', exact: true })
  const speeds = page.locator('#velocidades-jogo')
  const flySpeed = speeds.locator('dl > div').filter({ has: page.getByText('Voo', { exact: true }) }).locator('strong')
  const loadHero = async (choices: typeof hero) => {
    await page.evaluate((value) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: value })), choices)
    await page.reload()
  }

  const blockedCases: [Partial<Decisions>, string][] = [
    [{ purchases: [{ id: 'dagger', quantity: 6 }] }, 'reduza a carga'],
    [{ purchases: [{ id: 'dagger', quantity: 6 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }] }, 'reduza a carga'],
    [{ base: { ...hero.base, might: undefined } }, 'confirme os espaços ocupados'],
  ]
  for (const [changes, reason] of blockedCases) {
    await loadHero({ ...hero, ...changes })
    await open.click()
    await expect(dialog.getByRole('status')).toContainText(reason)
    await expect(picker).toBeDisabled()
  }

  for (const changes of [{ weapons: [{ item: 'dagger', copy: 1, grip: '1h' as const }] },
    { purchases: [{ id: 'trinket', quantity: 1 }], heldFocus: 'trinket' }]) {
    await loadHero({ ...hero, ...changes })
    await open.click()
    await selectChoice(picker, 'ability-harpy-flight')
    await expect(dialog.getByRole('status')).toContainText('duas mãos livres')
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await open.click()
    await selectChoice(picker, 'ability-harpy-flight')
    await dialog.getByRole('button', { name: 'Guardar equipamentos e voar' }).click()
    const end = card.getByRole('button', { name: /Encerrar concentração em Voo de Harpia/i })
    await expect(end).toBeVisible()
    const inventory = page.locator('#equipamento-jogo')
    await inventory.locator(':scope > summary').click()
    const hand = inventory.getByRole('checkbox', { name: /Equipar · .* · Mão esquerda/ }).first()
    await expect(hand).not.toBeChecked()
    await expect(hand).toBeDisabled()
    await end.click()
    await expect(hand).toBeEnabled()
    await hand.check()
    await expect(hand).toBeChecked()
  }

  await loadHero(hero)
  const portrait = page.locator('.character-portrait-display canvas.pixel-sprite').first()
  await expect(portrait).toBeVisible()
  await expect(portrait).not.toHaveAttribute('data-flight')
  await expect(flySpeed).toHaveCount(0)
  await open.click()
  await selectChoice(picker, 'ability-harpy-flight')
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  const endFlight = card.getByRole('button', { name: /Encerrar concentração em Voo de Harpia/i })
  await expect(endFlight).toBeVisible()
  await expect(open).toBeDisabled()
  const groundSpeed = await speeds.locator('dl > div').filter({ has: page.getByText('Combate', { exact: true }) }).locator('strong').innerText()
  await expect(flySpeed).toHaveText(groundSpeed)
  await expect(portrait).toHaveAttribute('data-flight', 'true')
  await endFlight.click()
  await expect(portrait).not.toHaveAttribute('data-flight')
  await expect(flySpeed).toHaveCount(0)
  await loadHero({ ...hero, weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
    tracking: { ...hero.tracking, concentration: ['ability-harpy-flight'] } })
  await expect(flySpeed).toHaveText(groundSpeed)
  await expect(portrait).toHaveAttribute('data-flight', 'true')
  await endFlight.click()
  await expect(portrait).not.toHaveAttribute('data-flight')
  await expect(flySpeed).toHaveCount(0)
})

test('concentra em habilidades pelo cabeçalho sem listar feitiços', async ({ page }) => {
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
  const heading = traits.locator('.section-heading')
  const open = heading.getByRole('button', { name: 'Concentrar', exact: true })
  const spells = page.locator('#magia-jogo')
  await expect(card).toHaveCount(0)
  await expect(open.locator('svg.lucide-sparkles')).toBeVisible()
  await expect(spells.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(open).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  const dialog = page.getByRole('dialog', { name: 'Concentrar', exact: true })
  const picker = dialog.getByRole('combobox', { name: 'Em que você vai concentrar?' })
  await expect(page.getByRole('heading', { name: 'Estados', exact: true }).locator('svg.lucide-sparkles')).toHaveCount(0)
  await open.click()
  await withSelectionOptions(picker, (options) => expect(options).toHaveCount(3))
  await withSelectionOptions(picker, (options) => expect(options.and(options.page().locator("[data-option-id=\"ability-telepath\"]"))).toHaveCount(1))
  await withSelectionOptions(picker, (options) => expect(options.and(options.page().locator("[data-option-id=\"ability-witchsight\"]"))).toHaveCount(1))
  await selectChoice(picker, 'ability-telepath')
  await expect(dialog.getByText('percebe por Telepatia', { exact: false })).toBeVisible()
  await dialog.getByRole('button', { name: 'Concentrar', exact: true }).click()
  await expect(card).toContainText('Telepata')
  await expect(page.locator('#concentracao-jogo + #magia-jogo')).toBeVisible()
  await expect.poll(async () => {
    const [above, below] = await Promise.all([card.boundingBox(), traits.boundingBox()])
    return !!above && !!below && Math.abs(above.x - below.x) < 1 && below.y >= above.y + above.height
  }).toBe(true)
  await page.reload()
  await expect(card).toContainText('Telepata')
  await spells.getByRole('button', { name: 'Conjurar', exact: true }).click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=burn]').click()
  await calculator.locator('[data-delivery-id=glyph]').click()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).click()
  await expect(card).toContainText('Telepata')
  await expect(card).toContainText('1/2')
  const fire = card.getByRole('listitem').filter({ hasText: 'Combustão · Glifo' })
  await expect(fire).toHaveAttribute('data-tone', 'fire')
  await expect(fire.getByRole('button', { name: 'Acionar Combustão', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking))
    .toMatchObject({ mana: 4, hp: 4, concentration: ['ability-telepath', 'burn'], concentrationDeliveries: { burn: 'glyph' } })
  await open.click()
  await selectChoice(picker, 'ability-witchsight')
  await dialog.getByRole('button', { name: 'Trocar concentração' }).click()
  await expect(card).toContainText('Visão Verdadeira')
  await expect(card).not.toContainText('Telepata')
  await expect(card).toContainText('Combustão · Glifo')
  await card.getByRole('button', { name: /Encerrar concentração em Visão Verdadeira/i }).click()
  await expect(card).toContainText('Combustão · Glifo')
  await card.getByRole('button', { name: 'Encerrar concentração em Combustão' }).click()
  await expect(card).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('vincula o preparo Imbuir a uma cópia específica ou a uma arma descrita', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, purchases: [{ id: 'dagger', quantity: 2 }], weapons: [] })
  await page.goto('/#ficha')
  const card = page.locator('#concentracao-jogo')
  const dialog = page.getByRole('dialog', { name: /Vincular Arma Imbuída/i })
  const confirm = dialog.getByRole('button', { name: 'Vincular arma', exact: true })
  const target = dialog.getByRole('combobox', { name: 'Arma a imbuir' })
  const link = card.getByRole('button', { name: 'Vincular arma a Combustão' })

  await expect(page.getByRole('button', { name: 'Concentrar', exact: true })).toHaveCount(0)
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await calculator.locator('[data-spell-id=burn]').click()
  await calculator.locator('[data-delivery-id=imbue]').click()
  await calculator.getByRole('button', { name: 'Preparar', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  await expect(calculator.getByRole('button', { name: 'Acionar preparo', exact: true })).toBeDisabled()
  await expect(calculator.getByRole('alert')).toContainText('Vincule uma arma')
  await calculator.getByRole('button', { name: 'Fechar' }).click()
  await link.click()
  await expect(confirm).toBeDisabled()
  await selectChoice(target, { label: 'Adaga' })
  const copy = dialog.getByRole('spinbutton', { name: 'Cópia da arma' })
  await copy.fill('3')
  await expect(confirm).toBeDisabled()
  await copy.fill('2')
  await confirm.click()
  await page.reload()
  await expect(card).toContainText('Combustão · Imbuir · Adaga (2)')
  await link.click()
  await selectChoice(target, { label: 'Outra arma (texto livre)' })
  const other = dialog.getByRole('textbox', { name: 'Nome ou descrição da arma' })
  await other.fill('   ')
  await expect(confirm).toBeDisabled()
  await other.fill('  Espada da Nara  ')
  await confirm.click()
  await page.reload()
  await expect(card).toContainText('Combustão · Imbuir · Espada da Nara')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking))
    .toMatchObject({ mana: 4, concentrationImbueTargets: { burn: { description: 'Espada da Nara' } } })
})

for (const heroClass of ['wizard', 'magus'] as const) {
  test(`Imbuir na Calculadora usa Concentração e respeita Atordoado (${heroClass})`, async ({ page }) => {
    const hero = advancedPlayClass('wizard', 1)
    await page.addInitScript((choices) => {
      const key = 'vagabond-character-draft'
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
    }, {
      ...hero, heroClass, spells: heroClass === 'wizard' ? hero.spells : { 'class-1': 'burn', 'class-2': 'ward' },
      purchases: [{ id: 'dagger', quantity: 2 }, { id: 'trinket', quantity: 1 }],
      weapons: [{ item: 'dagger', copy: 2, grip: '1h', hand: 'left' }], heldFocus: 'trinket', focusHand: 'right',
      tracking: { ...hero.tracking, mana: 2, conditions: [{ id: 'dazed', note: '' }] },
    })
    await page.goto('/#ficha')
    const states = page.locator('#estados-jogo')
    const dagger = page.locator('#combate').getByRole('listitem').filter({ has: page.getByRole('heading', { name: /^Adaga/ }) })
    const focus = page.locator('#concentracao-jogo')
    const open = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
    const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
    const cast = calculator.getByRole('button', { name: 'Preparar', exact: true })
    await open.click()
    await calculator.locator('[data-spell-id=burn]').click()
    await calculator.locator('[data-delivery-id=imbue]').click()
    await expect(calculator.getByRole('button', { name: 'Registrar preparo manual' })).toBeDisabled()
    await expect(cast).toBeDisabled()
    await expect(calculator.getByRole('alert')).toHaveText('Um Estado impede a Concentração.')
    await page.keyboard.press('Escape')
    await expect(focus).toHaveCount(0)
    await states.getByRole('button', { name: 'Remover Atordoado' }).click()
    await open.click()
    await cast.click()
    await focus.getByRole('button', { name: 'Vincular arma a Combustão' }).click()
    const dialog = page.getByRole('dialog', { name: /Vincular arma imbuída/i })
    await selectChoice(dialog.getByRole('combobox', { name: 'Arma a imbuir' }), 'dagger')
    await dialog.getByRole('spinbutton', { name: 'Cópia da arma' }).fill('2')
    await dialog.getByRole('button', { name: 'Vincular arma', exact: true }).click()
    await expect(focus).toContainText('Combustão · Imbuir · Adaga (2)')
    await page.reload()
    await expect(focus).toContainText('Combustão · Imbuir · Adaga (2)')
    await expect(dagger.getByRole('status')).toHaveText('Imbuída: Combustão')
    await expect(page.locator('#play-mana-value')).toContainText('2 /')
    await states.getByRole('button', { name: 'Adicionar estados' }).click()
    const picker = page.getByRole('dialog')
    await picker.getByRole('checkbox', { name: 'Atordoado' }).check()
    await picker.getByRole('button', { name: 'Adicionar', exact: true }).click()
    await expect(focus).toHaveCount(0)
    await expect(dagger.getByRole('status')).toHaveCount(0)
    await page.reload()
    await expect(focus).toHaveCount(0)
    await expect(dagger.getByRole('status')).toHaveCount(0)
  })
}

test('personaliza e restaura a visibilidade de Habilidades sem alterar as regras aplicadas', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    if (!localStorage.getItem('vagabond-character-draft')) localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, trainings: { ...hero.trainings, 0: 'melee' }, perks: { initial: { id: 'gish' } },
    purchases: [{ id: 'dagger', quantity: 1 }], weapons: [{ item: 'dagger', copy: 1, grip: '1h' }],
  })
  await page.goto('/#ficha')
  const traits = page.locator('#habilidades-jogo')
  const talent = traits.getByText('Mago de Batalha', { exact: true })
  const operational = traits.getByText('Sopro do Dragão', { exact: true })
  const manage = traits.getByRole('button', { name: 'Gerenciar habilidades' })
  const dialog = page.getByRole('dialog', { name: 'Gerenciar Habilidades' })
  await expect(talent).toHaveCount(0)
  await expect(operational).toBeVisible()
  await expect(page.locator('#magia-jogo')).toContainText('Armas servem como Focos de Conjuração.')
  await manage.click()
  await dialog.getByRole('button', { name: 'Mostrar Mago de Batalha' }).click()
  await dialog.getByRole('button', { name: 'Ocultar Sopro do Dragão' }).click()
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await page.reload()
  await expect(talent).toBeVisible()
  await expect(operational).toHaveCount(0)
  await page.locator('#equipamento-jogo > summary').click()
  await expect(page.locator('#equipamento-jogo')).not.toContainText('Foco de Conjuração em uso')
  await expect(page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })).toBeEnabled()
  await manage.click()
  await dialog.getByRole('button', { name: 'Restaurar visibilidade padrão' }).click()
  await dialog.getByRole('button', { name: 'Fechar' }).click()
  await expect(talent).toHaveCount(0)
  await expect(operational).toBeVisible()
})

test('exibe modificadores de Resistência e permite consultar traços e habilidades ocultos', async ({ page }) => {
  const hero = advancedPlayClass('sorcerer', 8)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'goblin', resistance: '',
    trainings: { 0: 'finesse', 1: 'survival' },
    perks: { initial: { id: 'advancement', variant: 'reason' } },
    purchases: [{ id: 'shield', quantity: 1 }],
    weapons: [{ item: 'shield', copy: 1, grip: '1h', hand: 'left' }],
    tracking: { ...hero.tracking, modifiers: [
      { kind: 'reflex', amount: 2, note: 'Bênção da mesa' },
      { kind: 'will', amount: -1, note: 'Ferimento' },
    ],
      conditions: [{ id: 'confused', note: '' }] },
  })
  await page.goto('/')
  const saves = page.getByRole('list', { name: 'Modificadores de Resistência' })
  await expect(saves).toContainText('Ignore Desvantagem em Testes de Resistência de Reflexo.')
  await expect(saves.getByRole('listitem').first()).toHaveText('Fortitude · Vantagem em Testes de Resistência contra ficar Enjoado.')
  await expect(saves).toContainText('Reduza em 2 o limiar de crítico nas Resistências contra Conjurações.')
  await expect(saves).toContainText('Dificuldade −2 · Bênção da mesa')
  await expect(saves.getByRole('listitem').filter({ hasText: 'Dificuldade −2 · Bênção da mesa' })
    .locator('[data-mechanical-delta="benefit"]')).toHaveText('−2')
  await expect(saves.getByRole('listitem').filter({ hasText: 'Dificuldade +1 · Ferimento' })
    .locator('[data-mechanical-delta="penalty"]')).toHaveText('+1')
  await expect(saves).toContainText('Seus Testes de perícia e de Resistência têm Desvantagem.')
  await expect(saves).toContainText('Defesa · Pode fazer um Teste de ataque no lugar de Reflexo')
  await expect(saves).toContainText('maior dado das armas equipadas com Defesa')
  const traits = page.locator('#habilidades-jogo')
  const hidden = traits.locator('summary').filter({ hasText: /Catador|Noturno|Magia Inata|Aprimorar Atributo/ })
  const visibility = traits.getByRole('button', { name: 'Gerenciar habilidades' })
  const sacrifice = traits.locator('details').filter({ has: page.getByText('Sacrifício Vital', { exact: true }) })
  await expect(hidden).toHaveCount(0)
  await expect(traits.getByText('Visão Noturna', { exact: true })).toBeVisible()
  await sacrifice.locator('summary').click()
  await visibility.press('Enter')
  await page.getByRole('dialog', { name: 'Gerenciar Habilidades' }).getByRole('button', { name: 'Consultar todas na ficha' }).click()
  await expect(hidden).toHaveCount(4)
  await expect(sacrifice).toHaveAttribute('open', '')
  await consultPerks(page, false)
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
  const notes = page.getByRole('list', { name: 'Modificadores de Resistência' }).getByRole('listitem')
  await expect(notes.filter({ hasText: 'Bênção · +d4 na rolagem de Resistência.' }).locator('strong')).toHaveText('Bênção')
  await expect(notes.filter({ hasText: 'Vantagem em Testes de Resistência contra ficar Amedrontado' }).locator('strong'))
    .toHaveText('Resiliência anã')
})

test('mostra Resistência Dracônica na seção de Resistências e permite consultar o traço', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...advancedPlayClass('sorcerer', 1), resistance: 'fire' })
  await page.goto('/')

  const saves = page.getByRole('list', { name: 'Modificadores de Resistência' })
  await expect(saves).toContainText(/Resistência Dracônica · Metade do dano de fogo, arredondada para baixo\./i)
  const traits = page.locator('#habilidades-jogo')
  const resilience = traits.getByText('Resistência Dracônica', { exact: true })
  await expect(resilience).toHaveCount(0)
  await consultPerks(page, true)
  await resilience.click()
  await expect(traits.getByText('Você sofre metade do dano de fogo, arredondada para baixo.')).toBeVisible()
  await consultPerks(page, false)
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
  const redundant = traits.locator('summary strong').filter({
    hasText: /^(Afinidade com o Fogo|Forma Flamejante|Treinamento Adicional · Influência)$/i,
  })
  await expect(traits.getByText('Fúria', { exact: true })).toBeVisible()
  await expect(redundant).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Modificadores de Resistência' })).toContainText('Redução de dano · −1 · Fogo')
  await expect(page.locator('#pericias-jogo')).toContainText('Influência')
  await expect(page.locator('#combate .play-attack-magic')).toContainText('Conjurar Combustão')
  const burn = page.locator('#magia-jogo').getByText('Combustão', { exact: true })
  await burn.click()
  await expect(page.locator('#magia-jogo')).toContainText('Afinidade ancestral: 1 Mana de desconto na Forma de Entrega.')

  await consultPerks(page, true)
  await expect(redundant).toHaveCount(3)
  await consultPerks(page, false)
  await expect(redundant).toHaveCount(0)
  await expect(burn).toBeVisible()

  const edit = page.getByRole('button', { name: 'Editar', exact: true })
  await edit.click()
  const skill = page.getByLabel('Perícia de Conjuração ancestral')
  await expectChoice(skill, 'brawl')
  await selectChoice(skill, 'melee')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  await page.getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
  await expect(page.locator('#combate .play-attack-magic')).toContainText('Armas Brancas 12')
  await expect(redundant).toHaveCount(0)

  await edit.click()
  const identity = await inspectCatalogEntry(page, 'ancestry', 'flame-kindled')
  await expect(identity.getByText('Afinidade com o Fogo', { exact: true })).toBeVisible()
  await expect(identity.getByText('Forma Flamejante', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/#referencia-ancestralidades')
  await page.getByRole('button', { name: 'Ver ancestralidade Ifrite' }).click()
  const reference = page.getByRole('dialog').getByRole('article')
  await expect(reference.getByText('Afinidade com o Fogo', { exact: true })).toBeVisible()
  await expect(reference.getByText('Forma Flamejante', { exact: true })).toBeVisible()
})

test('bloqueia a calculadora com mãos ocupadas sem Foco e libera ao equipá-lo ou liberar as mãos', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, purchases: [{ id: 'dagger', quantity: 1 }, { id: 'trinket', quantity: 1 }],
    weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }] })
  await page.goto('/#ficha')
  const row = page.locator('#combate .play-attack-magic')
  const warning = row.getByRole('button', { name: 'Aviso de Conjuração' })
  const tooltip = page.getByRole('tooltip')
  const open = page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true })
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  const reason = 'Para Conjurar, libere as duas mãos ou segure um Foco válido.'
  await expect(open).toBeDisabled()
  await expect(open).toHaveAccessibleDescription(reason)
  await expect(calculator).toBeHidden()
  await expect(row.getByRole('heading', { name: 'Conjurar', exact: true })).toBeVisible()
  await expect(warning).toHaveText('*')
  await expect(page.getByText(reason, { exact: true })).toBeHidden()
  await warning.hover()
  await expect(tooltip).toBeHidden()
  await warning.click()
  await expect(tooltip).toHaveText(reason)
  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()

  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator(':scope > summary').click()
  const focus = inventory.getByRole('checkbox', { name: 'Equipar · Foco · Mão direita' })
  await focus.check()
  await open.click()
  await expect(calculator).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(calculator).toBeHidden()
  await focus.uncheck()
  await expect(open).toBeDisabled()
  await inventory.getByRole('checkbox', { name: 'Equipar · Adaga · Mão esquerda' }).uncheck()
  await open.click()
  await expect(calculator).toBeVisible()
})

test('a Harpia abre a calculadora mesmo com as duas mãos ocupadas', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'harpy', resistance: '',
    purchases: [{ id: 'greataxe', quantity: 1 }], weapons: [{ item: 'greataxe', copy: 1, grip: '2h' }],
  })
  await page.goto('/#ficha')
  await expect(page.locator('#combate')).toContainText('2/2 mãos')
  await expect(page.getByRole('button', { name: 'Aviso de Conjuração' })).toHaveCount(0)
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Conjurar', exact: true })).toBeVisible()
})

test('mostra só Conjurações distintas da classe e identifica o tipo da redução infernal em Jogar', async ({ page }) => {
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
  await expect(casting.locator('.play-attack-tags')).toHaveCount(0)
  const saves = page.getByRole('list', { name: 'Modificadores de Resistência' })
  await expect(saves).toContainText('Redução de dano · −1 · Frio')
  await expect(saves.getByRole('button', { name: 'Frio', exact: true })).toHaveCount(0)

  const edit = page.getByRole('button', { name: 'Editar', exact: true })
  await edit.click()
  await expect(page.locator('#recursos .play-rule-notes')).toContainText('Redução de dano · −1 · Frio')
  const skill = page.locator('#ancestryCastSkill')
  await expectChoice(skill, 'arcana')
  await selectChoice(skill, 'brawl')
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
  await expectChoice(skill, 'brawl')
  await selectChoice(skill, '')
  await expectChoice(skill, 'arcana')
  await chooseCatalog(page, 'heroClass', 'sorcerer')
  await expectChoice(skill, 'influence')
  await selectChoice(skill, 'brawl')
  await chooseCatalog(page, 'heroClass', 'wizard')
  await expectChoice(skill, 'brawl')
})

test('mostra o dano explosivo também na Conjuração ancestral com outra perícia', async ({ page }) => {
  const hero = advancedPlayClass('sorcerer', 1)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, {
    ...hero, ancestry: 'fiend', resistance: '', ancestryCastSkill: 'brawl',
    spells: { ...hero.spells, ancestry: 'frostburn' },
  })
  await page.goto('/#ficha')
  const casting = page.locator('#combate .play-attack-magic')
  await expect(casting.getByRole('heading')).toHaveText(['Conjurar', 'Conjurar Fogo Frio'])
  await expect(casting.locator('.play-attack-tags')).toHaveText([
    'Dados de dano explodem no 1', 'Dados de dano explodem no 1',
  ])
  const roller = page.getByRole('dialog', { name: 'Rolar dados', exact: true })
  for (const target of [casting.first().getByRole('heading'), casting.last().locator('.play-attack-damage strong')]) {
    await target.click()
    await expect(roller.getByLabel('Dado explosivo d6', { exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(roller.getByRole('button', { name: 'Ajustar explosão d6: 1', exact: true })).toBeVisible()
    await expect(roller.getByLabel('Dado explosivo d20', { exact: true })).toHaveAttribute('aria-pressed', 'false')
    await roller.getByRole('button', { name: 'Aumentar quantidade de d6' }).click()
    await page.evaluate(() => {
      const draws = [0, 0, 0.92, 0, 0.46, 0.6]
      Math.random = () => draws.shift() ?? 0.5
    })
    await roller.getByRole('button', { name: 'Rolar dados', exact: true }).click()
    await expect(roller.locator('.quick-dice-result-die')).toHaveText(['13', '1 + 1 + 6 = 8', '1 + 3 = 4'])
    await expect(roller.locator('.quick-dice-chip[data-total]')).toHaveCount(0)
    await roller.getByRole('button', { name: 'Fechar rolador' }).click()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('mostra que a cura do Clérigo explode no 1 ou no máximo sem marcar dano', async ({ page }) => {
  const hero = advancedPlayClass('luminary', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, spells: { ...hero.spells, 'class-1': 'cure' } })
  await page.goto('/#ficha')
  const tags = page.locator('#combate .play-attack-magic .play-attack-tags')
  await expect(tags).toHaveText('Dados de cura explodem no 1 ou no máximo')
  await page.getByRole('button', { name: 'EN — English' }).click()
  await expect(tags).toHaveText('Healing dice explode on a 1 or the highest result')
})

// The exhaustive ancestry × source matrix lives in gm-tactical-assistance.test.ts.
const ancestralCastingWorkflows: { ancestry: string; choice?: string; spell: string; title: string;
  resistance?: string; heroClass: 'druid' | 'barbarian' }[] = [
  { ancestry: 'elf', choice: 'elf', spell: 'aqua', title: 'Hidrocinese', heroClass: 'druid' },
  { ancestry: 'elf', choice: 'elf', spell: 'aqua', title: 'Hidrocinese', heroClass: 'barbarian' },
  { ancestry: 'harpy', spell: 'charm', title: 'Enfeitiçar', heroClass: 'barbarian' },
  { ancestry: 'fiend', choice: 'ancestry', spell: 'burn', title: 'Combustão', resistance: 'Fogo', heroClass: 'druid' },
  { ancestry: 'frost-kindled', spell: 'freeze', title: 'Congelar', resistance: 'Frio', heroClass: 'barbarian' },
]

for (const { ancestry, choice, spell, title, resistance, heroClass } of ancestralCastingWorkflows) {
  test(`valida a Conjuração ancestral no resumo e em Jogar: ${ancestry} · ${title} · ${heroClass}`, async ({ page }) => {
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
      await page.locator('.sheet-mode').getByRole('button', { name: /^(Jogar|Salvar e jogar)$/ }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Salvar e jogar', exact: true }).click()
    }
    await edit.click()
    await chooseCatalog(page, 'ancestry', ancestry)
    if (elf) await reasonTraining(page, 'finesse').check()
    if (choice) await chooseCatalog(page, `spell-${choice}`, spell)
    const skill = page.locator(elf ? '#elfSkill' : '#ancestryCastSkill')
    await expectChoice(skill, isCaster && !elf ? 'survival' : '')
    await selectChoice(skill, elf ? 'arcana' : 'brawl')

    const namedCast = `Conjurar ${title}`
    const headings = isCaster ? ['Conjurar', namedCast] : [namedCast]
    const expectedCheck = elf ? /Arcanismo \d+.*Influência \d+.*Misticismo \d+/ : 'Briga 12'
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
      const saves = page.getByRole('list', { name: 'Modificadores de Resistência' })
      await expect(saves.getByRole('listitem').filter({ hasText: 'Redução de dano' })).toHaveText(`Redução de dano · −1 · ${resistance}`)
    }

    await page.setViewportSize({ width: 360, height: 800 })
    await page.reload()
    await expect(casting.getByRole('heading')).toHaveText(headings)
    await expect(casting.last().locator('.play-magic-checks')).toHaveText(expectedCheck)
    if (isCaster && !elf) {
      await edit.click()
      const randomSkill = page.getByRole('button', { name: 'Sortear perícia', exact: true })
      await expect(randomSkill).toHaveText('')
      await randomSkill.click()
      await expectChoice(skill, 'survival')
      await summary.locator(':scope > details > summary').click()
      await expect(summaryHeadings).toHaveText(['Conjurar'])
      await saveAndPlay()
      await expect(casting.getByRole('heading')).toHaveText(['Conjurar'])
      await expect(spellSummary).toBeVisible()
    }
  })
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

test('mostra as perícias do Segredo Arcano sem duplicar a Conjuração da classe', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 1)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, { ...hero, perks: { initial: { id: 'magical-secret', variant: 'freeze' } } })
  await page.goto('/#ficha')
  await page.setViewportSize({ width: 320, height: 800 })

  const casting = page.locator('#combate .play-attack-magic')
  await expect(casting.getByRole('heading')).toHaveText(['Conjurar', 'Conjurar Congelar'])
  await expect(casting.first()).toContainText('Arcanismo 14')
  await expect(casting.last().locator('.play-magic-checks .play-attack-roll > div')).toHaveText(['Influência 17', 'Misticismo 8'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  const traits = page.locator('#habilidades-jogo')
  const secret = traits.getByText('Segredo Arcano · Congelar', { exact: true })
  await expect(secret).toHaveCount(0)
  await consultPerks(page, true)
  await expect(secret).toBeVisible()
})

test('reorganiza blocos de Jogar por título, guarda a posição local e restaura o padrão', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, advancedPlayClass('druid', 4))
  await page.goto('/#ficha')
  const board = page.locator('#ficha .play-board')
  const columns = board.locator('.play-column')
  const resources = board.getByRole('heading', { name: 'Recursos', exact: true })
  const speeds = board.locator('#velocidades-jogo')
  const order = (column: number) => columns.nth(column).locator('[data-play-panel]').evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute('data-play-panel')),
  )
  await expect(columns.nth(0).getByRole('heading', { name: 'Recursos', exact: true })).toBeVisible()
  await resources.hover()
  await expect(resources).toHaveCSS('cursor', 'grab')
  await resources.dragTo(speeds, { targetPosition: { x: 24, y: 10 } })
  await expect.poll(() => order(1)).toEqual(['resources', 'speeds', 'saves', 'skills', 'attributes'])
  await expect.poll(() => order(0)).toEqual(['attacks', 'conditions', 'creatures', 'inventory'])

  await resources.focus()
  await resources.press('ArrowDown')
  await expect(resources).toBeFocused()
  const customizedColumn = ['speeds', 'resources', 'saves', 'skills', 'attributes']
  await expect.poll(() => order(1)).toEqual(customizedColumn)
  await page.reload()
  await expect.poll(() => order(1)).toEqual(customizedColumn)

  await page.setViewportSize({ width: 1100, height: 900 })
  await expect(board).toHaveAttribute('data-layout', 'compact')
  await expect(columns.nth(0).getByRole('heading', { name: 'Recursos', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(board).toHaveAttribute('data-layout', 'mobile')
  await expect(board.locator('[draggable=true]')).toHaveCount(0)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await expect.poll(() => order(1)).toEqual(customizedColumn)
  await board.getByRole('button', { name: 'Restaurar layout padrão' }).click()
  await page.reload()
  await expect.poll(() => order(0)).toEqual(['resources', 'attacks', 'conditions', 'creatures', 'inventory'])
  await expect(board.getByRole('button', { name: 'Restaurar layout padrão' })).toHaveCount(0)
  await columns.nth(2).locator('#forma-selvagem-jogo h2').press('ArrowLeft')
  await expect(columns.nth(1).locator('#forma-selvagem-jogo')).toBeVisible()
  await expect(columns.nth(2).locator('#magia-jogo')).toBeVisible()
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
        const positions = await Promise.all(['recursos-jogo', 'combate', 'magia-jogo', 'habilidades-jogo',
          'resistencias-jogo', 'pericias-jogo', 'inventario-jogo', 'atributos-jogo'].map(position))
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
        await expect(board.locator('[data-play-panel="inventory"]:last-child > #inventario-jogo')).toBeVisible()
        expect(spells.left).toBe(traits.left)
        if (wide) expect(spells.left).toBeGreaterThan(saves.right)
        else expect(spells.left).toBe(saves.left)
        await sheet.locator('#equipamento-jogo > summary').click()
        const expandedInventory = await position('inventario-jogo')
        expect(expandedInventory.height).toBeGreaterThan(inventory.height)
        expect(await position('habilidades-jogo')).toEqual(traits)
        expect(await position('pericias-jogo')).toEqual(skills)
        expect(await position('combate')).toEqual(attacks)
        await skillsList.locator('.play-skill-help').first().click()
        await expect(page.getByRole('tooltip')).toContainText('usar escudos')
        expect(await position('pericias-jogo')).toEqual(skills)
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

      await switchNavigationLanguage(page)
      await expect(sheet.locator('summary, h2, h3').filter({ hasText: removedEnglish })).toHaveCount(0)
      await expect(sheet.getByRole('region', { name: 'Choice changes', exact: true })).toHaveCount(0)
      await expect(sheet.getByRole('button', { name: /prepare level|confirm advancement|record exchange|end turn|roll attack/i })).toHaveCount(0)
      await expect(sheet.locator('.character-edition')).toHaveText('Level 4')
      await expect(sheet.getByRole('heading', { name: 'Inventory', exact: true })).toBeVisible()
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
      await expect(states).toHaveText(/^Estados\s*Adicionar$/)
      // Desktop stacks Estados below Ataques in the first column; mobile keeps it under Recursos.
      const anchor = (await page.locator(width >= 1024 ? '#combate' : '#recursos-jogo').boundingBox())!
      const panel = (await states.boundingBox())!
      expect(panel.x).toBe(anchor.x)
      expect(panel.width).toBe(anchor.width)
      expect(panel.y - anchor.y - anchor.height).toBeLessThanOrEqual(12)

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
      await dialog.getByRole('textbox', { name: /Fonte e dano por turno/ }).fill('Óleo · d6')
      await prone.check()
      await confirm.click()
      await expect(open).toBeFocused()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas', 'Caído'])
      const activeBurning = states.getByText('Em Chamas', { exact: true })
      if (!touch) {
        await activeBurning.hover()
        await expect(burningHelp).toBeHidden()
      }
      await activeBurning.click()
      const sourceEditor = page.getByRole('dialog', { name: 'Em Chamas' })
      await expect(sourceEditor).toContainText('Aplique o dano manualmente em PV')
      await sourceEditor.getByRole('button', { name: 'Adicionar fonte' }).click()
      await sourceEditor.getByRole('textbox', { name: 'Fonte 2' }).fill('Brasa · 2')
      await sourceEditor.getByRole('button', { name: 'Salvar fontes' }).click()
      await open.click()
      await expect(burning).toHaveCount(0)
      await expect(prone).toHaveCount(0)
      await dialog.getByRole('button', { name: 'Fechar' }).click()

      await page.reload()
      await expect(states.getByRole('listitem')).toHaveCount(2)
      await states.getByRole('button', { name: 'Remover Caído' }).click()
      await expect(states.getByRole('listitem')).toHaveText(['Em Chamas'])
      await expect(open).toBeFocused()
      await switchNavigationLanguage(page)
      const englishStates = page.getByRole('region', { name: 'Conditions', exact: true })
      await expect(englishStates.getByRole('listitem')).toHaveText(['Burning'])
      const burningRule = englishStates.getByRole('button', { name: 'Burning', exact: true })
      await burningRule.focus()
      await expect(page.getByRole('tooltip')).toBeHidden()
      await burningRule.press('Enter')
      const sources = page.getByRole('dialog', { name: 'Burning' })
      await expect(sources).toContainText('Take the damage in parentheses at the start of your Turns')
      await expect(sources.getByRole('textbox', { name: 'Source 1' })).toHaveValue('Óleo · d6')
      await expect(sources.getByRole('textbox', { name: 'Source 2' })).toHaveValue('Brasa · 2')
      await page.keyboard.press('Escape')
      await expect(sources).toBeHidden()
      await burningRule.press('Enter')
      await sources.getByRole('button', { name: 'Remove source 1' }).click()
      await sources.getByRole('button', { name: 'Save sources' }).click()
      await expect(englishStates.getByRole('listitem')).toHaveText(['Burning'])
      await englishStates.getByRole('button', { name: 'Remove Burning' }).click()
      await expect(englishStates).toHaveText(/^Conditions\s*Add$/)
      await page.reload()
      await expect(states).toHaveText(/^Estados\s*Adicionar$/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    })
  })
}

test('ajusta os cinco recursos sem ultrapassar os limites e conserva os valores após recarregar', async ({ page }) => {
  const hero = advancedPlayClass('druid', 4)
  await page.addInitScript((draft) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: draft }))
  }, { ...hero, tracking: { ...hero.tracking, hpMaxOffset: -1, fatigue: 4, luck: 6, counters: { study: 2, deadeye: 1 } } })
  await page.goto('/')

  const resources = page.getByRole('region', { name: 'Recursos', exact: true })
  const down = (label: string) => resources.getByRole('button', { name: `Diminuir · ${label}`, exact: true })
  const up = (label: string) => resources.getByRole('button', { name: `Aumentar · ${label}`, exact: true })
  const value = (id: string) => resources.locator(`#play-${id}-value`)
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expect.poll(() => resources.locator('.play-metric').evaluateAll((cards) =>
      [0, 3].map((start) =>
        ['dt', 'dd > span', '.play-metric-steps'].map((selector) => {
          const tops = cards.slice(start, start + 3).flatMap((card) => {
            const node = card.querySelector(selector)
            return node ? [node.getBoundingClientRect().top] : []
          })
          return Math.max(...tops) - Math.min(...tops)
        }),
      ),
    )).toEqual([[0, 0, 0], [0, 0, 0]])
  }
  await up('Pontos de Vida').click()
  await expect(value('hp')).toHaveText('5 / 23')
  await down('Pontos de Vida').press('Enter')
  await expect(value('hp')).toHaveText('4 / 23')
  await down('Mana').click()
  await up('Fadiga').click()
  await page.getByRole('button', { name: 'Confirmar Fadiga 5' }).click()
  await expect(up('Fadiga')).toBeDisabled()
  await expect(value('hp')).toHaveText('0 / 0')
  await expect(up('Pontos de Vida')).toBeDisabled()
  await expect(down('Pontos de Vida')).toBeDisabled()
  await down('Fadiga').click()
  await expect(value('hp')).toHaveText('0 / 23')
  await expect(up('Sorte')).toBeDisabled()
  await down('Sorte').click()
  await expect(value('luck')).toHaveText('5 / 4')
  await expect(up('Sorte')).toBeDisabled()
  await down('Dados de Estudo').click()
  await down('Dados de Estudo').click()
  await expect(down('Dados de Estudo')).toBeDisabled()
  await up('Dados de Estudo').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(resources.locator('.metric-armor .play-metric-edit, .metric-armor .play-metric-steps')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Conjurar', exact: true })).toContainText('1 / 8')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(value('hp')).toHaveText('0 / 23')
  await expect(value('mana')).toHaveText('1 / 8')
  await expect(value('fatigue')).toHaveText('4 / 5')
  await expect(value('luck')).toHaveText('5 / 4')
  await expect(value('study')).toHaveText('1')
  const tracking = await page.evaluate(() => JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.tracking)
  expect(tracking).toMatchObject({ hp: 0, hpMaxOffset: -1, mana: 1, fatigue: 4, luck: 5, counters: { study: 1, deadeye: 1 } })
})
