import { expectChoice, selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { enableGmAccount } from './account-navigation'
import { catalogTrigger, chooseCatalog, inspectCatalogEntry } from './catalog'

test('mantém uma coluna de edição e atualiza o resumo de leitura ao lado', async ({ page }) => {
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 3, choices }))
  }, { ...advancedPlayClass('wizard', 2), name: 'Lyria Laurewind' })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/#ficha')
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  const editor = page.locator('.editor-column')
  await expect(editor).toHaveCount(1)
  const sections = await editor.locator(':scope > section').evaluateAll((nodes) => nodes.map(({ id }) => id))
  expect(sections.slice(0, 6)).toEqual(['identidade', 'atributos', 'treinos', 'magia', 'habilidades', 'progressao'])
  expect(sections).toContain('equipamento')
  await expect(editor.getByRole('heading', { name: 'Avanços de nível' })).toBeVisible()
  const levelEdit = page.locator('.character-heading').getByRole('button', { name: 'Editar nível' })
  await expect(levelEdit).toBeVisible()

  const summary = page.getByRole('complementary', { name: 'Resumo da Ficha' })
  await expect(summary.locator('.editor-summary-body > section')).toHaveCount(4)
  await expect(summary.getByRole('region', { name: 'Recursos', exact: true })).toBeVisible()
  await expect(summary.getByText('Fadiga', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('Dados de Estudo', { exact: true })).toHaveCount(0)
  await expect(summary.getByRole('region', { name: 'Combate', exact: true })).toBeVisible()
  const editorBox = (await editor.boundingBox())!
  const summaryBox = (await summary.boundingBox())!
  expect(summaryBox.y).toBe(editorBox.y)
  expect(summaryBox.x).toBeGreaterThan(editorBox.x + editorBox.width)
  expect(summaryBox.width).toBeLessThan(editorBox.width)
  await expect(summary.locator('input, select, textarea')).toHaveCount(0)
  await expect(editor.locator('#recursos, #combate')).toHaveCount(0)
  await expect(summary.getByRole('region', { name: 'Velocidades', exact: true })).toBeVisible()
  await expect(summary.getByRole('region', { name: 'Resistências', exact: true })).toBeVisible()
  await expect(summary.locator('#velocidades + #recursos')).toHaveCount(1)
  await expect(summary.getByRole('table', { name: 'Ataques disponíveis' })).toBeVisible()
  await expect(summary.getByText('Regras dos ataques', { exact: true })).toHaveCount(0)

  await expect(summary.locator('.attribute-hint')).toHaveCount(0)
  await expect(editor.locator('#atributos summary')).toHaveCount(0)
  await editor.locator('#atributos .attribute-hint').filter({ hasText: 'Destreza' }).hover()
  await expect(page.getByRole('tooltip').locator('strong')).toHaveText(['velocidade', 'Percepção', 'dificuldade', 'Reflexo'])
  await page.mouse.move(8, 8)

  const hp = summary.locator('.editor-summary-metrics > div').filter({ has: page.getByText('PV', { exact: true }) }).locator('dd')
  await expect(hp).toHaveText('4 / 10')
  await levelEdit.click()
  await selectChoice(page.getByLabel('Nível do personagem'), '1')
  await expect(editor.locator('#progressao')).toHaveCount(0)
  await expect(hp).toHaveText('4 / 4')

  await page.evaluate(() => window.scrollTo(0, 600))
  const stickyTop = await summary.evaluate((element) => parseFloat(getComputedStyle(element).top))
  await expect.poll(async () => (await summary.boundingBox())!.y).toBeCloseTo(stickyTop, 0)
  await page.evaluate(() => window.scrollTo(0, 950))
  await expect.poll(async () => (await summary.boundingBox())!.y).toBeCloseTo(stickyTop, 0)
  const combat = summary.getByRole('table', { name: 'Ataques disponíveis' })
  await combat.scrollIntoViewIfNeeded()
  await expect(combat).toBeInViewport()
  const combatBox = (await combat.boundingBox())!
  const panelBox = (await summary.boundingBox())!
  expect(combatBox.x + combatBox.width).toBeLessThan(panelBox.x + panelBox.width)

  await page.setViewportSize({ width: 900, height: 900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(900)
  await page.setViewportSize({ width: 390, height: 844 })
  const openSummary = summary.locator(':scope > details > summary')
  await expect(openSummary).toBeVisible()
  await expect(openSummary.locator('h2')).toHaveText('Resumo da Ficha')
  await expect(page.locator('#skill-training-table thead').first()).toHaveCSS('position', 'static')
  await expect(page.locator('#skill-training-table')).toBeVisible()
  await expect(hp).toBeHidden()
  await openSummary.click()
  await expect(hp).toBeVisible()
  await expect(combat).toBeVisible()
  await expect(editor).toHaveAttribute('data-layout', 'mobile')
  await expect(editor.getByRole('heading', { name: 'Identidade' })).toBeVisible()
  expect((await summary.boundingBox())!.y).toBeLessThan((await page.locator('#identidade').boundingBox())!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('mostra Carisma antes de Razão e identifica os atributos-chave pelo nome da classe', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const stats = page.getByRole('region', { name: 'Atributos', exact: true })
  await expect(stats.locator('.stat-cell [role="combobox"]')).toHaveCount(6)
  expect(await stats.locator('.stat-cell [role="combobox"]').evaluateAll((fields) => fields.map(({ id }) => id)))
    .toEqual(['might', 'dexterity', 'awareness', 'presence', 'reason', 'luck'])
  await expect(stats.locator('[data-key]')).toHaveCount(0)
  await chooseCatalog(page, 'heroClass', 'revelator')
  await expect(stats.locator('[data-key="true"]')).toHaveCount(2)
  await expect(stats.locator('[data-stat="might"]')).toHaveAttribute('data-key', 'true')
  await expect(stats.locator('[data-stat="presence"]')).toHaveAttribute('data-key', 'true')
  await page.getByRole('radiogroup', { name: 'Gênero do personagem' }).getByText('Feminino', { exact: true }).click()
  const paladin = await inspectCatalogEntry(page, 'heroClass', 'revelator')
  await expect(paladin.getByRole('heading', { name: 'Paladina', exact: true })).toBeVisible()
  await expect(paladin.locator('.reference-facts')).toContainText('Força, Carisma')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'EN — English' }).click()
  const revelator = await inspectCatalogEntry(page, 'heroClass', 'revelator')
  await expect(revelator.locator('.reference-facts')).toContainText('Might, Presence')
})

test('só valida o avanço após completar o nível 1 e leva ao campo que precisa de revisão', async ({ page }) => {
  const hero = advancedPlayClass('wizard', 2)
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 3, choices }))
  }, {
    ...hero, tracking: undefined, array: 7,
    base: { might: 7, dexterity: 7, awareness: 3, reason: 3, presence: 2 },
    spells: { ...hero.spells, 'class-4': '' },
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const summary = page.getByRole('complementary', { name: 'Resumo da Ficha' })
  const issue = summary.getByRole('link', { name: /nível 2.*abaixo de 7/i })
  const advancements = page.getByRole('region', { name: 'Avanços de nível' })
  const advancementTitle = advancements.getByRole('heading', { name: 'Avanços de nível' })
  const statsTitle = page.getByRole('heading', { name: 'Atributos', exact: true })
  const spellTitle = page.getByRole('heading', { name: 'Feitiços', exact: true })
  const play = page.getByRole('button', { name: 'Jogar', exact: true })
  await expect(page.getByRole('button', { name: 'Editar nível' })).toHaveText('Nível 2')
  await expect(statsTitle.locator('.section-complete')).toHaveCount(0)
  await expect(spellTitle.locator('.section-complete')).toHaveCount(0)
  await expect(advancementTitle.locator('.section-complete')).toHaveCount(0)
  await expect(summary.getByRole('link', { name: 'Distribua os atributos.' })).toBeVisible()
  await expect(issue).toHaveCount(0)
  await expect(advancements).toContainText('Conclua a ficha de nível 1 para liberar os avanços.')
  await selectChoice(page.locator('#luck'), '2')
  await expect(statsTitle).toHaveAccessibleDescription('Seção concluída')
  const chooseSpells = summary.getByRole('link', { name: 'Escolher feitiços', exact: true })
  await expect(chooseSpells).toBeVisible()
  await expect(summary.getByText('1 seção a concluir', { exact: true })).toHaveCount(0)
  await expect(play).toHaveAccessibleDescription('Escolher feitiços')
  await chooseSpells.click()
  await expect(catalogTrigger(page, 'spell-class-4')).toBeFocused()
  await expect(issue).toHaveCount(0)
  await expect(advancements.locator('details')).toHaveCount(0)
  await expect(play).toBeDisabled()

  await chooseCatalog(page, 'spell-class-4', 'light')
  await expect(spellTitle).toHaveAccessibleDescription('Seção concluída')
  await expect(advancementTitle.locator('.section-complete')).toHaveCount(0)
  await expect(issue).toBeVisible()
  await expect(summary.locator('#creation-status')).toContainText('1 erro')
  expect((await summary.locator('.creation-progress').boundingBox())!.height).toBeLessThan(70)
  await issue.click()
  const advancementStat = page.locator('#level-2-stat')
  await expect(advancementStat).toBeFocused()
  await selectChoice(advancementStat, 'awareness')
  await expect(play).toBeEnabled()
  await expect(advancementTitle).toHaveAccessibleDescription('Seção concluída')
  await page.getByRole('button', { name: 'Limpar atributos' }).click()
  await expect(statsTitle.locator('.section-complete')).toHaveCount(0)
  await expect(advancementTitle.locator('.section-complete')).toHaveCount(0)
})

