import { selectChoice } from './selection'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'

import { enableGmAccount } from './account-navigation'
import { savedGmTable } from './gm-workspace-navigation'

test.beforeEach(({ context }) => enableGmAccount(context))

const button = (loc: Locator | Page, name: string) => loc.getByRole('button', { name, exact: true })
const inspector = (page: Page) => page.getByRole('region', { name: 'Participante selecionado' })
const manage = (page: Page) => inspector(page).getByRole('tab', { name: 'Gerenciar', exact: true }).click()
const tactical = (page: Page) => inspector(page).getByRole('tab', { name: 'Tático', exact: true }).click()
const creature = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const grid = (page: Page) => page.locator('.gm-grid')

async function addGoblin(page: Page) {
  const enemies = page.getByRole('region', { name: 'Inimigos', exact: true })
  await button(enemies, 'Bestiário').click()
  const bestiary = page.getByRole('dialog', { name: /Bestiário do Mestre/i })
  await bestiary.getByLabel('Buscar criatura').fill('Goblin')
  await bestiary.getByRole('button', { name: /^Goblin\s/ }).click()
  await bestiary.getByLabel('Cópias').fill('2')
  await button(bestiary, 'Adicionar ao encontro').click()
}

async function place(page: Page, touch = false) {
  await button(inspector(page), 'Colocar no mapa').click()
  const cell = (await grid(page).boundingBox())!.width / 12
  const options = { position: { x: cell * 1.5, y: cell * 1.5 } }
  if (touch) await grid(page).tap(options)
  else await grid(page).click(options)
  return grid(page).getByRole('button', { name: /^Goblin ·/ })
}

test('preserva a câmera no notebook durante seleção, PV e ajustes do ambiente', async ({ page }) => {
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.setViewportSize({ width: 1024, height: 640 })
  await page.goto('/#gm')
  const viewport = page.locator('.gm-desk-stage .gm-map-scroll')
  await expect(viewport).toBeInViewport({ ratio: 1 })
  await button(page, 'Aumentar zoom').click()
  await viewport.evaluate(el => el.scrollTo(32, 55))
  const camera = () => viewport.evaluate(el => {
    const { top, width, height } = el.getBoundingClientRect()
    return { top, width, height, x: el.scrollLeft, y: el.scrollTop, zoom: document.querySelector('.gm-map-zoom-level')?.textContent }
  })
  const before = await camera()
  expect(before.height).toBeGreaterThan(170)
  expect(before.y).toBeGreaterThan(0)
  await button(creature(page, 'Vera'), 'Vera').click()
  await button(inspector(page), 'Reduzir PV em 1').click()
  await expect(creature(page, 'Vera')).toContainText('PV 3/8')
  await expect(creature(page, 'Emboscador secreto').getByRole('img', { name: 'Oculto dos jogadores' })).toBeVisible()
  const environment = page.locator('.gm-environment > summary')
  await environment.click()
  await button(page, 'Elevação').click()
  await page.keyboard.press('Escape')
  await expect(environment).toBeFocused()
  await expect(button(page, 'Elevação')).toBeHidden()
  expect(await camera()).toEqual(before)
  for (const tool of ['Deslocar vista', 'Régua', 'Mover']) {
    await button(page.locator('.gm-map-tools'), tool).click()
    expect(await camera()).toEqual(before)
  }
})

