import {test, expect, type Page} from '@playwright/test'
import {launchPair,capture,report} from './presentation-pair'
import {savedGmTable,pickMapArea} from './gm-workspace-navigation'
import {selectChoice} from './selection'
import {castFixture} from '../fixtures/gm-cast'
import {liveFixture} from '../fixtures/gm-live'
import {battleFixture} from '../fixtures/gm-battle'

const button = (page:Page,name:string) => page.getByRole('button',{name,exact:true}).first()
const marker = (page:Page,id:number) => page.locator('.gm-grid [data-token="'+id+'"]')
const board = (page:Page) => page.locator('.gm-grid > canvas[data-battlefield]')
const status = (page:Page,state:string) => expect(page.locator('.gm-link-status')).toHaveAttribute('data-state',state)
async function backend(view:Page,flat:boolean) {
  const canvas=board(view)
  await expect(canvas).toHaveAttribute('data-battlefield',flat?'2d':'ready')
  await expect(view.locator('.gm-grid')).toHaveCSS('opacity','1')
  await expect(marker(view,1)).toBeVisible()
  if(flat){
    await expect(marker(view,1).locator('canvas.pixel-sprite')).toBeVisible()
    const atmosphere = view.locator('svg.gm-atmosphere')
    if(await atmosphere.count()){
      await expect(atmosphere).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
      expect(Math.abs((await atmosphere.boundingBox())!.width-(await view.locator('.gm-grid').boundingBox())!.width)).toBeLessThan(2)
    }
  }else{
    await expect(canvas).toBeVisible()
    await expect(canvas).toHaveAttribute('data-actor-ids',/\b1\b/)
    await expect(canvas).toHaveAttribute('data-draws',/^[1-9]/)
    expect((await report(view)).lost).toBe(false)
  }
}
async function lose(view:Page){
  await board(view).evaluate(el=>{
    const gl=(el as HTMLCanvasElement).getContext('webgl2')!
    const extension=gl.getExtension('WEBGL_lose_context')
    if (!extension) throw Error('Context loss extension absent')
    const start=performance.now()
    const observer=new MutationObserver(()=>{
      if(el.getAttribute('data-battlefield')!=='2d') return
      observer.disconnect()
      requestAnimationFrame(()=>requestAnimationFrame(()=>Reflect.set(window,'elapsed',performance.now()-start)))
    })
    observer.observe(el,{attributes:true})
    extension.loseContext()
  })
  await backend(view,true)
  await view.waitForFunction(()=>Reflect.get(window,'elapsed')>0)
  const ms=await view.evaluate(()=>{const ms=Reflect.get(window,'elapsed'); Reflect.deleteProperty(window,'elapsed');return ms})
  console.log('2D paint ms',ms)
  expect(ms).toBeLessThan(2000)
}
async function retry(view:Page) {
  await view.getByRole('button',{name:/Reabrir mapa em 3D/}).click()
}
async function move(view:Page,player:Page,id:number,dir:string,x:number) {
  await marker(view,id).press('Arrow'+dir)
  for(const p of [view,player]) await expect(marker(p,id)).toHaveAttribute('data-x',String(x))
}
function seed() {
  const fixture=castFixture()
  const {hero,encounter,table,ally}=fixture
  hero.combat!.spells=['freeze','cure','burn']
  hero.mana=hero.maxMana=8
  for(const enemy of encounter.enemies)enemy.hp=enemy.maxHp=10
  encounter.tokens.find(t=>t.id===4)!.y=6
  const extra=liveFixture()
  for (const id of [3,4,5]){
    const rage=id===3
    table.heroes.push({...ally,id,name:'Aliado '+id,heroClass:rage?'Bárbara':'Mago',conditions:rage?['berserk']:[],
      combat:{...hero.combat!,classId:rage?'barbarian':'wizard',spells:[],sprite:{ancestry:rage?'orc':'human',right:'sword'}}})
    encounter.heroIds.push(id)
    encounter.tokens.push({...encounter.tokens[0],id:20+id,heroId:id,x:id,y:8,publication:{visible:true,showConditions:true,showEffects:true}})
  }
  encounter.enemies.push({...extra.encounter.enemies[3],id:17})
  encounter.tokens.push({...extra.encounter.tokens.find(t=>t.enemyId===4)!,id:47,enemyId:17,x:9,y:1},
    {...extra.encounter.tokens.find(t=>t.id===54)!,x:8,y:7,width:2})
  return fixture
}
async function preview(page:Page,player:Page,gm2d:boolean,p2d:boolean) {
  await marker(page,1).click()
  await button(page,'Conjurar').click()
  await page.locator('.gm-spell-list').getByRole('button',{name:'Congelar',exact:true}).click()
  await page.locator('.gm-cast').getByRole('combobox',{name:/Método de entrega/}).click()
  await page.locator('[data-option-id="cone"]').click()
  await marker(page,3).click()
  for(const [view,flat,n] of [[page,gm2d,3],[player,p2d,2]] as const) {
    if(flat){
      await expect(view.locator('.gm-cast-guide[data-cast=cone] [data-recipient]')).toHaveCount(n)
    }else{
      await expect(board(view)).toHaveAttribute('data-cast','cone')
      await expect(board(view)).toHaveAttribute('data-recipients',String(n))
    }
  }
  await page.locator('.gm-cast [data-result=pass]').click()
  await page.locator('.gm-cast').getByLabel('Dano',{exact:true}).fill('3')
}
async function state(page:Page){
  const table=(await savedGmTable(page))!,e=table.sessions[0].encounters[0]
  return [table.heroes[0].mana,...e.enemies.slice(0,5).map(t=>t.hp),e.tokens.find(t=>t.id===23)!.x,!!e.trackTurns]
}
for(const faults of [[],['gm'],['player'],['gm','player']])test('rehearsal with 2D on '+(faults.join('+')||'neither'),async({page},info)=>{
  const gm2d=faults.includes('gm'), p2d=faults.includes('player')
  const {player,issues,publicMessages}=await launchPair(page,faults,seed())
  page.context().on('weberror',e=>issues.push(e.error().message))
  await backend(page,gm2d)
  await backend(player,p2d)
  await status(page,p2d?'fallback':'connected')
  await capture(info,page,player,'start')
  await marker(page,2).hover()
  await marker(page,1).click()
  await button(page,'Contar turno').click()
  await expect(player.locator('.gm-turn-signal')).toHaveCount(0)
  for(const id of [1,2,23]){
    await marker(page,id).click()
    await button(page,'Exibir turno').click()
    await expect(marker(player,id).locator('.gm-turn-signal')).toHaveCount(1)
    await expect(player.locator('.gm-turn-signal')).toHaveCount(1)
  }
  await move(page,player,23,'Left',2)
  await expect(marker(player,23).locator('.gm-turn-signal')).toHaveCount(1)
  await capture(info,page,player,'turn')
  expect(await state(page)).toEqual([8,10,10,10,10,10,2,true])
  await preview(page,player,gm2d,p2d)
  await expect(marker(player,6)).toHaveCount(0)
  expect(JSON.stringify(publicMessages)).not.toMatch(/PRIVATE-QA|Bat 5|Escolha secreta|Alarme secreto/)
  expect(await player.locator('body').ariaSnapshot()).not.toMatch(/PRIVATE-QA|Bat 5|Alarme secreto/)
  await capture(info,page,player,'cone')
  await page.locator('.gm-cast [data-confirm]').click()
  await expect.poll(()=>state(page)).toEqual([6,7,7,10,10,7,2,true])
  await expect(marker(player,3).locator('.gm-public-health span')).toHaveAttribute('style',/70%/)
  await capture(info,page,player,'impact')
  await button(page,'Desfazer').click()
  await expect.poll(()=>state(page)).toEqual([8,10,10,10,10,10,2,true])
  await marker(page,6).click({button:'right'})
  await page.getByRole('menuitem',{name:'Mostrar aos jogadores'}).click()
  await expect(marker(player,6)).toBeVisible()
  await capture(info,page,player,'reveal')
  await marker(page,6).press('ArrowUp')
  await expect(marker(player,6)).toHaveAttribute('data-y','2')
  await button(page,'Desfazer').click()
  await button(page,'Desfazer').click()
  await expect(marker(player,6)).toHaveCount(0)
  await button(page,'Aumentar Rodada').click()
  await expect.poll(async()=> (await savedGmTable(page))!.sessions[0].time.round).toBe(1)
  await button(page,'Desfazer').click()
  await expect.poll(async()=> (await savedGmTable(page))!.sessions[0].time.round).toBe(0)
  for(const view of [page,player]) {
    if(view===page?!gm2d:!p2d)continue
    await retry(view)
    await backend(view,true)
    await view.evaluate(()=>Reflect.set(window,'noGL',false))
    if(view===player){
      const settings=page.locator('.gm-presentation-settings summary').first()
      await settings.click()
      await button(page,'Tentar 3D novamente').click()
      await settings.click()
    }else await retry(view)
    await backend(view,false)
  }
  await status(page,'connected')
  await capture(info,page,player,'restored')
  console.log(await report(page),await report(player))
  expect(issues).toEqual([])
})


