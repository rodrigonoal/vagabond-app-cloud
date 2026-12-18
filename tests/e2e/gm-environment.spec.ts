import { expect, test } from '@playwright/test'
import { sceneryDraft } from '../../packages/domain/src/gm-scenery'
import type { GmSceneryId } from '../../packages/domain/src/gm-scenery'
import { gmBackup, gmStorageKey, gmSurfaces } from '../../packages/domain/src/gm-table'
import { presentationFixture } from '../fixtures/gm-presentation'
import { selectChoice } from './selection'
import { enableGmAccount } from './account-navigation'

test('woodland skirmish', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'grass'
  encounter.columns = 12
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'wolf'
  encounter.enemies[1].profileId = 'dragon-young'
  const props: [GmSceneryId, number, number][] = [
    ['oak', 4, 4], ['pine', 1, 2], ['pine', 2, 3], ['bush', 1, 3], ['boulder', 2, 6],
    ['log', 7, 6], ['stump', 10, 5], ['bush', 9, 6], ['oak', 10, 2], ['bush', 6, 2],
    ['pine', 1, 7], ['pine', 10, 7], ['boulder', 7, 1],
  ]
  encounter.enemies[0].name = 'Lobo'
  encounter.enemies[1].name = 'Draco'
  encounter.tokens = [
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], name: 'Lobo', x: 6, y: 4, facing: 'west' },
    { ...encounter.tokens[2], name: 'Draco', x: 8, y: 2, width: 2, height: 2 },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 4+i, x, y, mirrored: i % 2 === 1})),
    ...[5, 5, 4, 4, 3, 3, 4, 4].map((x, y) => ({
      id: 30+y, name: '', kind: 'object' as const, color: 'ink' as const, symbol: 'box' as const,
      surface: 'dirt' as const, x, y, width: 2,
    })),
  ]
  await page.addInitScript(({key, value}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:940})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(3, {timeout: 15000})
  await expect(grid).toHaveAttribute('data-surface', 'grass')
  await expect(grid).toHaveCSS('background-image', /grass.png/)
  const trees = grid.locator('.gm-prop-art')
  await expect(trees).toHaveCount(props.length)
  await trees.evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  const oak = grid.locator('[data-token="4"] img')
  const depth = (selector: string) => grid.locator(selector).evaluate(el => Number(getComputedStyle(el).zIndex))
  expect(await depth('[data-token="1"] canvas')).toBeLessThan(await depth('[data-token="4"] img'))
  await grid.screenshot({path:info.outputPath('woodland.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.click()
  await expect(oak).toHaveCSS('opacity', '0.35')
  await page.setViewportSize({width:1440, height:1200})
  await grid.screenshot({path:info.outputPath('selected.png')})
  await hero.press('ArrowLeft')
  await expect(hero).toHaveAttribute('data-x', '3')
  await hero.press('ArrowDown')
  await hero.press('ArrowDown')
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-y', '5')
  expect(await depth('[data-token="1"] canvas')).toBeGreaterThan(await depth('[data-token="4"] img'))
  await expect(oak).toHaveCSS('opacity', '1')
  await grid.screenshot({path:info.outputPath('front.png')})
  await hero.press('ArrowLeft')
  await page.reload()
  await expect(hero).toHaveAttribute('data-x', '3')
  await expect(grid).toHaveAttribute('data-surface', 'grass')
})

test('dungeon walls meet across separate markers and leave the passage open', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'stone'
  encounter.columns = 12
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'skeleton'
  encounter.enemies[0].name = 'Ossos'
  encounter.enemies[1].profileId = 'dragon-young'
  encounter.enemies[1].name = 'Draco'
  const walls = [[0,0,12,1], [0,7,12,1], [0,1,1,6], [11,1,1,6],
    [5,1,1,2], [5,4,1,3], [6,4,2,1], [9,4,2,1]]
  const props: [GmSceneryId, number, number][] = [
    ['pillar', 2, 2], ['pillar', 2, 5], ['chest', 9, 6], ['barrel', 1, 6],
    ['crate', 10, 5], ['barrel', 10, 6], ['pillar', 6, 2], ['broken', 6, 6],
  ]
  encounter.tokens = [
    ...walls.map(([x, y, width, height], i) => ({
      id: 20+i, x, y, width, height, name: '', kind: 'object' as const, color: 'steel' as const,
      symbol: 'wall' as const, terrain: 'wall' as const,
    })),
    { id: 4, name: '', x: 5, y: 3, kind: 'object', symbol: 'door', color: 'ink', door: 'open', mapRole: 'opening' },
    { id: 5, name: '', x: 8, y: 4, kind: 'object', symbol: 'door', color: 'ink', door: 'closed', terrain: 'wall' },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 6+i, x, y,
      terrain: id === 'pillar' || id === 'broken' ? 'wall' as const : undefined})),
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], x: 3, y: 5, facing: 'west' },
    { ...encounter.tokens[2], x: 8, y: 1, width: 2, height: 2 },
  ]
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1200})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(3, {timeout: 15000})
  await expect(grid.locator('[data-piece=arch]')).toHaveCount(1)
  await expect(grid.locator('[data-piece=door]')).toHaveCount(1)
  await expect(grid.locator('[data-joins="west east south"]')).toHaveCount(1)
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await grid.screenshot({path:info.outputPath('vault.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.click()
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-x', '5')
  await grid.screenshot({path:info.outputPath('passage.png')})
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-x', '6')
})

test('place, configure, mirror, duplicate, move and delete scenery', async ({ context, page }, info) => {
  await enableGmAccount(context)
  await page.setViewportSize({width:1440, height:1080})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Objetos do mapa' }).click()
  await selectChoice(dialog.getByRole('combobox', { name: /Categoria/ }), 'wilderness')
  await dialog.screenshot({path: info.outputPath('catalog.png')})
  await dialog.getByRole('searchbox').fill('oak')
  await expect(dialog.locator('.gm-scenery-catalog button')).toHaveCount(1)
  await dialog.getByRole('button', { name: /Carvalho/ }).click()
  await expect(grid.locator('.gm-placement-art')).toBeAttached()
  await grid.click({position: { x: 150, y: 170 }})
  const oak = grid.locator('[data-prop=oak]')
  await expect(oak).toHaveCount(1)
  await expect(oak).not.toHaveAttribute('data-terrain')
  await page.getByRole('button', { name: 'Editar elemento' }).click()
  await dialog.getByRole('checkbox', { name: 'Espelhar' }).check()
  await selectChoice(dialog.getByRole('combobox', {name: /Terreno tático/}), 'wall')
  await dialog.getByRole('button', {name: 'Salvar', exact: true}).click()
  await expect(oak).toHaveAttribute('data-terrain', 'wall')
  await page.reload()
  await expect(oak).toHaveAttribute('data-terrain', 'wall')
  await expect(oak.locator('img')).toHaveCSS('transform', /matrix\(-1,/)
  await page.getByRole('button', {name:'Cenário bloqueado'}).click()
  await oak.click({button:'right'})
  await page.getByRole('menuitem', {name:'Duplicar marcador'}).click()
  await expect(oak).toHaveCount(2)
  const copy = oak.last()
  const x = Number(await copy.getAttribute('data-x'))
  await copy.press('ArrowRight')
  await expect(copy).toHaveAttribute('data-x', String(x + 1))
  await copy.click({button:'right'})
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('menuitem', {name:'Retirar marcador'}).click()
  await expect(oak).toHaveCount(1)
})

test('published scenery follows the GM in a second window and survives encounter duplication', async ({ context, page }) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  encounter.surface = 'grass'
  encounter.tokens.push(
    { ...sceneryDraft('pine'), id: 8, x: 7, y: 4, publication: { visible: true } },
    // Unlabelled backdrop scenery is public by default. Check both explicit
    // privacy switches and make sure a hidden source cannot reveal its location.
    { ...sceneryDraft('oak'), id: 9, x: 6, y: 4, publication: { visible: false }, lights: [{id:'torch-basic',on:true}] },
    { ...sceneryDraft('barrel'), id: 10, x: 8, y: 2, terrain: 'wall', publication: { visible: true, showTerrain: false } },
    { ...sceneryDraft('bush'), id: 11, x: 9, y: 3 },
  )
  await page.addInitScript(({key, value}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1080})
  await page.goto('/#gm')
  const opening = context.waitForEvent('page')
  await page.getByRole('button', {name:'Exibir aos jogadores',exact:true}).click()
  const display = await opening
  const pine = display.locator('.gm-public-marker[data-prop=pine]')
  await expect(display.locator('.gm-public-map')).toHaveCSS('background-image', /grass.png/)
  await expect(pine.locator('img')).toBeVisible()
  await expect(display.locator('[data-prop=bush]')).toHaveCount(1)
  await expect(display.locator('[data-prop=oak], [data-prop=barrel], [data-emitter="9"], [data-carrier="9"]')).toHaveCount(0)
  const before = await pine.evaluate(el => el.getBoundingClientRect().x)
  await page.getByRole('button', {name:'Cenário bloqueado'}).click()
  await page.locator('.gm-grid [data-prop=pine]').press('ArrowRight')
  await expect.poll(() => pine.evaluate(el => el.getBoundingClientRect().x)).toBeGreaterThan(before)
  await display.reload()
  await expect(pine.locator('img')).toBeVisible()
  await page.locator('summary[aria-label="Encontros"]').click()
  await page.getByRole('button', { name: 'Duplicar estado atual' }).click()
  await expect(page.getByRole('combobox', { name: 'Encontro', exact: true })).toContainText('Cópia')
  await page.reload()
  await expect(page.locator('.gm-grid [data-prop=pine]')).toHaveAttribute('data-x', '8')
  await expect(page.locator('.gm-grid [data-prop=oak]')).toHaveCount(1)
})

test('uploaded map stays uncovered with ground and painted terrain saved', async ({ context, page }) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  encounter.surface = 'stone'
  encounter.tokens.push({ id: 8, name: '', kind: 'object', color: 'ink', symbol: 'box', x: 7, y: 1, surface: 'dirt' })
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), {key:gmStorageKey, value:gmBackup(table)})
  await page.goto('/#gm')
  await expect(page.locator('.gm-grid .gm-map-underlay')).toBeVisible({timeout:20000})
  await expect(page.locator('.gm-grid')).toHaveCSS('background-image', 'none')
  await expect(page.locator('.gm-grid [data-paving]')).toHaveCount(0)
})

