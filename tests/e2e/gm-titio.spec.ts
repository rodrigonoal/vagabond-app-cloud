import { expect,test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { addProfileEnemies } from '../../packages/domain/src/gm-enemy-factory'
import { gmTitioProfiles } from '../../packages/rulebook/src/gm-reference-profiles'
import {gmBackup, gmStorageKey, initialGmTable, placeParticipant, readGmBackup } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'

const path='docs/sprite-studies/production/environment/titio/titio-do-doce.json'

test('mobile session menu exposes the full winter adventure without clipping',async({context,page},info)=>{
  await enableGmAccount(context)
  await page.setViewportSize({width:390,height:844})
  const table=readGmBackup(readFileSync(path,'utf8'))!
  table.sessions[0].activeEncounter=18
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
  await page.goto('/#gm')
  await page.getByRole('button',{name:'Ferramentas da mesa',exact:true}).click()
  await page.locator('summary[aria-label="Sessões"]').click()
  const tools=page.locator('.gm-table-tools')
  const menu=tools.locator('.gm-session-control:first-child .gm-toolbar-menu[open] > div')
  await expect(menu.getByRole('button')).toHaveCount(5)
  await page.screenshot({path:info.outputPath('mobile-sessions.png')})
  expect(await menu.evaluate(element=>{
    const box=element.getBoundingClientRect()
    const panel=element.closest('.gm-table-tools')!.getBoundingClientRect()
    return box.bottom<=panel.bottom && box.left>=panel.left && box.right<=panel.right && box.width>panel.width*.8
  })).toBe(true)
  await menu.getByRole('button',{name:'Titio do Doce'}).click()
  await expect(page.getByRole('button',{name:'Adicionar aventura'})).toBeEnabled()
})

test('add the winter adventure to an existing campaign, drain the workshops and check player privacy',async({context,page},info)=>{
  test.setTimeout(120000)
  await enableGmAccount(context)
  await page.setViewportSize({width:1440,height:1040})
  const table=initialGmTable()
  table.heroes=readGmBackup(readFileSync(path,'utf8'))!.heroes.slice(0,2)
  table.sessions[0].name='Sessão anterior'
  await page.addInitScript(({key,value})=>{ if(!localStorage.getItem(key)) localStorage.setItem(key,value) },
    {key:gmStorageKey,value:gmBackup(table)})
  await page.goto('/#gm')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const choose=(name:string,label:string)=>selectChoice(page.getByRole('combobox',{name,exact:true}),{label})
  const sessions=page.locator('.gm-toolbar').getByText('Sessões',{exact:true})
  await sessions.click()
  await button('Titio do Doce').click()
  await choose('Mapa inicial','10 · Fonte dos Desejos')
  await button('Adicionar aventura').click()
  await expect.poll(async()=> (await savedGmTable(page))?.sessions.length).toBe(4)
  const grid=page.locator('.gm-grid')
  await expect(grid).toHaveAttribute('data-surface','water')
  await button('Diorama').click()
  await button('Ajustar e centralizar mapa').click()
  const [player]=await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  const map=player.locator('.gm-public-map')
  await expect(map.locator('canvas.pixel-sprite')).toHaveCount(2)
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
  await expect(player.locator('body')).not.toContainText(/Bengala|armadilha|Plano do Titio/)
  await map.screenshot({path:info.outputPath('player-fonte.png')})
  await sessions.click()
  await button('Bomba das oficinas').click()
  await button('Drenar áreas 10–13').click()
  await expect(grid).toHaveAttribute('data-surface','stone')
  await expect(map).toHaveAttribute('data-surface','stone')
  await map.screenshot({path:info.outputPath('player-fonte-seca.png')})
  await choose('Encontro','17 · Salão da Grande Festa · chegada')
  await expect(map.locator('canvas[data-art^="titio/"]')).toHaveCount(19)
  await sessions.click()
  await button('Abrir passagem da baía').click()
  await button('Abrir passagem').click()
  await expect(map.locator('canvas[data-art^="titio/"]')).toHaveCount(20)
  await expect(player.locator('body')).not.toContainText(/crianças|abertura|tripulação|rodadas/i)
  await map.screenshot({path:info.outputPath('player-salao.png')})
  await player.close()
  await page.reload()
  await expect(grid).toHaveAttribute('data-surface','planks')
  const save=(await savedGmTable(page))!
  expect(save.sessions[0]).toEqual(table.sessions[0])
  expect(save.heroes).toEqual(table.heroes)
  expect(save.sessions[1].encounters[10].surface).toBe('stone')
  expect(save.sessions[1].encounters[17].enemies.at(-1)?.profileId).toBe('titio-rodolpho')
})

test('import Titio do Doce into an empty GM Desk and inspect every encounter',async({context,page},info)=>{
  test.setTimeout(300000)
  const archive=readGmBackup(readFileSync(path,'utf8'))!
  await enableGmAccount(context)
  await page.setViewportSize({width:1720,height:1180})
  await page.goto('/#gm')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const choose=(name:string,label:string)=>selectChoice(page.getByRole('combobox',{name,exact:true}),{label})
  await button('Importar mesa').click()
  await page.getByLabel('Arquivo JSON da mesa').setInputFiles(path)
  await button('Substituir mesa').click()
  await expect.poll(async()=> (await savedGmTable(page))?.sessions.length,{timeout:30000}).toBe(3)
  const grid=page.locator('.gm-grid')
  for(const session of archive.sessions){
    if(session.id!==1) await choose('Sessão',session.name)
    for(const board of session.encounters){
      if(board.id!==1) await choose('Encontro',board.name)
      await expect(grid).toHaveAttribute('data-surface',board.surface!)
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(board.heroIds.length+board.enemies.length,{timeout:30000})
      await expect(grid.locator('canvas[data-art^="titio/"]')).toHaveCount(board.enemies.length)
      if(await grid.getAttribute('data-diorama')===null) await button('Diorama').click()
      await expect(grid).toHaveAttribute('data-diorama',/.*/)
      await button('Ajustar e centralizar mapa').click()
      await page.mouse.move(0,0)
      await grid.locator('img').evaluateAll((images:HTMLImageElement[])=>Promise.all(images.map(image=>image.decode())))
      await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('map-'+session.id+'-'+board.id+'.png')})
    }
  }
  await page.reload()
  await expect(grid).toHaveAttribute('data-surface','wood',{timeout:30000})
  expect((await savedGmTable(page))?.sessions[0].encounters).toHaveLength(19)
})

