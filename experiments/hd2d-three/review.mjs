
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const url=process.env.STUDY_URL ?? 'http://127.0.0.1:5186/'
const output=process.env.STUDY_OUTPUT ?? fileURLToPath(new URL('./evidence/illustrated',import.meta.url))
const viewport={width:1440,height:900}
const environments=['iceCave','tavern','crossing','sailingShip']
const errors=[]
await mkdir(output,{recursive:true})
const browser=await chromium.launch({
  headless:process.env.STUDY_HEADED!=='1',
  args:['--enable-gpu','--enable-precise-memory-info'],
})
const system=await browser.newBrowserCDPSession()
const hw=await system.send('SystemInfo.getInfo')
const measurements={browser:browser.version(),viewport,gpu:hw.gpu,cases:[],parity:{},profile:[],demos:{},errors}
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]
function stats(values) {
  return {fps:1000*values.length/values.reduce((a,b)=>a+b,0),p50:percentile(values,.5),
    p95:percentile(values,.95),p99:percentile(values,.99),frames:values.length}
}

function watch(page){
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{
    if(message.type()==='error')errors.push(message.text())
  })
  page.on('response',async response=>{
    if(!/\/(environment|miniatures|assets)\//.test(response.url()))return
    // A validated cache entry reuses the already decoded response body.
    if(response.status()===304)return
    const type=await response.headerValue('content-type')
    if(!response.ok() || type?.includes('text/html'))errors.push('Invalid asset '+response.url())
  })
}

async function start(page,path) {
  await page.goto(new URL(path,url).href)
  await page.waitForFunction(()=>window.study?.ready()||window.study?.failure?.(),{},{timeout:30000})
  const startup=await page.evaluate(()=>{
    if(study.failure?.())throw Error(study.failure())
    const resources=performance.getEntriesByType('resource')
    const gl=document.querySelector('#scene')?.getContext('webgl2')
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      ms:study.phases?.().ready??study.art?.()?.ready??performance.now(),
      js:resources.filter(r=>r.name.endsWith('.js')).reduce((n,r)=>n+r.decodedBodySize,0),
      images:resources.filter(r=>/\.(webp|png|jpg)$/.test(r.name)).reduce((n,r)=>n+r.decodedBodySize,0),
      webgl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
      phases:study.phases?.(),assetAudit:study.art?.(),
    }
  })
  return startup
}

async function bench(context,name,path,cpuRate=1) {
  const page=await context.newPage()
  watch(page)
  const session=await context.newCDPSession(page)
  await session.send('Performance.enable')
  await session.send('Network.setCacheDisabled',{cacheDisabled:true})
  if(cpuRate>1) await session.send('Emulation.setCPUThrottlingRate',{rate:cpuRate})
  const startup=await start(page,path)
  const result=await page.evaluate(async ()=>{
    const study=window.study, board=study.board()
    const base=study.point()
    if(!base) throw Error('Benchmark has no torchbearer')
    const open=({x,y})=>!board.tokens.some(t=>t.id!==base.id && x>=t.x && y>=t.y && x<t.x+(t.width??1) && y<t.y+(t.height??1))
    const neighbor=[{x:base.x+1,y:base.y},{x:base.x-1,y:base.y},{x:base.x,y:base.y-1},{x:base.x,y:base.y+1}]
      .find(p=>p.x>=0 && p.y>=0 && p.x<board.grid.columns && p.y<board.grid.rows && open(p)) ?? {x:base.x,y:base.y}
    const cellPx=innerWidth/board.grid.columns
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const sample=async(n,operation)=>{
      const times=[]
      let last=await frame()
      for(let i=0;i<n;i++){
        operation(i)
        const now=await frame()
        times.push(now-last);last=now
      }
      return times
    }
    study.setScale(cellPx*1.35)
    study.center()
    await frame()
    const panScale=study.scale()
    const pan=await sample(72,i=>study.pan(Math.cos(i/6)*3.2,Math.sin(i/9)*2))
    const zoom=await sample(54,i=>study.setScale(cellPx*(1.18+.16*Math.sin(i/6))))
    const move=await sample(54,i=>{
      if(i%3) return
      const position=i%6===0?neighbor:base
      study.move(position.x,position.y)
    })
    return {pan,zoom,move,neighbor,base:{x:base.x,y:base.y},panScale,actors:board.tokens.filter(t=>t.sprite).length}
  })
  await page.waitForTimeout(300)
  const last=await page.evaluate(()=>study.statistics?.())
  const metrics=()=>session.send('Performance.getMetrics').then(r=>Object.fromEntries(r.metrics.map(e=>[e.name,e.value])))
  const before=await metrics()
  await page.waitForTimeout(1400)
  const after=await metrics()
  const draws=await page.evaluate(()=>study.statistics?.().drawCount)
  measurements.cases.push({name,startup,cpuRate,viewport:page.viewportSize(),actors:result.actors,panScale:result.panScale,movePair:[result.base,result.neighbor],
    pan:stats(result.pan),zoom:stats(result.zoom),move:stats(result.move),
    heapBytes:after.JSHeapUsedSize,nodes:after.Nodes,
    idle:{seconds:after.Timestamp-before.Timestamp,taskMs:(after.TaskDuration-before.TaskDuration)*1000,
      draws:last?draws-last.drawCount:undefined},renderer:last&&{calls:last.calls,textures:last.textures}})
  console.log(name, 'ready',Math.round(startup.ms),'ms', 'FPS',...[result.pan,result.zoom,result.move].map(v=>stats(v).fps.toFixed(1)))
  await page.close()
}