test('mantém a lista de participantes compacta e reúne o combate no Tático', async ({ page }) => {
  const { table, hero, encounter, creature: enemy } = presentationFixture()
  hero.combat = { attacks: [{ names: ['Espada longa', 'Longsword'], damage: 'd8', range: 5, crit: 20 }],
    spells: ['adhere'], equipment: [{ names: ['Tocha', 'Torch'], quantity: 2 }],
    perks: [], modes: [], luck: 3, fatigue: 0, modifiers: [] }
  encounter.enemies.push({ ...enemy, id: 3, kind: 'npc', name: 'Guia' })
  await page.addInitScript(({ stored, key }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, stored)
  }, { stored: gmBackup(table), key: gmStorageKey })
  await page.goto('/')
  await page.getByRole('link', { name: 'Mesa', exact: true }).click()
  const panel = inspector(page)
  for (const name of ['Vera', 'Vampiro ancestral', 'Guia']) {
    const row = creature(page, name)
    await expect(row.getByRole('img', { name: name === 'Guia' ? 'Fora do mapa' : 'No mapa', exact: true })).toBeVisible()
    if (name === 'Vera') await expect(row.getByRole('button', { name: /^0 XP de Vera$/ })).toBeVisible()
    await expect(row.getByRole('spinbutton')).toHaveCount(0)
    await expect(row.getByRole('button', { name: /Reduzir PV|Aumentar PV/ })).toHaveCount(0)
    await button(row, name).click()
    await expect(panel.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(panel.getByRole('tab', { name: 'Tático' })).toHaveAttribute('aria-selected', 'true')
    await expect(panel.getByLabel('Pontos de vida')).toBeVisible()
    await expect(panel.getByText('Armadura', { exact: true })).toBeVisible()
  }
  await button(creature(page, 'Vera'), 'Vera').click()
  await expect(panel.getByLabel('Pontos de vida')).toHaveText('4/8')
  await expect(panel.getByLabel('Mana', { exact: true })).toHaveText('3/4')
  await expect(panel.getByLabel('Estados ativos')).toContainText('Caído')
  await button(panel, 'Reduzir PV em 1').click()
  await button(panel, 'Aumentar Mana em 1').click()
  await expect(panel.getByLabel('Pontos de vida')).toHaveText('3/8')
  await expect(panel.getByLabel('Mana', { exact: true })).toHaveText('4/4')
  const movement = await panel.getByText('Movimento', { exact: true }).boundingBox()
  const conditions = await panel.getByRole('heading', { name: 'Estados', exact: true }).boundingBox()
  expect(movement!.y).toBeLessThan(conditions!.y)
  await expect(button(panel, 'Retirar do encontro')).toBeVisible()
  await panel.getByRole('tab', { name: 'Perfil' }).click()
  await expect(panel.getByRole('heading', { name: 'Ataques', exact: true })).toBeVisible()
  await panel.getByText('Espada longa', { exact: true }).click()
  await expect(panel.getByText('Versátil', { exact: true })).toBeVisible()
  await expect(panel.getByText('20+', { exact: true })).toBeVisible()
  await expect(panel.getByText('Aderir', { exact: true })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Equipamentos', exact: true })).toHaveCount(0)
  await expect(panel.getByText('Tocha', { exact: true })).toHaveCount(0)
  await expect(button(panel, 'Retirar do encontro')).toHaveCount(0)
  await expect(panel.getByLabel('Pontos de vida')).toHaveCount(0)
  await manage(page)
  await expect(panel.getByRole('heading', { name: 'Cadastro do protagonista' })).toBeVisible()
  await expect(button(panel, 'Retirar do encontro')).toHaveCount(0)
  await expect(panel.getByLabel('Pontos de vida')).toHaveCount(0)
  await expect(panel.getByLabel('Mana', { exact: true })).toHaveCount(0)
  await expect(panel.getByLabel('Adicionar estado')).toHaveCount(0)
  await button(creature(page, 'Vera'), 'Vera').click()
  await expect(panel.getByLabel('Pontos de vida')).toHaveText('3/8')
})

test('mantém o mapa e os participantes estáveis ao redimensionar, recolher e reabrir os painéis', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const goblin = creature(page, 'Goblin')
  const marker = await place(page)
  const divider = page.getByRole('separator', { name: 'Largura dos participantes' })
  const layout = page.getByRole('group', { name: 'Layout da mesa' })
  const original = Number(await divider.getAttribute('aria-valuenow'))
  await divider.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 12))

  await page.evaluate(() => window.scrollTo(0, 0))
  const bounds = (await divider.boundingBox())!
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + 30
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 36, y, { steps: 4 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 48))
  await button(layout, 'Focar mapa').click()
  await expect(goblin).toBeHidden()
  await expect(page.getByRole('region', { name: 'Relógios' })).toBeHidden()
  await expect(marker).toHaveAttribute('data-x', '1')
  await page.reload()
  await expect(button(layout, 'Focar mapa')).toHaveAttribute('aria-pressed', 'true')
  await button(layout, 'Focar mapa').click()
  await expect(goblin).toBeVisible()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original + 48))
  await button(layout, 'Restaurar layout').click()
  await expect(divider).toHaveAttribute('aria-valuenow', String(original))
  await expect(marker).toHaveAttribute('data-x', '1')
})