test('dark mobile catalog, placement and zoom', async ({ context, page }, info) => {
  await enableGmAccount(context)
  await page.setViewportSize({width:390, height:844})
  await page.addInitScript(() => localStorage.setItem('vagabond-color-mode', 'dark'))
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await page.getByRole('button', { name:'Ferramentas do mapa', exact:true }).click()
  await page.getByRole('button', { name:'Objetos do mapa' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('searchbox').fill('tronco')
  await dialog.locator('.gm-scenery-catalog img').evaluate((image: HTMLImageElement) => image.decode())
  await dialog.screenshot({path: info.outputPath('mobile-catalog.png'), animations:'disabled'})
  await dialog.getByRole('button', {name:/Tronco caído/}).click()
  await grid.click({position:{x:120, y:120}})
  const log = grid.locator('[data-prop=log]')
  await expect(log).toBeVisible()
  const width = (await log.boundingBox())!.width
  await page.getByRole('button', { name:'Aumentar zoom', exact:true }).click()
  await expect.poll(async () => (await log.boundingBox())!.width).toBeGreaterThan(width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('furnished guildhall and crypt at tabletop scale', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'wood'
  encounter.columns = 12
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'skeleton'
  encounter.enemies[0].name = 'Ossos'
  const props: [GmSceneryId, number, number][] = [
    ['bookshelf', 0, 1], ['cabinet', 2, 1], ['fireplace', 4, 1], ['bed', 0, 3],
    ['table', 3, 5], ['chair', 2, 5], ['chair', 5, 5], ['bench', 3, 6], ['counter', 0, 6],
    ['sarcophagus', 9, 3], ['statue', 8, 1], ['altar', 9, 1], ['statue', 11, 1], ['rubble', 11, 6],
  ]
  encounter.tokens = [
    { id: 33, name: '', kind: 'object', symbol: 'box', color: 'ink', surface: 'stone', x: 7, y: 0, width: 5, height: 8 },
    { id: 34, name: '', kind: 'object', symbol: 'wall', color: 'ink', x: 7, y: 0, height: 4 },
    { id: 35, name: '', kind: 'object', symbol: 'wall', color: 'ink', x: 7, y: 5, height: 3 },
    { id: 36, name: '', kind: 'object', symbol: 'door', color: 'ink', x: 7, y: 4 },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 6+i, x, y, mirrored: id === 'chair' && x === 5})),
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], x: 9, y: 5, facing: 'west' },
  ]
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1200})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(2, {timeout: 20000})
  await expect(grid.locator('.gm-prop-art')).toHaveCount(props.length)
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await grid.screenshot({path:info.outputPath('guildhall.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.press('ArrowDown')
  await expect(hero).toHaveAttribute('data-y','4')
  const tableProp = grid.locator('[data-prop=table]')
  await page.getByRole('button', {name:'Cenário bloqueado'}).click()
  await tableProp.press('ArrowLeft')
  await expect(tableProp).toHaveAttribute('data-x','2')
})

test('all registered ground materials as aligned rectangular patches', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.columns = 16
  encounter.rows = Math.ceil(gmSurfaces.length/4)*4
  encounter.overlays = []
  encounter.tokens = gmSurfaces.map((surface,i) => ({
    id: i+1, x: (i%4)*4, y: Math.floor(i/4)*4, width: 4, height: 4,
    kind: 'object', symbol: 'box', color: 'ink', name: '', surface,
  }))
  await page.addInitScript(({key, value}) => localStorage.setItem(key, value), {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1200})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('[data-paving]')).toHaveCount(gmSurfaces.length, {timeout: 20000})
  await grid.locator('[data-paving]').evaluateAll(markers => Promise.all(markers.map(marker => {
    const image = new Image()
    image.src = '/environment/' + marker.getAttribute('data-paving') + '.png'
    return image.decode()
  })))
  await grid.screenshot({path:info.outputPath('floors.png')})
})

