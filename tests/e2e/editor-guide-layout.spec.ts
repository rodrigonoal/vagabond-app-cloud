import { expect, test } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { enableGmAccount } from './account-navigation'
import { chooseCatalog } from './catalog'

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
  expect(sections.slice(0, 6)).toEqual(['identidade', 'progressao', 'atributos', 'treinos', 'habilidades', 'magia'])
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
  await editor.locator('#atributos .attribute-hint').filter({ hasText: 'Destreza' }).hover()
  await expect(page.getByRole('tooltip').filter({ hasText: 'velocidade base' })).toBeVisible()
  await page.mouse.move(8, 8)

  const hp = summary.locator('.editor-summary-metrics > div').filter({ has: page.getByText('PV', { exact: true }) }).locator('dd')
  await expect(hp).toHaveText('4 / 10')
  await levelEdit.click()
  await page.getByLabel('Nível do personagem').selectOption('1')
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
  const skillSummary = page.locator('.skill-reference > summary')
  expect((await openSummary.boundingBox())!.height).toBeCloseTo((await skillSummary.boundingBox())!.height)
  await expect(hp).toBeHidden()
  await openSummary.click()
  await expect(hp).toBeVisible()
  await expect(combat).toBeVisible()
  await expect(editor).toHaveCount(0)
  expect((await summary.boundingBox())!.y).toBeLessThan((await page.locator('#identidade').boundingBox())!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('mantém o seletor de retrato compacto no celular', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#ficha')
  const image = page.locator('.character-heading .hero-portrait')
  await expect(image).toBeVisible()
  for (const [width, height, minimum] of [[1440, 900, 92], [320, 740, 76], [390, 844, 87]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(async () => (await image.boundingBox())?.width).toBeGreaterThanOrEqual(minimum)
    const bounds = (await image.boundingBox())!
    expect(bounds.height).toBeCloseTo(bounds.width, 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await page.getByRole('button', { name: 'Adicionar retrato' }).click()
  const portrait = page.getByRole('dialog', { name: 'Retrato do Personagem' })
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
    await expect(select).toHaveValue('1')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(level).toBeFocused()

    await level.tap()
    await select.selectOption('3')
    await expect(levelLabel).toHaveText('Nível 3')
    await expect(page.getByRole('region', { name: 'Avanços de nível' })).toContainText('Escolha uma classe')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    await page.reload()
    await expect(levelLabel).toHaveText('Nível 3')
  } finally { await page.close() }
})

test('coloca a descrição recolhível dos atributos depois do Alto Potencial', async ({ page }) => {
  await page.goto('/#ficha')
  await chooseCatalog(page, 'ancestry', 'human')
  const reference = page.locator('#atributos label:has(#potential) + .attribute-reference')
  await expect(reference.locator('summary')).toHaveText('Atributos')
  await expect(reference.locator('dd').first()).toBeHidden()
  await reference.locator('summary').click()
  await expect(reference.locator('dd').first()).toContainText('capacidade de carga')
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

  const adventures = index.locator('a[href="#gm-guia/aventuras"]')
  await adventures.click()
  await expect(adventures).toHaveAttribute('aria-current', 'location')
  await expect(index.locator('[aria-current]')).toHaveCount(1)
  await guide.locator('#guia-testes .guide-topic > summary').first().focus()
  await expect(index.locator('a[href="#guia-testes"]')).toHaveAttribute('aria-current', 'location')

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(index).toBeHidden()
  await expect(guide.getByRole('combobox', { name: 'Ir para categoria' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