test('coloca a Habilidade Inata antes das escolhas de ancestralidade e classe', async ({ page }) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'orc')
  await chooseCatalog(page, 'heroClass', 'jester')
  const choices = page.locator('#habilidades .choice-list').locator('.catalog-chooser-trigger, [role="combobox"]')
  await expect(choices.first()).toContainText('Escolher habilidade inata')
  await expect(choices.nth(1)).toHaveAttribute('aria-describedby', 'perk-ancestry-beefy-input-label')
  await expect(choices.nth(2)).toHaveAccessibleName('Foice e Alaúde')
})

test('agrupa habilidades aprendidas por ancestralidade e ordem de aquisição da classe', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 3, choices }))
  }, { ...advancedPlayClass('sorcerer', 6), ancestry: 'goblin', resistance: '', tracking: undefined })
  await page.goto('/#ficha')
  const learned = page.locator('#habilidades > .text-blocks summary')
  const names = learned.locator('.marked-title > span:first-child')
  await expect(names).toHaveText([
    'Ágil', 'Catador', 'Mobilidade Tática', 'Noturno', 'Visão Noturna',
    'Magia Inata', 'Sacrifício Vital', 'Magia Explosiva', 'Conjuração Rápida', 'Atirador de Feitiços', 'Feitiço Gêmeo',
  ])
  await expect(learned.filter({ hasText: 'Conjuração Rápida' }).locator('small')).toHaveText('Feiticeiro · Nv. 6')
  await page.getByRole('button', { name: 'EN — English' }).click()
  await expect(names).toHaveText([
    'Darksight', 'Infravision', 'Nimble', 'Scavenger', 'Skirmisher',
    'Glamour', 'Tap', 'Vehement Magic', 'Quickening', 'Spell-Slinger', 'Twinned Spell',
  ])
})

