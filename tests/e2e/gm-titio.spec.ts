import { expect,test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { readGmBackup } from '../../packages/domain/src/gm-table'
import { enableGmAccount } from './account-navigation'
import { selectChoice } from './selection'
import { savedGmTable } from './gm-workspace-navigation'

const path='docs/sprite-studies/production/environment/titio/titio-do-doce.json'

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
  await expect.poll(async()=> (await savedGmTable(page))?.sessions.length,{timeout:30000}).toBe(2)
  const grid=page.locator('.gm-grid')
  for(const session of archive.sessions){
    if(session.id!==1) await choose('Sessão',session.name)
    for(const board of session.encounters){
      if(board.id!==1) await choose('Encontro',board.name)
      await expect(grid).toHaveAttribute('data-surface',board.surface!)
      await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(board.heroIds.length+board.enemies.length,{timeout:30000})
      if(await grid.getAttribute('data-diorama')===null) await button('Diorama').click()
      await expect(grid).toHaveAttribute('data-diorama',/.*/)
      await button('Ajustar e centralizar mapa').click()
      await page.mouse.move(0,0)
      await grid.locator('img').evaluateAll((images:HTMLImageElement[])=>Promise.all(images.map(image=>image.decode())))
      await page.locator('.gm-map-scroll').screenshot({path:info.outputPath('map-'+session.id+'-'+board.id+'.png')})
    }
  }
  await page.reload()
  await expect(grid).toHaveAttribute('data-surface','wood')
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