test('mantém estado e posição ao alternar a seleção e editar no inspetor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const goblin = creature(page, 'Goblin')
  const other = creature(page, 'Goblin 2')
  const marker = await place(page)
  await marker.click()
  await expect(inspector(page).getByRole('heading', { name: 'Goblin', exact: true })).toBeVisible()
  await expect(goblin.getByLabel('PV a ajustar')).toHaveCount(0)
  await expect(other).toBeInViewport()

  await tactical(page)
  await selectChoice(inspector(page).getByLabel('Adicionar estado'), 'frightened')
  await selectChoice(inspector(page).getByLabel('Adicionar estado'), 'burning')
  await expect(inspector(page).getByLabel('Estados ativos')).toContainText('Amedrontado')
  await expect(inspector(page).getByLabel('Estados ativos')).toContainText('Em Chamas')
  await button(inspector(page), 'Retirar Amedrontado').click()
  await expect(inspector(page).getByLabel('Estados ativos')).not.toContainText('Amedrontado')
  const reduceHp = button(inspector(page), 'Reduzir PV em 1')
  for (let point = 0; point < 4; point++) await reduceHp.click()
  await expect(inspector(page).getByLabel('Pontos de vida')).toHaveText('0/4')
  await expect(reduceHp).toBeDisabled()
  await expect(marker).toBeVisible()
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters[0].enemies.find(({ name }) => name === 'Goblin 2')?.hp).toBe(4)

  const acted = button(inspector(page), 'Ação realizada')
  const actionBounds = (await acted.boundingBox())!
  const pinBounds = (await button(inspector(page), 'Selecionar no mapa').boundingBox())!
  const hpBounds = (await inspector(page).getByLabel('Pontos de vida').boundingBox())!
  expect(pinBounds.x + pinBounds.width).toBeLessThan(actionBounds.x)
  expect(actionBounds.y + actionBounds.height).toBeLessThan(hpBounds.y)
  await acted.click()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Aumentar Rodada').click()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await inspector(page).getByText('Contadores', { exact: true }).click()
  await button(inspector(page), 'Contador').click()
  const counterDialog = page.getByRole('dialog', { name: 'Novo Contador' })
  await counterDialog.getByLabel('Nome', { exact: true }).fill('Flechas')
  await counterDialog.getByLabel('Valor', { exact: true }).fill('2')
  await counterDialog.getByLabel('Limite opcional').fill('3')
  await button(counterDialog, 'Salvar').click()
  await button(inspector(page), 'Aumentar Flechas').click()
  await expect(inspector(page).getByRole('article', { name: 'Flechas' }).getByLabel('Valor')).toHaveText('3/3')
  await expect(button(inspector(page), 'Aumentar Flechas')).toBeDisabled()

  await button(inspector(page), 'Fechar inspetor').click()
  await expect(inspector(page)).toBeHidden()
  await expect(goblin).toHaveAttribute('data-selected', 'true')
  await expect(marker).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await marker.click()
  await expect(acted).toHaveAttribute('aria-pressed', 'true')
  await inspector(page).getByText('Contadores', { exact: true }).click()
  await expect(inspector(page).getByRole('article', { name: 'Flechas' }).getByLabel('Valor')).toHaveText('3/3')
})