test('consulta regras das escolhas pelo catálogo e evita duplicatas entre os aprendidos', async ({ page }) => {
  await page.addInitScript((choices) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 3, choices }))
  }, { ...advancedPlayClass('wizard', 3), tracking: undefined })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const perks = page.locator('#habilidades > .text-blocks')
  const magic = page.locator('#magia')
  await expect(page.locator('#perk-initial')).toHaveAttribute('data-selected-id', 'pack-mule')
  await expect(catalogTrigger(page, 'perk-initial')).toContainText('Nível 1')
  const packMule = await inspectCatalogEntry(page, 'perk-initial', 'pack-mule')
  await expect(packMule.getByText('Você ganha dois espaços para itens.', { exact: false })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(perks.locator('summary').filter({ hasText: 'Burro de Carga' })).toHaveCount(0)
  await expect(magic.getByRole('heading', { name: 'Feitiços Aprendidos', exact: true })).toHaveCount(0)
  await expect(magic.locator('.spell-picker .catalog-chooser-selected')).toHaveCount(4)
  const thirdLevel = page.locator('#progressao .creation-levels > details').nth(1)
  await thirdLevel.locator(':scope > summary').click()
  await expect(catalogTrigger(page, 'level-3-spell')).toContainText('Hidrocinese')
  await expect(catalogTrigger(page, 'level-3-perk')).toContainText('Burro de Carga')
  await chooseCatalog(page, 'perk-initial', 'magical-secret')
  await expect(catalogTrigger(page, 'perk-initial')).toContainText('Segredo Arcano')
  await expect(page.locator('#perk-initial + #perk-spell-initial')).toBeVisible()
  await chooseCatalog(page, 'perk-spell-initial', 'guide')
  await expect(perks.locator('summary').filter({ hasText: 'Segredo Arcano' })).toHaveCount(0)
  await expect(magic.getByText('Marca Mística', { exact: true })).toHaveCount(0)
  await expect(catalogTrigger(page, 'perk-spell-initial')).toContainText('Marca Mística')
  const guide = await inspectCatalogEntry(page, 'perk-spell-initial', 'guide')
  await expect(guide.getByRole('heading', { name: 'Marca Mística' })).toBeVisible()
})

