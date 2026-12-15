import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { randomAppearance } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'
import { expectChoice } from './selection'
import { openCompactMapTools, savedGmTable } from './gm-workspace-navigation'

async function openTavern(page: Page) {
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  table.heroes.forEach((hero,i) => {
    hero.name = ['Bran','Fia','Nim'][i]
    const sprite = hero.combat!.sprite!
    if (i === 1) sprite.gender = 'feminine'
    sprite.appearance = randomAppearance(sprite, 84+i)
  })
  await page.addInitScript(({key, value}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1080})
  await page.goto('/#gm')
  await page.locator('.gm-workspace').waitFor()
  const tools = page.getByRole('button', { name: 'Ferramentas da mesa', exact: true })
  if (await tools.isVisible()) await tools.click()
  await page.getByLabel('Encontros', { exact: true }).click()
  await page.getByRole('button', { name:'Criar taverna', exact:true }).click()
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6, {timeout: 20000})
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters.length).toBe(2)
  return grid
}
const button = (page: Page, name: string) => page.getByRole('button', {name, exact:true})
test.beforeEach(({context}) => enableGmAccount(context))

test('Tactical and Diorama share customized canvases, board and camera', async ({page},info) => {
  const grid = await openTavern(page)
  const before = await savedGmTable(page)
  const art = () => grid.locator('canvas.pixel-sprite').evaluateAll((actors: HTMLCanvasElement[]) =>
    actors.map(canvas => [canvas.toDataURL(),canvas.getBoundingClientRect().width,canvas.getBoundingClientRect().height]))
  const actors = await art()
  const flat = (await grid.boundingBox())!
  await grid.screenshot({path:info.outputPath('flat.png')})
  await button(page,'Diorama').click()
  await expect(grid).toHaveAttribute('data-diorama','true')
  await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('angled.png')})
  await page.screenshot({path:info.outputPath('desk.png')})
  const tilted = (await grid.boundingBox())!
  expect(tilted.height / flat.height).toBeCloseTo(.70, 2)
  expect(await art()).toEqual(actors)
  await button(page,'Tática').click()
  await expect(grid).not.toHaveAttribute('data-diorama','true')
  expect(await savedGmTable(page)).toEqual(before)
  expect(await art()).toEqual(actors)
})

async function cell(page: Page, x: number, y: number) {
  const box = (await page.locator('.gm-grid').boundingBox())!
  return {x: box.x + (x + .5) * box.width / 14, y: box.y + (y + .5) * box.height / 11}
}

test('projected movement, occlusion, spell and ruler use the same squares', async ({page},info) => {
  const grid = await openTavern(page)
  const viewport = page.locator('.gm-map-scroll')
  const tool = (name: string) => page.getByRole('group', {name:'Ferramentas do mapa'}).getByRole('button',{name,exact:true})
  const click = async (x: number,y: number) => {
    const p = await cell(page,x,y)
    await page.mouse.click(p.x,p.y)
  }
  await button(page,'Diorama').click()
  const archer = grid.locator('[data-kind=enemy][data-y="2"]')
  await archer.click()
  await expect(grid.locator('[data-prop=counter] img').first()).toHaveCSS('opacity','0.3')
  await expect(grid.locator('[data-tactical=movement]').first()).toBeVisible()
  await viewport.screenshot({path:info.outputPath('bar.png')})
  const hero = grid.locator('[data-kind=hero]').first()
  await hero.click()
  const cells = () => grid.locator('[data-tactical=movement]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-x'),n.getAttribute('data-y')]))
  const reach = await cells()
  await button(page,'Tática').click()
  expect(await cells()).toEqual(reach)
  await button(page,'Diorama').click()
  const from = await cell(page,5,6), to = await cell(page,4,2)
  await page.mouse.move(from.x,from.y)
  await page.mouse.down()
  await page.mouse.move(to.x,to.y,{steps:10})
  await page.mouse.up()
  await expect(hero).toHaveAttribute('data-x','4')
  await expect(hero).toHaveAttribute('data-y','2')
  await expect(hero).toHaveAttribute('aria-pressed','true')
  await expect(grid.locator('[data-prop=table] img').first()).toHaveCSS('opacity','0.3')
  await viewport.screenshot({path:info.outputPath('table.png')})
  await hero.press('ArrowRight')
  const bandit = grid.locator('[data-kind=enemy]').first()
  await bandit.click()
  for (const key of ['ArrowLeft','ArrowLeft','ArrowLeft','ArrowUp','ArrowUp']) await bandit.press(key)
  await expect(bandit).toHaveAttribute('data-x','6')
  await expect(bandit).toHaveAttribute('data-y','3')
  await viewport.screenshot({path:info.outputPath('adjacent.png')})
  const inspector = page.getByRole('region', {name:'Participante selecionado'})
  await inspector.getByRole('button',{name:'Arma',exact:true}).click()
  await button(page,'Visar no mapa').click()
  await click(5,2)
  await expectChoice(inspector.getByLabel('Alvo escolhido pelo mestre'), 'hero-1')
  await tool('Régua').click()
  await click(4,4)
  await click(7,8)
  const measured = page.getByLabel('Distância medida')
  await expect(measured).toHaveText('8 m · 4 quadrados')
  await expect(page.getByLabel('Distância de deslocamento', {exact:true})).toContainText('10 m · 5 quadrados')
  await button(page,'Tática').click()
  await expect(measured).toHaveText('8 m · 4 quadrados')
  await expect(page.getByLabel('Distância de deslocamento', {exact:true})).toContainText('10 m · 5 quadrados')
  await tool('Esfera').click()
  await click(7,5)
  const sphere = grid.locator('.gm-shape-sphere')
  const flat = (await sphere.boundingBox())!
  await button(page,'Diorama').click()
  const projected = (await sphere.boundingBox())!
  expect(projected.height / flat.height).toBeCloseTo(.70,2)
  const p = await cell(page,7,5)
  expect(projected.x + projected.width / 2).toBeCloseTo(p.x,0)
  expect(projected.y + projected.height / 2).toBeCloseTo(p.y,0)
  await viewport.screenshot({path:info.outputPath('spell.png')})
  await button(page,'Manter no mapa').click()
  await button(page,'Salvar sobreposição').click()
  await page.reload()
  await expect(grid.locator('.gm-saved-shape .gm-shape-sphere, .gm-saved-shape.gm-shape-sphere')).toBeVisible()
  await expect(button(page,'Tática')).toHaveAttribute('aria-pressed','true')
})

