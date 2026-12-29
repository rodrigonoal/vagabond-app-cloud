import { selectChoice } from './selection'
import { test, expect, type Page } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { citizens, populate } from '@vagabond/domain/gm-population'
import { crowdFixture, scenes } from '../fixtures/gm-crowd'
import { savedGmTable } from './gm-workspace-navigation'

test.use({ viewport: { width: 1630, height: 990 }, channel: 'chromium' })
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const stage = (p: Page) => p.locator('.gm-grid canvas[data-battlefield=ready]')
const countActors = (p: Page) => stage(p).evaluate(canvas =>
  canvas.getAttribute('data-actor-ids')?.split(',').filter(Boolean).length)
const singleActor = (p: Page) => stage(p).evaluate(canvas => {
  const id = Number(canvas.getAttribute('data-actor-ids'))
  const sample = Reflect.get(canvas, 'battlefieldSample')(id)
  return sample.actor && sample.sprite?.portrait
})
const roster = (p: Page) => p.locator('.gm-grid [data-kind=npc]')
const read = async (p: Page) => (await savedGmTable(p))!.sessions[0].encounters[0]
async function open(page: Page, fixture = crowdFixture('tavern')) {
  const save = gmBackup(fixture.table)
  expect(readGmBackup(save)).toBeTruthy()
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
      const open = window.open
      window.open = (url, name) => open(url, name, 'popup,width=1160,height=800')
    },
    [gmStorageKey, save]
  )
  await page.goto('/mesa-local/gm')
  await button(page, 'Diorama').first().click()
  const [player] = await Promise.all([page.waitForEvent('popup'), button(page, 'Exibir aos jogadores').click()])
  await expect(player.locator('.gm-public-map')).toBeVisible()
  return player
}
test('ten tavern guests in a rectangle, undo once, then edit and reopen', async ({ page }, info) => {
  test.setTimeout(80000)
  const player = await open(page)
  const dialog = page.getByRole('dialog')
  const grid = page.locator('.gm-grid').first()
  const pick = async (x: number, y: number) => {
    const box = (await grid.boundingBox())!
    await page.mouse.click(box.x + ((x + 0.5) * box.width) / 20, box.y + ((y + 0.5) * box.height) / 15)
  }
  const start = Date.now()
  await button(page, '+ NPC').click()
  await dialog.getByRole('button', { name: '10', exact: true }).click()
  await button(page, 'Povoar área').click()
  await expect(dialog).toHaveCount(0)
  await pick(3, 3)
  const box = (await grid.boundingBox())!
  await page.mouse.move(box.x + 15.5 * box.width / 20, box.y + 10.5 * box.height / 15)
  await expect.poll(() => stage(page).evaluate(canvas => Reflect.get(canvas, 'battlefieldGuides')?.selection))
    .toMatchObject({ x:3, y:3, width:13, height:8 })
  await pick(15, 10)
  await expect(roster(page)).toHaveCount(10)
  console.log('tavern ms', Date.now() - start)
  await expect.poll(() => countActors(player)).toBe(10)
  await expect(roster(page).locator('.gm-marker-health')).toHaveCount(0)
  const board = await read(page)
  expect(board.tokens.filter((t) => t.enemyId).every((t) => t.x >= 3 && t.x <= 15 && t.y >= 3 && t.y <= 10)).toBe(true)
  expect(new Set(board.enemies.map((e) => e.name)).size).toBe(10)
  await page.screenshot({ path: info.outputPath('rect.png') })
  await page
    .getByRole('button', { name: /^Desfazer/ })
    .first()
    .click()
  await expect(roster(page)).toHaveCount(0)
  await button(page, '+ NPC').click()
  await expect(dialog).toHaveCSS('opacity', '1')
  await page.waitForTimeout(260)
  await dialog.screenshot({ path: info.outputPath('dialog.png') })
  const name = dialog.getByRole('textbox', { name: 'Nome', exact: true })
  const first = await name.inputValue()
  await button(page, 'Sortear só o nome').click()
  expect(await name.inputValue()).not.toBe(first)
  await name.fill('Marta Silva')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(roster(page)).toHaveCount(1)
  await expect(player.locator('body')).not.toContainText('Marta Silva')
  await page.getByLabel('Revelar nome').check()
  await expect(player.locator('body')).toContainText('Marta Silva')
  await page.getByLabel('Visível aos jogadores', { exact: true }).uncheck()
  await expect.poll(() => countActors(player)).toBe(0)
  await page.getByLabel('Nome do NPC').fill('Marta Sousa')
  await page.getByLabel('Nome do NPC').press('Enter')
  await page.getByRole('combobox', { name: 'Disposição', exact: true }).selectOption('party')
  await button(page, 'Editar aparência').click()
  await expect(dialog.locator('.look-editor')).toBeVisible()
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click()
  await button(page, 'Duplicar NPC').click()
  await expect(roster(page)).toHaveCount(2)
  await page.reload()
  await expect(roster(page)).toHaveCount(2)
  expect((await read(page)).enemies[0].name).toBe('Marta Sousa')
  await roster(page).first().press('Enter')
  await button(page, 'Retirar NPC').click()
  await expect(roster(page)).toHaveCount(1)
})

