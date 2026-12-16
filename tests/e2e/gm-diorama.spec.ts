import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { randomAppearance } from '../../packages/domain/src/appearance'
import { gmRepresentativeHeroes } from '../../packages/domain/src/gm-generation-party'
import { gmBackup, gmStorageKey, initialGmTable } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { expectChoice, selectChoice } from './selection'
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
  // Reopen an existing 14 x 11 save for the fixed-coordinate camera and gesture tests.
  const session=table.sessions[0]
  session.activeEncounter=session.nextEncounterId++
  session.encounters.push(tavernEncounter(session.activeEncounter,table.heroes,false))
  await page.addInitScript(({key, value}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value)
  }, {key:gmStorageKey, value:gmBackup(table)})
  await page.setViewportSize({width:1440, height:1080})
  await page.goto('/#gm')
  await page.locator('.gm-workspace').waitFor()
  const tools = page.getByRole('button', { name: 'Ferramentas da mesa', exact: true })
  if (await tools.isVisible()) await tools.click()
  await page.getByLabel('Encontros', { exact: true }).click()
  await expect(page.getByRole('button',{name:/Criar taverna/})).toHaveCount(0)
  await expect(button(page,'Gerar encontro tático')).toBeVisible()
  await page.getByLabel('Encontros', { exact: true }).click()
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
  expect(tilted.height / flat.height).toBeCloseTo(.58, 2)
  const standees = await art()
  for (const [i, [pixels, width, height]] of standees.entries()) {
    expect(pixels).toBe(actors[i][0])
    expect(Number(width) / Number(height)).toBeCloseTo(Number(actors[i][1]) / Number(actors[i][2]),2)
    expect(Number(width) / Number(actors[i][1])).toBeCloseTo(1.1,1)
  }
  await button(page,'Tática').click()
  await expect(grid).not.toHaveAttribute('data-diorama','true')
  expect(await savedGmTable(page)).toEqual(before)
  expect(await art()).toEqual(actors)
})


// Compare cameras at the same cell width in the live desk. Rotate in the
// horizontal plane before tilting, undo the basis change about the foot of
// each upright sprite. The production view exposes only the chosen camera.
test('orthographic camera study', async ({page},info) => {
  const grid = await openTavern(page)
  await button(page,'Diorama').click()
  await button(page,'Ajustar e centralizar mapa').click()
  await button(page,'Diminuir zoom').click()
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  for (const [pitch,yaw] of [[.70,0],[.58,0],[.58,7]]) {
    await grid.evaluate((board,[pitch,yaw]) => {
      const current = Number(getComputedStyle(board).getPropertyValue('--gm-pitch'))
      const matrix = new DOMMatrix().scale(1,pitch).rotate(yaw).scale(1,1/current)
      board.style.transform = matrix.toString()
      for (const item of board.querySelectorAll<HTMLElement>(
        'canvas,.gm-marker-caption,.gm-prop-art,.gm-bar-detail,.gm-timber:not([data-section=side]) img,.gm-doorway img')) {
        item.dataset.initial ??= item.style.transform
        item.style.transform = item.dataset.initial
        const shift = new DOMMatrix(getComputedStyle(item).transform === 'none' ? undefined : getComputedStyle(item).transform)
        const anchor = item.matches('canvas,.gm-prop-art') ? '50% 95%' : '50% 100%'
        const upright = item.closest('.gm-timber') && !item.matches('.gm-end-post,.gm-ale-sign,.gm-sconce')
        const face = upright ? new DOMMatrix([matrix.a,matrix.b,0,1,0,0]) : new DOMMatrix()
        item.style.transformOrigin = anchor
        item.style.transform = new DOMMatrix().translate(shift.e,shift.f).multiply(matrix.inverse()).multiply(face)
          .scale(shift.a,shift.d).toString()
      }
    },[pitch,yaw])
    await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('camera-'+Math.round(100*pitch)+'-'+yaw+'.png')})
  }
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
  expect(projected.height / flat.height).toBeCloseTo(.58,2)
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


