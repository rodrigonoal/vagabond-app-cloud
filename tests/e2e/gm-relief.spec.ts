import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { advancedPlayClass } from '../fixtures/class-play'
import { enableGmAccount } from './account-navigation'
import { gmStorageKey, gmBackup, initialGmTable } from '@vagabond/domain/gm-table'
import { addProfileEnemies } from '@vagabond/domain/gm-enemy-factory'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { selectChoice } from './selection'
import { party } from '../fixtures/gm-expedition'
import { stage } from './gm-native'
import type { GmRelief } from '@vagabond/domain/gm-relief'

type Optics = {
  sources:{carrier:number;feet:number;cells:number[];point?:{x:number;y:number};color?:string}[]
  relief:GmRelief; conditions:string[]; smooth:boolean; emission:number[]; masks:{key:string;art:string}[]
  casts:Map<number,{from?:number;angle:number;length:number}>
  pass?:(x:number,y:number)=>number
}
async function optics(page:Page) {
  return stage(page).evaluate(canvas=>{
    const {casts,pass,...data}:Optics=Reflect.get(canvas,'battlefieldOptics')
    return {...data,casts:Object.fromEntries(casts??[]),hasPass:!!pass}
  })
}
async function lamp(page:Page,id?:number) {
  return (await optics(page)).sources.find(source=>id===undefined || source.carrier===id)
}
async function filmSamples(page:Page,points:number[][]) {
  return stage(page).evaluate((canvas,coords)=>{
    const data:Optics=Reflect.get(canvas,'battlefieldOptics')
    return coords.map(([x,y])=>data.pass!(x,y))
  },points)
}
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function openEnvironment(page: Page) {
  const toggle = page.locator('.gm-environment:not([open]) > summary')
  if (await toggle.isVisible()) await toggle.click()
}

test('player can equip and put away both kinds of lantern and a torch', async ({ page }) => {
  const wizard = advancedPlayClass('wizard', 5)
  const choices = {
    ...wizard,
    purchases: ['torch-basic', 'bullseye-lantern', 'hooded-lantern'].map((id) => ({ id, quantity: 1 })),
    weapons: [],
    stored: {},
  }
  await page.addInitScript((c) => {
    const key = 'vagabond-character-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 2, choices: c }))
  }, choices)
  await page.goto('/#ficha')
  const open = async () => {
    await button(page, 'Trocar equipamento em mãos').click()
  }
  await open()
  const hand = (name: RegExp) => page.getByRole('checkbox', { name }).filter({ visible: true }).last()
  const torch = hand(/Tocha básica.*Mão esquerda/i),
    beam = hand(/Lanterna de feixe.*Mão direita/i),
    hood = hand(/Lanterna com tampa.*Mão direita/i)
  await torch.check()
  await beam.check()
  await expect(torch).toBeChecked()
  await expect(beam).toBeChecked()
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Object.keys(JSON.parse(localStorage.getItem('vagabond-character-draft')!).choices.heldLights ?? {}).length,
      ),
    )
    .toBe(2)
  await page.reload()
  await open()
  await expect(torch).toBeChecked()
  await expect(beam).toBeChecked()
  await hood.check()
  await expect(beam).not.toBeChecked()
  await expect(hood).toBeChecked()
  await torch.uncheck()
  await expect(hood).toBeChecked()
})
test('native grass retains its tactical footprint without painting over the party', async ({page,context},info)=>{
  await enableGmAccount(context)
  const table=initialGmTable()
  table.heroes=party()
  const session=table.sessions[0]
  const board=session.encounters[0]
  board.surface='wood'
  board.heroIds=[1]
  session.encounters[0]=gmPlaceSizedParticipant(board,{type:'hero',id:1},{x:3,y:4})
  session.encounters[0].tokens.push({id:99,kind:'object',symbol:'box',name:'Grass',surface:'grass',terrain:'difficult',
    x:2,y:3,width:4,height:3,color:'blue',publication:{visible:true,showTerrain:true}})
  await page.addInitScript(([key,stored])=>localStorage.setItem(key,stored),[gmStorageKey,gmBackup(table)])
  await page.setViewportSize({width:1550,height:1030})
  await page.goto('/#gm')
  await button(page,'Diorama').click()
  const [player]=await Promise.all([context.waitForEvent('page'),button(page,'Exibir aos jogadores').click()])
  for (const view of [page,player]) {
    const stage=view.locator('.gm-grid canvas[data-battlefield=ready]')
    await expect(stage).toHaveAttribute('data-actor-ids','1')
    const grass=view.locator('.gm-grid [data-token="99"]')
    await expect(grass).toHaveAttribute('data-paving','grass')
    await expect(grass.locator('.gm-public-marker-icon')).toHaveCount(0)
    await expect(grass).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    await expect(grass).toHaveCSS('background-image','none')
    if (view===page) {
      await expect(grass).toHaveAttribute('data-terrain','difficult')
      await expect(grass).toHaveAttribute('data-protected','true')
      await button(page,'Cenário bloqueado').click()
      await expect(grass).not.toHaveAttribute('data-protected','true')
      await grass.focus()
      await grass.press('Enter')
      await expect(grass).toHaveAttribute('aria-pressed','true')
      await expect(grass).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    }
    await view.locator('.gm-grid').screenshot({path:info.outputPath(view===page?'grass-gm.png':'grass-player.png')})
  }
})

