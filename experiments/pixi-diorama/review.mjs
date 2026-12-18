
import {chromium} from '@playwright/test'
import {PNG} from 'pngjs'
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const pixi=process.env.PIXI_URL??'http://127.0.0.1:5199/'
const reference=process.env.REFERENCE_URL??'http://127.0.0.1:5187/'
const output=process.env.STUDY_OUTPUT??fileURLToPath(new URL('./evidence/',import.meta.url))
const viewport={width:1440,height:900}
const environments=['iceCave','tavern','crossing','sailingShip']
const cases=['current','three','pixi']
const errors=[]
const browser=await chromium.launch({args:['--enable-gpu','--enable-precise-memory-info']})
const gpu=(await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu
const result={viewport,mobile:{width:390,height:844,deviceScaleFactor:2,cpuThrottle:4},gpu,browser:browser.version(),
  bytes:'Resource Timing decoded sizes omit Pixi worker image fetches. pixiStaticBytes counts the six texture files and room JSON on disk.',
  parity:{},cases:[],demos:{},errors}
await mkdir(output,{recursive:true})

function watch(page){
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{
    if(message.type()==='error'||/GL_INVALID|shader.+failed/i.test(message.text()))errors.push(message.text())
  })
  page.on('response',async response=>{
    if(response.status()===304)return
    if(!response.ok()&&/\.(js|png|json|webp)$/.test(response.url()))errors.push('Asset '+response.status()+' '+response.url())
  })
}

function address(engine, scene, options=''){
  return new URL((engine==='current'?'baseline.html':'./')+'?compare=1&grid=0&scene='+scene+options,
    engine==='pixi'?pixi:reference).href
}

async function start(page,url){
  await page.goto(url)
  await page.waitForFunction(()=>window.study?.ready()||window.study?.failure?.(),{},{timeout:30000})
  const startup=await page.evaluate(()=>{
    if(study.failure?.())throw Error(study.failure())
    const gl=document.querySelector('canvas')?.getContext('webgl2')
    const label=gl?.getExtension('WEBGL_debug_renderer_info')
    const items=performance.getEntriesByType('resource')
    const size=(pattern)=>items.filter(resource=>pattern.test(resource.name)).reduce((n,r)=>n+r.decodedBodySize,0)
    return {
      ms:study.phases?.().ready??study.art?.()?.ready??performance.now(),
      jsBytes:size(/\.js$/),imageBytes:size(/\.(png|webp|jpg)$/),totalBytes:items.reduce((n,r)=>n+r.decodedBodySize,0),
      backend:label?gl.getParameter(label.UNMASKED_RENDERER_WEBGL):null,
      phases:study.phases?.(),assets:study.art?.(),
    }
  })
  return startup
}

function comparePixels(a,b){
  if(a.width!==b.width||a.height!==b.height)throw Error('Pixel comparison viewport mismatch')
  let unequal=0,large=0,total=0
  for(let i=0;i<a.data.length;i+=4){
    const r=Math.abs(a.data[i]-b.data[i]),g=Math.abs(a.data[i+1]-b.data[i+1]),v=Math.abs(a.data[i+2]-b.data[i+2])
    if(r+g+v)unequal++
    if(Math.max(r,g,v)>8)large++
    total+=r+g+v
  }
  const pixels=a.width*a.height
  return {pixels,unequal,large,meanRgb:total/(pixels*3)}
}