for (const side of ['gm','player']) test('context loss during movement, pending dice and impact on '+side,async({page},info)=>{
  const {player,issues}=await launchPair(page,[],seed())
  const gm=side==='gm', view=gm?page:player, other=gm?player:page
  page.context().on('weberror',e=>issues.push(e.error().message))
  await backend(view,false)
  await status(page,'connected')
  const seen=await player.evaluateHandle(()=>{
    const ids:number[]=[]
    document.addEventListener('battlefield-impact',e=>ids.push((e as CustomEvent).detail.sequence),true)
    return ids
  })
  const check=async(label:string)=>{
    await lose(view)
    await backend(other,false)
    await status(page,gm?'connected':'fallback')
    await capture(info,page,player,label+'-2d')
    await retry(view)
    await backend(view,false)
    await status(page,'connected')
    await capture(info,page,player,label+'-webgl')
  }
  await marker(page,23).press('ArrowLeft')
  await check('move')
  await expect(marker(player,23)).toHaveAttribute('data-x','2')
  await move(page,player,23,'Right',3)
  await preview(page,player,false,false)
  await check('dice')
  await expect(board(player)).toHaveAttribute('data-recipients','2')
  await expect(page.locator('.gm-cast').getByLabel('Dano',{exact:true})).toHaveValue('3')
  expect(await seen.jsonValue()).toEqual([])
  await page.locator('.gm-cast [data-confirm]').click()
  await expect.poll(()=>seen.jsonValue()).toHaveLength(2)
  await check('contact')
  expect(new Set(await seen.jsonValue()).size).toBe(2)
  expect(await seen.jsonValue()).toHaveLength(2)
  expect(await state(page)).toEqual([6,7,7,10,10,7,3,false])
  await button(page,'Desfazer').click()
  await expect.poll(()=>state(page)).toEqual([8,10,10,10,10,10,3,false])
  expect(issues).toEqual([])
})