test('registered high ground and the equipped beam track the carrier in both windows', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  table.heroes[0].combat!.heldLights = [{ id: 'bullseye-lantern', slot: 'right' }]
  let board = table.sessions[0].encounters[0]
  Object.assign(board, {
    heroIds: [1],
    surface: 'stone',
    columns: 16,
    rows: 15,
    lighting: { profile: 'cavern', level: 'atmospheric', ambient: 'dark' },
    relief: Array.from({ length: 12 }, (_, i) => ({
      x: 6 + (i % 4),
      y: 6 + Math.floor(i / 4),
      walkable: true,
      material: 'stone',
      rim: 'climb',
      level: 1,
      edges: { south: 'stairs' },
    })),
  })
  board = gmPlaceSizedParticipant(board, { type: 'hero', id: 1 }, { x: 7, y: 7 })
  const actor = board.tokens[0]
  actor.facing = 'north'
  actor.lights = [{ id: 'bullseye-lantern', on: true, slot: 'right', beam: 'cone' }]
  board.tokens.push({
    id: 99,
    kind: 'object',
    symbol: 'box',
    name: '',
    x: 3,
    y: 9,
    scenery: 'crystal',
    color: 'ink',
    publication: { visible: true },
  })
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([k, v]) => {
      if (location.pathname === '/mesa-local/gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1550, height: 1030 })
  await page.goto('/mesa-local/gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  await button(page, 'Diorama').click()
  const grid = page.locator('.gm-grid')
  const token = grid.locator('[data-token="' + actor.id + '"]')
  const coverage = async (p: Page) => (await lamp(p))?.cells.join(',')
  const sync = async (x: number, y: number, dx: number, dy: number) => {
    await expect.poll(async ()=>(await lamp(page))?.cells).toContain((y + 5 * dy) * 16 + x + 5 * dx)
    const cells = (await coverage(page))!.split(',').map(Number)
    expect(cells).toContain((y + 5 * dy) * 16 + x + 5 * dx)
    expect(cells).not.toContain((y + 6 * dy) * 16 + x + 6 * dx)
    expect(cells).not.toContain((y + 7 * dy) * 16 + x + 7 * dx)
    expect(cells).not.toContain((y - dy) * 16 + x - dx)
    await expect.poll(() => coverage(pub)).toEqual(cells.join(','))
  }
  for (const p of [page, pub]) {
    await stage(p).waitFor()
    await expect.poll(async ()=>(await optics(p)).relief).toHaveLength(12)
    expect(await lamp(p,99)).toBeUndefined()
  }
  await sync(7, 7, 0, -1)
  await token.click()
  await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
  await sync(7, 7, 1, 0)
  await token.press('ArrowDown')
  await sync(7, 8, 1, 0)
  await openEnvironment(page)
  await button(page, 'Cobertura de luz').click()
  await expect(page.locator('.gm-light-overlay text')).toHaveCount(240)
  await expect(pub.locator('.gm-light-overlay')).toHaveCount(0)
  await page.getByLabel('Iluminação', { exact: true }).selectOption('off')
  await sync(7, 8, 1, 0)
  await expect.poll(async ()=>(await optics(pub)).smooth).toBe(false)
  await button(pub, 'Aumentar zoom').click()
  await sync(7, 8, 1, 0)
  await openEnvironment(page)
  await button(page, 'Cobertura de luz').click()
  await button(page, 'Inspecionar mapa').click()
  const box = (await grid.boundingBox())!
  await page.mouse.click(box.x + box.width * 7.5/16, box.y + box.height * (8.5-.4/.58)/15)
  await expect(page.locator('.gm-ground-inspector').first()).toContainText('Iluminado')
  await expect(page.locator('.gm-ground-inspector').last()).toContainText('+2 m · +1 quadrado')
  await page.locator('.gm-light-editor summary').click()
  await button(page, 'Apagar · Lanterna de feixe').click()
  await expect.poll(async ()=>(await optics(pub)).sources).toHaveLength(0)
  await button(page, 'Acender · Lanterna de feixe').click()
  await sync(7, 8, 1, 0)
  await openEnvironment(page)
  await page.getByLabel('Iluminação', { exact: true }).selectOption('soft')
  await pub.locator('.gm-grid').screenshot({ path: info.outputPath('beam.png') })
  const ambient = page.getByLabel('Luz de fundo', { exact: true })
  for (const state of ['dim', 'lit', 'dark']) {
    await ambient.selectOption(state)
    await expect(stage(pub)).toHaveAttribute('data-ambient', state)
    expect((await optics(pub)).hasPass).toBe(true)
    await sync(7, 8, 1, 0)
    await pub.locator('.gm-grid').screenshot({ path: info.outputPath(state + '.png') })
  }
  await button(page, 'Apagar · Lanterna de feixe').click()
  const inspector = page.locator('.gm-ground-inspector').last()
  const check = inspector.getByRole('group', { name: 'Teste por desnível' })
  await expect(check.getByRole('button', { name: 'Favor' })).toBeVisible()
  await expect(check.getByRole('button', { name: 'Impedimento' })).toBeVisible()
  await expect(pub.locator('.gm-ground-inspector')).toHaveCount(0)
  await expect(inspector.getByText('Editar relevo e ambiente', { exact: true })).toHaveCount(0)
  await button(page, 'Cenário bloqueado').click()
  await inspector.getByText('Editar relevo e ambiente', { exact: true }).click()
  await button(page, 'Marcar penumbra').click()
  await expect(page.locator('[data-light-condition]')).toHaveAttribute('data-light-condition', 'dim')
  await expect.poll(async ()=>(await optics(pub)).conditions[8*16+7]).toBe('dim')
  await inspector.getByRole('combobox', { name: 'Altura', exact: true }).selectOption('2')
  await button(page, 'Aplicar relevo').click()
  await expect.poll(async ()=>(await optics(pub)).relief.find(tile=>tile.x===7 && tile.y===8)?.level).toBe(2)
  await openEnvironment(page)
  await button(page, 'Elevação').click()
  await expect(page.locator('.gm-elevation-overlay')).toContainText('+4 m')
  await expect(page.locator('.gm-elevation-overlay span')).toHaveCount(2)
  await expect(pub.locator('.gm-elevation-overlay')).toHaveCount(0)
  await openEnvironment(page)
  await button(page, 'Elevação').click()
  await button(page, 'Acender · Lanterna de feixe').click()
  await expect(page.locator('[data-light-condition]')).toHaveAttribute('data-light-condition', 'lit')
  await button(page, 'Fechar inspetor').click()
  await openEnvironment(page)
  await button(page, 'Cobertura de luz').click()
  await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath('adjudication.png') })
})

