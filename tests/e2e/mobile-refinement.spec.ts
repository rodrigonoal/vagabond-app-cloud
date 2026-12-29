import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { advancedPlayClass } from '../fixtures/class-play'
import { presentationFixture } from '../fixtures/gm-presentation'
import { enableGmAccount } from './account-navigation'
import { chooseCatalog, shopItem } from './catalog'
import { downloadCharacter, openSheetFiles } from './export'

const sheetRoute = '/#ficha'
const longName = 'Aurélia das Sete Pontes do Vale da Centelha'

test.use({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true })

async function openSheet(page: Page, desktop = false) {
  const choices = { ...advancedPlayClass('wizard', 4), name: longName }
  await page.addInitScript((draft) => {
    localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: draft }))
  }, choices)
  await page.goto(sheetRoute)
  await page.locator('html[data-night-rpg]').waitFor({ state: 'attached' })
  await expect(page.locator(desktop ? '.play-board:is([data-layout="wide"], [data-layout="compact"])'
    : '.play-board[data-layout="mobile"]')).toBeVisible()
}

test('keeps the name, editor controls and navigation within the touch viewport', async ({ page }) => {
  await openSheet(page)
  await page.locator('.sheet-mode').getByRole('button', { name: 'Editar', exact: true }).tap()
  const gender = page.getByRole('radiogroup', { name: 'Gênero do personagem' })
  await expect(gender).toBeVisible()
  await gender.getByText('Feminino', { exact: true }).tap()
  await expect(gender.getByRole('radio', { name: 'Feminino', exact: true })).toBeChecked()
  await expect(page.locator('h1')).toHaveText(longName)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  await page.setViewportSize({ width: 844, height: 390 })
  const toggle = page.getByRole('button', { name: 'Abrir menu', exact: true })
  await toggle.tap()
  const drawer = page.getByRole('dialog', { name: /^(Menu do site|Site menu)$/ })
  await drawer.getByRole('button', { name: 'EN — English' }).tap()
  await expect(drawer.getByRole('link', { name: 'Sheet', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.getByRole('button', { name: 'Open menu', exact: true })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(844)
})

test('keeps the catalog filter, inspected card and scroll position in short viewports', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 })
  await page.goto(sheetRoute)
  await page.locator('#ancestry .catalog-chooser-empty').tap()
  const dialog = page.getByRole('dialog', { name: 'Ancestralidade', exact: true })
  const scroller = dialog.locator('.catalog-chooser-browse')
  const filters = dialog.getByRole('button', { name: 'Filtros', exact: true })
  const search = dialog.getByRole('searchbox')
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  await filters.tap()
  await dialog.getByRole('button', { name: 'Tipo de ser', exact: true }).tap()
  const option = page.getByRole('menuitemcheckbox', { name: /Humanoide/ })
  await option.tap()
  await expect(option).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(dialog.getByRole('button', { name: /Remover filtro/ })).toHaveCount(1)
  await dialog.locator('.catalog-filter-disclosure').tap()
  await search.fill('a')
  const entry = dialog.locator('.reference-card-read').nth(3)
  await entry.scrollIntoViewIfNeeded()
  const scroll = await scroller.evaluate((node) => node.scrollTop)
  expect(scroll).toBeGreaterThan(0)
  await entry.tap()
  await expect(dialog.locator('.catalog-detail')).toBeVisible()
  await dialog.getByRole('button', { name: 'Voltar à lista' }).tap()
  await expect(search).toHaveValue('a')
  await expect(dialog.getByRole('button', { name: /Remover filtro/ })).toHaveCount(1)
  await expect(entry).toBeFocused()
  expect(await scroller.evaluate((node) => node.scrollTop)).toBeCloseTo(scroll, 0)
})

test('keeps narrow and full-screen dialogs inside a shortened visual viewport', async ({ page }) => {
  await page.goto(sheetRoute)
  await page.locator('#ancestry .catalog-chooser-empty').tap()
  const chooser = page.getByRole('dialog', { name: 'Ancestralidade', exact: true })
  await chooser.getByRole('searchbox').focus()
  await page.evaluate(() => {
    const viewport = window.visualViewport!
    Object.defineProperties(viewport, { height: { value: 330 }, offsetTop: { value: 24 } })
    viewport.dispatchEvent(new Event('resize'))
  })
  await expect.poll(async () => (await chooser.boundingBox())?.height).toBe(330)
  await expect.poll(async () => (await chooser.boundingBox())?.y).toBe(24)
  await chooser.getByRole('button', { name: 'Fechar', exact: true }).tap()

  await page.locator('.sheet-files-trigger').tap()
  const files = page.getByRole('dialog', { name: 'Arquivos da Ficha', exact: true })
  await expect(files).toBeVisible()
  const bounds = (await files.boundingBox())!
  expect(bounds.y).toBeGreaterThanOrEqual(24)
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(354)
})