test('mostra Escalada e Natação em cartões no resumo da ficha', async ({ page }) => {
  const hero = advancedPlayClass('barbarian', 1)
  await page.addInitScript((choices) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices }))
  }, { ...hero, ancestry: 'water-kindled', resistance: '', perks: { initial: { id: 'climber' } } })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const playSpeeds = page.locator('#velocidades-jogo .speed-grid > div > dd')
  await expect(playSpeeds).toHaveCount(5)
  const values = await playSpeeds.allTextContents()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  const summary = page.getByRole('complementary', { name: 'Resumo da Ficha' })
  const speeds = summary.getByRole('region', { name: 'Velocidades', exact: true })
  const grid = speeds.locator('.speed-grid')

  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 })
    if (width === 320) await summary.locator(':scope > details > summary').click()
    await expect(grid).toBeVisible()
    await expect(grid.locator('dt')).toHaveText(['Combate', 'Escalada', 'Natação', 'Exploração', 'Viagem'])
    await expect(grid.locator('dd')).toHaveText(values)
    await expect(speeds.getByText('Modos de movimento', { exact: false })).toHaveCount(0)
    expect(await grid.evaluate((element) => element.scrollWidth)).toBe(await grid.evaluate((element) => element.clientWidth))
  }
})

test('sorteia o retrato da ficha vazia por carregamento e preserva a escolha real', async ({page}) => {
  await page.addInitScript(() => {
    const draw = Number(sessionStorage.getItem('test-portrait-draw') ?? .1)
    Math.random = () => draw
  })
  await page.goto('/#ficha')
  const canvas = page.locator('.character-portrait-display canvas')
  const pixels = () => canvas.evaluate(el => (el as HTMLCanvasElement).toDataURL())
  const first = await pixels()
  await page.getByRole('button', {name:'Adicionar retrato'}).click()
  const dialog = page.getByRole('dialog', {name:'Retrato do Personagem'})
  await expect(dialog).toBeVisible()
  expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(640)
  await dialog.getByRole('button', {name:'Fechar',exact:true}).click()
  expect(await pixels()).toBe(first)
  expect(await page.evaluate(() => localStorage.getItem('vagabond-character-draft'))).toBeNull()
  await page.evaluate(() => sessionStorage.setItem('test-portrait-draw','.9'))
  await page.reload()
  expect(await pixels()).not.toBe(first)
  await chooseCatalog(page,'ancestry','orc')
  await expect(page.locator('.character-portrait-display canvas[data-miniature]')).toBeVisible()
  const orc = await pixels()
  await page.evaluate(() => sessionStorage.setItem('test-portrait-draw','.4'))
  await page.reload()
  expect(await pixels()).toBe(orc)
})