test('map generator explains all three natural light levels and saves the GM selection', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1500, height: 1100 })
  await page.goto('/#gm')
  await button(page, 'Gerar encontro tático').click()
  const dialog = page.getByRole('dialog')
  await selectChoice(dialog.getByLabel('Ambiente', { exact: true }), 'tavern')
  const light = dialog.getByRole('radiogroup', { name: 'Luz natural' })
  await expect(light.locator('input:checked')).toHaveValue('dim')
  await light.getByText('Luz plena', { exact: true }).click()
  await expect(light.locator('input:checked')).toHaveValue('lit')
  await light.getByText('Escuridão total', { exact: true }).click()
  await expect(light.locator('input:checked')).toHaveValue('dark')
  await dialog.locator('.gm-natural-light').screenshot({ path: info.outputPath('settings.png') })
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await button(page, 'Gerar prévia').click()
  await expect(dialog.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-ambient', 'dark', { timeout: 15000 })
  await button(page, 'Criar novo encontro').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByLabel('Luz de fundo', { exact: true })).toHaveValue('dark')
  await button(page, 'Diorama').click()
  await expect(stage(page)).toHaveAttribute('data-ambient', 'dark')
})

test('a stationary lamp reaches a furnished corridor only when the door opens in both views', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  const board = table.sessions[0].encounters[0]
  Object.assign(board, {
    surface: 'wood',
    columns: 14,
    rows: 10,
    lighting: { profile: 'tavern', level: 'atmospheric', ambient: 'dark', dim: [{ x: 10, y: 2 }] },
  })
  const prop = {
    kind: 'object',
    name: '',
    color: 'ink',
    symbol: 'box',
    publication: { visible: true, showTerrain: true },
  } as const
  board.tokens.push(
    { ...prop, id: 1, x: 4, y: 4, scenery: 'fireplace', lights: [{ id: 'fixture', on: true, band: 'near' }] },
    { ...prop, id: 2, x: 6, y: 4, door: 'closed', terrain: 'wall', symbol: 'door', doorway: 'timber' },
    { ...prop, id: 3, x: 6, y: 0, symbol: 'wall', terrain: 'wall', height: 4 },
    { ...prop, id: 4, x: 6, y: 5, symbol: 'wall', terrain: 'wall', height: 5 },
    { ...prop, id: 5, x: 2, y: 6, scenery: 'table', width: 2 },
    { ...prop, id: 6, x: 10, y: 7, scenery: 'pierLamp', lights: [{ id: 'candle-basic', on: true }] },
    { ...prop, id: 7, x: 7, y: 3, scenery: 'barrel' },
  )
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1720, height: 1200 })
  await page.goto('/#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  await button(page, 'Diorama').click()
  const coverage = async (p: Page) => (await lamp(p,1))?.cells
  const inspect = async (on: boolean) => {
    for (const p of [page, pub]) {
      await expect.poll(async ()=>(await optics(p)).sources).toHaveLength(2)
      await expect.poll(async ()=>(await coverage(p))?.includes(14*4+9)).toBe(on)
    }
    await pub.locator('.gm-grid').screenshot({ path: info.outputPath(on ? 'open.png' : 'closed.png') })
  }
  await inspect(false)
  const cast = async (p:Page)=>(await optics(p)).casts[5]
  const before = await cast(page)
  expect(before.from).toBe(1)
  expect(await cast(pub)).toEqual(before)
  const strength = async (p:Page,x:number)=>(await filmSamples(p,[[x+.5,4.5]]))[0]
  expect(await strength(pub, 8)).toBeGreaterThan(145)
  const door = page.locator('.gm-grid [data-token="2"]')
  await door.click()
  await button(page,'Abrir porta').click()
  await inspect(true)
  expect(await strength(pub, 8)).toBeLessThan(120)
  await button(page,'Cenário bloqueado').click()
  const cells = await coverage(page)
  await openEnvironment(page)
  await page.getByLabel('Iluminação', { exact: true }).selectOption('off')
  await expect.poll(()=>cast(pub)).toBeUndefined()
  expect((await optics(pub)).hasPass).toBe(false)
  expect(await coverage(pub)).toEqual(cells)
  await openEnvironment(page)
  await page.getByLabel('Iluminação', { exact: true }).selectOption('atmospheric')
  await page.locator('.gm-grid [data-token="1"]').press('ArrowLeft')
  await expect.poll(async ()=>(await coverage(pub))?.includes(14*4+10)).toBe(false)
  await expect.poll(()=>cast(pub)).toBeDefined()
  expect(await cast(pub)).not.toEqual(before)
})