test('keeps the Draken turn actions clear of the floating dice button', async ({ page }) => {
  await openSheet(page)
  const turn = page.getByRole('button', { name: 'Meu turno', exact: true })
  const dice = page.getByRole('button', { name: 'Rolador de dados', exact: true })
  await expect(page.locator('.play-turn-actions .play-breath-button')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 412]) {
    await page.setViewportSize({ width, height: 844 })
    const action = (await turn.boundingBox())!
    const launcher = (await dice.boundingBox())!
    expect(action.x + action.width).toBeLessThanOrEqual(launcher.x)
  }
  await turn.tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await dice.tap()
  await expect(page.locator('.quick-dice-roll')).toBeVisible()
})

test('jumps to gameplay sections and keeps resource, condition and dice controls usable', async ({ page }) => {
  await openSheet(page)
  const jump = page.getByRole('combobox', { name: 'Ir para seção', exact: true })
  const spells = page.getByRole('heading', { name: 'Feitiços', exact: true })
  await selectChoice(jump, 'magia-jogo')
  await expect(spells).toBeFocused()
  expect(new URL(page.url()).pathname).toBe('/ficha')
  expect((await spells.boundingBox())!.y).toBeGreaterThanOrEqual(100)

  await selectChoice(jump, 'recursos-jogo')
  const increase = page.locator('.metric-hp').getByRole('button', { name: /^Aumentar/ })
  await expect(increase).toBeVisible()
  expect((await increase.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await increase.tap()
  await expect(page.locator('.metric-hp dd')).toContainText('5')

  await selectChoice(jump, 'estados-jogo')
  await page.getByRole('button', { name: 'Adicionar estados', exact: true }).tap()
  const conditions = page.getByRole('dialog', { name: 'Adicionar Estados' })
  await expect(conditions.getByRole('button', { name: 'Adicionar', exact: true })).toBeDisabled()
  await conditions.locator('label[data-condition="prone"]').tap()
  await conditions.getByRole('button', { name: 'Adicionar', exact: true }).tap()
  await page.locator('#estados-jogo').getByRole('button', { name: /^Remover/ }).tap()
  await expect(page.locator('#estados-jogo').getByRole('button', { name: /^Remover/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Rolador de dados', exact: true }).tap()
  const dice = page.locator('.quick-dice-panel')
  const faces = await dice.locator('.quick-dice-faces button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect()
      return { x, y, width, height }
    }))
  expect(new Set(faces.map(({ y }) => y)).size).toBe(2)
  expect(faces.every(({ width, height }) => width >= 44 && height >= 44)).toBe(true)
  await dice.locator('.quick-dice-roll').tap()
  await expect(dice.locator('.quick-dice-chip').first()).toBeVisible()
  await dice.getByRole('button', { name: 'Fechar rolador' }).tap()
  await expect(dice).toBeHidden()
})

test('creates a playable character using the mobile catalogs and restores its exported backup', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(sheetRoute)
  await page.getByRole('textbox', { name: 'Nome do personagem' }).fill('Lia da Ponte')
  await expect(page.locator('#creation-next .field-issues a')).toHaveCount(1)
  const choose = async (field: string, value: string, inspect = false) => {
    const chooser = page.locator(`#${field}`)
    const trigger = chooser.locator('.catalog-chooser-trigger')
    const random = chooser.locator('.catalog-chooser-actions > [data-action="random"]')
    await expect(random).toHaveText('')
    const [fieldBox, randomBox] = await Promise.all([trigger.boundingBox(), random.boundingBox()])
    expect(randomBox!.y).toBe(fieldBox!.y)
    expect(randomBox!.x).toBeGreaterThanOrEqual(fieldBox!.x + fieldBox!.width)
    await trigger.tap()
    const dialog = page.locator('.catalog-chooser-dialog').getByRole('dialog')
    const card = dialog.locator(`[data-choice-id="${value}"]`)
    if (inspect) {
      await card.locator('.reference-card-read').tap()
      await expect(dialog.locator('.catalog-detail-body')).toBeVisible()
      await dialog.locator('.catalog-chooser-confirm').tap()
    } else await card.locator('.reference-card-choose').tap()
    await expect(dialog).toBeHidden()
    await expect(trigger).toHaveClass(/catalog-chooser-selected/)
    await trigger.tap()
    await expect(card).toHaveAttribute('data-selected', 'true')
    await dialog.getByRole('button', { name: 'Fechar', exact: true }).tap()
    await expect(dialog).toBeHidden()
  }
  await choose('ancestry', 'elf', true)
  await choose('heroClass', 'fighter', true)
  await chooseCatalog(page, 'array', '2')
  for (const [stat, score] of Object.entries({ might: 4, dexterity: 6, awareness: 6, reason: 3, presence: 3, luck: 4 })) {
    await selectChoice(page.locator(`#${stat}`), String(score))
  }
  for (const skill of ['arcana', 'brawl', 'survival']) await page.locator(`#skill-training-table input[value="${skill}"]`).check()
  const trainingHelp = page.locator('#skill-training-table').getByRole('button', { name: 'Regras de Arcanismo' })
  await trainingHelp.tap()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await trainingHelp.tap()
  await expect(page.getByRole('tooltip')).toBeHidden()
  await choose('perk-initial', 'pack-mule')
  await choose('perk-class-fighter', 'heavy-arms')
  await choose('spell-elf', 'ward')
  await chooseCatalog(page, 'elfSkill', 'arcana')
  await choose('pack', 'conman')
  await expect(page.locator('#creation-status')).toHaveText('Ficha completa')
  await page.locator('.sheet-mode').getByRole('button', { name: 'Jogar', exact: true }).tap()
  await expect(page.locator('.play-board[data-layout="mobile"]')).toBeVisible()

  const backup = await downloadCharacter(page)
  const filename = await backup.path()
  await page.reload()
  const files = await openSheetFiles(page)
  await files.getByRole('button', { name: 'Importar ficha', exact: true }).tap()
  const importDialog = page.getByRole('dialog', { name: 'Importar Ficha' })
  await importDialog.locator('input[type="file"]').setInputFiles(filename)
  await importDialog.getByRole('button', { name: /Substituir ficha|Confirmar importação/ }).tap()
  await expect(page.getByRole('status').filter({ hasText: 'Ficha importada e salva neste navegador.' })).toBeVisible()
  await expect(page.locator('#hero-title')).toHaveText('Lia da Ponte')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('switches between the GM map, participant roster, inspector and session tools', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.addInitScript(({ key, archive }) => localStorage.setItem(key, archive), {
    key: gmStorageKey, archive: gmBackup(presentationFixture().table),
  })
  await page.goto('/#gm')
  const workspace = page.locator('#gm[data-compact]')
  await workspace.waitFor({ state: 'visible' })
  const map = workspace.locator('.gm-map-scroll')
  const roster = workspace.locator('.gm-desk-participants')
  const inspector = workspace.getByRole('region', { name: 'Participante selecionado' })
  const participants = workspace.getByRole('button', { name: 'Participantes', exact: true })
  expect((await map.boundingBox())!.height).toBeGreaterThan(240)
  await participants.tap()
  await expect(roster).toBeVisible()
  await roster.getByRole('button', { name: 'Vampiro ancestral', exact: true }).tap()
  await expect(roster).toBeHidden()
  await expect(inspector).toBeVisible()
  await expect(inspector).toContainText('Vampiro ancestral')
  await inspector.getByRole('tab', { name: 'Tático', exact: true }).tap()
  await inspector.getByRole('button', { name: 'Reduzir PV em 1', exact: true }).tap()
  await expect(inspector).toContainText('4/37')
  await workspace.getByRole('button', { name: 'Ferramentas da sessão', exact: true }).tap()
  const tools = page.getByRole('dialog', { name: 'Ferramentas da Sessão' })
  const clocks = tools.getByRole('tab', { name: 'Relógios', exact: true })
  await clocks.tap()
  expect((await clocks.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await expect(tools.getByText('Portão', { exact: true })).toBeVisible()
  await tools.getByRole('button', { name: 'Fechar', exact: true }).tap()
  await expect(map).toBeVisible()

  await participants.tap()
  await roster.getByRole('region', { name: 'Inimigos', exact: true }).getByRole('button', { name: 'Novo', exact: true }).tap()
  const enemy = page.getByRole('dialog', { name: /Novo Inimigo/i })
  await enemy.getByLabel('Nome', { exact: true }).fill('Sentinela')
  await enemy.getByLabel('PV máximos').fill('6')
  await enemy.getByLabel('Armadura').fill('2')
  await enemy.getByLabel('Moral').fill('7')
  await enemy.getByRole('button', { name: 'Salvar', exact: true }).tap()
  await expect(inspector).toContainText('Sentinela')
  await inspector.getByRole('button', { name: 'Colocar no mapa' }).tap()
  const grid = map.locator('.gm-grid')
  const cell = (await grid.boundingBox())!.width / 12
  await grid.tap({ position: { x: cell / 2, y: cell / 2 } })
  const marker = grid.getByRole('button', { name: /^Sentinela ·/ })
  await expect(marker).toHaveAttribute('data-x', '0')
  await expect(marker).toHaveAttribute('data-y', '0')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('casts a spell and buys and equips an item from the mobile Play sheet', async ({ page }) => {
  await openSheet(page)
  await page.locator('#magia-jogo').getByRole('button', { name: 'Conjurar', exact: true }).tap()
  const calculator = page.getByRole('dialog', { name: 'Conjurar', exact: true })
  await expect(calculator.locator('[data-delivery-id=touch]')).toHaveAttribute('aria-pressed', 'true')
  await calculator.locator('[data-spell-id=burn]').click()
  await calculator.locator('[data-delivery-id=cone]').click()
  await calculator.getByRole('button', { name: 'Conjurar', exact: true }).tap()
  const review = page.getByRole('dialog', { name: /^Conjurar ·/i })
  await review.getByRole('button', { name: 'Resolver sem rolar' }).tap()
  await review.getByRole('radio', { name: 'Funcionou' }).check()
  await review.getByRole('button', { name: 'Confirmar resultado' }).tap()
  await expect(page.locator('#play-mana-value')).toHaveText('2 / 16')

  const inventory = page.locator('#inventario-jogo')
  await inventory.getByRole('button', { name: 'Loja', exact: true }).tap()
  const shop = page.getByRole('dialog', { name: 'Loja', exact: true })
  const query = shop.getByRole('searchbox')
  await query.fill('zzzz')
  await expect(shopItem(shop, 'dagger')).toHaveCount(0)
  await query.fill('adaga')
  await shopItem(shop, 'dagger').getByRole('button', { name: /^Comprar/ }).tap()
  await expect(shop.getByRole('status')).toContainText('Compra registrada')
  await shop.getByRole('button', { name: 'Concluir', exact: true }).tap()
  await inventory.locator('#equipamento-jogo > summary').tap()
  const equip = inventory.getByRole('checkbox', { name: /Equipar · Adaga · Mão direita/i })
  await equip.check()
  await expect(equip).toBeChecked()
  await expect(page.locator('#combate').getByRole('heading', { name: 'Adaga', exact: true })).toBeVisible()
})

test('displays a large dice pool in a short landscape without hiding Roll', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 844, height: 390 })
  await openSheet(page)
  await page.getByRole('button', { name: 'Rolador de dados', exact: true }).tap()
  const dice = page.locator('.quick-dice-panel')
  await dice.getByRole('button', { name: 'Vantagem', exact: true }).tap()
  await expect(dice.getByRole('button', { name: 'Vantagem', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await dice.getByRole('button', { name: 'Desvantagem', exact: true }).tap()
  await expect(dice.getByRole('button', { name: 'Desvantagem', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await dice.getByRole('button', { name: 'd6', exact: true }).tap()
  await dice.getByRole('button', { name: 'Dado explosivo d6', exact: true }).tap()
  const increment = dice.getByRole('button', { name: 'Aumentar quantidade de d6', exact: true })
  await increment.tap()
  for (let count = 2; count < 17; count++) await increment.press('Enter')
  await expect(dice.getByLabel('Quantidade de d6', { exact: true })).toHaveText('17')
  const roll = dice.locator('.quick-dice-roll')
  await expect(roll).toBeInViewport({ ratio: 1 })
  await roll.tap()
  const results = dice.locator('.quick-dice-chip')
  await expect(results).toHaveCount(16)
  await dice.getByRole('button', { name: /^Mostrar todos/ }).tap()
  await expect(results).toHaveCount(20)
  await expect(roll).toBeInViewport({ ratio: 1 })
  await dice.getByRole('button', { name: 'Fechar rolador', exact: true }).tap()
  await expect(dice).toBeHidden()
})

test.describe('desktop scrollbar breakpoint', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false })

  test('keeps the Play grid mounted while a dialog locks scrolling', async ({ page }) => {
    await openSheet(page, true)
    const board = page.locator('.play-board')
    const before = await board.getAttribute('data-layout')
    const inventory = page.locator('#inventario-jogo')
    const actions = [
      [inventory.getByRole('button', { name: 'Loja', exact: true }), 'Loja'],
      [inventory.getByRole('button', { name: '+ Item', exact: true }), 'Adicionar Item'],
      [page.getByRole('button', { name: 'Adicionar estados', exact: true }), 'Adicionar Estados'],
    ] as const
    for (const [trigger, name] of actions) {
      await trigger.press('Enter')
      const dialog = page.getByRole('dialog', { name, exact: true })
      await expect(dialog).toBeVisible()
      await expect(board).toHaveAttribute('data-layout', before!)
      await dialog.getByRole('button', { name: 'Fechar', exact: true }).click()
      await expect(dialog).toBeHidden()
      await expect(board).toHaveAttribute('data-layout', before!)
    }
  })
})