test('idle, stalled drawing with live transport, stale acknowledgment, background and reconnect',async({page,context},info)=>{
  const {player,issues,publicMessages}=await launchPair(page,[])
  context.on('weberror',e=>issues.push(e.error().message))
  await backend(player,false)
  await status(page,'connected')
  await player.emulateMedia({reducedMotion:'reduce'})
  await player.waitForTimeout(5400)
  await status(page,'connected')
  const start=Date.now()
  const detection=page.evaluate(()=>new Promise<number>(resolve=>{
    const el=document.querySelector<HTMLElement>('.gm-link-status')!
    const observer=new MutationObserver(()=>{
      if(el.dataset.state==='stalled'){observer.disconnect();resolve(Date.now())}
    })
    observer.observe(el,{attributes:true,attributeFilter:['data-state']})
  }))
  await player.evaluate(()=>{
    const frame=window.requestAnimationFrame.bind(window)
    const callbacks=new Set<FrameRequestCallback>()
    window.requestAnimationFrame=cb=>callbacks.add(cb).size
    Reflect.set(window,'resumeQA',()=>{
      window.requestAnimationFrame=frame
      for(const cb of callbacks)frame(cb)
    })
  })
  const previous=publicMessages.findLast((v:any)=>v.type==='health')
  const n=publicMessages.length
  await status(page,'stalled')
  const elapsed=await detection-start
  console.log('stalled detected after',elapsed)
  expect(elapsed).toBeLessThan(5000)
  expect(publicMessages.slice(n).some((v:any)=>v.type==='request')).toBeTruthy()
  await capture(info,page,player,'stalled')
  await selectChoice(page.getByRole('combobox',{name:'Encontro',exact:true}),'2')
  await expect(player.getByText('Vera no pátio')).toBeVisible()
  await player.evaluate(old=>{
    const id=window.name.replace('vagabond-player-view-','')
    const ch=new BroadcastChannel('vagabond-gm-presentation/v1/'+id)
    ch.postMessage({...old as object,time:Date.now(),sequence:Number.MAX_SAFE_INTEGER})
    ch.close()
  },previous)
  await page.waitForTimeout(400)
  await expect(page.locator('.gm-link-status')).not.toHaveAttribute('data-state','connected')
  await player.evaluate(()=>Reflect.get(window,'resumeQA')())
  await status(page,'connected')
  const cdp=await context.newCDPSession(player)
  const {windowId}=await cdp.send('Browser.getWindowForTarget')
  // Chromium focus emulation belongs to the CDP session that enabled it.
  // A second session cannot release Playwright's always-visible override.
  const connection=Reflect.get(player,'_connection')
  const owner=connection.toImpl(player).delegate._mainFrameSession._client
  await owner.send('Emulation.setFocusEmulationEnabled',{enabled:false})
  await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'minimized'}})
  await expect.poll(()=>player.evaluate(()=>document.visibilityState)).toBe('hidden')
  await status(page,'paused')
  await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}})
  await player.bringToFront()
  await owner.send('Emulation.setFocusEmulationEnabled',{enabled:true})
  await status(page,'connected')
  await player.reload()
  await expect(player.getByText('Vera no pátio')).toBeVisible()
  await backend(player,false)
  await status(page,'connected')
  await player.close()
  await status(page,'offline')
  const [fresh]=await Promise.all([context.waitForEvent('page'),button(page,'Exibir aos jogadores').click()])
  await backend(fresh,false)
  await status(page,'connected')
  await expect(fresh.getByText('Vera no pátio')).toBeVisible()
  await capture(info,page,fresh,'reconnected')
  expect(issues).toEqual([])
})