test('a moving lamp reverses both pillar and creature shadows in the two windows', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  const room = table.sessions[0].encounters[0]
  Object.assign(room, {
    heroIds: [1],
    surface: 'stone',
    columns: 13,
    rows: 10,
    lighting: { profile: 'temple', level: 'atmospheric', ambient: 'dark' },
  })
  const board = gmPlaceSizedParticipant(room, { type: 'hero', id: 1 }, { x: 6, y: 6 })
  const actor = board.tokens[0].id
  const prop = { kind: 'object', name: '', color: 'ink', symbol: 'box', publication: { visible: true } } as const
  board.tokens.push(
    { ...prop, id: 80, x: 6, y: 3, scenery: 'pillar' },
    { ...prop, id: 81, x: 3, y: 5, scenery: 'pierLamp', lights: [{ id: 'fixture', on: true, band: 'near' }] },
  )
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1720, height: 1200 })
  await page.goto('/#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  await button(page, 'Diorama').click()
  const check = async (direction: number) => {
    for (const p of [page, pub]) {
      for (const id of [actor, 80]) {
        await expect.poll(async ()=>{
          const shadow=(await optics(p)).casts[id]
          return shadow?.from===81 && shadow.length>0 ? Math.sign(Math.cos(shadow.angle)) : 0
        }).toBe(direction)
      }
    }
    await pub.locator('.gm-grid').screenshot({ path: info.outputPath(direction > 0 ? 'west.png' : 'east.png') })
  }
  await check(1)
  await button(page,'Cenário bloqueado').click()
  for (let i = 0; i < 6; i++) await page.locator('.gm-grid [data-token="81"]').press('ArrowRight')
  await check(-1)
  await openEnvironment(page)
  await page.getByLabel('Luz de fundo', { exact: true }).selectOption('lit')
  for (const p of [page,pub]) await expect.poll(async ()=>Object.values((await optics(p)).casts).filter(cast=>cast.from!==undefined)).toHaveLength(0)
})