test.describe('touch projection', () => {
  test.use({ hasTouch: true, isMobile: true })
  async function phone(page: Page) {
    const grid = await openTavern(page)
    await page.setViewportSize({width:390,height:844})
    await button(page,'Diorama').tap()
    await button(page,'Ajustar e centralizar mapa').tap()
    const touch = await page.context().newCDPSession(page)
    const send = (type:'touchStart'|'touchMove'|'touchEnd', touchPoints: {x:number;y:number;id:number}[]) =>
      touch.send('Input.dispatchTouchEvent',{type,touchPoints})
    return {grid, send}
  }
  test('phone drag lands on the projected square', async ({page}) => {
    const { grid, send } = await phone(page)
    const hero = grid.locator('[data-kind=hero]').first()
    await send('touchStart',[{...await cell(page,5,6),id:1}])
    await send('touchMove',[{...await cell(page,6,5),id:1}])
    await send('touchEnd',[])
    await expect(hero).toHaveAttribute('data-x','6')
    await expect(hero).toHaveAttribute('data-y','5')
    await expect(button(page,'Fechar inspetor')).toBeInViewport()
  })
  test('phone pinch, pan and fit keep the tavern aligned', async ({page},info) => {
    const { grid, send } = await phone(page)
    await page.screenshot({path:info.outputPath('mobile.png')})
    await openCompactMapTools(page)
    await button(page,'Deslocar vista').tap()
    await expect(page.locator('.gm-map-scroll')).toHaveAttribute('data-pan','true')
    const p = await cell(page,6,5)
    const pair = (d: number) => [{x:p.x-d,y:p.y,id:1},{x:p.x+d,y:p.y,id:2}]
    const width = (await grid.boundingBox())!.width
    await send('touchStart',pair(32))
    await send('touchMove',pair(64))
    await send('touchEnd',[])
    await expect.poll(async () => (await grid.boundingBox())!.width).toBeGreaterThan(width*1.9)
    const viewport = page.locator('.gm-map-scroll')
    const offset = await viewport.evaluate(el=>el.scrollLeft)
    await send('touchStart',[{...p,id:1}])
    await send('touchMove',[{x:p.x-74,y:p.y,id:1}])
    await send('touchEnd',[])
    await expect.poll(() => viewport.evaluate(el=>el.scrollLeft)).toBeGreaterThan(offset+60)
    await page.screenshot({path:info.outputPath('pinch.png')})
    await button(page,'Ajustar e centralizar mapa').click()
    await expect.poll(async () => (await grid.boundingBox())!.width).toBeCloseTo(width,0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})

test('an empty desk offers the sample party and preserves the previous encounter', async ({page},info) => {
  await page.addInitScript(() => localStorage.setItem('vagabond-color-mode','dark'))
  await page.setViewportSize({width:1440,height:1040})
  await page.goto('/#gm')
  await page.getByLabel('Encontros',{exact:true}).click()
  await button(page,'Criar taverna e 3 protagonistas de exemplo').click()
  const grid = page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
  await expect(button(page,'Tática')).toHaveAttribute('aria-pressed','true')
  await expect.poll(async () => (await savedGmTable(page))?.heroes.length).toBe(3)
  const table = await savedGmTable(page)
  expect(table!.sessions[0].encounters[0].tokens).toEqual([])
  expect(table!.sessions[0].encounters[1].heroIds).toEqual(table!.heroes.map(hero => hero.id))
  await button(page,'Diorama').click()
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('sample.png')})
  await button(page,'Aumentar zoom').click()
  await button(page,'Aumentar zoom').click()
  const zoom = await page.getByLabel('Zoom',{exact:true}).textContent()
  const cellWidth = (await grid.boundingBox())!.width / 14
  const chair = grid.locator('[data-prop=chair]').first()
  const measured = await chair.boundingBox()
  expect(measured!.height / cellWidth).toBeCloseTo(.70,2)
  await button(page,'Tática').click()
  expect(await page.getByLabel('Zoom',{exact:true}).textContent()).toBe(zoom)
  expect(await savedGmTable(page)).toEqual(table)
})
