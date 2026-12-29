import { expectChoice, optionValues, selectChoice, withSelectionOptions } from './selection'
import { expect, test } from '@playwright/test'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { ancestries } from '@vagabond/rulebook/people'
import type { Page } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { buyer } from '../fixtures/purchases'
import { enableGmAccount, openNavigation, switchNavigationLanguage } from './account-navigation'
import { chooseReferenceCategory } from './reference-navigation'
import { catalogEntry, catalogTrigger, chooseCatalog, openCatalog } from './catalog'
import { consultPerks } from './perk-visibility'

async function openPlaySheet(page: Page, choices = buyer) {
  await page.addInitScript((draft) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 1, choices: draft }))
  }, choices)
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Jogar', exact: true })
  await expect(play).toBeVisible()
  if (await play.getAttribute('aria-pressed') !== 'true') {
    await expect(play).toBeEnabled()
    await play.click()
  }
}

test('mantém a navegação da Referência enxuta e bilíngue a 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/#referencia-ancestralidades')
  const trigger = page.getByRole('button', { name: 'Categorias Ancestralidades', exact: true })
  const menu = page.getByRole('menu', { name: 'Categorias', exact: true })
  await expect(trigger).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('navigation', { name: 'Catálogos de regras' })).toHaveCount(0)
  await expect(menu).toBeHidden()
  await trigger.press('Enter')
  await expect(menu.getByRole('menuitem')).toHaveText(['Ancestralidades', 'Classes', 'Habilidades Gerais', 'Alquimia', 'Feitiços', 'Bestiário'])
  const selected = menu.getByRole('menuitem', { name: 'Ancestralidades', exact: true })
  await expect(selected).toBeFocused()
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.mouse.click(4, 4)
  await expect(menu).toBeHidden()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  const list = page.getByRole('list', { name: 'Ancestralidades' })
  await expect(list.getByRole('listitem')).toHaveCount(ancestries.length)
  await expect(list.getByRole('heading', { name: 'Dúplice', exact: true })).toBeVisible()
  await expect(list.getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
  const previewCard = list.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Centauro', exact: true }) })
  await expect(previewCard.locator('.reference-marker-ancestry')).toBeVisible()
  await expect(list.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Anão', exact: true }) })
    .getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
  const markers = list.locator('.reference-marker-ancestry')
  await expect(markers).toHaveCount(ancestries.length)
  const appearances = await markers.evaluateAll((items) => items.map((item) => ({
    symbol: item.querySelector('svg')?.innerHTML, color: getComputedStyle(item).color,
  })))
  expect(new Set(appearances.map(({ symbol }) => symbol)).size).toBe(ancestries.length)
  expect(new Set(appearances.map(({ color }) => color)).size).toBe(ancestries.length)
  const search = page.getByRole('searchbox', { name: 'Buscar ancestralidades', exact: true })
  await search.fill('Centauro')
  await expect(list.getByRole('heading', { name: 'Centauro', exact: true })).toBeVisible()
  await expect(list.getByRole('heading', { name: 'Elfo', exact: true })).toHaveCount(0)
  await search.clear()
  await expect(list.getByRole('listitem')).toHaveCount(ancestries.length)
  await expect(page.getByRole('main').getByRole('status')).toBeEmpty()
  await page.getByRole('button', { name: 'Ver ancestralidade Anão' }).click()
  await expect(page.getByRole('dialog', { name: 'Anão' })).toContainText('pág. 24')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ver ancestralidade Anão' })).toBeFocused()

  await page.getByRole('button', { name: 'Ver ancestralidade Elfo' }).click()
  const elf = page.getByRole('dialog', { name: 'Elfo' })
  await expect(elf).toContainText('pode Conjurá-lo com uma perícia de sua escolha')
  await expect(elf.getByRole('article').getByText('Afinidade Mágica', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')

  await trigger.press('Enter')
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'Bestiário', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toBeHidden()
  await expect(page).toHaveURL(/\/referencia-bestiario$/)
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Bestiário', exact: true, level: 1 })).toBeVisible()
  await switchNavigationLanguage(page)
  await page.getByRole('button', { name: 'Categories Bestiary', exact: true }).click()
  const englishMenu = page.getByRole('menu', { name: 'Categories', exact: true })
  await expect(englishMenu.getByRole('menuitem')).toHaveText(['Ancestries', 'Classes', 'Perks', 'Alchemy', 'Spells', 'Bestiary'])
  await expect(englishMenu.getByRole('menuitem', { name: 'Bestiary', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Bestiary', exact: true, level: 1 })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Browse' })).toHaveText('Polymorph')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  for (const hash of ['referencia-equipamentos', 'referencia-reliquias', 'referencia-regras']) {
    await page.goto(`/#${hash}`)
    await expect(page.getByRole('heading', { name: 'Spells', exact: true, level: 1 })).toBeVisible()
  }
  await openNavigation(page)
  await page.getByRole('link', { name: 'Player Guide', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search rules' }).fill('Relics And Bonding')
  await expect(page.getByText('Relics And Bonding', { exact: true })).toBeVisible()
})

test('troca o seletor de categorias pelas abas sem mudar de página', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 })
  await page.goto('/#referencia-talentos')
  const trigger = page.getByRole('button', { name: 'Categorias Habilidades Gerais', exact: true })
  const menu = page.getByRole('menu', { name: 'Categorias', exact: true })
  await expect(trigger).toBeVisible()
  await trigger.click()
  await expect(menu.getByRole('menuitem')).toHaveCount(6)

  await page.setViewportSize({ width: 769, height: 800 })
  await expect(menu).toBeHidden()
  await expect(trigger).toHaveCount(0)
  await expect(page).toHaveURL(/\/referencia-talentos$/)
  const tabs = page.getByRole('navigation', { name: 'Catálogos de regras', exact: true })
  await expect(tabs.getByRole('link')).toHaveCount(6)
  await expect(tabs.getByRole('link', { name: 'Habilidades Gerais', exact: true })).toHaveAttribute('aria-current', 'page')
  expect(await tabs.getByRole('link').evaluateAll(links => new Set(links.map(link => link.getBoundingClientRect().top)).size)).toBe(1)
  await page.setViewportSize({ width: 430, height: 800 })
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test('não abre o catálogo de itens do mestre sem acesso ao modo mestre', async ({ page }) => {
  await page.goto('/#gm-referencia-itens-magicos/deck-of-many-things')
  await openNavigation(page)
  await expect(page.getByRole('link', { name: 'Ficha', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Referência do Mestre', exact: true })).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: /baralho das muitas coisas/i })).toHaveCount(0)
})

test('busca e lê descrições sem login no Bestiário do jogador', async ({ page }) => {
  await page.goto('/#referencia-bestiario')
  await page.getByRole('button', { name: 'Ver ficha de Coruja', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Coruja' }).getByText(/asas abafam o ruído do voo/i)).toBeVisible()
  await page.keyboard.press('Escape')
  await selectChoice(page.getByRole('combobox', { name: 'Consultar' }), 'summon')
  const search = page.getByRole('searchbox', { name: 'Buscar criaturas' })
  for (const [name, term] of [['Almiraj', 'coelho grande'], ['Achaierai', 'ave enorme'], ['Ankheg', 'tamanho de uma montaria']]) {
    await search.fill(term)
    await page.getByRole('button', { name: `Ver ficha de ${name}`, exact: true }).click()
    const profile = page.getByRole('dialog', { name })
    await expect(profile.getByText(term)).toBeVisible()
    await expect(profile.getByRole('link', { name: 'Referência visual: Pathfinder' }))
      .toHaveAttribute('href', `https://aonprd.com/MonsterDisplay.aspx?ItemName=${name}`)
    await page.keyboard.press('Escape')
  }
})

test('abre o Bestiário em Metamorfose e filtra criaturas pela categoria e pelos DV', async ({ page }) => {
  await page.goto('/#referencia-invocacoes')
  await expect(page.getByRole('heading', { name: 'Bestiário', exact: true, level: 1 })).toBeVisible()
  const usage = page.getByRole('combobox', { name: 'Consultar' })
  await withSelectionOptions(usage, (options) => expect(options).toHaveText(['Metamorfose', 'Invocador', 'Companheiro Animal', 'Familiar']))
  await expectChoice(usage, 'druid')
  const search = page.getByRole('searchbox', { name: 'Buscar criaturas' })
  const hitDice = page.getByRole('combobox', { name: 'Dados de Vida' })
  const cards = page.getByRole('list', { name: 'Bestiário', exact: true }).getByRole('listitem')
  const card = (name: string) => cards.filter({ has: page.getByRole('heading', { name, exact: true }) })
  const owl = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Coruja', exact: true }) })
  await expect(search).toBeVisible()
  await expectChoice(hitDice, '')
  await expect(owl).toBeVisible()
  await expect(card('Acólito')).toHaveCount(0)
  await expect(usage).toHaveAccessibleDescription(/até 12 DV/)
  await withSelectionOptions(hitDice, (options) => expect(options.and(options.page().locator("[data-option-id=\"13\"]"))).toHaveCount(0))
  await selectChoice(hitDice, '12')
  await expect(card('Lesma Gigante')).toBeVisible()
  await search.fill('thunderfoot')
  await expect(cards).toHaveCount(0)

  await selectChoice(usage, 'summon')
  await expectChoice(hitDice, '')
  await expect(search).toHaveValue('')
  await expect(usage).toHaveAccessibleDescription(/Até 10 DV.*1 Mana por DV/)
  await withSelectionOptions(hitDice, (options) => expect(options.last()).toHaveAttribute('data-option-id', '10'))
  await expect(card('Dragão Jovem')).toBeVisible()
  await expect(card('Pé-De-Trovão')).toHaveCount(0)
  const fields = await Promise.all([search.boundingBox(), usage.boundingBox(), hitDice.boundingBox()])
  expect(fields.map((field) => field?.y)).toEqual([fields[0]?.y, fields[0]?.y, fields[0]?.y])
  expect(fields.map((field) => field?.height)).toEqual([fields[0]?.height, fields[0]?.height, fields[0]?.height])
  const ogre = page.getByRole('button', { name: 'Ver ficha de Ogro' })
  await expect(ogre).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ver ficha de Acólito' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('status')).toBeEmpty()
  await selectChoice(hitDice, '1')
  await search.fill('coruja')
  await expect(owl.locator('.reference-marker')).toHaveCount(1)
  await expect(owl.getByRole('button').locator('svg.lucide-book-open')).toBeVisible()
  await search.fill('ogre')
  await expect(ogre).toHaveCount(0)
  await selectChoice(hitDice, '4')
  await expect(ogre).toBeVisible()
  await withSelectionOptions(hitDice, (options) => expect(options).toHaveText(['Qualquer DV', '4']))
  await search.fill('Shock-Absorber')
  await selectChoice(hitDice, '9')
  await page.getByRole('button', { name: 'Ver ficha de Golem de Carne' }).click()
  await expect(page.getByRole('dialog')).toContainText('Absorção de Choque')
  await page.keyboard.press('Escape')
  await search.fill('archmage')
  await expect(page.getByRole('button', { name: 'Ver ficha de Arquimago' })).toBeVisible()
  await search.clear()
  await selectChoice(hitDice, '1')
  await search.fill('archmage')
  await expect(page.getByRole('button', { name: 'Ver ficha de Arquimago' })).toHaveCount(0)

  await selectChoice(usage, 'familiar')
  await expect(hitDice).toHaveCount(0)
  await expect(search).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver ficha de Pseudodragão' }).click()
  const familiar = page.getByRole('dialog', { name: 'Pseudodragão' })
  await expect(familiar).toContainText('pág. 146')
  await expect(familiar).toContainText('Ferrão')
  await expect(familiar.locator('.reference-detail-markers')).toContainText('Voo · 12 m')
  await page.keyboard.press('Escape')
  await card('Morcego de Fogo').getByRole('button').click()
  await expect(page.getByRole('dialog').locator('.reference-detail-markers')).toContainText('Voo · 16 m')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ver ficha de Elefante' })).toHaveCount(0)

  await selectChoice(usage, 'companion')
  await expectChoice(hitDice, '')
  await expect(search).toHaveValue('')
  await expect(usage).toHaveAccessibleDescription(/máximo de 10/)
  await expect(card('Mastodonte')).toHaveCount(0)
  await expect(card('Coruja')).toBeVisible()
  await expect(card('Crocodilo')).toBeVisible()
  await search.fill('coruja')
  await selectChoice(hitDice, '1')
  await owl.getByRole('button').click()
  const owlMarkers = page.getByRole('dialog').locator('.reference-detail-markers')
  await expect(owlMarkers).toContainText('Voo · 24 m')
  await expect(owlMarkers).toContainText('Visão no escuro')
  await page.keyboard.press('Escape')
  await withSelectionOptions(hitDice, (options) => expect(options.and(options.page().locator("[data-option-id=\"2\"]"))).toHaveCount(0))
  await search.fill('crocodilo')
  const crocodile = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Crocodilo', exact: true }) })
  await expect(crocodile).toHaveCount(0)
  await selectChoice(hitDice, '3')
  await crocodile.getByRole('button').click()
  await expect(page.getByRole('dialog').locator('.reference-detail-markers')).toContainText('Natação · 12 m')
})

test('consulta Metamorfose na ficha e confirma o inventário sem consulta de relíquias', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await openPlaySheet(page, {
    ...buyer,
    heroClass: 'druid',
    trainings: { 0: 'brawl', 1: 'detect' },
    spells: { 'class-1': 'burn' },
  })
  await page.locator('#magia-jogo').getByText('Metamorfose', { exact: true }).click()
  await expect(page.locator('#magia-jogo').getByText('pág. 97')).toBeVisible()
  const inventory = page.locator('#equipamento-jogo')
  await inventory.locator('summary').first().click()
  await expect(inventory.getByText('Consultar uma relíquia', { exact: true })).toHaveCount(0)
  await expect(inventory.getByRole('combobox', { name: 'Relíquia', exact: true })).toHaveCount(0)
  await expect(page).toHaveURL(/\/ficha$|\/$/)
})

test('mantém a busca de cada catálogo sem oferecer busca global', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/#referencia')
  for (const name of ['Ancestralidades', 'Classes', 'Habilidades Gerais', 'Alquimia', 'Bestiário', 'Feitiços']) {
    await chooseReferenceCategory(page, name)
    await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Buscar em todas as referências', exact: true })).toHaveCount(0)
  }
  const search = page.getByRole('searchbox', { name: 'Buscar feitiços' })
  for (const term of ['Desfazer', 'Junk', 'Conjurar Objetos']) {
    await search.fill(term)
    await expect(page.getByRole('heading', { name: 'Desfazer', exact: true })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Congelar', exact: true })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('abre a categoria Familiar diretamente pelo talento da ficha', async ({ page }) => {
  const wizard = advancedPlayClass('wizard', 4)
  await openPlaySheet(page, { ...wizard, perks: { initial: { id: 'familiar' } } })
  const familiar = page.locator('#habilidades-jogo').getByText('Familiar', { exact: true })
  await familiar.click()
  await page.getByRole('link', { name: 'Ver criaturas elegíveis' }).click()
  await expectChoice(page.getByRole('combobox', { name: 'Consultar' }), 'familiar')
  await expect(page.getByRole('heading', { name: 'Pseudodragão', exact: true })).toBeVisible()
})

test('sorteia povos e classe do Spellbook Preview e exibe seus traços na ficha', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/#ficha')
  const options = await openCatalog(page, 'ancestry')
  const centaur = catalogEntry(options, 'centaur')
  await expect(centaur.getByText('Centauro', { exact: true })).toBeVisible()
  await expect(centaur.getByText('Feérico', { exact: true })).toBeVisible()
  await expect(centaur.locator('.reference-marker-ancestry svg')).toBeVisible()
  await expect(options.getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  const index = ancestries.findIndex(({ id }) => id === 'centaur')
  await page.evaluate(({ group, position }) => {
    const draws = [.99, .99, group, position]
    const random = Math.random
    Math.random = () => draws.shift() ?? random()
  }, { group: (Math.floor(index / 8) * 2 + .5) / 6, position: (index % 8 + .5) / 8 })
  await page.getByRole('button', { name: 'Rolar d24 · Ancestralidade' }).click()
  await expect(catalogTrigger(page, 'ancestry')).toHaveText('Centauro')
  await expect(catalogTrigger(page, 'ancestry').getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
  expect((await optionValues(page.locator('#ancestryTraining'))).sort()).toEqual(['', 'medicine', 'ranged', 'survival'])
  await page.evaluate(() => {
    const draws = [.999, 3.5 / 20]
    const random = Math.random
    Math.random = () => draws.shift() ?? random()
  })
  await page.getByRole('button', { name: 'Rolar d20 · Classe' }).click()
  await expect(catalogTrigger(page, 'heroClass')).toHaveText('Arlequim')
  await expect(catalogTrigger(page, 'heroClass').getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
  await expect(page.locator('#identidade').getByText('Spellbook Preview')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)

  await page.setViewportSize({ width: 1280, height: 900 })
  await chooseCatalog(page, 'ancestry', 'fiend')
  await selectChoice(page.getByRole('combobox', { name: 'Perícia de Conjuração ancestral' }), 'brawl')
  await chooseCatalog(page, 'spell-ancestry', 'gas')
  await page.reload()
  await expectChoice(page.getByRole('combobox', { name: 'Perícia de Conjuração ancestral' }), 'brawl')
  await expect(page.locator('#spell-ancestry')).toHaveAttribute('data-selected-id', 'gas')
  await page.getByRole('button', { name: 'EN — English' }).click()
  await expectChoice(page.getByRole('combobox', { name: 'Ancestry casting skill' }), 'brawl')
  await expect(catalogTrigger(page, 'spell-ancestry')).toHaveAccessibleName('Gas')
  await expect(catalogTrigger(page, 'spell-ancestry').locator('small')).toHaveText('Fiend')
})

test('mostra os traços de cada ancestralidade de prévia em jogo no desktop e no celular', async ({ page }) => {
  test.setTimeout(70_000)
  await page.addInitScript((baseline) => {
    const ancestry = new URLSearchParams(location.search).get('preview-ancestry')
    if (!ancestry) return
    const choices = { ...baseline, ancestry, resistance: '', tracking: {},
      ancestryTraining: ancestry === 'centaur' ? 'medicine' : '',
      ancestryCastSkill: ancestry === 'harpy' || ancestry === 'fiend' || ancestry.endsWith('-kindled') ? 'performance' : undefined,
      spells: ancestry === 'fiend' ? { ancestry: 'gas' } : {},
    }
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices }))
  }, buyer)
  const incorporatedTraits = new Set([
    'abyssal-magics', 'affinity-acid-kindled', 'affinity-air-kindled', 'affinity-flame-kindled', 'affinity-frost-kindled',
    'affinity-spark-kindled', 'affinity-water-kindled', 'constructed-body', 'corrosive-form',
    'devilish-resilience', 'flame-form', 'frost-form', 'grimalkin-claws', 'lightning-form',
    'one-with-nature', 'righting-reflex', 'swift',
  ])
  for (const ancestry of ancestries.filter(({ spellbookPreview }) => spellbookPreview)) {
    await page.goto('/?preview-ancestry=' + ancestry.id + '#ficha')
    await expect(page.locator('.character-heading-play')).toBeVisible()
    const entries = page.locator('#habilidades-jogo summary > strong')
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(page.locator('.character-heading').getByRole('img', { name: 'Spellbook Preview' })).toHaveCount(0)
      const byTrait = (trait: typeof ancestry.features[number]) =>
        entries.filter({ has: page.getByText(titleCase(trait.name), { exact: true }) })
      const hidden = ancestry.features.filter(({ id }) => incorporatedTraits.has(id))
      for (const trait of ancestry.features.filter(({ id }) => !incorporatedTraits.has(id))) {
        const title = byTrait(trait)
        await expect(title).toBeVisible()
        await expect(title.getByRole('img')).toHaveCount(1)
      }
      for (const trait of hidden) await expect(byTrait(trait)).toHaveCount(0)
      if (hidden.length) {
        await consultPerks(page, true)
        for (const trait of hidden) await expect(byTrait(trait)).toBeVisible()
        await consultPerks(page, false)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})

test('usa resumos curtos na criação e mostra o texto completo na referência', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/#ficha')
  const catalog = await openCatalog(page, 'ancestry')
  const compact = catalogEntry(catalog, 'harpy').locator('.reference-preview')
  await expect(compact).toBeVisible()
  expect(await compact.evaluate((line) => line.clientHeight)).toBeLessThanOrEqual(64)
  await catalogEntry(catalog, 'harpy').locator('.reference-card-read').click()
  const rules = catalog.locator('.catalog-detail')
  await expect(rules.getByText(/Nascem em ninhos nas árvores mais altas/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/#referencia-ancestralidades')
  await page.getByRole('button', { name: 'Ver ancestralidade Harpia' }).click()
  const harpy = page.getByRole('dialog', { name: 'Harpia' })
  await expect(harpy.getByRole('heading', { name: 'Habilidades Ancestrais', exact: true })).toBeVisible()
  await expect(harpy.getByText(/Nascem em ninhos nas árvores mais altas/)).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Ver ancestralidade Anão' }).click()
  await expect(page.getByRole('dialog', { name: 'Anão' }).getByText(/vontades de ferro, línguas de prata e corações de ouro/)).toBeVisible()
})

test('mantém o símbolo do Dúplice na Referência e a miniatura com cor da classe no mapa', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#referencia-ancestralidades')
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Dúplice', exact: true }) })
  await expect(card.locator('.reference-marker-ancestry svg')).toBeVisible()

  await page.goto('/#gm')
  const roster = page.getByRole('region', { name: 'Protagonistas' })
  await roster.getByRole('button', { name: 'Protagonista', exact: true }).click()
  const form = page.getByRole('dialog', { name: 'Novo Protagonista' })
  await form.getByLabel('Nome', { exact: true }).fill('Faísca')
  await form.getByText('Ficha resumida e notas', { exact: true }).click()
  await form.getByLabel('Ancestralidade', { exact: true }).fill('Dúplice')
  await form.getByLabel('Classe', { exact: true }).fill('Arlequim')
  await form.getByRole('button', { name: 'Salvar', exact: true }).click()
  const entry = roster.getByRole('button', { name: 'Faísca', exact: true })
  await entry.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await inspector.getByRole('button', { name: 'Incluir no encontro' }).click()
  await inspector.getByRole('button', { name: 'Colocar no mapa' }).click()
  const grid = page.locator('.gm-grid')
  const cell = (await grid.boundingBox())!.width / 12
  await grid.click({ position: { x: 1.5 * cell, y: 1.5 * cell } })
  const token = grid.locator('.gm-marker').filter({ hasText: 'Faísca' })
  await expect(token).toHaveAttribute('data-color', 'ocher')
  await expect(grid.locator('canvas[data-battlefield=ready]')).toBeVisible()
  // The Three.js board paints actors on one canvas. Check the actual texture
  // used for picking this token, including its non-transparent pixels.
  await expect.poll(() => token.evaluate(async marker => {
    const modulePath = '/src/battlefield/scene.ts'
    const { actorBounds } = await import(modulePath)
    const board = marker.closest('.gm-grid')
    const id = Number(marker.getAttribute('data-token'))
    const image: HTMLCanvasElement | undefined = actorBounds.get(board)?.get(id)?.hit?.canvas
    return !!image?.getContext('2d')?.getImageData(0, 0, image.width, image.height).data
      .some((channel, index) => index % 4 === 3 && channel > 0)
  })).toBe(true)
})