test('a torch crosses the stair beside a large base at two zooms without exposing GM annotations', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  let board = table.sessions[0].encounters[0]
  Object.assign(board, {
    heroIds: [1],
    surface: 'stone',
    columns: 18,
    rows: 14,
    lighting: { profile: 'cavern', level: 'atmospheric', ambient: 'dark' },
    relief: [1, 2, 3].flatMap((level, j) =>
      Array.from({ length: 16 }, (_, i) => ({
        x: 2 + 5 * j + (i % 4),
        y: 4 + Math.floor(i / 4),
        level,
        material: j === 1 ? 'rock' : 'stone',
        walkable: true,
        rim: 'climb',
        ...(i === 13 && { edges: { south: ['stairs', 'ladder', 'ramp'][j] } }),
      })),
    ),
  })
  board = addProfileEnemies(board, 'dragon-elder', 'dragon-elder', 1)
  board = gmPlaceSizedParticipant(board, { type: 'creature', id: board.enemies[0].id }, { x: 9, y: 7 })
  const dragon = board.tokens.find((t) => t.enemyId)!
  expect(dragon.width).toBeGreaterThan(1)
  board = gmPlaceSizedParticipant(board, { type: 'hero', id: 1 }, { x: 3, y: 8 })
  const bearer = board.tokens.find((t) => t.heroId)!
  bearer.lights = [{ id: 'torch-basic', on: true }]
  board.tokens.push({
    id: 99,
    kind: 'object',
    name: '',
    color: 'ink',
    symbol: 'box',
    x: 4,
    y: 6,
    scenery: 'orrery',
    publication: { visible: true },
  })
  board.discoveries = [
    { id: 1, kind: 'trap', state: 'hidden', title: 'HIDDEN_EDGE', x: 3, y: 7, width: 1, height: 1, rule: 1 },
  ]
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([k, v]) => {
      if (location.pathname === '/mesa-local/gm') localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1550, height: 1030 })
  await page.goto('/mesa-local/gm')
  await button(page, 'Diorama').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  const marker = (p: Page, id: number) => p.locator('.gm-grid [data-token="' + id + '"]')
  const coverage = async (p: Page) => (await lamp(p))?.cells.join(',')
  const lift = (p: Page, id: number, y: number) =>
    marker(p, id).evaluate((m, center) => {
      const grid = m.closest('.gm-grid')!.getBoundingClientRect()
      const hit = m.getBoundingClientRect()
      return center - ((hit.top + hit.height/2 - grid.top) * 14) / grid.height
    }, y + (id===dragon.id ? dragon.height??1 : 1)/2)
  for (const p of [page, pub]) {
    await stage(p).waitFor()
    await expect(stage(p)).toBeVisible()
    const {relief}=await optics(p)
    expect(relief.some(cell=>cell.x===3 && cell.y===7 && cell.edges)).toBe(true)
    expect(relief.filter(cell=>cell.edges)).toHaveLength(3)
    expect(await lamp(p,99)).toBeUndefined()
    await expect.poll(() => lift(p, bearer.id, 8)).toBeCloseTo(0, 1)
    await expect.poll(() => lift(p, dragon.id, dragon.y)).toBeCloseTo(.8 / .58, 1)
  }
  await marker(page, dragon.id).click()
  await expect(marker(page, dragon.id)).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath('edge.png') })
  const before = await coverage(page)
  await marker(page, bearer.id).press('ArrowUp')
  await expect.poll(() => coverage(page)).not.toBe(before)
  await expect.poll(() => coverage(pub)).toBe(await coverage(page))
  for (const p of [page, pub]) {
    await expect.poll(() => lift(p, bearer.id, 7)).toBeCloseTo(.4 / .58, 1)
    await button(p, 'Aumentar zoom').click()
    await expect.poll(() => lift(p, bearer.id, 7)).toBeCloseTo(.4 / .58, 1)
    expect(await lift(p, dragon.id, dragon.y)).toBeCloseTo(.8 / .58, 1)
  }
  await openEnvironment(page)
  await button(page, 'Elevação').click()
  await expect(page.locator('.gm-elevation-overlay span')).toHaveCount(3)
  await expect(pub.locator('.gm-elevation-overlay,.gm-find-pin')).toHaveCount(0)
  expect(await pub.locator('.gm-grid').innerHTML()).not.toContain('HIDDEN_EDGE')
  await page.locator('.gm-map-scroll').screenshot({ path: info.outputPath('overlay.png') })
  await button(pub, 'Diminuir zoom').click()
  await pub.locator('.gm-grid').screenshot({ path: info.outputPath('ascent.png') })
})

