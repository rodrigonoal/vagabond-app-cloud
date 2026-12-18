import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { bullyTable } from '../fixtures/gm-bully'
import { selectChoice } from './selection'
import { presentationFixture } from '../fixtures/gm-presentation'

test.use({ viewport: { width: 1490, height: 1090 } })
test('Pixi uses published health and facing through recovery and Desk camera changes', async ({
  page,
  context,
}, info) => {
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  table.sessions[0].encounters[0] = board
  const rider = board.tokens.find((t) => t.heroId === 3)!
  rider.facing = 'north'
  const [enemy, secret] = board.tokens.filter((t) => t.kind === 'enemy')
  secret.publication = { visible: false }
  board.enemies.find((e) => e.id === secret.enemyId)!.name = 'GM_SECRET'
  Object.assign(board.enemies.find((e) => e.id === enemy.enemyId)!, {
    hp: 7,
    maxHp: 12,
    name: 'Esqueleto 1',
    profileId: 'skeleton',
  })
  board.tokens.find((t) => t.scenery === 'cabinet')!.publication = { visible: false }
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  const tactical = page.locator('canvas[data-battlefield=ready][data-board=flat]')
  await expect(tactical).toBeVisible()
  const flatActor = page.locator('.gm-grid [data-world-actor]').first()
  await expect(flatActor).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.locator('.gm-grid').screenshot({ path: info.outputPath('tactical.png') })
  await button('Diorama').click()
  const stage = 'canvas[data-battlefield=ready]'
  await page.locator(stage).waitFor()
  await expect(page.locator('.gm-grid [data-world-actor]')).toHaveCount(board.tokens.filter(token => token.kind !== 'object').length)
  await expect(page.locator('.gm-grid canvas.pixel-sprite, .gm-grid .gm-prop-art')).toHaveCount(0)
  const [viewer] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  const canvas = viewer.locator(stage)
  await canvas.waitFor()
  const target = (id: number) => '.gm-grid [data-token="' + id + '"]'
  const rival = viewer.locator(target(enemy.id))
  const bar = rival.locator('.gm-public-health > span')
  const fraction = () =>
    bar.evaluate((b) => b.getBoundingClientRect().width / b.parentElement!.getBoundingClientRect().width)
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await expect(viewer.locator('.gm-grid')).not.toContainText('GM_SECRET')
  await expect(viewer.locator('.gm-grid [data-prop=cabinet], .gm-grid canvas.pixel-sprite')).toHaveCount(0)
  expect((await canvas.getAttribute('data-actor-ids'))?.split(',').map(Number)).not.toContain(secret.id)
  await page.locator(target(enemy.id)).press('Enter')
  await button('Reduzir PV em 1').click()
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  await button('Aumentar PV em 1').click()
  await expect(canvas).toHaveAttribute('data-effects', 'true')
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await viewer.screenshot({ path: info.outputPath('healing.png') })
  const gm = page.locator(target(rider.id)),
    display = viewer.locator(target(rider.id))
  await gm.press('Enter')
  for (const direction of ['east', 'south', 'west', 'north']) {
    await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
    await expect(display).toHaveAttribute('data-facing', direction)
  }
  await button('Tática').click()
  await expect(tactical).toBeVisible()
  await expect(page.locator('[data-battlefield]')).toHaveCount(1)
  await gm.press('ArrowDown')
  await expect(display).toHaveAttribute('data-y', String(rider.y + 1))
  await expect(canvas).toBeVisible()
  await button('Diorama').click()
  await expect(page.locator(stage)).toHaveCount(1)
})

test('native flank and measurement previews leave the saved marker in place until confirmation', async ({
  page,
}, info) => {
  const table = initialGmTable()
  table.heroes = party().slice(0, 1)
  const hero = table.heroes[0]
  const board = table.sessions[0].encounters[0]
  board.heroIds = [hero.id]
  board.enemies = [1, 2].map((id) => ({
    id,
    name: 'Morcego gigante ' + id,
    profileId: 'bat-giant',
    hp: 4,
    maxHp: 4,
    armor: 0,
    morale: 8,
    attacks: '',
    conditions: [],
  }))
  board.tokens = board.enemies.map(({ id }) => ({
    kind: 'enemy',
    symbol: 'skull',
    color: 'red',
    id,
    name: '',
    enemyId: id,
    x: id,
    y: 1,
  }))
  board.tokens.push({
    id: 10,
    name: '',
    heroId: hero.id,
    x: 1,
    y: 2,
    kind: 'hero',
    color: hero.color,
    symbol: hero.symbol,
  })
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=pixi')
  await page.getByRole('button', { name: 'Diorama', exact: true }).click()
  const grid = page.locator('.gm-grid')
  const marker = grid.locator('[data-token="10"]')
  await grid.locator('canvas[data-battlefield=ready]').waitFor()
  await marker.press('Enter')
  await expect(grid.locator('[data-threatening]')).toHaveCount(2)
  await expect(grid.locator('.gm-flanks svg')).toHaveCount(0)
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const movement = inspector.locator('.gm-movement-panel')
  if ((await movement.getAttribute('open')) === null) await movement.locator(':scope > summary').click()
  const measure = inspector.getByRole('button', { name: 'Medir destino' })
  await measure.click()
  const box = (await grid.boundingBox())!
  const position = { x: (box.width * 3.5) / board.columns, y: (box.height * 4.5) / board.rows }
  await grid.click({ position })
  await expect(marker).toHaveAttribute('data-x', '1')
  const saved = readGmBackup((await page.evaluate((k) => localStorage.getItem(k), gmStorageKey))!)!
  expect(saved.sessions[0].encounters[0].tokens.find((t) => t.id === 10)?.x).toBe(1)
  await page.screenshot({ path: info.outputPath('flank.png') })
  await measure.click()
  await grid.click({ position })
  await expect(marker).toHaveAttribute('data-x', '3')
  await expect(grid.locator('[data-threatening]')).toHaveCount(0)
})