test('agrupa e reordena criaturas mantendo visíveis as que estão fora do mapa', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/#gm')
  await addGoblin(page)
  const enemies = page.getByRole('region', { name: 'Inimigos', exact: true })
  for (const name of ['Goblin', 'Goblin 2']) {
    await button(creature(page, name), name).click()
    await manage(page)
    await button(inspector(page), 'Editar inimigo').click()
    const form = page.getByRole('dialog', { name: 'Editar Inimigo' })
    await form.getByLabel('Grupo', { exact: true }).fill('Patrulha')
    await button(form, 'Salvar').click()
  }
  await button(inspector(page), 'Mover para cima').click()
  await expect(enemies.getByRole('article').first()).toHaveAttribute('aria-label', 'Goblin 2')
  const group = enemies.getByText('Patrulha', { exact: true })
  await group.click()
  await expect(creature(page, 'Goblin')).toBeHidden()
  await group.click()
  await button(creature(page, 'Goblin'), 'Goblin').click()
  const marker = await place(page)
  await expect(enemies.getByRole('combobox', { name: 'Filtrar participantes' })).toHaveCount(0)
  await expect(marker).toHaveAttribute('data-x', '1')
  await expect(creature(page, 'Goblin 2').getByRole('img', { name: 'Fora do mapa', exact: true })).toBeVisible()
})