test('an imported swimmer keeps its full base in water and a landmark stays editable',async({context,page})=>{
  test.setTimeout(90000)
  const bay=readGmBackup(readFileSync(path,'utf8'))!.sessions[0].encounters[0]
  await enableGmAccount(context)
  await page.setViewportSize({width:1720,height:1180})
  await page.goto('/#gm')
  await page.getByRole('button',{name:'Importar mesa',exact:true}).click()
  await page.getByLabel('Arquivo JSON da mesa').setInputFiles(path)
  await page.getByRole('button',{name:'Substituir mesa'}).click()
  const grid=page.locator('.gm-grid')
  await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(4,{timeout:30000})
  await page.getByRole('button',{name:'Diorama',exact:true}).click()
  await grid.locator('[data-kind=enemy]').click()
  const cells=grid.locator('[data-tactical=movement]')
  await expect(cells.first()).toBeVisible()
  const choices=await cells.evaluateAll(items=>items.map(t=>[Number(t.getAttribute('data-x')),Number(t.getAttribute('data-y'))]))
  expect(choices.length).toBeGreaterThan(10)
  const water=bay.tokens.filter(t=>t.terrain==='water')
  // The desk paints the union of reachable footprints, including the starting base.
  for(const [x,y] of choices)
    expect(water.some(t=>x>=t.x&&x<t.x+(t.width??1)&&y>=t.y&&y<t.y+(t.height??1)),x+','+y).toBe(true)
  const rock=grid.locator('[data-prop=crag]').first()
  await rock.press('Shift+F10')
  await page.getByRole('menuitem',{name:'Editar marcador'}).click()
  const dialog=page.getByRole('dialog')
  const mirror=dialog.getByRole('checkbox',{name:'Espelhar'})
  const before=await mirror.isChecked()
  await mirror.setChecked(!before)
  await dialog.getByRole('button',{name:'Salvar',exact:true}).click()
  await page.reload()
  await expect(rock).toBeVisible()
  const board=(await savedGmTable(page))!.sessions[0].encounters[0]
  expect(board.tokens.find(t=>t.scenery==='crag')?.mirrored).toBe(!before)
})

