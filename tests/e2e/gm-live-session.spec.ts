import { test, expect, type Page } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { selectChoice } from './selection'
import { pickMapArea, savedGmTable } from './gm-workspace-navigation'
import { liveFixture } from '../fixtures/gm-live'
import { enableGmAccount } from './account-navigation'

if (process.env.GM_RECORD) test.use({video:'on'})
test.use({ viewport:{width:1550,height:1010}, channel:'chromium' })
const button = (page:Page,name:string) => page.getByRole('button',{name,exact:true})
async function start(page:Page, legacy = false) {
  const context = page.context()
  await enableGmAccount(context)
  const {table} = liveFixture()
  const save = gmBackup(table)
  expect(readGmBackup(save)).toBeTruthy()
  await page.addInitScript(([key,value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key,value)
    const open = window.open
    window.open = (url,name) => open(url,name,'popup,width=1160,height=800')
  }, [gmStorageKey, save])
  await page.goto(legacy ? '/gm?battlefield=legacy' : '/gm')
  await button(page,'Diorama').first().click()
  const [player] = await Promise.all([context.waitForEvent('page'),button(page,'Exibir aos jogadores').click()])
  await expect(player.locator('.gm-public-marker[data-token="1"]')).toBeVisible()
  await expect(page.locator('.gm-link-status')).toHaveAttribute('data-state',legacy ? 'unknown' : 'connected')
  return player
}

test('presentation keeps a detached window current during a long session', async({page},info)=>{
  test.skip(!process.env.GM_SOAK)
  test.setTimeout(1020_000)
  const player = await start(page)
  const gm = await page.context().newCDPSession(page)
  const display = await page.context().newCDPSession(player)
  const {windowId} = await gm.send('Browser.getWindowForTarget')
  expect((await display.send('Browser.getWindowForTarget')).windowId).not.toBe(windowId)
  const marker = page.locator('.gm-marker[data-token="23"]')
  const mirror = player.locator('.gm-public-marker[data-token="23"]')
  const verify = async (x:number) => {
    await expect(marker).toHaveAttribute('data-x',String(x))
    await expect(mirror).toHaveAttribute('data-x',String(x))
    await expect(player.locator('.gm-public-marker[data-token="46"]')).toHaveCount(0)
    await expect(player.locator('body')).not.toContainText('Sentinela oculta')
  }
  await button(player,'Alternar tela cheia').click()
  await expect.poll(()=>player.evaluate(()=>!!document.fullscreenElement)).toBe(true)
  const startTime = Date.now()
  let moves=0
  do {
    if (moves%4===0) await player.bringToFront()
    if (moves%4===2) await page.bringToFront()
    if (moves===3) await gm.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'minimized'}})
    if (moves===5) await gm.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}})
    if (moves===7) await player.reload()
    if (moves===9) await page.reload()
    if (moves===11) {
      await page.evaluate(()=>{
        const send = BroadcastChannel.prototype.postMessage
        BroadcastChannel.prototype.postMessage = () => {}
        setTimeout(()=>{ BroadcastChannel.prototype.postMessage = send }, 15000)
      })
      await marker.press('ArrowLeft')
      await expect(page.locator('.gm-link-status')).toHaveAttribute('data-state','retry',{timeout:15000})
      await expect(page.locator('.gm-link-status')).toHaveAttribute('data-state','connected',{timeout:15000})
      await verify(1)
      await marker.press('ArrowRight')
    }
    await marker.press(moves%2 ? 'ArrowRight' : 'ArrowLeft')
    await verify(moves%2 ? 3 : 2)
    if (moves%12===0) {
      console.log(new Date().toISOString(),moves,'moves')
      await player.screenshot({path:info.outputPath('player-'+moves+'.png')})
    }
    moves++
    await page.waitForTimeout(5000)
  } while (Date.now()-startTime < 900000)
  await verify(moves%2 ? 2 : 3)
  console.log(new Date().toISOString(),moves,'moves', Date.now()-startTime,'ms')
})

