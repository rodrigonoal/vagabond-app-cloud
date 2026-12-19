import { chromium, type Page } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmTravelRoute } from '@vagabond/domain/gm-movement'
import { selectChoice } from '../../tests/e2e/selection'

const seed=Number(process.env.SEED??3889)
const dir='/tmp/vag-walk-'+seed
await mkdir(dir,{recursive:true})
const browser=await chromium.launch()
const context=await browser.newContext({viewport:{width:1720,height:1180},recordVideo:{dir,size:{width:1720,height:1180}}})
const gm=await context.newPage()
const table=initialGmTable()
table.heroes=gmRepresentativeHeroes()
context.setDefaultTimeout(10000)
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true}).first()
const stage=(page:Page)=>page.locator('.gm-grid canvas[data-battlefield=ready][data-board=diorama]')
try {
  await gm.addInitScript(([key,value])=>localStorage.setItem(key,value),[gmStorageKey,gmBackup(table)])
  await gm.goto('http://127.0.0.1:5240/mesa-local/gm')
  await button(gm,'Gerar encontro tático').click()
  const dialog=gm.getByRole('dialog',{name:/Gerar encontro tático/i})
  await selectChoice(dialog.getByLabel('Ambiente',{exact:true}),'tavern')
  await dialog.getByText('Atividade e atmosfera',{exact:true}).click()
  await selectChoice(dialog.getByLabel('Moradores',{exact:true}),'peak')
  await dialog.getByRole('radio',{name:'Luz limitada'}).press('Space')
  await dialog.getByText('Semente e reprodução',{exact:true}).click()
  await dialog.getByLabel('Semente',{exact:true}).fill(String(seed))
  await dialog.getByLabel('Orçamento máximo de ameaça (TL)').fill('3,6')
  await dialog.getByRole('button',{name:'Gerar prévia'}).click()
  await dialog.getByRole('button',{name:'Criar novo encontro'}).click()
  await dialog.waitFor({state:'hidden'})
  if(await gm.locator('.gm-grid').first().getAttribute('data-diorama')===null) await button(gm,'Diorama').click()
  await stage(gm).waitFor()
  await button(gm,'Ajustar e centralizar mapa').click()
  const settings=gm.locator('.gm-presentation-settings').first()
  await settings.locator('summary').click()
  for (const name of ['Grade','Nomes públicos','PV dos protagonistas','Barras de vida autorizadas','Estados e efeitos autorizados','Animações em repouso'])
    await settings.getByLabel(name,{exact:true}).uncheck()
  await settings.locator('summary').click()
  const [player]=await Promise.all([context.waitForEvent('page'),button(gm,'Exibir aos jogadores').click()])
  await stage(player).waitFor()
  const quality=async(value:string)=>{
    await button(player,'Efeitos locais').click()
    const options=player.getByRole('dialog',{name:'Efeitos locais'})
    await options.locator('select').selectOption(value)
    await options.getByRole('button',{name:'Fechar'}).click()
    await player.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  await quality('off')
  await player.screenshot({path:dir+'/clean.png'})
  const stored=await gm.evaluate(key=>localStorage.getItem(key),gmStorageKey)
  const board=readGmBackup(stored!)!.sessions[0].encounters[1]
  await writeFile(dir+'/backup.json',stored!)
  const hearth=board.tokens.find(token=>token.scenery==='fireplace')!
  console.log({hearth:[hearth.x,hearth.y],residents:board.tokens.filter(token=>token.kind==='npc').length,atmosphere:board.atmosphere})
  await quality('auto')
  type Point={x:number;y:number}
  const distance=(point:Point)=>Math.abs(point.x-hearth.x)+Math.abs(point.y-hearth.y-1)
  const routes=board.tokens.filter(token=>token.kind==='hero').map(hero=>{
    const queue:Point[][]=[[{x:hero.x,y:hero.y}]]
    const seen=new Set([hero.x+','+hero.y])
    for (const path of queue) {
      const start=path.at(-1)!
      if (distance(start)<=1) break
      for (const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1]]) {
        const end={x:start.x+dx,y:start.y+dy}
        const key=end.x+','+end.y
        if (end.x<0||end.y<0||end.x>=board.columns||end.y>=board.rows||seen.has(key)) continue
        if(!gmTravelRoute(board,{...hero,...start},table.heroes,[],end)) continue
        seen.add(key)
        queue.push([...path,end])
      }
    }
    const path=queue.sort((left,right)=>distance(left.at(-1)!)-distance(right.at(-1)!))[0]
    return {id:hero.id,path}
  })
  const {id,path}=routes.filter(route=>route.path.length>1).sort((left,right)=>distance(left.path.at(-1)!)-distance(right.path.at(-1)!))[0]
  console.log({id,path})
  const marker=`.gm-grid [data-token="${id}"]`
  const cell=(await gm.locator('.gm-grid').boundingBox())!.width/board.columns
  for (const [index,point] of path.slice(1).entries()) {
    const box=(await gm.locator(marker).boundingBox())!
    const left=box.x+box.width/2, top=box.y+box.height/2
    await gm.mouse.move(left,top)
    await gm.mouse.down()
    await gm.mouse.move(left+(point.x-path[index].x)*cell,top+(point.y-path[index].y)*cell*.58,{steps:12})
    await gm.mouse.up()
    for (const page of [gm,player]) await page.locator(`${marker}[data-x="${point.x}"][data-y="${point.y}"]`).waitFor()
    await player.waitForTimeout(450)
  }
  await player.screenshot({path:dir+'/walk.png'})
  console.log('Acknowledged',path.length-1,'steps in both windows',player.video()?.path && await player.video()!.path())
} finally {
  await context.close()
  await browser.close()
}