test('Pixi swaps druid forms in both windows and restores the original portrait', async ({ page }) => {
  const { table, hero, encounter } = presentationFixture()
  Object.assign(hero, { name: 'Lua', heroClass: 'Druida', level: 10 })
  Object.assign(encounter.tokens[0], { x: 4, y: 4 })
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=pixi')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [viewer] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const views = [page, viewer]
  for (const view of views) await view.locator('canvas[data-battlefield=ready]').waitFor()
  await page.locator('.gm-grid [data-token="1"]').click()
  for (const form of ['badger', 'dog', 'original']) {
    await page.getByRole('button', { name: 'Mudar de forma', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Mudar de forma' })
    await selectChoice(dialog.getByLabel('Forma da fera'), form)
    await Promise.all([
      ...views.map(view => view.locator('canvas[data-battlefield=ready][data-effects]').waitFor({ timeout: 6000 })),
      dialog.getByRole('button', { name: form === 'original' ? 'Voltar à forma original' : 'Assumir forma' }).click(),
    ])
    for (const view of views) {
      await expect(view.locator('canvas[data-battlefield=ready]')).not.toHaveAttribute('data-effects')
      await expect(view.locator('.gm-grid .form-smoke, .gm-grid canvas.pixel-sprite')).toHaveCount(0)
    }
  }
})

test('Pixi carries, moves and swings a captive in both windows without replacing the stage', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, gmBackup(bullyTable())])
  await page.goto('/mesa-local/gm?battlefield=pixi')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [viewer] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const views = [page, viewer]
  const marker = (id: number, view = page) => view.locator(`.gm-grid .gm-marker[data-token="${id}"]`)
  const stages = await Promise.all(views.map(async view => {
    const stage = await view.locator('canvas[data-battlefield=ready]').elementHandle()
    await view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '6'))
    return stage
  }))
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Registrar agarrão' }).click()
  for (const view of views) {
    await expect(marker(2, view)).toHaveAttribute('data-grappled-by', '1')
    await expect(marker(2, view)).toHaveCSS('transform', /matrix/)
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', { name: 'Escapou' })).toBeVisible()
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Empunhar' }).click()
  for (const view of views) {
    await expect(marker(2, view)).toHaveAttribute('data-held-by', '1')
    await expect(marker(2, view)).toHaveAttribute('style', /--hold-left/)
    await expect(view.locator('.gm-grid canvas.pixel-sprite')).toHaveCount(0)
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', { name: 'Escapou' })).toBeVisible()
  await marker(1).click()
  await marker(1).press('ArrowDown')
  await Promise.all(views.map(async view => {
    await expect(marker(2, view)).toHaveAttribute('data-y', '4')
    await expect(marker(1, view)).toHaveAttribute('data-motion', 'Walk')
    await expect(marker(1, view)).not.toHaveAttribute('data-motion')
  }))
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'bully-2')
  const form = inspector.locator('.gm-strike')
  await form.getByRole('button', { name: 'No mapa' }).click()
  await marker(3).click()
  await form.getByRole('button', { name: 'Acertou', exact: true }).click()
  await form.getByLabel('Dano informado', { exact: true }).fill('4')
  const capture = async (index: number, state: string) => stages[index].screenshot({
    path: info.outputPath(`${index ? 'player' : 'gm'}-${state}.png`),
  })
  const before = await Promise.all(views.map((_, index) => capture(index, 'carry')))
  await form.getByRole('button', { name: /Confirmar ataque/ }).click()
  await Promise.all(views.map(async (view, index) => {
    await expect(marker(1, view)).toHaveAttribute('data-motion', 'Great axe')
    await view.waitForFunction(() => document.querySelector('.gm-grid [data-token="1"][data-phase="0.52"]') !== null,
      undefined, { polling: 'raf', timeout: 4000 })
    expect((await capture(index, 'swing')).equals(before[index])).toBe(false)
    await expect(marker(1, view)).not.toHaveAttribute('data-motion')
    expect(await stages[index].evaluate(stage => stage.isConnected && stage.dataset.battlefield === 'ready')).toBe(true)
  }))
})