test('Ricardo changes appearance in both windows with no public hint before reveal', async ({ page }) => {
  const player = await open(page)
  await button(page, '+ NPC').click()
  await page.getByRole('combobox', { name: 'Predefinição', exact: true }).selectOption('captain')
  await page.getByRole('dialog').getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect.poll(() => singleActor(player)).toMatchObject({harbor:'captain'})
  await selectChoice(page.getByLabel('Adicionar estado'), 'paralyzed')
  await expect(roster(page)).toHaveAttribute('data-idle-stop', 'true')
  await expect(player.locator('.gm-public-marker[data-kind=marker]')).toHaveAttribute('data-idle-stop', 'true')
  const before = await read(page)
  expect(before.enemies[0].conditions).toContain('paralyzed')
  await button(page, 'Revelar forma de Ratazana').click()
  await expect.poll(() => singleActor(player)).toMatchObject({harbor:'whiskers'})
  const after = await read(page)
  expect(after.enemies[0]).toEqual({
    ...before.enemies[0],
    civilian: { ...before.enemies[0].civilian, revealed: true },
  })
  await button(page, 'Voltar ao disfarce humano').click()
  await expect.poll(() => singleActor(player)).toMatchObject({harbor:'captain'})
})
test('a child can be picked and moved with the mouse in both views', async ({ page }) => {
  const fixture = crowdFixture('tavern'),
    b = fixture.board
  Object.assign(
    b,
    populate(b, citizens(b, { job: 'child', seed: 25, count: 1 }), { start: { x: 8, y: 8 }, end: { x: 8, y: 8 } })
  )
  const player = await open(page, fixture)
  const marker = roster(page)
  await expect.poll(() => singleActor(page)).toMatchObject({child:true})
  await marker.click()
  await expect(page.getByLabel('Nome do NPC')).toHaveValue(b.enemies[0].name)
  const grid = (await page.locator('.gm-grid').first().boundingBox())!
  const start = (await marker.boundingBox())!
  const x = start.x + start.width / 2,
    y = start.y + start.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + (grid.width * 2) / b.columns, y, { steps: 10 })
  await page.mouse.up()
  await expect(marker).toHaveAttribute('data-x', '10')
  await expect(player.locator('.gm-public-marker[data-kind=marker]')).toHaveAttribute('data-x', '10')
})

for (const id of Object.keys(scenes) as (keyof typeof scenes)[])
  test('crowd ' + id, async ({ page }, info) => {
    const fixture = crowdFixture(id),
      b = fixture.board
    const preset = id === 'frozenDocks' || id === 'confrontation' ? 'fishers' : id === 'temple' ? 'faithful' : undefined
    const count = id === 'emberMarket' ? 60 : id === 'snowStreet' ? 30 : id === 'confrontation' ? 6 : 14
    const people = citizens(b, { seed: 324, count, job: 'local', preset })
    if (id === 'confrontation')
      for (const preset of ['host', 'captain'] as const) people.push(...citizens(b, { seed: 55, count: 1, preset }))
    if (id === 'temple') people.push(...citizens(b, { seed: 1, count: 1, preset: 'priest' }))
    if (id === 'confrontation') {
      const [host, captain] = people.splice(-2)
      Object.assign(b, populate(b, [host], { start: { x: 7, y: 8 }, end: { x: 7, y: 8 } }))
      Object.assign(b, populate(b, [captain], { start: { x: 11, y: 8 }, end: { x: 11, y: 8 } }))
      Object.assign(b, populate(b, people, { start: { x: 12, y: 6 }, end: { x: 15, y: 10 } }))
      const confrontation = b.tokens.filter((t) => t.enemyId)
      confrontation[0].facing = 'east'
      for (const t of confrontation.slice(1)) t.facing = 'west'
      people.unshift(host, captain)
    } else Object.assign(b, populate(b, people))
    const player = await open(page, fixture)
    await expect(roster(page)).toHaveCount(people.length)
    await expect.poll(() => countActors(player)).toBe(people.length)
    await page.waitForTimeout(600)
    await player.screenshot({ path: info.outputPath(id + '.png') })
    await page.screenshot({ path: info.outputPath(id + '-gm.png') })
    const selected = roster(page).nth(2)
    await selected.press('Enter')
    await expect(page.getByLabel('Nome do NPC')).toHaveValue(people[2].name)
  })
