import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { bullyTable } from '../fixtures/gm-bully'
import { selectChoice } from './selection'
import { presentationFixture } from '../fixtures/gm-presentation'
import { fixture, locationFixture } from '../../scripts/battlefield/fixture'
import { livingFixture } from '../fixtures/gm-living'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'

test.use({ viewport: { width: 1490, height: 1090 } })
test('Pixi flat multi-cell footprints leave the artwork visible and steady', async ({page}, info) => {
  await page.setViewportSize({width:1440,height:960})
  await page.addInitScript(([key, stored]) => localStorage.setItem(key, stored), [gmStorageKey, fixture(32).stored])
  await page.goto('/mesa-local/gm')
  const stage = page.locator('canvas[data-battlefield=ready][data-board=flat]')
  await stage.screenshot({path:info.outputPath('wide-actors.png')})
  const cells = page.locator('[data-world-actor] .gm-footprint-cell')
  await expect(cells).toHaveCount(8)
  expect(await cells.evaluateAll(elements => elements.every(element =>
    getComputedStyle(element, '::before').backgroundColor === 'rgba(0, 0, 0, 0)'))).toBe(true)
  expect(await stage.evaluate(async canvas => {
    const sizes = new Set<string>()
    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame)
      const {x, y, width, height} = canvas.getBoundingClientRect()
      sizes.add([x, y, width, height].join(','))
    }
    return sizes.size
  })).toBe(1)
})

test('Pixi snowy cart keeps the moving torch bearer selectable on the first click', async ({page,context},info)=>{
  const table=readGmBackup(locationFixture('snowyLight').stored)!
  const board=table.sessions[0].encounters[0]
  const bearer=board.tokens.find(token=>token.kind==='hero' && !token.height)!
  const hero=table.heroes.find(entry=>entry.id===bearer.heroId)!
  hero.combat={...hero.combat!,...livingFixture('torch').hero.combat!}
  Object.assign(bearer,{x:9,y:8,facing:'east',lights:[{id:'torch-basic',on:true,slot:'left'}]})
  const cart=board.tokens.find(token=>token.scenery==='bench')!
  Object.assign(board.tokens.find(token=>token.kind==='enemy')!,{x:13,y:7})
  Object.assign(cart,{scenery:'cart',x:10,y:9,width:2,height:1})
  const slush=board.tokens.find(token=>token.scenery==='slush')!
  Object.assign(slush,{x:9,y:9,width:1,height:1})
  board.atmosphere={...clearAtmosphere,climate:'sugarfall',wind:52,intensity:80}
  const saved=gmBackup(table)
  expect(readGmBackup(saved)).toBeTruthy()
  await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[gmStorageKey,saved])
  await page.goto('/mesa-local/gm')
  const diorama=page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed')!=='true') await diorama.click()
  const [viewer]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const stage='canvas[data-battlefield=ready][data-board=diorama]'
  const token=`.gm-grid [data-token="${bearer.id}"]`
  for (const view of [page,viewer]) {
    await expect(view.locator(stage)).toBeVisible()
    const sea = view.locator('.gm-grid > [data-paving="sea"]')
    await expect(sea.first()).toBeAttached()
    if (view === page) await expect(sea.first()).toHaveAttribute('data-semantic','water')
    expect(await sea.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).backgroundImage === 'none'))).toBe(true)
    await view.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','5'))
  }
  await viewer.screenshot({path:info.outputPath('cart-before.png')})
  const routes = await Promise.all([page,viewer].map(view => view.locator('.gm-grid').evaluateHandle((grid, id) => {
    const clocks: Animation[] = []
    grid.addEventListener('battlefield-travel', event => {
      const trip = (event as CustomEvent).detail
      if (trip.id !== id) return
      trip.animation.pause()
      trip.animation.currentTime = 0
      clocks.push(trip.animation)
    }, { once: true })
    return clocks
  }, bearer.id)))
  const weight = (view: typeof page) => view.locator(stage).evaluate((canvas, id) => Reflect.get(canvas, 'battlefieldReceivers')?.get(id), cart.id)
  await page.locator(token).press('ArrowRight')
  await expect(viewer.locator(token)).toHaveAttribute('data-x','10')
  await expect(viewer.locator(stage)).toHaveAttribute('data-moving',String(bearer.id))
  for (const phase of [.25, .75]) {
    await Promise.all(routes.map(route => route.evaluate(([clock], fraction) => { clock.currentTime = fraction * Number(clock.effect!.getComputedTiming().duration) }, phase)))
    for (const view of [page,viewer]) await expect.poll(()=>weight(view)).toBeCloseTo(phase, 2)
    await viewer.screenshot({path:info.outputPath(phase === .25 ? 'cart-approach.png' : 'cart-step.png')})
  }
  await diorama.focus()
  await expect(page.locator(token)).not.toBeFocused()
  await expect(page.locator(stage)).toHaveAttribute('data-moving',String(bearer.id))
  const bounds=(await page.locator(token).boundingBox())!
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height*.56)
  await expect(page.locator(token)).toBeFocused()
  await expect(page.locator(`.gm-grid [data-token="${cart.id}"]`)).toHaveAttribute('data-x','10')
  await Promise.all(routes.map(route => route.evaluate(([clock]) => clock.play())))
  for (const view of [page,viewer]) {
    await expect(view.locator(stage)).not.toHaveAttribute('data-moving',String(bearer.id))
    expect(await weight(view)).toBeUndefined()
  }
  await viewer.screenshot({path:info.outputPath('cart-after.png')})
})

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
  const historyFrames = await Promise.all([page,viewer].map(view=>view.locator(stage).evaluateHandle(node=>{
    let played=false
    const observer=new MutationObserver(records=>{
      if (node.hasAttribute('data-effects') || records.some(record=>record.oldValue==='true')) played=true
    })
    observer.observe(node,{attributes:true,attributeFilter:['data-effects'],attributeOldValue:true})
    return () => { observer.disconnect(); return played }
  })))
  await page.getByRole('button', { name: /^Desfazer/ }).first().click()
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await page.getByRole('button', { name: /^Refazer/ }).first().click()
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  for (const view of [page,viewer]) await expect(view.locator(stage)).not.toHaveAttribute('data-effects','true')
  for (const frames of historyFrames) expect(await frames.evaluate(stop=>stop())).toBe(false)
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