test('a thrown WebGL draw and total loss of graphics stay contained',async({page},info)=>{
  const {player,issues}=await launchPair(page,[])
  await status(page,'connected')
  await backend(player,false)
  await player.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('.gm-grid > canvas[data-battlefield]')!
    const gl=canvas.getContext('webgl2')!
    gl.clear=()=>{throw new Error('test render exception')}
  })
  await backend(player,true)
  await status(page,'fallback')
  await retry(player)
  await backend(player,false)
  await status(page,'connected')
  await player.evaluate(()=>{
    const prototype=HTMLCanvasElement.prototype
    const saved=prototype.getContext
    prototype.getContext=new Proxy(saved,{apply(target,receiver,args){
      return args[0]==='2d'?null:Reflect.apply(target,receiver,args)
    }})
    Reflect.set(window,'restoreQA',()=>{prototype.getContext=saved})
    const canvas=document.querySelector<HTMLCanvasElement>('.gm-grid > canvas[data-battlefield]')!
    canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await status(page,'error')
  await capture(info,page,player,'unavailable')
  await move(page,player,23,'Left',2)
  await player.evaluate(()=>Reflect.get(window,'restoreQA')())
  await button(player,'Reabrir com menos efeitos').click()
  await backend(player,true)
  await status(page,'fallback')
  await move(page,player,23,'Right',3)
  await retry(player)
  await backend(player,false)
  await status(page,'connected')
  expect(issues).toEqual([])
})


