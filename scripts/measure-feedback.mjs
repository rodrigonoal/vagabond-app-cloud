// node --import tsx scripts/measure-feedback.mjs <run> <preview port> [extra enemies] [idle seconds]
import { chromium } from 'playwright'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { feedbackFixture } from '../tests/fixtures/gm-feedback.ts'
import { selectChoice } from '../tests/e2e/selection.ts'
const [name,port='4311',extra='0',idle='30'] = process.argv.slice(2)
const dir='node_modules/.cache/feedback/'+name
mkdirSync(dir,{recursive:true})
const log=(op,data)=>{const entry=JSON.stringify({op,ms:Date.now(),data})
  console.log(entry);appendFileSync(dir+'/results.jsonl',entry+'\n')}
const table=feedbackFixture(+extra,!process.env.REVIEW)
if(process.env.REVIEW==='dragon'){
  const encounter=table.sessions[0].encounters[0]
  Object.assign(encounter.enemies[0],{profileId:'dragon-hatchling',name:'Dragon hatchling'})
  encounter.tokens.find(t=>t.id===2).name='Dragon hatchling'
}
const backup=gmBackup(table)
if(!readGmBackup(backup)) throw Error('Invalid encounter')
const browser=await chromium.launch({channel:'chromium',args:['--enable-precise-memory-info','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
const context=await browser.newContext({baseURL:'http://127.0.0.1:'+port, viewport:{width:1440,height:900},deviceScaleFactor:1})
context.setDefaultTimeout(18000)
context.on('weberror',e=>log('error',e.error().message))
const install=([key,data])=>{
  if(location.protocol!=='http:'||window.sample)return
  if(key&&!localStorage.getItem(key))localStorage.setItem(key,data)
  window.gmTraceEnabled=true
  let commits=0,sent=0,bytes=0
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,renderers:new Map(),inject:()=>1,onCommitFiberRoot:()=>commits++,onCommitFiberUnmount(){}}
  const send=BroadcastChannel.prototype.postMessage
  BroadcastChannel.prototype.postMessage=function(msg){sent++;bytes+=JSON.stringify(msg).length;return send.call(this,msg)}
  let paint=[]
  if(PerformanceObserver.supportedEntryTypes.includes('event')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(e.interactionId && ['keydown','pointerdown','click'].includes(e.name))
        paint.push([e.interactionId,e.name,e.duration])
    }).observe({type:'event',durationThreshold:16})
  }
  let long=[],poses=[],latency=[],draws=[],pending,previous=0
  new PerformanceObserver(list=>{for(const t of list.getEntries())long.push([t.startTime,t.duration])}).observe({type:'longtask'})
  for(const name of ['keydown','pointerdown','pointermove']) addEventListener(name,e=>{
    if((e.buttons||name==='keydown')&&e.target.closest?.('.gm-grid'))pending??=performance.now()
  },true)
  new MutationObserver(list=>{
    for(const {target,attributeName} of list){
      if(attributeName==='data-idle-pose')poses.push([performance.now(),target.dataset.token,target.dataset.idlePose??'-'])
      else if(target.matches('.gm-grid canvas[data-battlefield]')){
        const t=performance.now()
        if(previous)draws.push(t-previous)
        previous=t
        if(pending){latency.push(t-pending);pending=undefined}
      }
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-idle-pose','data-draws']})
  window.sample=()=>{
    const {counts,stats,events}=window.gmTrace?.()??{}
    const result={counts,stats,paint,long,poses,draws,latency,events,commits,sent,bytes,hidden:document.hidden}
    paint=[];poses=[];long=[];draws=[];latency=[];previous=0;pending=undefined;sent=commits=bytes=0
    return result
  }
}
await context.addInitScript(install,[gmStorageKey,backup])
const p=await context.newPage()
const b=name=>p.getByRole('button',{name,exact:true}).first()
const mark=id=>p.locator('.gm-grid button[data-token="'+id+'"]')
const wait=ms=>p.waitForTimeout(ms)
let player
const views=()=>player&&!player.isClosed()?[p,player]:[p]
const capture=async label=>Promise.all(views().map((page,i)=>page.screenshot({path:dir+'/'+label+i+'.png'})))
const stats=async(label,clear=false)=>{
  for (const [i,page] of views().entries()){
    const data=await page.evaluate(()=>window.sample())
    if(clear)continue
    const cdp=await context.newCDPSession(page)
    data.dom=await cdp.send('Memory.getDOMCounters')
    data.heap=(await cdp.send('Runtime.getHeapUsage')).usedSize
    await cdp.detach()
    writeFileSync(dir+'/'+label+i+'.json',JSON.stringify(data))
    const {counts,stats,long,poses,draws,latency,commits,sent,bytes,hidden,heap,dom}=data
    const q=v=>{v.sort((a,b)=>a-b);return [v.length,...[.5,.95,.99].map(k=>+(v[Math.floor(k*v.length)]||0).toFixed(2))]}
    log(label+i,{counts,stats,commits,sent,bytes,hidden,heap,dom,draws:q(draws),latency:q(latency),poses:poses.length,blinks:poses.filter(x=>x[2].includes('blink')).length,long:long.map(x=>Math.round(x[1]))})
  }
}
async function open(){
  if(player)await player.close()
  ;[player]=await Promise.all([context.waitForEvent('page'),b('Exibir aos jogadores').click()])
  await player.locator('.gm-public-marker[data-token="1"]').waitFor({state:'attached',timeout:45000})
  await player.locator('canvas[data-battlefield=ready]').first().waitFor()
  log('player',await player.evaluate(()=>[location.pathname,typeof window.sample,typeof window.gmTrace,document.hidden]))
  if(!await player.evaluate(()=>!!window.gmTrace)){
    await player.addInitScript(install,[])
    await player.goto(player.url()+'&gmTrace=1')
    await player.locator('canvas[data-battlefield=ready]').first().waitFor()
    if(!await player.evaluate(()=>!!window.sample))await player.evaluate(install,[])
  }
  await p.bringToFront()
}
async function move(i) {
  const dx=i%2?-1:1,expected=dx===1?5:4
  const actor=mark(1)
  if(i%4>1)await actor.press(dx===1?'ArrowRight':'ArrowLeft')
  else {
    const r=await actor.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x+dx*r.width,y,{steps:6});await p.mouse.up()
  }
  await p.locator('.gm-marker[data-token="1"][data-x="'+expected+'"]').waitFor({state:'attached',timeout:6000})
  if(player)await player.locator('.gm-public-marker[data-token="1"][data-x="'+expected+'"]').waitFor({state:'attached',timeout:8000})
  if(player&&await player.locator('.gm-public-marker[data-token="6"]').count())throw Error('private actor')
  await wait(450)
}
async function combat(){
  await mark(1).click()
  await b('Conjurar').click()
  await p.locator('.gm-spell-list').getByRole('button',{name:'Relâmpago'}).click()
  await mark(2).click()
  await p.locator('.gm-cast [data-result=pass]').click()
  const a=p.locator('.gm-cast input[type=number]')
  await a.fill('1');await a.press('Enter')
  await p.locator('.gm-cast').waitFor({state:'detached'})
  await wait(700)
  await mark(1).click()
  await b('Atacar').click()
  await mark(5).click()
  const form=p.locator('.gm-strike')
  await form.getByRole('button',{name:'Acertou',exact:true}).click()
  await form.getByLabel('Dano informado',{exact:true}).fill('2')
  await form.getByRole('button',{name:/Confirmar ataque/}).click()
  await wait(750)
}
async function change(form) {
  await mark(1).click()
  await b('Mudar de forma').click()
  const dialog=p.getByRole('dialog',{name:'Mudar de forma'})
  await selectChoice(dialog.getByRole('combobox',{name:'Forma da fera'}),form)
  await dialog.getByRole('button',{name:form==='original'?'Voltar à forma original':'Assumir forma'}).click()
  await wait(1300)
}
// Profile separately so timer queries and CPU sampling don't contaminate acceptance runs.
async function profile(page){
  const session=await context.newCDPSession(page)
  await session.send('Profiler.enable')
  await session.send('Profiler.start')
  await page.evaluate(()=>{
    const canvas=document.querySelector('.gm-grid canvas[data-battlefield]')
    const gl=canvas.getContext('webgl2')
    const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    if(!timer)return
    const raf=window.requestAnimationFrame.bind(window)
    const samples=[],pending=[]
    window.profileGPU=samples
    window.requestAnimationFrame=fn=>raf(time=>{
      const q=pending[0]
      if(q&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
        if(!gl.getParameter(timer.GPU_DISJOINT_EXT))samples.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
        gl.deleteQuery(pending.shift())
      }
      if(pending.length>=12)return fn(time)
      const query=gl.createQuery()
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
      const before=canvas.dataset.draws
      try{fn(time)}finally{
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        if(before!==canvas.dataset.draws)pending.push(query)
        else gl.deleteQuery(query)
      }
    })
  })
  return async key=>{
    const {profile}=await session.send('Profiler.stop')
    writeFileSync(dir+'/'+key+'.cpuprofile',JSON.stringify(profile))
    const times=await page.evaluate(()=>window.profileGPU)
    writeFileSync(dir+'/'+key+'-gpu.json',JSON.stringify(times??[]))
    await session.detach()
  }
}
async function run(label) {
  await wait(2500)
  await capture(label)
  const profiles=process.env.FEEDBACK_PROFILE?await Promise.all(views().map(profile)):[]
  await stats('',true)
  await wait(1000*Number(idle))
  await stats(label+'-idle')
  await mark(1).click()
  for(let i=0;i<8;i++)await move(i)
  await stats(label+'-move')
  await combat();await combat()
  await change('bat-giant');await change('original')
  await stats(label+'-combat')
  await Promise.all(profiles.map((stop,i)=>stop(label+i)))
}
try {
  await p.goto('/mesa-local/gm?gmTrace=1')
  await mark(1).waitFor({timeout:45000})
  await b('Diorama').click()
  await p.locator('canvas[data-battlefield=ready]').first().waitFor()
  log('machine',{cpu:cpus()[0].model,version:browser.version(),extra,device:await p.evaluate(()=>{
    const gl=document.querySelector('canvas[data-battlefield]').getContext('webgl2')
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),devicePixelRatio]
  })})
  if (process.env.REVIEW) {
    await open()
    const {review} = await import('./review-feedback.mjs')
    await review({p,player,b,mark,context,log,wait,stats,dir,capture,combat,change,selectChoice,gmStorageKey})
  } else if (process.env.NAVIGATION) {
    await open()
    await wait(2200)
    await stats('',true)
    await mark(8).click()
    await b('Inspetor').click()
    await b('Inspetor').click()
    for(let i=0;i<4;i++)await b('Aumentar zoom').click()
    await b('Deslocar vista').click()
    const viewport=p.locator('.gm-map-scroll').first()
    const rect=await viewport.boundingBox()
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    await p.mouse.move(x,y)
    await p.mouse.down()
    await p.mouse.move(x-100,y-72,{steps:10})
    await p.mouse.up()
    await b('Girar à direita').click()
    await b('Girar à esquerda').click()
    await wait(500)
    await capture('camera')
    await stats('camera')
    for(let i=0;i<3;i++){
      for(const id of [2,1]){
        await selectChoice(p.locator('.gm-session-control [role=combobox]').nth(1),String(id))
        await wait(900)
      }
      await stats('switch'+i)
    }
    await player.close()
    await p.getByRole('link',{name:'Ficha',exact:true}).first().click()
    await p.locator('.gm-grid canvas').waitFor({state:'hidden'})
    await wait(650)
    log('parked',await p.evaluate(()=>window.gmTrace?.().counts))
  } else if (process.env.SOAK) {
    await open()
    await wait(3000)
    await stats('',true)
    const start=Date.now()
    const duration=30*60*1000
    await wait(30000)
    await stats('start')
    for(let i=0;i<96;i++){
      await move(i)
      if(i%8===7) {
        await combat()
        if(i%24===23) {
          await change('bat-giant')
          await change('original')
        }
        await stats('round'+(i+1)/8)
        if(i===47 || i===79)await open()
      }
      if(i===20||i===60)await b('Tática').click()
      if(i===34||i===78)await b('Diorama').click()
      await wait(Math.max(0,start+30000+(duration-30000)*(i+1)/96-Date.now()))
    }
    await stats('finish')
    log('soak',{duration:Date.now()-start,movements:96,casts:12,attacks:12,changes:8})
  } else {
    if(!process.env.PAIR_ONLY)await run('solo')
    await open()
    await run('pair')
    await open()
    await wait(1500)
    await stats('reopened')
  }
  log('done',true)
} catch(e){await capture('failed');log('stopped',String(e));process.exitCode=1}
finally{await browser.close()}