test('architectural light tracks ambient in both views without becoming a source', async ({ page, context }, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  const board = table.sessions[0].encounters[0]
  Object.assign(board, {
    surface: 'stone',
    columns: 22,
    rows: 9,
    lighting: { profile: 'station', level: 'atmospheric', ambient: 'dim' },
  })
  const prop = {
    kind: 'object',
    name: '',
    color: 'ink',
    symbol: 'box',
    publication: { visible: true, showTerrain: true },
  } as const
  board.tokens.push(
    { ...prop, id: 1, x: 2, y: 0, width: 2, scenery: 'lancet', terrain: 'wall' },
    {
      ...prop,
      id: 2,
      x: 6,
      y: 0,
      width: 2,
      scenery: 'carWindow',
      terrain: 'wall',
      lights: [{ id: 'fixture', on: true, band: 'close' }],
    },
    { ...prop, id: 3, x: 0, y: 5, symbol: 'door', doorway: 'arch', door: 'open' },
    { ...prop, id: 4, x: 8, y: 5, scenery: 'lancet', terrain: 'wall', facing: 'west' },
    { ...prop, id: 5, x: 20, y: 3, scenery: 'fire' },
    { ...prop, id: 6, x: 20, y: 8, scenery: 'cookpot' },
    { ...prop, id: 7, x: 1, y: 8, scenery: 'fire', lights: [{ id: 'fixture', on: false }] },
    { ...prop, id: 8, x: 15, y: 1, width: 2, scenery: 'fireplace' },
  )
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1720, height: 1200 })
  await page.goto('/#gm')
  await button(page, 'Diorama').click()
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  const sample = (p:Page) => filmSamples(p,[[2.5,1.3],[1.3,5.5],[7.7,5.5],[4.5,7.5],[1.5,8.65]])
  let cells:number[]|undefined
  for (const ambient of ['dim', 'lit', 'dark']) {
    await openEnvironment(page)
    await page.getByLabel('Luz de fundo', { exact: true }).selectOption(ambient)
    for (const p of [page, pub]) {
      await expect(stage(p)).toHaveAttribute('data-ambient', ambient)
      await expect(p.locator('.gm-surroundings')).toHaveCount(0)
      const {sources,emission,masks}=await optics(p)
      expect(sources).toHaveLength(4)
      await expect(stage(p)).toHaveCSS('pointer-events','none')
      for (const id of [5, 6, 8]) {
        expect(sources.find(source=>source.carrier===id)?.feet).toBe(30)
        expect(emission).toContain(id)
        expect(masks.some(mask=>mask.key===`prop${id}-light` && mask.art.includes('warm'))).toBe(true)
      }
      expect(emission).not.toContain(7)
      expect(sources.some(source=>source.carrier===7)).toBe(false)
      const fixture=sources.find(source=>source.carrier===2)!
      cells ??= fixture.cells
      expect(fixture.cells).toEqual(cells)
    }
    const pixels = await sample(page)
    expect(await sample(pub)).toEqual(pixels)
    expect(pixels[4]).toBe(pixels[3])
    for (const alpha of pixels.slice(0, 3)) {
      if (ambient === 'dark') expect(alpha).toBe(pixels[3])
      else expect(alpha).toBeGreaterThan(pixels[3])
    }
    await pub.locator('.gm-grid').screenshot({ path: info.outputPath('windows-' + ambient + '.png') })
  }
  await button(page, 'Inspecionar mapa').click()
  const fire = page.locator('.gm-grid [data-token="5"]')
  const box = (await fire.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await page.locator('.gm-light-editor summary').click()
  await button(page, 'Apagar · Luz do cenário').click()
  for (const p of [page, pub]) {
    await expect.poll(()=>lamp(p,5)).toBeUndefined()
    expect((await optics(p)).emission).not.toContain(5)
  }
  await button(page, 'Acender · Luz do cenário').click()
  for (const p of [page, pub]) await expect.poll(()=>lamp(p,5)).toMatchObject({feet:30})
})