test('connected walls fade over a selected hero and guide contrast follows the tool', async ({page},info) => {
  const grid = await openTavern(page)
  await button(page,'Diorama').click()
  const guide = () => grid.evaluate(el=>Number(getComputedStyle(el,'::before').opacity))
  const quiet = await guide()
  expect(quiet).toBeLessThan(.35)
  await expect(grid.locator('[data-section=rear] [src$="oak-window.png"]').first()).toBeVisible()
  await expect(grid.locator('.gm-doorway[data-open] .gm-jamb')).toHaveCount(2)
  await expect(grid.locator('.gm-timber[data-corner] .gm-end-post')).toHaveCount(5)
  const hero = grid.locator('[data-kind=hero]').first()
  await hero.click()
  for (let i=0; i<3; i++) await hero.press('ArrowLeft')
  await expect(hero).toHaveAttribute('data-x','2')
  await expect(hero).toHaveAttribute('data-y','6')
  await expect.poll(guide).toBeGreaterThan(quiet)
  const faded = grid.locator('.gm-timber [data-obscures]')
  await expect(faded).toHaveCSS('opacity','0.42')
  await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('screen.png')})
  await hero.press('ArrowRight')
  await expect(faded).toHaveCount(0)
  await page.getByRole('group',{name:'Ferramentas do mapa'}).getByRole('button',{name:'Esfera',exact:true}).click()
  expect(await guide()).toBeGreaterThan(quiet)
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
    await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
    for (const section of ['rear','side','low'])
      await expect(grid.locator(`[data-section=${section}] img`).first()).toBeVisible()
    await expect(grid.locator('.gm-doorway')).toBeVisible()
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

test('an empty desk generates a tavern without adding heroes or replacing the previous encounter', async ({page},info) => {
  await page.addInitScript(() => localStorage.setItem('vagabond-color-mode','dark'))
  await page.setViewportSize({width:1440,height:1040})
  await page.goto('/#gm')
  await page.getByLabel('Encontros',{exact:true}).click()
  await expect(page.getByRole('button',{name:/Criar taverna/})).toHaveCount(0)
  await button(page,'Gerar encontro tático').click()
  const dialog=page.getByRole('dialog')
  await dialog.getByText('Só mapa',{exact:true}).click()
  await selectChoice(dialog.getByLabel('Ambiente',{exact:true}),'tavern')
  await dialog.getByText('Semente e reprodução',{exact:true}).click()
  await dialog.getByLabel('Semente',{exact:true}).fill('32')
  await dialog.getByRole('button',{name:'Gerar prévia'}).click()
  await expect(dialog.locator('[data-prop=fireplace]')).toBeVisible({timeout:15000})
  await dialog.getByRole('button',{name:'Criar novo encontro'}).click()
  await expect(dialog).toBeHidden()
  const grid = page.locator('.gm-grid')
  await expect(button(page,'Tática')).toHaveAttribute('aria-pressed','true')
  await expect.poll(async () => (await savedGmTable(page))?.sessions[0].encounters.length).toBe(2)
  const table = await savedGmTable(page)
  expect(table!.heroes).toEqual([])
  expect(table!.sessions[0].encounters[0].tokens).toEqual([])
  expect(table!.sessions[0].encounters[1].surface).toBe('wood')
  await button(page,'Diorama').click()
  await grid.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map(image => image.decode())))
  await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('sample.png')})
  await button(page,'Aumentar zoom').click()
  await button(page,'Aumentar zoom').click()
  const zoom = await page.getByLabel('Zoom',{exact:true}).textContent()
  const cellWidth = (await grid.boundingBox())!.width / table!.sessions[0].encounters[1].columns
  const chair = grid.locator('[data-prop=chair]').first()
  const measured = await chair.boundingBox()
  expect(measured!.height / cellWidth).toBeCloseTo(.58,2)
  await button(page,'Tática').click()
  expect(await page.getByLabel('Zoom',{exact:true}).textContent()).toBe(zoom)
  expect(await savedGmTable(page)).toEqual(table)
})