test('mantém o seletor de retrato compacto no celular', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const image = page.locator('.character-portrait-display canvas')
  await expect(image).toBeVisible()
  const portraitTrigger = page.getByRole('button', { name: 'Adicionar retrato' })
  for (const [width, height, minimum, maximum] of [[1440, 900, 92, 96], [320, 740, 68, 76], [390, 844, 68, 76]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(async () => (await image.boundingBox())?.width).toBeGreaterThanOrEqual(minimum)
    const bounds = (await image.boundingBox())!
    const nativeWidth=Number(await image.getAttribute('data-padded'))||96
    expect(bounds.width).toBeLessThanOrEqual(maximum*nativeWidth/96)
    expect(bounds.height).toBeCloseTo(bounds.width*120/nativeWidth, 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await portraitTrigger.click()
  const portrait = page.getByRole('dialog', { name: 'Retrato do Personagem' })
  await expect(portrait.locator('.portrait-modes button').first()).toHaveText('Editar miniatura')
  await expect(portrait.locator('.portrait-modes button').first()).toHaveAttribute('aria-pressed', 'true')
  await portrait.getByRole('button', { name: 'Imagem', exact: true }).click()
  await expect(portrait.getByRole('button', { name: 'Escolher imagem', exact: true })).toBeVisible()
  await expect(portrait.getByText('Novo Personagem', { exact: true })).toHaveCount(0)
  const content = portrait.locator('.MuiDialogContent-root')
  expect(await content.evaluate(element => element.scrollWidth)).toBe(await content.evaluate(element => element.clientWidth))
})

test('edita o nível no cabeçalho por toque e devolve o foco ao fechar', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true })
  try {
    await page.goto('/#ficha')
    const level = page.getByRole('button', { name: 'Editar nível', exact: true })
    const levelLabel = page.locator('.character-heading .character-edition')
    const name = page.getByRole('textbox', { name: 'Nome do personagem' })
    await expect(level).toBeVisible()
    await expect(page.locator('#progressao')).toHaveCount(0)
    expect((await level.boundingBox())!.y).toBeGreaterThan((await name.boundingBox())!.y)

    const dialog = page.getByRole('dialog', { name: 'Editar nível' })
    const select = dialog.getByLabel('Nível do personagem')
    await level.tap()
    await expectChoice(select, '1')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(level).toBeFocused()

    await level.tap()
    await selectChoice(select, '3')
    await expect(levelLabel).toHaveText('Nível 3')
    await expect(page.getByRole('region', { name: 'Avanços de nível' })).toContainText('Conclua a ficha de nível 1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    await page.reload()
    await expect(levelLabel).toHaveText('Nível 3')
  } finally { await page.close() }
})

test('mostra as regras do Guia em uma coluna e mantém o índice navegável', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/#guia')
  await expect(page.getByRole('heading', { name: 'Guia do Mestre', level: 1 })).toBeVisible()
  const guide = page.locator('#guia')
  const index = guide.getByRole('navigation', { name: 'Categorias do guia' })
  await expect(index).toHaveCSS('position', 'sticky')
  await expect(guide.getByRole('combobox', { name: 'Ir para categoria' })).toBeHidden()

  const reading = guide.locator('.guide-reading')
  const groups = await reading.locator(':scope > section').evaluateAll((sections) =>
    sections.map((section) => ({ x: section.getBoundingClientRect().x, y: section.getBoundingClientRect().y })))
  expect(groups.length).toBeGreaterThan(4)
  expect(new Set(groups.map(({ x }) => x)).size).toBe(1)
  expect(groups.map(({ y }) => y)).toEqual(groups.map(({ y }) => y).sort((a, b) => a - b))
  const during = guide.getByRole('region', { name: 'Durante o jogo' })
  const session = guide.getByRole('region', { name: 'Conduzir a sessão' })
  const duringBox = (await during.boundingBox())!
  const sessionBox = (await session.boundingBox())!
  expect(sessionBox.x).toBe(duringBox.x)
  expect(sessionBox.y).toBeGreaterThan(duringBox.y + duringBox.height)

  const adventures = index.locator('a[href="/gm-guia/aventuras"]')
  await adventures.click()
  await expect(adventures).toHaveAttribute('aria-current', 'location')
  await expect(index.locator('[aria-current]')).toHaveCount(1)
  await guide.locator('#guia-testes .guide-topic > summary').first().focus()
  await expect(index.locator('a[href="/guia-testes"]')).toHaveAttribute('aria-current', 'location')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(index).toBeHidden()
  await expect(guide.getByRole('combobox', { name: 'Ir para categoria' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