async function captureComparison(page,key,light='dusk',art='b') {
  await page.goto(new URL('compare.html?scene='+key+'&light='+light+'&art='+art,url).href)
  await page.waitForFunction(()=>window.comparison,{},{timeout:30000})
  const result=await page.evaluate(()=>{
    const views=window.comparison.views
    return {
      same:JSON.stringify(views[0].board())===JSON.stringify(views[1].board()),
      scale:views.map(v=>v.scale()),assets:views.map(v=>v.art()),
      grid:views.map(v=>v.board().grid.visible),
      tokens:views[0].board().tokens.length,
      actors:views[0].board().tokens.filter(t=>t.sprite).length,
      props:views[0].board().tokens.filter(t=>t.scenery).length,
      sources:[
        ...views[0].board().tokens.flatMap(t=>(t.lights??[]).filter(l=>l.on).map(l=>({id:t.id,source:l.id}))),
        ...(views[0].board().lighting.points??[]),
      ],
    }
  })
  if(!result.same||Math.abs(result.scale[0]-result.scale[1])>.55)throw Error('Paired data or scale does not match: '+key)
  measurements.parity[key+' '+light+' '+art]=result
  await page.screenshot({path:join(output,key+'-'+light+'-'+art+'.png')})
}

async function record(key,path,perform){
  const recording=await browser.newContext({viewport:{width:1280,height:780},recordVideo:{dir:output,size:{width:1280,height:780}}})
  const demo=await recording.newPage()
  watch(demo)
  let result
  try{
    await start(demo,path)
    result=await perform(demo)
  }finally{
    const video=demo.video()
    await recording.close()
    await video.saveAs(join(output,key+'.webm'))
    await video.delete()
  }
  measurements.demos[key]=result
}

async function moves(page,count,interval=480){
  await page.locator('#tour').click()
  return page.evaluate(async ([count,interval])=>{
    const frames=[]
    for(let i=0;i<count;i++){
      frames.push(study.actors())
      await new Promise(resolve=>setTimeout(resolve,interval))
    }
    return frames
  },[count,interval])
}