test('the adventure bestiary loads the ten illustrated Portuguese profiles',async({context,page},info)=>{
  test.setTimeout(120000)
  await enableGmAccount(context)
  await page.setViewportSize({width:1440,height:1050})
  await page.goto('/#gm-referencia-bestiario')
  const catalog=page.getByRole('region',{name:'Catálogo de criaturas do mestre'})
  await catalog.getByLabel('Buscar criaturas').fill('Titio do Doce 2024')
  await expect(catalog.getByRole('status')).toContainText('10 de 316 criaturas')
  await expect(catalog.locator('canvas[data-art^="titio/"]')).toHaveCount(10)
  await page.screenshot({path:info.outputPath('profiles.png'),fullPage:true})
  const entries=JSON.parse(readFileSync('packages/rulebook/src/titio.json','utf8'))
  for(const entry of entries){
    const card = catalog.getByRole('listitem').filter({ has: page.locator('canvas[data-art="titio/'+entry.key+'"]') })
    await card.getByRole('button', { name: /Ver ficha de/ }).click()
    await expect(page).toHaveURL(new RegExp('/gm-referencia-bestiario/titio-'+entry.key+'$'))
    const panel=page.getByRole('dialog')
    await expect(panel.locator('canvas[data-art="titio/'+entry.key+'"]')).toBeVisible()
    await expect(panel).toContainText(entry.speed)
    await expect(panel).toContainText(entry.description)
    await expect(panel.locator('.gm-profile-actions li')).toHaveCount(entry.actions.length+entry.abilities.length)
    if(entry.key==='doce')await panel.screenshot({path:info.outputPath('titio.png')})
    await page.keyboard.press('Escape')
  }
})

test('ten monsters face both directions on the same board',async({context,page},info)=>{
  test.setTimeout(90000)
  // Compare both silhouettes at rest, independent of each token's idle phase.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enableGmAccount(context)
  const table=initialGmTable()
  let board=table.sessions[0].encounters[0]
  Object.assign(board,{columns:22,rows:18,surface:'snow'})
  for(const [i,p] of gmTitioProfiles.entries()) {
    board=addProfileEnemies(board,p.id,p.name,2)
    for(const direction of [0,1]){
      const enemy=board.enemies.at(direction-2)!
      board=placeParticipant(board,{type:'creature',id:enemy.id},i%3*7+1+direction*3,Math.floor(i/3)*4+2)
      board.tokens.at(-1)!.facing=direction?'west':'east'
    }
  }
  table.sessions[0].encounters[0]=board
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:gmStorageKey,value:gmBackup(table)})
  await page.setViewportSize({width:1720,height:1180})
  await page.goto('/#gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).click()
  await page.getByRole('button',{name:'Ajustar e centralizar mapa'}).click()
  await expect(page.locator('.gm-grid canvas[data-art^="titio/"]')).toHaveCount(20,{timeout:30000})
  for(const p of gmTitioProfiles){
    const canvases=page.locator('.gm-grid canvas[data-art="titio/'+p.adventure!.key+'"]')
    await expect(canvases).toHaveCount(2)
    expect(await canvases.evaluateAll((items:HTMLCanvasElement[])=>{
      const [a,b]=items.map(c=>c.getContext('2d')!.getImageData(0,0,c.width,c.height))
      let ink=0
      for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
        const alpha=a.data[(y*a.width+x)*4+3]
        if(alpha!==b.data[((y+1)*b.width-x-1)*4+3])return false
        if(alpha>128)ink++
      }
      return ink>2000
    }),p.id).toBe(true)
  }
  await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('facings.png')})
})

test('place a shallow puddle from the scenery catalog and reload its movement cost', async ({ context, page }) => {
  await enableGmAccount(context)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#gm')
  await page.getByRole('button', { name: 'Ferramentas do mapa', exact: true }).click()
  await page.getByRole('button', { name: 'Objetos do mapa' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('searchbox').fill('molhado')
  await expect(dialog.getByRole('button', { name: /Neve derretida.*Terreno difícil/ })).toBeVisible()
  await dialog.getByRole('button', { name: /Poça de água.*Terreno difícil/ }).click()
  await page.locator('.gm-grid').click({ position: { x: 120, y: 120 } })
  const puddle = async () => (await savedGmTable(page))?.sessions[0].encounters[0].tokens.find(t=>t.scenery==='puddle')
  await expect.poll(puddle).toMatchObject({ width: 2, height: 1, terrain: 'difficult' })
  await page.reload()
  await expect(page.locator('.gm-grid [data-prop=puddle] img')).toBeVisible()
  expect((await puddle())?.terrain).toBe('difficult')
})