test('cold 2D picks, tools, placement, pan and geometry survive two zoom levels',async({page},info)=>{
  const {player,issues}=await launchPair(page,['gm','player'],liveFixture())
  await backend(page,true)
  await backend(player,true)
  const grid=page.locator('.gm-grid')
  const viewport=page.getByRole('region',{name:'Grade de combate'})
  const tool=(name:string)=>page.getByRole('group',{name:'Ferramentas do mapa'}).getByRole('button',{name,exact:true})
  const point=async(x:number,y:number)=>{
    const box=(await grid.boundingBox())!,cell=box.width/18
    return {x:box.x+(x+.5)*cell,y:box.y+(y+.5)*cell}
  }
  const click=async(x:number,y:number)=>{
    const p=await point(x,y)
    await page.mouse.click(p.x,p.y)
  }
  const drift=async(id:number,x:number,y:number)=>{
    const expected=await point(x,y)
    const b=(await marker(page,id).boundingBox())!
    return Math.max(Math.abs(expected.x-b.x-b.width/2),Math.abs(expected.y-b.y-b.height/2))
  }
  await button(page,'Ajustar e centralizar mapa').click()
  for (const zoom of [1,2]){
    if(zoom===2) await button(page,'Diminuir zoom').click()
    await marker(page,5).click()
    await expect(marker(page,5)).toHaveAttribute('aria-pressed','true')
    expect(await drift(23,3,10)).toBeLessThan(2)
    // Negative control: displace only the rendered hit target. The same
    // alignment predicate must reject it without touching the encounter.
    const node=marker(page,23)
    await node.evaluate(el=>el.style.translate='15px 0')
    expect(await drift(23,3,10)).toBeGreaterThan(10)
    await node.evaluate(el=>el.style.removeProperty('translate'))
    expect(await drift(23,3,10)).toBeLessThan(2)
    const from=await point(3,10),to=await point(2,10)
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    await page.mouse.move(to.x,to.y,{steps:8})
    await page.mouse.up()
    await expect(marker(player,23)).toHaveAttribute('data-x','2')
    await move(page,player,23,'Right',3)
    await tool('Régua').click()
    await click(0,0)
    await click(9,6)
    await expect(page.getByLabel('Distância medida')).toContainText('9 quadrados')
    await page.keyboard.press('Escape')
    await pickMapArea(page,'Cone')
    await click(9,9)
    await expect(viewport).toHaveAttribute('data-aiming','true')
    const p=await point(12,9)
    await page.mouse.move(p.x,p.y)
    await capture(info,page,player,'tools-'+zoom)
    await page.keyboard.press('Escape')
    await expect(viewport).not.toHaveAttribute('data-aiming','true')
  }
  await button(page,'Cenário bloqueado').click()
  await tool('Marcador').click()
  const form=page.getByRole('dialog',{name:/Novo Marcador/})
  await form.getByLabel('Nome',{exact:true}).fill('QA-pick')
  await form.getByRole('button',{name:'Salvar',exact:true}).click()
  await expect(grid.getByRole('button',{name:/^QA-pick/})).toBeVisible()
  await tool('Deslocar vista').click()
  for(let i=0;i<5;i++)await button(page,'Aumentar zoom').click()
  await viewport.evaluate(el=>el.scrollTop=0)
  await viewport.press('ArrowDown')
  await expect.poll(()=>viewport.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  await button(page,'Ajustar e centralizar mapa').click()
  await button(page,'Diorama').click()
  await backend(page,true)
  await capture(info,page,player,'diorama')
  expect(issues).toEqual([])
})

test('interrupted 3D module load keeps private information out of a playable projection', async({page,context},info)=>{
  const chunks:string[]=[]
  await context.route(/\/(?:assets\/world-[\w-]+\.js|src\/battlefield3d\/world\.ts)$/, route=>{
    if(route.request().frame().page()!==page)return route.fallback()
    chunks.push(route.request().url())
    return route.abort()
  })
  const {player,issues}=await launchPair(page,[])
  await backend(page,true)
  expect(chunks).toHaveLength(1)
  await backend(player,false)
  await status(page,'connected')
  await move(page,player,23,'Left',2)
  await capture(info,page,player,'missing-world')
  await context.unroute(/\/(?:assets\/world-[\w-]+\.js|src\/battlefield3d\/world\.ts)$/)
  await retry(page)
  await backend(page,false)
  await expect(marker(page,23)).toHaveAttribute('data-x','2')
  expect(issues).toEqual([])
})


test('Rage and Hex follow their actors, idle and privacy controls work in both windows',async({page},info)=>{
  test.setTimeout(150000)
  const fixture=battleFixture()
  const {hero,ally,encounter}=fixture
  hero.combat!.classId='barbarian'
  hero.combat!.sprite={ancestry:'orc'}
  hero.heroClass='Bárbaro'
  ally.combat={...hero.combat!,classId:'witch',sprite:{ancestry:'goblin'}}
  ally.heroClass='Bruxa'
  for(const id of [1,2,7])encounter.tokens.find(t=>t.id===id)!.publication={visible:true,showConditions:true,showEffects:true}
  const {player,issues}=await launchPair(page,[],fixture)
  await status(page,'connected')
  await button(page,'Diorama').click()
  await player.setViewportSize({width:1280,height:720})
  await page.setViewportSize({width:1366,height:768})
  await marker(page,1).click()
  await button(page,'Entrar em Fúria').click()
  await expect(marker(page,1)).toHaveAttribute('data-rage','true')
  await expect(marker(player,1)).toHaveAccessibleName(/Fúria/)
  await capture(info,page,player,'rage')
  await move(page,player,1,'Left',2)
  await page.locator('.gm-map-orientation').getByRole('button',{name:'Girar à direita'}).click()
  const settings=page.locator('summary[aria-label="Visibilidade da apresentação"]')
  const share=(name:string)=>page.getByRole('checkbox',{name,exact:true})
  const follow=share('Acompanhar a câmera do mestre')
  await settings.click()
  await follow.check()
  await settings.click()
  const map=player.locator('.gm-public-map')
  await expect(player.locator('.gm-public-viewport')).toHaveAttribute('data-follow','true')
  const before=(await map.boundingBox())!.width
  await button(page,'Aumentar zoom').click()
  await expect.poll(async()=>(await map.boundingBox())!.width).toBeGreaterThan(before)
  await settings.click()
  await follow.uncheck()
  await share('Estados e efeitos autorizados').uncheck()
  await expect(marker(player,1)).not.toHaveAccessibleName(/Fúria/)
  await share('Nomes públicos').uncheck()
  await expect(marker(player,1)).not.toHaveAccessibleName(/Vera/)
  await share('Estados e efeitos autorizados').check()
  await share('Nomes públicos').check()
  await settings.click()
  await button(player,'Aumentar zoom').click()
  await button(player,'Ajustar e centralizar mapa').click()
  await button(page,'Encerrar Fúria').click()
  await expect(marker(page,1)).not.toHaveAttribute('data-rage','true')
  await marker(page,7).click()
  await button(page,'Amaldiçoar').click()
  await page.locator('.gm-target-tools').getByRole('combobox',{name:'Feitiço'}).selectOption('burn')
  await marker(page,2).click()
  await expect(marker(player,2).locator('.gm-hex')).toBeVisible()
  await capture(info,page,player,'hex')
  await player.reload()
  await backend(player,false)
  await expect(marker(player,2).locator('.gm-hex')).toBeVisible()
  await button(page,'Amaldiçoar · Goblin').click()
  await button(page,'Encerrar Maldição').click()
  await expect(marker(player,2).locator('.gm-hex')).toHaveCount(0)
  await capture(info,page,player,'idle-start')
  await page.waitForTimeout(30000)
  await status(page,'connected')
  await capture(info,page,player,'idle-end')
  await button(player,'Efeitos locais').click()
  const dialog=player.getByRole('dialog',{name:'Efeitos locais'})
  await dialog.getByLabel('Qualidade').selectOption('off')
  await dialog.getByRole('button',{name:'Fechar'}).click()
  await player.emulateMedia({reducedMotion:'reduce',forcedColors:'active',contrast:'more'})
  await page.setViewportSize({width:414,height:800})
  await button(page,'Ferramentas da mesa').click()
  await expect(page.locator('.gm-link-status')).toBeVisible()
  await capture(info,page,player,'narrow-contrast')
  await status(page,'connected')
  expect(issues).toEqual([])
})

test('charged breath, cancellation and a confirmed cone do not duplicate on replay',async({page},info)=>{
  const fixture=battleFixture()
  fixture.hero.ancestry='Draconato'
  fixture.hero.combat!.halfDamageType='cold'
  fixture.hero.combat!.sprite={ancestry:'draken',element:'cold'}
  fixture.encounter.tokens[0].publication={visible:true,showConditions:true,showEffects:true}
  const {player,issues,publicMessages}=await launchPair(page,[],fixture)
  await status(page,'connected')
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  const control=(name:string)=>inspector.getByRole('button',{name,exact:true})
  await marker(page,1).click()
  await control('Preparar sopro').click()
  await expect.poll(()=>JSON.stringify(publicMessages)).toContain('"breathReady":true')
  await player.waitForTimeout(600)
  await capture(info,page,player,'charged')
  await control('Disparar sopro').click()
  const form=inspector.locator('.gm-strike')
  await form.getByRole('button',{name:'Cancelar',exact:true}).click()
  const events=()=>publicMessages.filter((msg:any)=>msg.type==='impact')
  expect(events()).toHaveLength(0)
  await control('Disparar sopro').click()
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await control('Acertou').click()
  await form.getByLabel('Dano informado',{exact:true}).fill('5')
  const seen=await player.evaluateHandle(()=>{
    const ids:number[]=[]
    document.addEventListener('battlefield-impact',e=>ids.push((e as CustomEvent).detail.sequence),true)
    return ids
  })
  await control('Confirmar ataque').click()
  await expect.poll(()=>events().length).toBeGreaterThan(0)
  await capture(info,page,player,'breath')
  await expect(control('Preparar sopro')).toBeVisible()
  await expect.poll(()=>seen.jsonValue()).toHaveLength(events().length)
  const hp=(await savedGmTable(page))!.sessions[0].encounters[0].enemies[0].hp
  expect(hp).toBeLessThan(9)
  const ids=await seen.jsonValue()
  await player.evaluate(event=>{
    const channel=new BroadcastChannel('vagabond-gm-presentation/v1/'+window.name.replace('vagabond-player-view-',''))
    channel.postMessage(event)
    channel.close()
  },events().at(-1))
  await player.waitForTimeout(700)
  expect(await seen.jsonValue()).toEqual(ids)
  expect((await savedGmTable(page))!.sessions[0].encounters[0].enemies[0].hp).toBe(hp)
  await button(page,'Desfazer').click()
  await expect.poll(async()=>(await savedGmTable(page))!.sessions[0].encounters[0].enemies[0].hp).toBe(9)
  expect(issues).toEqual([])
})


test('melee, blocked damage, ranged and lethal strikes preserve hitboxes and undo',async({page},info)=>{
  const fixture=battleFixture()
  fixture.hero.combat!.attacks[0]={names:['Adaga','Dagger'],damage:'d4',range:5,thrown:true}
  fixture.hero.combat!.sprite={ancestry:'human',right:'sword'}
  const {player,issues}=await launchPair(page,[],fixture)
  await status(page,'connected')
  const ids=await player.evaluateHandle(()=>{
    const events:unknown[]=[]
    document.addEventListener('battlefield-impact',e=>events.push((e as CustomEvent).detail),true)
    return events
  })
  const form=page.locator('.gm-strike')
  const hp=async()=>(await savedGmTable(page))!.sessions[0].encounters[0].enemies.map(t=>t.hp)
  const initial=await hp()
  await marker(page,1).click()
  for (const [i,damage] of [1,5,14].entries()) {
    await button(page,'Atacar').click()
    await expect(form.getByLabel('Adicionar alvo')).toHaveValue('creature-1')
    await form.getByRole('button',{name:'Acertou',exact:true}).click()
    await form.getByLabel('Dano informado',{exact:true}).fill(String(damage))
    const bounds=await marker(player,2).boundingBox()
    await form.getByRole('button',{name:/Confirmar ataque/}).click()
    await expect.poll(()=>ids.jsonValue()).toHaveLength(i+1)
    expect((await ids.jsonValue()).at(-1)).toMatchObject(damage===1 ? {result:'contact'}:{hurt:[2],result:'damage'})
    await player.waitForTimeout(210)
    await capture(info,page,player,'strike-'+damage)
    await expect.poll(hp).toEqual([Math.max(0,9-Math.max(0,damage-2)),...initial.slice(1)])
    if(damage<9)expect(await marker(player,2).boundingBox()).toEqual(bounds)
    await button(page,'Desfazer').click()
    await expect.poll(hp).toEqual(initial)
    await marker(page,1).click()
  }
  await selectChoice(page.getByLabel('Ação para consultar'),'throw-0')
  await form.getByLabel('Adicionar alvo').selectOption('creature-2')
  await form.getByRole('button',{name:'Acertou',exact:true}).click()
  await form.getByLabel('Dano informado',{exact:true}).fill('5')
  await form.getByRole('button',{name:/Confirmar ataque/}).click()
  await expect.poll(()=>ids.jsonValue()).toHaveLength(4)
  expect((await ids.jsonValue()).at(-1)).toMatchObject({targets:[3]})
  await capture(info,page,player,'ranged')
  await button(page,'Desfazer').click()
  await expect.poll(hp).toEqual(initial)
  expect(issues).toEqual([])
})

test('shapeshift in both directions hides the swap and restores the original appearance',async({page},info)=>{
  const fixture=castFixture()
  fixture.hero.level=10
  fixture.hero.combat!.spells=['polymorph']
  fixture.hero.combat!.sprite={ancestry:'orc',right:'sword'}
  const {player,issues,publicMessages}=await launchPair(page,[],fixture)
  await status(page,'connected')
  await marker(page,1).click()
  const snapshots=()=>publicMessages.flatMap((data:any)=>data.scene?.tokens?.find((token:any)=>token.id===1)?.sprite ?? [])
  const original=snapshots().at(-1)
  expect(original).toBeTruthy()
  for(const form of ['wolf','original']){
    await button(page,'Mudar de forma').click()
    const dialog=page.getByRole('dialog',{name:'Mudar de forma'})
    await selectChoice(dialog.getByLabel('Forma da fera'),form)
    const start=Date.now()
    await dialog.getByRole('button',{name:form==='wolf'?'Assumir forma':'Voltar à forma original'}).click()
    await expect.poll(()=>snapshots().at(-1)).toEqual(form==='wolf'?expect.objectContaining({id:form}):original)
    for(const frame of [140,360,600,1080]){
      const wait=frame+start-Date.now()
      if(wait>0)await page.waitForTimeout(wait)
      await capture(info,page,player,form+'-'+(Date.now()-start))
    }
    await status(page,'connected')
  }
  expect(issues).toEqual([])
})


test('concealed enemies cannot change public messages, preview or camera',async({browser},info)=>{
  test.setTimeout(150000)
  const snapshots=[]
  for(const present of [false,true]){
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}})
    try{
      const fixture=seed()
      const {encounter}=fixture
      if(!present){
        encounter.tokens=encounter.tokens.filter(t=>t.id!==6)
        encounter.enemies=encounter.enemies.filter(e=>e.id!==5)
      }else{
        encounter.enemies[4].conditions=['burning']
        encounter.enemies[4].notes='PRIVATE-ENEMY'
      }
      const page=await context.newPage()
      const {player,publicMessages,issues}=await launchPair(page,[],fixture)
      await status(page,'connected')
      await marker(page,1).click()
      await button(page,'Conjurar').click()
      await page.locator('.gm-spell-list').getByRole('button',{name:'Congelar',exact:true}).click()
      await page.locator('.gm-cast').getByRole('combobox',{name:/Método de entrega/}).click()
      await page.locator('[data-option-id="cone"]').click()
      await marker(page,3).click()
      await expect(board(player)).toHaveAttribute('data-recipients','2')
      await status(page,'connected')
      const projection=(publicMessages.findLast((s:any)=>s.type==='scene' && s.scene?.cast) as any).scene
      expect(projection.cast.marks).toEqual([2,3])
      expect(projection.tokens.some((t:any)=>t.id===6)).toBe(false)
      expect(JSON.stringify(publicMessages)).not.toMatch(/PRIVATE-|Bat 5|burning/)
      const map=await player.locator('.gm-public-map').boundingBox()
      const aria=await player.locator('.gm-public-map').ariaSnapshot()
      snapshots.push({...projection,sceneId:undefined,map,aria})
      const settings=page.locator('summary[aria-label="Visibilidade da apresentação"]')
      await settings.click()
      const overlays=page.getByRole('checkbox',{name:'Áreas de magia públicas'})
      await overlays.uncheck()
      await expect(board(player)).toHaveAttribute('data-cast','')
      await expect(board(player)).toHaveAttribute('data-recipients','0')
      await overlays.check()
      await expect(board(player)).toHaveAttribute('data-cast','cone')
      await settings.click()
      await page.keyboard.press('Escape')
      await expect(board(player)).toHaveAttribute('data-cast','')
      if(present){
        const command=async(id:number,name:string)=>{
          await marker(page,id).click({button:'right'})
          await page.getByRole('menuitem',{name}).click()
        }
        await command(4,'Ocultar dos jogadores')
        await expect(marker(player,4)).toHaveCount(0)
        for(const id of [4,6]){
          await command(id,'Mostrar aos jogadores')
          await expect(marker(player,id)).toBeVisible()
        }
        await capture(info,page,player,'two-reveals')
        await command(6,'Ocultar dos jogadores')
        await expect(marker(player,6)).toHaveCount(0)
        await player.reload()
        await status(page,'connected')
        await backend(player,false)
        await expect(marker(player,6)).toHaveCount(0)
      }
      expect(issues).toEqual([])
    }finally{await context.close()}
  }
  expect(snapshots[1]).toEqual(snapshots[0])
})


if (process.env.GM_PRESENTATION_MANUAL === '1') test('manual encounter',async({page})=>{
  test.setTimeout(0)
  const {player}=await launchPair(page,[],seed())
  await backend(page,false)
  await backend(player,false)
  await status(page,'connected')
  console.log('Close the GM window to reset this disposable encounter.')
  await page.waitForEvent('close',{timeout:0})
})