test('camp and market at a river crossing in the dark theme', async ({ context, page }, info) => {
  await enableGmAccount(context)
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  delete encounter.gridStyle
  encounter.surface = 'grass'
  encounter.columns = 14
  encounter.rows = 8
  encounter.overlays = []
  encounter.enemies[0].profileId = 'wolf'
  encounter.enemies[0].name = 'Lobo'
  const props: [GmSceneryId, number, number][] = [
    ['tent', 1, 2], ['tent', 3, 6], ['fire', 3, 4], ['sacks', 1, 6], ['log', 3, 1],
    ['reeds', 5, 6], ['reeds', 8, 2], ['bridge', 6, 4], ['stall', 9, 2],
    ['well', 11, 6], ['cart', 9, 6], ['sacks', 11, 2], ['fence', 12, 2], ['fence', 13, 2],
  ]
  encounter.tokens = [
    ...[0,5].map((y,i) => ({ id: 31+i, name: '', kind: 'object' as const, symbol: 'waves' as const, color: 'blue' as const,
      surface: 'water' as const, terrain: 'water' as const, x: 6, y, width: 2, height: i ? 3 : 4 })),
    { id: 33, name: '', kind: 'object', symbol: 'box', color: 'ink', surface: 'cobblestone', x: 9, y: 0, width: 5, height: 8 },
    ...props.map(([id, x, y], i) => ({...sceneryDraft(id), id: 6+i, x, y, mirrored: i===1})),
    { ...encounter.tokens[0], x: 4, y: 3, facing: 'east' },
    { ...encounter.tokens[1], x: 8, y: 4, facing: 'west' },
  ]
  await page.addInitScript(({key, value}) => {
    localStorage.setItem(key, value)
    localStorage.setItem('vagabond-color-mode', 'dark')
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1200})
  await page.goto('/#gm')
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(2, {timeout: 20000})
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await grid.screenshot({path:info.outputPath('crossroads.png')})
  const hero = grid.locator('[data-token="1"]')
  await hero.press('ArrowDown')
  await hero.press('ArrowRight')
  await hero.press('ArrowRight')
  await expect(hero).toHaveAttribute('data-x','6')
  await expect(hero).toHaveAttribute('data-y','4')
  await page.setViewportSize({width:390, height:844})
  await page.getByRole('button', { name:'Fechar inspetor', exact:true }).click()
  await page.getByRole('button', { name:'Ajustar e centralizar mapa', exact:true }).click()
  await expect(hero.locator('.gm-stack')).toHaveCount(0)
  await grid.screenshot({path:info.outputPath('bridge-mobile.png')})
})