// The fallback still draws individual DOM props. Also exercise the same encounter
// on the production WebGL board, where the canvas owns actors and overlays.
for (const legacy of [false,true]) for (const width of [1550,1024]) test('live encounter at '+width+(legacy?' · legacy':''),async ({page},info)=>{
  test.setTimeout(150000)
  const player = await start(page, legacy)
  const stage = (view: Page) => view.locator('canvas[data-engine=three3d][data-battlefield=ready]')
  if (!legacy) for (const view of [page, player]) await expect(stage(view)).toBeVisible()
  const marker = (id:number) => page.locator('.gm-grid button[data-token="'+id+'"]')
  const mirror = (id:number) => player.locator('.gm-public-marker[data-token="'+id+'"]')
  const inspector = page.getByRole('region',{name:'Participante selecionado'})
  const action = (id:string) => selectChoice(inspector.getByLabel('Ação para consultar'),id)
  const form = inspector.locator('.gm-strike')
  const grid = page.locator('.gm-grid').first()
  const point = async(x:number,y:number) => {
    const rect = (await grid.boundingBox())!
    return {x:rect.x+x*rect.width/18,y:rect.y+y*rect.height/13}
  }
  const move = async(x:number,y:number) => {
    const at = await point(x,y)
    await page.mouse.move(at.x,at.y,{steps:5})
  }
  const drag = async(id:number,dx:number,dy:number)=>{
    const start = (await marker(id).boundingBox())!
    const rect = (await grid.boundingBox())!
    const x = start.x+start.width/2, y=start.y+start.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+rect.width*dx/18,y+rect.height*dy/13,{steps:8})
    await page.mouse.up()
  }
  if(width===1024) {
    await page.setViewportSize({width,height:640})
    await button(page,'Diminuir zoom').first().click()
  }
  await page.screenshot({path:info.outputPath('start.png')})
  await expect(button(page,'Cenário bloqueado')).toBeVisible()
  const tree = marker(50).locator('.gm-prop-art')
  if (legacy) {
    await expect(tree).toHaveCSS('opacity','0.52')
    await marker(7).locator('canvas.pixel-sprite').click()
  } else {
    await expect(marker(50)).toHaveAttribute('data-prop','oak')
    await expect(stage(page)).toHaveAttribute('data-actor-ids',/(^|,)7(,|$)/)
    await marker(7).click()
  }
  await expect(marker(7)).toHaveAttribute('data-primary','true')
  if (legacy) await expect(tree).toHaveCSS('opacity','0.35')
  else await expect(stage(page)).toHaveAttribute('data-targets',/^[1-9]/)
  await page.screenshot({path:info.outputPath('tree.png')})
  await drag(7,2,0)
  await expect(mirror(7)).toHaveAttribute('data-x','3')
  if (legacy) await expect(tree).toHaveCSS('opacity','1')
  else await expect(marker(7)).toHaveAttribute('data-x','3')
  await drag(7,-2,0)
  await expect(mirror(7)).toHaveAttribute('data-x','1')
  await expect(marker(50)).toHaveAttribute('data-x','1')
  await drag(23,3,-2)
  await expect(mirror(23)).toHaveAttribute('data-y','8')
  await marker(2).click()
  await expect(marker(2)).toHaveAttribute('data-primary','true')
  await pickMapArea(page,'Cone')
  await move(3.5,3.5)
  await page.mouse.down()
  await page.mouse.up()
  await move(6.2,4.2)
  const shape=grid.locator('.gm-shape-cone').first()
  const aim = () => stage(page).evaluate(el => Reflect.get(el,'battlefieldAim')?.area)
  if (legacy) await expect(shape).toBeVisible()
  else await expect.poll(aim).toMatchObject({tool: 'cone'})
  const direction = async () => legacy ? shape.evaluate(e => getComputedStyle(e).transform)
    : JSON.stringify((await aim())?.end)
  const angle=await direction()
  await move(6.2,4.7)
  await expect.poll(direction).not.toBe(angle)
  await page.screenshot({path:info.outputPath('cone.png')})
  await page.mouse.down({button:'right'})
  await page.mouse.up({button:'right'})
  if (legacy) await expect(shape).toHaveCount(0)
  else await expect.poll(aim).toBeUndefined()
  await marker(1).click()
  for (const occupied of [true,false]) {
    await action('spell-gas')
    await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
    await selectChoice(inspector.getByLabel('Método de entrega'),'sphere')
    await form.getByRole('button',{name:/Posicionar nuvem/}).click()
    await move(occupied?4.5:6.5,3.5)
    if (legacy) await expect(grid.locator('.gm-shape-sphere').first()).toBeVisible()
    else await expect.poll(aim).toMatchObject({tool:'sphere'})
    await page.mouse.down()
    await page.mouse.up()
    await form.getByRole('button',{name:/Confirmar magia/}).click()
    await expect(player.locator('[data-zone=gas] i').first()).toBeVisible()
    await page.getByRole('button',{name:/Dispersar gás/}).click()
    await expect(player.locator('[data-zone=gas]')).toHaveCount(0)
  }
  for(const [id,damage] of [[4,4],[1,18]]) {
    await action('weapon-0')
    if (id===4) await inspector.getByRole('button',{name:'Exceção de alcance ou alvo'}).click()
    await form.getByLabel('Adicionar alvo').selectOption('creature-'+id)
    await form.getByRole('button',{name:'Acertou',exact:true}).click()
    await form.getByLabel('Dano informado',{exact:true}).fill(String(damage))
    if (id===4) await expect(form).toContainText('Continuar mesmo assim')
    await form.getByRole('button',{name:/Confirmar ataque/}).click()
  }
  if (legacy) await expect(mirror(2).locator('[data-remains]')).toBeVisible()
  else await expect(mirror(2)).toHaveAttribute('data-fallen', /.+/)
  await action('spell-raise')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  const pickBody = form.getByRole('button', { name: 'No mapa', exact: true })
  if (await pickBody.isVisible()) await pickBody.click()
  await expect(form.getByRole('button', { name: 'Parar', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await marker(2).click()
  await expect(form.locator('.gm-strike-row')).toContainText('Goblin')
  await expect(form.getByLabel(/Dano informado|Tipo de dano|Valor individual/i)).toHaveCount(0)
  await expect(form.locator('.gm-strike-row')).not.toContainText('Sem dano confirmado')
  await expect(form.getByRole('button',{name:/Confirmar magia/})).toBeInViewport()
  await page.screenshot({path:info.outputPath('raise.png')})
  await form.getByRole('button',{name:/Confirmar magia/}).click()
  if (legacy) await expect(mirror(2).locator('canvas[data-profile=goblin]')).toBeVisible()
  else {
    await expect(mirror(2)).not.toHaveAttribute('data-fallen', /.+/)
    await expect(mirror(2)).toHaveAccessibleName(/Goblin/)
    await expect(stage(player)).toHaveAttribute('data-actor-ids',/(^|,)2(,|$)/)
  }
  await expect.poll(async()=> (await savedGmTable(page))?.sessions[0].encounters[0].enemies[0].raisedBy).toBe(1)
  await button(page,'Desfazer').click()
  if (legacy) await expect(mirror(2).locator('[data-remains]')).toBeVisible()
  else await expect(mirror(2)).toHaveAttribute('data-fallen', /.+/)
  await marker(5).click()
  await selectChoice(inspector.getByLabel('Adicionar estado'),'burning')
  await expect(mirror(5)).toHaveAccessibleName(/Em Chamas/)
  await inspector.getByRole('button',{name:'Retirar Em Chamas'}).click()
  await expect(mirror(5)).not.toHaveAccessibleName(/Em Chamas/)
  await button(page,'Cenário bloqueado').click()
  await drag(51,1,0)
  await expect(mirror(51)).toHaveAttribute('data-x','7')
  await button(page,'Editar cenário').click()
  await button(page,'Desfazer').click()
  await expect(mirror(51)).toHaveAttribute('data-x','6')
  await expect(mirror(46)).toHaveCount(0)
  await player.screenshot({path:info.outputPath('player.png')})
})

test('gear, saved auras and manual movement stay in step with the player window', async({page})=>{
  test.setTimeout(80000)
  const player = await start(page)
  page.setDefaultTimeout(11000)
  const hero = page.locator('.gm-grid button[data-token="1"]')
  const mirror = player.locator('.gm-public-marker[data-token="1"]')
  await hero.click()
  await button(page,'Equipar').click()
  const dialog = page.getByRole('dialog',{name:/Equipar/})
  await dialog.getByLabel('Adicionar ao inventário da mesa').selectOption('torch-basic')
  await dialog.getByRole('button',{name:'Adicionar',exact:true}).click()
  await dialog.getByLabel('Mão esquerda').selectOption('light:torch-basic')
  await dialog.getByRole('button',{name:'Aplicar na mesa'}).click()
  const stage = player.locator('.gm-public-map canvas[data-battlefield=ready]')
  await expect.poll(() => stage.evaluate(canvas => Reflect.get(canvas, 'battlefieldLamps')?.has(1))).toBe(true)
  const auraOrigin = () => stage.evaluate(canvas => {
    const guides = Reflect.get(canvas, 'battlefieldGuides')
    return guides.areas.find((area: {tool:string}) => area.tool === 'aura')?.origin
  })
  await pickMapArea(page,'Aura')
  await hero.click()
  await button(page,'Manter no mapa').click()
  await button(page,'Salvar sobreposição').click()
  await page.keyboard.press('Escape')
  await expect.poll(auraOrigin).toMatchObject({x:3, y:3})
  await hero.press('ArrowLeft')
  await expect.poll(auraOrigin).toMatchObject({x:2, y:3})
  await hero.dragTo(page.locator('.gm-grid button[data-token="54"]'))
  await expect(page.locator('.gm-move-warning')).toBeVisible()
  await expect(mirror).toHaveAttribute('data-x','2')
  await button(page,'Continuar mesmo assim').click()
  await expect(mirror).toHaveAttribute('data-y','9')
  await button(page,'Desfazer').click()
  await expect(mirror).toHaveAttribute('data-y','3')
  await expect.poll(auraOrigin).toMatchObject({x:2, y:3})
})

test.describe('touch play', () => {
  test.use({hasTouch:true})
  test('locked in both views, stacked selection, aiming and GM preference', async({page})=>{
    test.setTimeout(80000)
    const player = await start(page)
    const marker = (id:number) => page.locator('.gm-grid button[data-token="'+id+'"]')
    page.setDefaultTimeout(9000)
    const weather = async (climate: 'rain' | 'none') => {
      const environment = page.locator('.gm-environment')
      if (!await environment.evaluate(el => el.hasAttribute('open'))) await environment.locator('summary').tap()
      await button(page, 'Atmosfera').tap()
      const dialog = page.getByRole('dialog',{name:'Atmosfera'})
      await dialog.getByRole('combobox',{name:'Clima'}).selectOption(climate)
      await dialog.getByRole('button',{name:'Aplicar',exact:true}).tap()
      const stage = player.locator('canvas[data-engine=three3d][data-battlefield=ready]')
      await expect(stage).toHaveAttribute('data-climate', climate)
      if (climate === 'rain') await expect(stage).toHaveAttribute('data-precipitation', /^[1-9]/)
      else await expect(stage).toHaveAttribute('data-precipitation', '0')
      if (await environment.evaluate(el => el.hasAttribute('open'))) await environment.locator('summary').tap()
    }
    await weather('rain')
    await weather('none')
    for (const view of ['Diorama','Tática']) {
      await button(page,view).first().tap()
      await expect(button(page,'Cenário bloqueado')).toBeVisible()
      await marker(51).press('ArrowRight')
      await marker(51).dragTo(marker(53))
      await expect(marker(51)).toHaveAttribute('data-x','6')
      await expect(player.locator('.gm-public-marker[data-token="51"]')).toHaveAttribute('data-x','6')
      await expect(marker(51)).not.toHaveAttribute('data-primary','true')
    }
    await marker(44).tap()
    await selectChoice(page.getByLabel('Marcadores no quadrado'),'38')
    await expect(marker(38)).toHaveAttribute('data-primary','true')
    await page.getByRole('checkbox',{name:'Modo livre do Mestre'}).check()
    await page.reload()
    await expect(marker(1)).toBeVisible({timeout:20000})
    await expect(page.getByRole('checkbox',{name:'Modo livre do Mestre'})).toBeChecked()
    await page.setViewportSize({width:1024,height:690})
    await button(page,'Ferramentas do mapa').tap()
    await pickMapArea(page,'Cone',true)
    await marker(1).tap()
    await marker(2).tap()
    await expect(page.locator('.gm-grid canvas[data-areas*=cone]').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.gm-grid canvas[data-areas*=cone]')).toHaveCount(0)
  })
})
