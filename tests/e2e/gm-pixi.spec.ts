import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'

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
  await page.goto('/mesa-local/gm?battlefield=pixi')
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  await button('Diorama').click()
  const stage = 'canvas[data-battlefield=ready]'
  await page.locator(stage).waitFor()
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
  await expect(page.locator('[data-battlefield]')).toHaveCount(0)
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