test('a GM light moves from a square to a carrier and can be recolored, extinguished and removed', async ({
  page,
  context,
}, info) => {
  await enableGmAccount(context)
  const table = initialGmTable()
  table.heroes = party()
  const room = table.sessions[0].encounters[0]
  Object.assign(room, {
    heroIds: [1],
    surface: 'stone',
    columns: 13,
    rows: 10,
    lighting: { profile: 'temple', level: 'atmospheric', ambient: 'dark' },
  })
  const board = gmPlaceSizedParticipant(room, { type: 'hero', id: 1 }, { x: 6, y: 6 })
  const actor = board.tokens[0].id
  board.relief = [{ x: 6, y: 7, material: 'stone', level: 1, rim: 'stairs', walkable: true }]
  board.tokens.push({
    kind: 'object',
    name: '',
    id: 80,
    x: 8,
    y: 4,
    scenery: 'statue',
    color: 'ink',
    symbol: 'box',
    publication: { visible: true },
  })
  table.sessions[0].encounters[0] = board
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1720, height: 1200 })
  await page.goto('/#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  await button(page, 'Diorama').click()
  const tool = page.locator('.gm-source-tool')
  const choose = async () => {
    await button(page, 'Fonte de luz').click()
    await tool.locator('select').first().selectOption({ index: 1 })
  }
  const save = () => button(page, 'Salvar luz').click()
  const source = (p: Page) => lamp(p)
  await button(page, 'Fonte de luz').click()
  await tool.getByLabel('Alcance').selectOption('custom')
  await tool.locator('input[type=number]').fill('2.5')
  await tool.locator('input[type=color]').fill('#ff5566')
  const at = await page.locator('.gm-grid').boundingBox()
  await page.mouse.click(at!.x + (at!.width * 3.5) / 13, at!.y + (at!.height * 3.5) / 10)
  await expect(button(page, 'Criar luz')).toBeEnabled()
  await page.screenshot({ path: info.outputPath('custom-light.png') })
  await button(page, 'Criar luz').click()
  for (const p of [page, pub]) {
    await expect.poll(()=>source(p)).toMatchObject({feet:12.5,carrier:-1})
    await expect(p.locator('[data-light-icon=orb]')).toHaveCSS('color', 'rgb(255, 85, 102)')
  }
  await choose()
  await tool.getByLabel('Vincular a').selectOption(String(actor))
  await tool.getByLabel('Representação').selectOption('flame')
  await save()
  const token = page.locator('[data-token="' + actor + '"]')
  const pos = () => pub.locator('[data-light-icon=flame]').evaluate((n) => n.getAttribute('style'))
  await expect.poll(()=>source(pub)).toMatchObject({carrier:actor})
  const before = await pos()
  const height = (p: Page) =>
    p
      .locator('[data-light-icon=flame]')
      .evaluate(
        (n) => (parseFloat(getComputedStyle(n).top) / n.closest('.gm-grid')!.getBoundingClientRect().height) * 10,
      )
  const baseline = await height(pub)
  await token.press('ArrowDown')
  await expect.poll(pos).not.toBe(before)
  // The carrier advances one row and rises one projected level.
  for (const p of [page, pub]) await expect.poll(async () => (await height(p)) - baseline).toBeCloseTo(1 - .4 / .58, 2)
  const after = await pos()
  await token.click()
  await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
  await expect.poll(pos).not.toBe(after)
  await choose()
  await page.locator('.gm-grid [data-token="80"]').click()
  await tool.getByLabel('Representação').selectOption('none')
  await tool.getByLabel('Alcance').selectOption('near')
  await save()
  for (const p of [page, pub]) {
    await expect.poll(()=>source(p)).toMatchObject({carrier:80,feet:30})
    await expect(p.locator('[data-light-icon]')).toHaveCount(0)
  }
  await choose()
  await tool.getByLabel('Fonte acesa').uncheck()
  await save()
  for (const p of [page, pub]) await expect.poll(()=>source(p)).toBeUndefined()
  await choose()
  await tool.getByLabel('Fonte acesa').check()
  await save()
  await expect.poll(async ()=>(await optics(pub)).sources).toHaveLength(1)
  await choose()
  await button(page, 'Remover luz').click()
  for (const p of [page, pub]) await expect.poll(()=>source(p)).toBeUndefined()
})