async function stills(context,scene,light='dusk',dense=false){
  const suffix='&light='+light+(dense?'&dense=1':'')
  const name=scene+'-'+light+(dense?'-dense':'')
  const node=await context.newPage()
  watch(node)
  const snapshots={}
  for(const engine of cases){
    await start(node,address(engine,scene,suffix))
    await node.evaluate(()=>{study.setScale(54);study.center()})
    await node.waitForTimeout(380)
    snapshots[engine]=await node.evaluate(()=>({scale:study.scale(),board:study.board(),assets:study.art?.()}))
    await node.screenshot({path:join(output,name+'-'+engine+'.png')})
  }
  const boards=cases.map(engine=>JSON.stringify(snapshots[engine].board))
  // B can clamp zoom above the native bake scale in a full desktop window.
  // Its three-way screenshot is calibrated separately inside equal panes.
  if(new Set(boards).size!==1||['current','pixi'].some(engine=>Math.abs(snapshots[engine].scale-54)>.56))throw Error('Scene data or scale differs: '+name)
  const baked=PNG.sync.read(await readFile(new URL('./generated/'+name+'/reference.png',import.meta.url)))
  const original=PNG.sync.read(await readFile(join(output,name+'-current.png')))
  const candidate=PNG.sync.read(await readFile(join(output,name+'-pixi.png')))
  result.parity[name]={
    participants:snapshots.pixi.board.tokens.filter(t=>t.sprite).length,
    scenery:snapshots.pixi.board.tokens.filter(t=>t.scenery).length,
    sameScene:true,scale:54,live:comparePixels(original,candidate),sameBake:comparePixels(baked,candidate),
  }
  console.log(name,result.parity[name])
  if(result.parity[name].sameBake.meanRgb>1.0)throw Error('Pixi artwork drifted at native scale: '+name)

  await node.goto(new URL('compare.html?scene='+scene+'&light='+light+'&reference='+encodeURIComponent(reference),pixi).href)
  const frames=[]
  for(const engine of cases) {
    await node.locator('#'+engine).waitFor()
    const frame=await node.locator('#'+engine).elementHandle().then(el=>el.contentFrame())
    if(!frame)throw Error('Comparison iframe unavailable')
    await frame.waitForFunction(()=>window.study?.ready(),{},{timeout:30000})
    frames.push(frame)
    if(dense){
      await frame.goto(address(engine,scene,suffix))
      await frame.waitForFunction(()=>window.study?.ready(),{},{timeout:30000})
    }
  }
  let scale=Math.min(...await Promise.all(frames.map(f=>f.evaluate(()=>study.scale()))))
  const align=()=>Promise.all(frames.map(f=>f.evaluate(value=>{study.setScale(value);study.center()},scale)))
  await align()
  await node.waitForTimeout(380)
  let actual=await Promise.all(frames.map(f=>f.evaluate(()=>study.scale())))
  if(Math.max(...actual)-Math.min(...actual)>.56){
    scale=Math.max(...actual)
    await align()
    await node.waitForTimeout(260)
    actual=await Promise.all(frames.map(f=>f.evaluate(()=>study.scale())))
  }
  if(Math.max(...actual)-Math.min(...actual)>.56)throw Error('Side-by-side scale differs: '+name)
  result.parity[name].pairedScale=actual
  await node.screenshot({path:join(output,name+'-comparison.png')})
  await node.close()
}

function percentile(values,rate){
  return [...values].sort((a,b)=>a-b)[Math.ceil(rate*values.length)-1]
}
function summarize(values){
  return {fps:1000*values.length/values.reduce((a,b)=>a+b,0),p50:percentile(values,.5),
    p95:percentile(values,.95),p99:percentile(values,.99),samples:values.length}
}

async function bench(context,engine,scene,{dense=false,emulated=false,extra=''}={}){
  const page=await context.newPage()
  watch(page)
  const cdp=await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  if(emulated)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  const startup=await start(page,address(engine,scene,(dense?'&dense=1':'')+extra))
  if(engine==='pixi'){
    const fixture=scene+'-dusk'+(dense?'-dense':'')
    const files=['floor.png','actors.png','masks.png','torch-off.png','light-field.png','blade.png','room.json']
    const sizes=await Promise.all(files.map(name=>stat(new URL('./generated/'+fixture+'/'+name,import.meta.url))))
    startup.pixiStaticBytes=sizes.reduce((total,file)=>total+file.size,0)
  }
  const sample=await page.evaluate(async ()=>{
    const board=study.board()
    const from=study.point()
    const free=(x,y)=>x>=0&&y>=0&&x<board.grid.columns&&y<board.grid.rows&&!board.tokens.some(t=>t.id!==from.id&&(t.sprite||t.terrain==='wall')&&
      x>=t.x&&y>=t.y&&x<t.x+(t.width??1)&&y<t.y+(t.height??1))
    const to=[{x:from.x+1,y:from.y},{x:from.x-1,y:from.y},{x:from.x,y:from.y-1},{x:from.x,y:from.y+1}].find(p=>free(p.x,p.y))??{x:from.x,y:from.y}
    const cell=innerWidth/board.grid.columns
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const timings=async (n,operation)=>{
      const result=[]
      let then=await frame()
      for(let i=0;i<n;i++){
        operation(i)
        const now=await frame()
        result.push(now-then);then=now
      }
      return result
    }
    study.setScale(cell*1.33);study.center()
    await frame()
    const scale=study.scale()
    const pan=await timings(72,i=>study.pan(Math.cos(i/6)*3.2,Math.sin(i/9)*2))
    const zoom=await timings(54,i=>study.setScale(cell*(1.18+.16*Math.sin(i/6))))
    study.move(to.x,to.y)
    await frame()
    await frame()
    const motion=await timings(54,i=>{
      if(i%3===0){const p=i%6===0?to:from;study.move(p.x,p.y)}
    })
    return {pan,zoom,motion,scale,actors:board.tokens.filter(t=>t.sprite).length,pair:[{x:from.x,y:from.y},to]}
  })
  await page.waitForTimeout(420)
  const metrics=()=>cdp.send('Performance.getMetrics').then(r=>Object.fromEntries(r.metrics.map(e=>[e.name,e.value])))
  const before=await metrics()
  const a=await page.evaluate(()=>study.statistics?.()?.draws??study.statistics?.()?.drawCount)
  await page.waitForTimeout(1000)
  const after=await metrics()
  const b=await page.evaluate(()=>study.statistics?.()?.draws??study.statistics?.()?.drawCount)
  const entry={engine,scene,dense,emulated,extra,startup,actors:sample.actors,scale:sample.scale,pair:sample.pair,
    pan:summarize(sample.pan),zoom:summarize(sample.zoom),move:summarize(sample.motion),
    heapBytes:after.JSHeapUsedSize,nodes:after.Nodes,
    idle:{taskMs:(after.TaskDuration-before.TaskDuration)*1000,draws:a==null?null:b-a}}
  result.cases.push(entry)
  console.log(engine,scene,dense?'dense':'',emulated?'mobile':'',extra,Math.round(startup.ms)+'ms',
    [entry.pan,entry.zoom,entry.move].map(v=>v.fps.toFixed(1)).join('/'))
  await page.close()
  return entry
}

