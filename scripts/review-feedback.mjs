import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

// Sample real browser surfaces on a common timebase. Preserve capture times
// for playback at 1x, even when the two windows draw at different rates.
export async function review({p,player,b,mark,context,log,wait,stats,dir,capture,combat,change,selectChoice,gmStorageKey}) {
  const pages = [p,player]
  const sessions = await Promise.all(pages.map(page=>context.newCDPSession(page)))
  const chapters=[]
  const viewer=readFileSync(new URL('./feedback-player.html',import.meta.url),'utf8')
  for(const page of pages)await page.evaluate(()=>{
    const frames=[],impacts=[]
    window.inspection={frames,impacts}
    document.addEventListener('battlefield-impact',e=>impacts.push([Date.now(),e.detail]),true)
    const canvas=document.querySelector('.gm-grid canvas[data-battlefield]')
    if(!canvas?.battlefieldSample)return
    new MutationObserver(()=>{
      const actors={}
      for(const id of [1,2,3,4,5,7,8,9]){
        const {actor,swapped,form,particles}=canvas.battlefieldSample(id)
        if(actor)actors[id]=[actor.x,actor.y,actor.root,actor.center,actor.pixel,actor.glow,actor.texture.slice(0,6),
          actor.marks?.map(m=>[m.kind,m.at.x,m.at.y]),swapped,form,particles]
      }
      frames.push([Date.now(),actors])
    }).observe(canvas,{attributes:true,attributeFilter:['data-draws']})
  })
  const inspect=async()=>Promise.all(pages.map(async(page,i)=>{
    const data=await page.evaluate(()=>window.inspection)
    writeFileSync(dir+'/samples'+i+'.json',JSON.stringify(data))
    log('impacts'+i,data.impacts.map(([,e])=>[e.result,e.damageType,e.targets,e.hurt,e.field?.shape,e.field?.cells.length]))
  }))
  const probe = process.env.REVIEW==='probe'
  const saved=async()=>JSON.parse(await p.evaluate(key=>localStorage.getItem(key),gmStorageKey))
  const pause=ms=>wait(probe?Math.min(ms,420):ms)
  const record=async(title,act)=>{
    log('chapter',title)
    if(probe){await act();return}
    const chapter={title,frames:[[],[]],duration:0}
    const folder='frames/'+chapters.length
    mkdirSync(dir+'/'+folder,{recursive:true})
    const start=Date.now()
    // CDP emits individual JPEG frames with compositor timestamps. Store only
    // the images and their original times, never encode a review video.
    const listeners=sessions.map((session,i)=>({data,metadata,sessionId})=>{
      void session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
      const list=chapter.frames[i]
      const at=Math.max(0,Math.round(metadata.timestamp*1000)-start)
      if(list.length && at-list.at(-1).at<(title==='Idle'?80:30))return
      const src=folder+'/'+i+'-'+list.length+'.jpg'
      writeFileSync(dir+'/'+src,Buffer.from(data,'base64'))
      list.push({at,src})
    })
    await Promise.all(sessions.map(async(session,i)=>{
      session.on('Page.screencastFrame',listeners[i])
      await session.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:title==='Idle'?3:1})
    }))
    try{await pause(310);await act();await pause(320)}finally{
      await Promise.all(sessions.map(async(session,i)=>{
        await session.send('Page.stopScreencast')
        session.off('Page.screencastFrame',listeners[i])
      }))
      chapter.duration=Date.now()-start
      chapters.push(chapter)
      writeFileSync(dir+'/chapters.json',JSON.stringify(chapters))
      writeFileSync(dir+'/index.html',viewer.replace('/*CAPTURES*/[]',JSON.stringify(chapters)))
    }
  }
  const step = async(id,key,delta) => {
    const marker=mark(id)
    const axis=key==='Left'||key==='Right'?'x':'y'
    const next=Number(await marker.getAttribute('data-'+axis))+delta
    await marker.press('Arrow'+key)
    for (const page of pages) await page.locator('.gm-grid [data-token="'+id+'"][data-'+axis+'="'+next+'"]').waitFor({state:'attached',timeout:4500})
    await pause(560)
  }
  const form=p.locator('.gm-strike')
  const inspector=p.getByRole('region',{name:'Participante selecionado'})
  const hit = async () => {
    const hits=form.getByRole('button',{name:'Acertou',exact:true})
    for(const button of await hits.all())await button.click()
    const amount=form.getByLabel('Dano informado',{exact:true})
    for(const field of await amount.all())await field.fill('5')
    await form.getByRole('button',{name:/Confirmar ataque/}).click()
    await pause(1800)
  }
  if(process.env.REVIEW==='swap') {
    await wait(1400)
    await record('Transform',async()=>{
      await change('bat-giant')
      await change('original')
    })
    await inspect()
    return
  }
  if(process.env.REVIEW==='dragon'){
    await mark(2).click()
    await selectChoice(inspector.getByRole('combobox',{name:'Ação para consultar'}),'creature-5')
    await b('Medir direção da área').click()
    const pos=await mark(1).boundingBox()
    await p.mouse.click(pos.x+pos.width/2,pos.y+pos.height/2)
    await wait(600)
    await capture('dragon')
    await record('Dragon',async()=>{
      await b('Reproduzir efeito').click()
      await wait(1700)
    })
    await inspect()
    return
  }
  await pause(1600)
  await stats('',true)
  await record('Idle',async()=>await pause(30000))
  await stats('idle')
  await mark(8).click()
  await record('Rage', async()=>{
    await b('Entrar em Fúria').click()
    await pause(800)
    const pos=await mark(8).boundingBox()
    const x=pos.x+pos.width/2,y=pos.y+pos.height/2
    await p.mouse.move(x,y)
    await p.mouse.down()
    await p.mouse.move(x+pos.width*1.6,y,{steps:10})
    await pause(450)
    assert.equal(await mark(8).getAttribute('data-dragging'),'true')
    assert.equal(await player.locator('.gm-public-marker[data-token="8"]').getAttribute('data-x'),'3')
    await p.keyboard.press('Escape')
    await p.mouse.up()
    await step(8,'Right',1)
    await step(8,'Down',1)
  })
  const guest=await context.newPage()
  await guest.addInitScript(name=>{window.name=name},await player.evaluate(()=>window.name))
  await guest.goto(player.url())
  await guest.locator('.gm-public-marker[data-token="8"]').waitFor({state:'attached'})
  await guest.locator('canvas[data-battlefield=ready]').first().waitFor()
  await guest.screenshot({path:dir+'/late.png'})
  await guest.close()
  await p.bringToFront()
  await record('Return',async()=>{
    await step(8,'Up',-1)
    await step(8,'Left',-1)
    await b('Aumentar zoom').click()
    await b('Girar à direita').click()
    await b('Diminuir zoom').click()
    await pause(420)
    await b('Encerrar Fúria').click()
    await pause(500)
  })
  await mark(7).click()
  await b('Amaldiçoar').click()
  await p.locator('.gm-target-tools').getByRole('combobox',{name:'Feitiço'}).selectOption('burn')
  await record('Hex',async()=>{
    await mark(2).click()
    await pause(900)
    await step(7,'Left',-1)
    await step(7,'Right',1)
    await inspector.getByRole('button',{name:/Amaldiçoar ·/}).click()
    await b('Encerrar Maldição').click()
    await pause(540)
  })
  await mark(9).click()
  await record('Charge',async()=>{
    await b('Preparar sopro').click()
    await pause(2200)
    await step(9,'Left',-1)
    await step(9,'Right',1)
    await pause(1500)
  })
  await b('Disparar sopro').click()
  await form.getByRole('button',{name:'Cancelar',exact:true}).click()
  await b('Disparar sopro').click()
  await b('Medir direção da área').click()
  const pos=await mark(4).boundingBox()
  await p.mouse.click(pos.x+pos.width/2,pos.y+pos.height/2)
  await pause(450)
  await capture('preview')
  for(const id of [3,2])await form.getByLabel('Adicionar alvo').selectOption('creature-'+id)

  await record('Cone',hit)
  assert.deepEqual((await saved()).table.sessions[0].encounters[0].enemies.slice(1,3).map(e=>e.hp),[95,95])
  await stats('statuses')
  await record('Combat',combat)
  await record('Transform',async()=>{
    await change('bat-giant')
    await change('original')
  })
  await p.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  const picker=p.locator('.gm-impact-picker')
  await picker.locator('summary').click()
  await picker.getByRole('checkbox',{name:/Bat 4/}).check()
  await record('Results',async()=>{
    for(const result of ['miss','immune','damage','damage']){
      await picker.getByLabel('Resultado').selectOption(result)
      await picker.getByRole('button',{name:'Exibir efeito'}).click()
      await wait(result==='damage'?310:760)
    }
    await wait(800)
  })
  await p.locator('summary[aria-label="Visibilidade da apresentação"]').click()
  await mark(1).click()
  await b('Atacar').click()
  await mark(5).click()
  await form.getByRole('button',{name:'Acertou',exact:true}).click()
  await form.getByLabel('Dano informado',{exact:true}).fill('110')
  await record('Defeat',async()=>{
    await form.getByRole('button',{name:/Confirmar ataque/}).click()
    await wait(1600)
  })
  assert.equal((await saved()).table.sessions[0].encounters[0].enemies[3].hp,0)
  await inspect()
  await player.reload()
  await player.locator('canvas[data-battlefield=ready]').first().waitFor()
  await capture('reconnect')
  for(const id of [2,1]) {
    await selectChoice(p.locator('.gm-session-control [role=combobox]').nth(1),String(id))
    await wait(950)
    await capture('scene'+id)
  }
  assert.equal(await player.locator('.gm-public-marker[data-token="6"]').count(),0)
  await stats('switch')
}