test('GM switches a stationary lighthouse and a moving guard independently of the windows', async ({
  page,
  context,
}, info) => {
  test.setTimeout(75_000)
  await enableGmAccount(context)
  const table = initialGmTable()
  let b = table.sessions[0].encounters[0]
  Object.assign(b, {
    surface: 'snow',
    columns: 16,
    rows: 13,
    lighting: { profile: 'snow', level: 'atmospheric', ambient: 'dark' },
  })
  b = addProfileEnemies(b, 'guard', 'Guard', 1)
  b = gmPlaceSizedParticipant(b, { type: 'creature', id: b.enemies[0].id }, { x: 8, y: 8 })
  const guard = b.tokens.find((t) => t.enemyId)!
  guard.publication = { visible: true, showName: true }
  guard.lights = [{ id: 'torch-basic', on: true }]
  const prop = { kind: 'object', name: '', color: 'ink', symbol: 'box', publication: { visible: true } } as const
  b.tokens.push(
    { ...prop, scenery: 'lighthouse', x: 3, y: 3, width: 4, height: 2, id: 21 },
    { ...prop, scenery: 'townhouse', windowLight: undefined, x: 11, y: 3, width: 4, height: 2, id: 22 },
  )
  table.sessions[0].encounters[0] = b
  await context.addInitScript(
    ([k, v]) => {
      if (location.hash === '#gm' && !localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)],
  )
  await page.setViewportSize({ width: 1720, height: 1200 })
  await page.goto('/#gm')
  const opened = context.waitForEvent('page')
  await button(page, 'Exibir aos jogadores').click()
  const pub = await opened
  await button(page, 'Diorama').click()
  const enemy = page.locator('.gm-grid [data-token="' + guard.id + '"]')
  const pane = async (p:Page,name:string) => (await optics(p)).masks.some(({art})=>art.startsWith('mask/'+name+'/') && !art.includes('/closed'))
  for (const state of ['off', 'on']) {
    await openEnvironment(page)
    await page.getByLabel('Luz das janelas').selectOption(state)
    for (const p of [page, pub]) {
      await expect.poll(()=>pane(p,'townhouse')).toBe(state==='on')
      expect((await optics(p)).sources).toHaveLength(1)
      await expect(p.locator('.gm-grid [data-light-icon=torch]')).toBeVisible()
    }
  }
  const pos = () => pub.locator('[data-light-icon=torch]').evaluate((el) => el.getAttribute('style'))
  const from = await pos()
  await enemy.press('ArrowDown')
  await expect.poll(pos).not.toBe(from)
  await button(page, 'Inspecionar mapa').click()
  await enemy.click()
  const editor = page.locator('.gm-light-editor')
  await editor.locator('summary').click()
  await editor
    .locator('button')
    .filter({ hasText: /Apagar/ })
    .first()
    .click()
  await expect.poll(()=>lamp(pub,guard.id)).toBeUndefined()
  await button(page, 'Remover luz').click()
  await editor.getByLabel('Fonte manual').selectOption('hooded-lantern')
  await button(page, 'Adicionar luz').click()
  await editor
    .locator('button')
    .filter({ hasText: /Acender/ })
    .first()
    .click()
  await expect(pub.locator('[data-light-icon=lantern]')).toBeVisible()
  await page.locator('.gm-grid [data-token="21"]').click()
  if (!(await editor.evaluate((el) => el.hasAttribute('open')))) await editor.locator('summary').click()
  await button(page, 'Configurar feixe fixo do farol').click()
  await editor.getByLabel('Alcance do mestre').selectOption('near')
  await editor.getByLabel('Direção').selectOption('south')
  await button(page, 'Acender · Luz do cenário').click()
  for (const p of [page, pub]) {
    await expect.poll(()=>lamp(p,21)).toMatchObject({feet:30})
    expect(await pane(p,'lighthouse')).toBe(true)
    await expect(p.locator('[data-light-icon=lantern]')).toBeVisible()
  }
  const beam = (await lamp(pub,21))!.cells
  expect(beam).toContain(7 * 16 + 4)
  await pub.locator('.gm-grid').screenshot({ path: info.outputPath('lighthouse.png') })
  await editor.getByLabel('Direção').selectOption('east')
  await expect.poll(async ()=>(await lamp(pub,21))?.cells).not.toEqual(beam)
  await button(page, 'Apagar · Luz do cenário').click()
  await expect.poll(()=>lamp(pub,21)).toBeUndefined()
  expect(await pane(pub,'lighthouse')).toBe(false)
  expect(await lamp(pub,guard.id)).toBeDefined()
})