function verify(entry){
  if(new Set(entry.map(e=>e.actors)).size!==1||
    new Set(entry.map(e=>JSON.stringify(e.pair))).size!==1||
    Math.max(...entry.map(e=>e.scale))-Math.min(...entry.map(e=>e.scale))>.56)throw Error('Unequal timing workload')
}

async function record(key,scene,suffix,play){
  const context=await browser.newContext({viewport:{width:1280,height:780},recordVideo:{dir:output,size:{width:1280,height:780}}})
  const page=await context.newPage()
  watch(page)
  const url=new URL('./?scene='+scene+suffix,pixi).href
  try{
    await start(page,url)
    result.demos[key]=await play(page)
  }finally{
    const video=page.video()
    await context.close()
    await video.saveAs(join(output,key+'.webm'))
    await video.delete()
  }
}

try{
  const desktop=await browser.newContext({viewport})
  if(process.env.STUDY_NO_STILLS!=='1')for(const [scene,light,dense] of [
    ...environments.map(scene=>[scene]),['tavern','dark'],['tavern','dusk',true],
  ])await stills(desktop,scene,light,dense)
  if(process.env.STUDY_NO_BENCH!=='1'){
    for(const [scene,dense] of [...environments.map(scene=>[scene,false]),['tavern',true]]){
      const entries=[]
      for(const engine of cases)entries.push(await bench(desktop,engine,scene,{dense}))
      verify(entries)
    }
    const mobile=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    const entries=[]
    for(const engine of cases)entries.push(await bench(mobile,engine,'iceCave',{emulated:true}))
    verify(entries)
    await mobile.close()
    await bench(desktop,'pixi','iceCave',{extra:'&lightFX=0'})
    await bench(desktop,'pixi','iceCave',{extra:'&renderTexture=1'})
  }
  await desktop.close()
  if(process.env.STUDY_NO_VIDEO!=='1'){
    await record('dark-tavern-torch','tavern','&light=dark',async page=>{
      const initial=await page.evaluate(()=>study.poses())
      await page.locator('#tour').click()
      await page.locator('#imbue').click()
      await page.waitForTimeout(2050)
      const mid=await page.evaluate(()=>({positions:study.poses(),stats:study.statistics()}))
      const moving=mid.positions.filter((actor,i)=>Math.hypot(actor.x-initial[i].x,actor.y-initial[i].y)>.6).length
      if(moving<2||!mid.positions.some(p=>p.depth>=0)||!mid.stats.lights[0]||!mid.stats.lights[1])throw Error('Torch or weapon demonstration did not play')
      await page.waitForTimeout(3700)
      return {moving,lights:mid.stats.lights,positions:mid.positions}
    })
    await record('illustrated-combat','crossing','',async page=>{
      const summary={}
      for(const [type,x,y] of [['fire',4,5],['shock',9,4],['slash',10,3],['area',10,5]]){
        await page.evaluate(([x,y])=>study.select(x,y),[x,y])
        await page.locator('#'+type).click()
        await page.waitForFunction(count=>study.statistics().vfx>=count,Object.keys(summary).length+1)
        await page.waitForTimeout(220)
        summary[type]=await page.evaluate(()=>study.statistics().areaCells)
        await page.waitForTimeout(1050)
      }
      if(summary.area.empty<3)throw Error('No empty cells were animated')
      return summary
    })
    await record('depth-and-water','crossing','',async page=>{
      await page.evaluate(()=>study.move(7,5))
      await page.waitForTimeout(800)
      const bridge=await page.evaluate(()=>study.poses().find(p=>p.x===7&&p.y===5))
      await page.evaluate(()=>study.move(7,4))
      await page.waitForTimeout(1200)
      const water=await page.evaluate(()=>study.poses().find(p=>p.x===7&&p.y===4))
      if(!water?.wet||!bridge||bridge.wet)throw Error('Bridge and water masks did not separate')
      return {bridge,water,visualProbe:true}
    })
  }
}finally{
  await writeFile(join(output,'measurements.json'),JSON.stringify(result,null,2))
  await browser.close()
}
if(errors.length)throw Error(errors.join('\n'))