try {
  const desktop=await browser.newContext({viewport})
  const page=await desktop.newPage()
  watch(page)
  if(process.env.STUDY_SKIP_STILLS!=='1') {
    for(const key of environments) await captureComparison(page,key)
    for(const light of ['day','dark']) for(const key of ['iceCave','tavern']) await captureComparison(page,key,light)
    await captureComparison(page,'iceCave','dusk','a')
    await start(page,'?scene=sanctuary&grid=1')
    const point=await page.evaluate(()=>study.pixel(11,8))
    const canvas=await page.locator('#scene').boundingBox()
    await page.mouse.click(canvas.x+point.x,canvas.y+point.y)
    if(!(await page.locator('#status').textContent()).includes('12, 9')) throw Error('Bridge cell did not pick on its raised surface')
    await page.locator('#area').click()
    await page.screenshot({path:join(output,'sanctuary-grid.png')})
  }
  await page.close()
  if(process.env.STUDY_SKIP_BENCH!=='1') {
    for(const key of [...environments,'tavern dense']) {
      const environment=key.split(' ')[0],dense=key.endsWith('dense')?'&dense=1':''
      for(const [name,path] of [['current','baseline.html'],['B','./']]){
        await bench(desktop,name+' '+key,path+'?scene='+environment+'&light=dusk&grid=0'+dense)
      }
      const [legacy,candidate]=measurements.cases.slice(-2)
      if(legacy.actors!==candidate.actors || Math.abs(legacy.panScale-candidate.panScale)>.55
        || JSON.stringify(legacy.movePair)!==JSON.stringify(candidate.movePair)) throw Error('Benchmark workload mismatch for '+key)
    }
    for (const [name,path] of [['current','baseline.html'],['B','./']]) {
      const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
      await bench(phone,name+' ice cave mobile',path+'?scene=iceCave&light=dusk&grid=0',4)
      await phone.close()
    }
    for(let trial=0;trial<3;trial++){
      const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
      const probe=await phone.newPage()
      watch(probe)
      const session=await phone.newCDPSession(probe)
      await session.send('Emulation.setCPUThrottlingRate',{rate:4})
      await session.send('Network.setCacheDisabled',{cacheDisabled:true})
      measurements.profile.push(await start(probe,'?scene=iceCave'+(trial===2?'&profile=1':'')))
      if(trial===0)await probe.screenshot({path:join(output,'phone-emulation.png')})
      await phone.close()
    }
  }
  await desktop.close()
  if(process.env.STUDY_RECORD==='1') {
    await record('dark-tavern','?scene=tavern&light=dark&grid=0',async page=>{
      const frames=await moves(page,16)
      const positions=frames.map(frame=>frame.find(actor=>actor.role==='torch'))
      const start=positions[0]
      if(!positions.some(p=>Math.hypot(p.x-start.x,p.z-start.z)>.9)) throw Error('Tavern torchbearer did not move')
      await page.evaluate(()=>study.select(8,3))
      await page.locator('#fire').click()
      await page.waitForTimeout(1250)
      return {torchPositions:positions,fireCell:[8,3]}
    })
    await record('river-trail','?scene=crossing&light=day&grid=0',async page=>{
      const frames=await moves(page,16)
      const behindTree=frames.some(frame=>frame.some(actor=>Math.abs(actor.x-10)<.2 && actor.z>5.28 && actor.z<6.12))
      if(!behindTree) throw Error('The artist route did not pass behind the oak')
      return {behindTree,actorPaths:frames}
    })
    await record('stairs-pit-water-weapon','?scene=sanctuary&light=dusk&grid=0',async page=>{
      const frames=await moves(page,28)
      const [bran,fia,harpy]=[0,1,2].map(i=>frames.map(frame=>frame[i]))
      const result={
        highestBran:Math.max(...bran.map(p=>p.y)),lowestBran:Math.min(...bran.map(p=>p.y)),
        lowestFia:Math.min(...fia.map(p=>p.y)),lowestHarpy:Math.min(...harpy.map(p=>p.y)),
        highestFia:Math.max(...fia.map(p=>p.y)),maxHarpyX:Math.max(...harpy.map(p=>p.x)),
      }
      if(result.highestBran<.8||result.lowestBran>-.6||result.lowestFia>-.55||result.lowestHarpy<1.4||result.highestFia<.19||result.maxHarpyX<13){
        throw Error('Interaction course missed a route condition')
      }
      return result
    })
    await record('crowded-encounter','?scene=tavern&dense=1&light=dusk&grid=0',async page=>{
      const frames=await moves(page,15)
      const movers=frames[0].filter((p,i)=>frames.some(f=>Math.hypot(f[i].x-p.x,f[i].z-p.z)>.6))
      if(movers.length<4)throw Error('Crowd recording did not animate enough participants')
      return {actors:frames[0].length,moving:movers.length}
    })
  }
} finally {
  await writeFile(join(output,'measurements.json'),JSON.stringify(measurements,null,2))
  await browser.close()
}
if(errors.length) throw Error(errors.join('\n'))