test.describe('Mesa por toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('abre o gerador diretamente no mapa vazio', async ({ page }) => {
    await page.goto('/#gm')
    await button(page, 'Gerar encontro tático').tap()
    await expect(button(page.getByRole('dialog'), 'Gerar prévia')).toBeVisible()
  })

  test('desfaz PV e alterna ferramentas sem abrir menus nem perder a seleção', async ({ page }) => {
    const { table, encounter } = presentationFixture()
    delete encounter.underlay
    await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
    await page.goto('/#gm')
    const marker = grid(page).locator('[data-token="1"]')
    await marker.tap()
    const hp = inspector(page).getByLabel('Pontos de vida')
    const reduce = button(inspector(page), 'Reduzir PV em 1')
    for (const [width, height] of [[320, 568], [568, 320], [640, 360], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await expect(reduce).toBeInViewport({ ratio: 1 })
      await expect(button(page, 'Aumentar zoom')).toBeInViewport({ ratio: 1 })
      expect(await inspector(page).getByRole('tab').evaluateAll(tabs => tabs.every(tab =>
        tab.clientWidth >= tab.scrollWidth && tab.getBoundingClientRect().height >= 44))).toBe(true)
    }
    await reduce.tap()
    await expect(hp).toHaveText('3/8')
    await button(page, 'Desfazer').tap()
    await expect(hp).toHaveText('4/8')
    for (const name of ['Régua', 'Deslocar vista']) {
      const shortcut = button(page, name)
      await shortcut.tap()
      await expect(inspector(page)).toBeHidden()
      await expect(shortcut).toHaveAttribute('aria-pressed', 'true')
      if (name === 'Régua') await button(page, 'Concluir').tap()
      else await shortcut.tap()
      await expect(shortcut).toHaveAttribute('aria-pressed', 'false')
      await expect(marker).toHaveAttribute('aria-pressed', 'true')
    }
    await button(page, 'Inspetor').tap()
    await expect(hp).toHaveText('4/8')
  })

  for (const [width, height] of [[320, 568], [360, 800], [390, 844], [430, 932], [568, 320], [844, 390], [768, 1024], [1024, 768]]) {
    test(`abre o mapa sem rolagem da página em ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/#gm')
      const map = page.locator('.gm-map-scroll')
      await expect(map).toBeInViewport({ ratio: 1 })
      expect((await map.boundingBox())!.height).toBeGreaterThanOrEqual(height * .45)
      expect(await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }))).toEqual({ width, height })
      const tools = button(page, 'Ferramentas da mesa')
      expect((await tools.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      const dice = (await page.locator('.quick-dice-launcher').boundingBox())!
      const session = (await button(page, 'Ferramentas da sessão').boundingBox())!
      expect(dice.x >= session.x + session.width || dice.y >= session.y + session.height).toBe(true)
      await tools.tap()
      await expect(tools).toHaveAttribute('aria-expanded', 'true')
      await tools.tap()
      await expect(tools).toHaveAttribute('aria-expanded', 'false')
    })
  }

  test('mantém busca, volta e adição acessíveis no bestiário compacto', async ({ page }) => {
    await page.goto('/#gm')
    await expect(grid(page)).toBeVisible()
    await button(page, 'Abrir menu').tap()
    await button(page, 'EN — English').tap()
    await button(page, 'Close menu').tap()
    await button(page, 'Participants').tap()
    await button(page.getByRole('region', { name: 'Enemies', exact: true }), 'Bestiary').tap()
    const dialog = page.getByRole('dialog', { name: 'GM Bestiary' })
    const search = dialog.getByLabel('Search creatures')
    await search.fill('Goblin')
    await page.setViewportSize({ width: 390, height: 420 })
    await expect.poll(async () => Math.round((await dialog.boundingBox())!.height)).toBe(420)
    await expect(button(dialog, 'Close')).toBeInViewport({ ratio: 1 })
    await dialog.getByRole('button', { name: /^Goblin\s/ }).tap()
    await expect(search).toBeHidden()
    await expect(button(dialog, 'Add to encounter')).toBeInViewport({ ratio: 1 })
    await button(dialog, 'Back to search').tap()
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('Goblin')
  })

  test('apresenta o inspetor no enquadramento do mapa, com controles de PV tocáveis', async ({ page }) => {
    await page.goto('/#gm')
    await button(page, 'Participantes').tap()
    await addGoblin(page)
    await button(inspector(page), 'Colocar no mapa').tap()
    await button(page, 'Cancelar posicionamento').tap()
    await button(page, 'Inspetor').tap()
    const marker = await place(page, true)
    await marker.tap()
    await expect(inspector(page)).toBeInViewport()
    const map = page.locator('.gm-map-scroll')
    const mapBounds = (await map.boundingBox())!
    const compactInspector = (await inspector(page).boundingBox())!
    expect(compactInspector.y - mapBounds.y).toBeGreaterThan(mapBounds.height * .38)
    const reduce = button(inspector(page), 'Reduzir PV em 1')
    await expect(reduce).toBeInViewport()
    const bounds = (await reduce.boundingBox())!
    expect(bounds.width).toBeGreaterThanOrEqual(44)
    expect(bounds.height).toBeGreaterThanOrEqual(44)
    await reduce.tap()
    await expect(inspector(page).getByLabel('Pontos de vida')).toHaveText('3/4')
    await button(inspector(page), 'Fechar inspetor').tap()
    const zoom = button(page, 'Aumentar zoom')
    for (let step = 0; step < 4; step++) await zoom.tap()
    const camera = () => map.evaluate((element) => [element.scrollLeft, element.scrollTop, element.clientWidth, element.clientHeight,
      element.querySelector('.gm-grid')!.getBoundingClientRect().width])
    await map.evaluate((element) => element.scrollTo(32, 24))
    const before = await camera()
    expect(before[0]).toBeGreaterThan(0)
    await button(page, 'Inspetor').tap()
    await button(inspector(page), 'Ampliar inspetor').tap()
    expect((await inspector(page).boundingBox())!.height).toBeGreaterThan(compactInspector.height)
    await button(inspector(page), 'Recolher inspetor').tap()
    await button(inspector(page), 'Fechar inspetor').tap()
    expect(await camera()).toEqual(before)
    await expect(marker).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Inspetor').tap()
    await button(page, 'Participantes').tap()
    await creature(page, 'Goblin 2').locator('.gm-enemy-title').tap()
    await expect(button(page, 'Participantes')).toHaveAttribute('aria-expanded', 'false')
    await expect(inspector(page).getByRole('heading', { name: 'Goblin 2', exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})
