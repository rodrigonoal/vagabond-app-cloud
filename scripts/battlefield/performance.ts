import { chromium, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { cpus, platform, release } from 'node:os'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { selectChoice } from '../../tests/e2e/selection'
import { pickMapArea } from '../../tests/e2e/gm-workspace-navigation'
import { liveWorkload, openDisplay, url, viewport } from './workload'

type Draw = {
  time: number
  end: number
  cpu: number
  moving: boolean
  effects: boolean
  uploads: number
  films: number
  bytes: number
}
declare global {
  interface Window {
    trace: { draws: Draw[]; decodes: number[]; uploads: number; first: number; ready: number; tasks: number[][]; calls:number }
  }
}

// Test-only counters. No trace arrays or continuous measurement in the application.
function instrument() {
  const trace: Window['trace'] = (window.trace = { draws: [], decodes: [], uploads: 0, first: 0, ready: 0, tasks: [], calls:0 })
  new PerformanceObserver((list) => {
    for (const t of list.getEntries()) trace.tasks.push([Math.round(t.startTime), Math.round(t.duration)])
  }).observe({ type: 'longtask' })
  const decode = HTMLImageElement.prototype.decode
  HTMLImageElement.prototype.decode = async function () {
    const start = performance.now()
    try {
      return await decode.call(this)
    } finally {
      trace.decodes.push(performance.now() - start)
    }
  }
  for (const type of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const name of ['drawArrays','drawElements'] as const) {
      const draw=type.prototype[name]
      Reflect.set(type.prototype,name,new Proxy(draw,{
        apply(fn,self,args) {
          if (self.canvas.dataset?.battlefield) trace.calls++
          return Reflect.apply(fn,self,args)
        },
      }))
    }
    for (const name of ['texSubImage2D', 'texImage2D'] as const) {
      const original = type.prototype[name]
      Reflect.set(
        type.prototype,
        name,
        new Proxy(original, {
          apply(fn, self, args) {
            if (self.canvas.dataset?.battlefield) trace.uploads++
            return Reflect.apply(fn, self, args)
          },
        }),
      )
    }
  }
  let stage: HTMLCanvasElement | null
  const wrap =
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A) => {
      if (!stage?.isConnected) stage = document.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')
      if (!stage) return fn(...args)
      if (!trace.first) trace.first = performance.now()
      const before = stage.dataset.draws
      const start = performance.now()
      fn(...args)
      const end = performance.now()
      const d = stage.dataset
      if (before === d.draws) return
      if (!trace.ready && d.battlefield === 'ready') trace.ready = end
      trace.draws.push({
        time: Number(document.timeline.currentTime),
        end,
        cpu: end - start,
        moving: !!d.moving,
        effects: !!d.effects,
        uploads: trace.uploads,
        films: Number(d.films ?? 0),
        bytes: Number(d.textureBytes),
      })
    }
  const raf = requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (fn) => raf(wrap(fn))
  const Resize = ResizeObserver
  window.ResizeObserver = class extends Resize {
    constructor(fn: ResizeObserverCallback) {
      super(wrap(fn))
    }
  }
}
function quantiles(samples: number[]) {
  samples.sort((a, b) => a - b)
  const p = (n: number) => +(samples[Math.max(0, Math.ceil(samples.length * n) - 1)] ?? 0).toFixed(2)
  return { n: samples.length, p50: p(0.5), p95: p(0.95), p99: p(0.99), max: p(1) }
}
function summarize(draws: Draw[]) {
  const times = [...new Set(draws.map((d) => d.time))]
  const gaps = times.slice(1).map((t, i) => t - times[i])
  const intervals = draws.slice(1).map((draw,index)=>({
    time:draw.time, ms:+(draw.time-draws[index].time).toFixed(2),
    moving:draw.moving, effects:draw.effects, uploads:draw.uploads-draws[index].uploads,
    films:draw.films-draws[index].films, submission:+draw.cpu.toFixed(2),
  }))
  return {
    slowestIntervals:intervals.sort((left,right)=>right.ms-left.ms).slice(0,Math.ceil(gaps.length*.01)),
    filmBuilds:intervals.reduce((sum,interval)=>sum+interval.films,0),
    fps: +((1000 * gaps.length) / (times.at(-1)! - times[0] || 1)).toFixed(1),
    frameMs: quantiles(gaps),
    missed60HzIntervals: gaps.reduce((sum,ms)=>sum+Math.max(0,Math.round(ms*60/1000)-1),0),
    cpuMs: quantiles(draws.map((d) => d.cpu)),
  }
}

const results = []
const browser = await chromium.launch({ args: ['--enable-gpu', '--enable-precise-memory-info'] })
const replay=process.env.REPLAY
const report=process.env.REPORT ?? '/tmp/vag-replay.json'

async function lightWorkerMemory() {
  const session = await browser.newBrowserCDPSession()
  try {
    const {targetInfos} = await session.send('Target.getTargets')
    const samples = []
    for (const target of targetInfos) {
      if (target.type !== 'worker' || !target.url.includes('light-film.worker')) continue
      const {sessionId} = await session.send('Target.attachToTarget',{targetId:target.targetId})
      const request = async (id:number, method:string) => {
        const response = new Promise<{usedSize:number;backingStorageSize:number}>((resolve,reject) => {
          const timeout = setTimeout(()=>reject(Error('Worker did not respond to '+method)),5000)
          const receive = (event:{sessionId:string;message:string}) => {
            if (event.sessionId !== sessionId) return
            const reply = JSON.parse(event.message)
            if (reply.id !== id) return
            session.off('Target.receivedMessageFromTarget',receive)
            clearTimeout(timeout)
            if (reply.error) reject(Error(reply.error.message))
            else resolve(reply.result)
          }
          session.on('Target.receivedMessageFromTarget',receive)
        })
        await session.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method})})
        return response
      }
      await request(1,'HeapProfiler.collectGarbage')
      const {usedSize,backingStorageSize} = await request(2,'Runtime.getHeapUsage')
      samples.push({id:target.targetId,heap:usedSize,backing:backingStorageSize})
      await session.send('Target.detachFromTarget',{sessionId})
    }
    return samples
  } finally {
    await session.detach()
  }
}

async function runLive(storm: boolean, run: number) {
  const context = await browser.newContext({viewport:{width:1920,height:1080}})
  const errors: string[] = []
  context.on('page', page => page.on('pageerror', error => errors.push(error.stack ?? error.message)).on('console', message => {
    if (/Battlefield unavailable|Combat art unavailable|WebGL: CONTEXT_LOST/.test(message.text())) {
      errors.push(`${new URL(page.url()).pathname}: ${message.text()}`)
      console.error(errors.at(-1))
    }
  }))
  await context.addInitScript({content:'window.__name=fn=>fn'})
  await context.addInitScript(instrument)
  const gm = await context.newPage()
  const sample = liveWorkload(storm, storm ? 12 : 4)
  const table = readGmBackup(sample.stored)!
  const session = table.sessions[0]
  const other = liveWorkload(!storm, storm ? 4 : 12).board
  session.encounters.push({...other, id:session.nextEncounterId++,name:'Alternate'})
  const backup = gmBackup(table)
  if (!readGmBackup(backup)) throw Error('Invalid scene switch fixture')
  await gm.goto(url+'/sobre')
  await gm.evaluate(([key,stored,settingsKey,settings])=>{
    localStorage.setItem(key,stored)
    localStorage.setItem(settingsKey,settings)
  },[gmStorageKey,backup,gmPresentationSettingsKey,JSON.stringify({...sample.settings, idleAnimations:false})])
  const stage = (page: typeof gm) => page.locator('canvas[data-battlefield=ready][data-board=diorama]')
  const button = (page: typeof gm, name: string) => page.getByRole('button',{name,exact:true}).first()
  await gm.goto(url+'/mesa-local/gm')
  await button(gm,'Diorama').click()
  await expect(stage(gm)).toHaveAttribute('data-sources',storm?'16':'8')
  const check = async (page: typeof gm, heavy: boolean) => {
    await expect(stage(page)).toHaveAttribute('data-sources',heavy?'16':'8')
    const ids = (await stage(page).getAttribute('data-actor-ids'))!.split(',').map(Number)
    expect(ids).not.toContain(sample.privateId)
    expect(ids).toHaveLength(heavy?60:30)
  }
  const open = async () => {
    const [page] = await Promise.all([context.waitForEvent('page'),button(gm,'Exibir aos jogadores').click()])
    await check(page,storm)
    await button(page,'Efeitos locais').click()
    await page.getByRole('combobox',{name:'Qualidade'}).selectOption('low')
    await page.keyboard.press('Escape')
    await page.evaluate(()=>{
      document.addEventListener('battlefield-impact',event=>{
        const stamp=(event as CustomEvent).detail.stamp
        if (stamp) {
          document.body.dataset.received=String(Number(document.body.dataset.received ?? 0)+1)
          document.body.dataset.delay=String(Date.now()-stamp.time)
        }
      },true)
    })
    return page
  }
  let player = await open()
  const manual = async () => {
    const settings=gm.locator('.gm-presentation-settings')
    await settings.locator(':scope > summary').click()
    const picker=settings.locator('.gm-impact-picker')
    await picker.locator('summary').click()
    await picker.locator('input[type=checkbox]').first().check()
    await button(gm,'Exibir efeito').click()
    await expect(player.locator('body')).toHaveAttribute('data-received','1')
    const delay=Number(await player.locator('body').getAttribute('data-delay'))
    await picker.locator('summary').click()
    await settings.locator(':scope > summary').click()
    return delay
  }
  const switchMap=async (index:number)=>{
    const selector=gm.getByRole('combobox',{name:'Encontro',exact:true})
    if (!await selector.isVisible()) await gm.locator('summary[aria-label="Encontros"]').click()
    await selectChoice(selector,String(session.encounters[index].id))
    await gm.keyboard.press('Escape')
    const heavy=index===0?storm:!storm
    const canvas=gm.locator('canvas[data-battlefield=ready]')
    await expect.poll(async()=> (await canvas.getAttribute('data-actor-ids'))?.split(',').length).toBe(heavy?61:31)
    if (await canvas.getAttribute('data-board')==='flat') await button(gm,'Diorama').click()
    await expect(stage(gm)).toHaveAttribute('data-sources',heavy?'16':'8')
    await check(player,heavy)
  }
  const memory=async (page:typeof gm)=>{
    const session=await context.newCDPSession(page)
    const retained:Record<string,number>={}
    if (process.env.RETAINED==='1') {
      for (const name of ['HTMLCanvasElement','OffscreenCanvas','WebGLTexture','WebGLBuffer','WebGLProgram','Worker']) {
        const {result}=await session.send('Runtime.evaluate',{expression:`${name}.prototype`,objectGroup:'census'})
        if (!result.objectId) continue
        const {objects}=await session.send('Runtime.queryObjects',{prototypeObjectId:result.objectId,objectGroup:'census'})
        const count=await session.send('Runtime.callFunctionOn',{objectId:objects.objectId,functionDeclaration:'function(){return this.length}',returnByValue:true})
        retained[name]=count.result.value
        await session.send('Runtime.releaseObjectGroup',{objectGroup:'census'})
      }
    }
    await session.send('HeapProfiler.collectGarbage')
    const usage=await session.send('Runtime.getHeapUsage')
    const resources=await page.evaluate(()=>({
      canvases:document.querySelectorAll('canvas').length,
      animations:document.getAnimations().length,
      textureBytes:Number(document.querySelector<HTMLElement>('canvas[data-battlefield=ready]')?.dataset.textureBytes),
    }))
    const counters={heap:usage.usedSize,backingStore:usage.backingStorageSize,resources,retained,...await session.send('Memory.getDOMCounters')}
    await session.detach()
    return counters
  }
  const interact = process.env.INTERACT === '1'
  const metadata=await Promise.all([gm,player].map(page=>stage(page).evaluate(element=>{
    const canvas=element as HTMLCanvasElement
    const gl=canvas.getContext('webgl2') ?? canvas.getContext('webgl')!
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,backend:gl.getParameter(gl.VERSION),
      gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      firstFrameMs:window.trace.first,readyMs:window.trace.ready}
  })))
  if (interact) await gm.evaluate(()=>{
    document.addEventListener('pointerdown',()=>delete document.body.dataset.grab,true)
    document.addEventListener('gotpointercapture',event=>{
      const target=event.target as HTMLElement
      document.body.dataset.grab=target.dataset.token ?? target.className
    },true)
  })
  const render=(page:typeof gm,duration:number)=>page.evaluate(async ({duration,ids,storm,interact})=>{
    const trace=window.trace
    trace.draws.length=trace.decodes.length=trace.tasks.length=trace.calls=trace.uploads=0
    const board=document.querySelector<HTMLElement>('.gm-grid')!
    type Input = 'drag'|'aim'|'pan'|'wheel'|'hover'
    const pointers:{time:number;received:number;kind:Input;committed?:number}[]=[]
    const zoom=document.querySelector('[aria-label="Zoom"]')
    const zoomChanges=new MutationObserver(()=>{
      const last=pointers.at(-1)
      if (last?.kind==='wheel') last.committed ??= performance.now()
    })
    if (interact && zoom) zoomChanges.observe(zoom,{characterData:true,childList:true,subtree:true})
    let current:typeof pointers[number] | undefined
    const pointer=(event:PointerEvent|WheelEvent)=>{
      if (!event.isTrusted) return
      const received=performance.now()
      const kind=event.type==='wheel'?'wheel':event.buttons && event.target instanceof Element && event.target.matches('[data-pan=true]')?'pan':'hover'
      current={time:event.timeStamp,received,kind}
      pointers.push(current)
    }
    const finishPointer=()=>{ current=undefined }
    const feedback=(event:Event)=>{
      const detail=(event as CustomEvent).detail
      if (current?.kind==='hover' && detail && !detail.end) current.kind=event.type==='battlefield-drag'?'drag':'aim'
    }
    window.addEventListener('pointermove',pointer,true)
    if (interact) {
      window.addEventListener('pointermove',finishPointer)
      window.addEventListener('pointerdown',finishPointer,true)
      board.addEventListener('battlefield-aim',feedback)
      board.addEventListener('battlefield-drag',feedback)
      board.parentElement!.addEventListener('wheel',pointer,{capture:true,passive:true})
    }
    const visuals=['burn','zap','raise','ward','portal','frostburn','missile','gas','leech','freeze']
    const start=performance.now()
    let next=0,casts=0
    while (performance.now()-start<duration) {
      const now=await new Promise<number>(resolve=>requestAnimationFrame(resolve))
      if (now-start<next) continue
      for (let index=0;index<(storm?11:1);index++) {
        const field=index===10 ? {shape:'cube',origin:{x:2,y:2},cells:Array.from({length:96},(_,cell)=>({x:2+cell%12,y:2+Math.floor(cell/12)}))} : undefined
        const visual=field?'fog':visuals[casts%visuals.length]
        const detail={attacker:ids[0],targets:field?[]:[ids[1+casts%(ids.length-1)]],field,visual,
          delivery:'remote',gesture:'cast',damageType:'magic',result:'contact'}
        if (board.dispatchEvent(new CustomEvent('battlefield-impact',{cancelable:true,detail}))) throw Error('Missing native stage')
        casts++
      }
      next+=storm?900:600
    }
    window.removeEventListener('pointermove',pointer,true)
    window.removeEventListener('pointermove',finishPointer)
    window.removeEventListener('pointerdown',finishPointer,true)
    board.removeEventListener('battlefield-aim',feedback)
    board.removeEventListener('battlefield-drag',feedback)
    board.parentElement!.removeEventListener('wheel',pointer,true)
    zoomChanges.disconnect()
    const canvas=document.querySelector<HTMLCanvasElement>('canvas[data-battlefield=ready]')!
    const resolution=[canvas.width,canvas.height,window.devicePixelRatio]
    const delays:number[]=[]
    const wheelDispatch:number[]=[],wheelSubmission:number[]=[]
    const dispatch:number[]=[],submission:number[]=[]
    let draw=0
    const inputs:Record<Input,number[]>={drag:[],aim:[],pan:[],wheel:[],hover:[]}
    for (const {time,received,kind,committed} of pointers) {
      dispatch.push(received-time)
      if (kind==='wheel' && committed===undefined) continue
      while (draw<trace.draws.length && trace.draws[draw].end<(committed ?? received)) draw++
      if (draw<trace.draws.length) {
        inputs[kind].push(trace.draws[draw].end-time)
        if (kind==='wheel') {
          wheelDispatch.push(received-time)
          wheelSubmission.push(trace.draws[draw].end-received)
        }
        delays.push(trace.draws[draw].end-time)
        submission.push(trace.draws[draw].end-received)
      }
    }
    const data={casts,draws:trace.draws,uploads:trace.uploads,calls:trace.calls,tasks:trace.tasks.slice(),resolution,delays,dispatch,submission,inputs,wheelDispatch,wheelSubmission,unrendered:pointers.length-delays.length}
    trace.draws=[]
    return data
  },{duration,ids:sample.ids,storm,interact:interact && page===gm})
  const smoke=process.env.SMOKE==='1'
  const seconds=smoke?4:Number(process.env.SECONDS_PER_RUN ?? 60)
  const cycles=smoke?1:Number(process.env.CYCLES ?? 1)
  const records: Array<{
    cycle:number; publicDispatchMs:number; commandToPublicDomMs:ReturnType<typeof quantiles>
    editor:ReturnType<typeof summarize>;viewer:ReturnType<typeof summarize>
    workers:Awaited<ReturnType<typeof lightWorkerMemory>>|undefined
    gmMemory:Awaited<ReturnType<typeof memory>>;viewerMemory:Awaited<ReturnType<typeof memory>>
  }>=[]
  const checkpoint=async(complete:boolean)=>writeFile(`${report}.${run}.progress.json`,JSON.stringify({replay,run,seconds,cycles,complete,metadata,records},null,2))
  for (let cycle=0;cycle<cycles;cycle++) {
    if (cycle) player=await open()
    const publicDispatchMs=await manual()
    await Promise.all([gm,player].map(page=>render(page,smoke?1300:10000)))
    const point=async(page:typeof gm)=>{
      if (process.env.POINTER!=='1' || interact && page===gm) return
      const bounds=(await stage(page).boundingBox())!
      const start=performance.now()
      while (performance.now()-start<seconds*1000) {
        const phase=(performance.now()-start)/500
        await page.mouse.move(bounds.x+bounds.width*(.5+.15*Math.sin(phase)),bounds.y+bounds.height*(.5+.13*Math.cos(phase)))
      }
    }
    const cameraAndAim=async()=>{
      const view=gm.locator('.gm-map-scroll')
      const bounds=(await view.boundingBox())!
      const middle={x:bounds.x+bounds.width*.5,y:bounds.y+bounds.height*.5}
      const grid=gm.locator('.gm-grid')
      const width=(await grid.boundingBox())!.width
      await gm.mouse.move(middle.x,middle.y)
      await gm.mouse.wheel(0,-250)
      await expect.poll(async()=>(await grid.boundingBox())!.width).toBeGreaterThan(width)
      await button(gm,'Deslocar vista').click()
      await expect(view).toHaveAttribute('data-pan','true')
      const room=()=>view.evaluate(element=>element.scrollWidth-element.clientWidth)
      for (let zoom=0;zoom<8 && await room()<120;zoom++) await button(gm,'Aumentar zoom').click()
      expect(await room()).toBeGreaterThanOrEqual(120)
      const before=await view.evaluate(element=>element.scrollLeft)
      await gm.mouse.move(middle.x,middle.y)
      await gm.mouse.down()
      await gm.mouse.move(middle.x+(before>60?56:-56),middle.y-24,{steps:12})
      await gm.mouse.up()
      await expect.poll(()=>view.evaluate((element,initial)=>Math.abs(element.scrollLeft-initial),before)).toBeGreaterThan(20)
      await button(gm,'Ajustar e centralizar mapa').click()
      await pickMapArea(gm,'Cone')
      await gm.mouse.click(middle.x,middle.y)
      await gm.mouse.move(middle.x+110,middle.y-42,{steps:10})
      await gm.mouse.move(middle.x-80,middle.y+60,{steps:16})
      await gm.keyboard.press('Escape')
      await expect(view).not.toHaveAttribute('data-aiming','true')
      await expect(stage(player)).not.toHaveAttribute('data-areas',/cone/)
    }
    const travel=async()=>{
      const times:number[]=[]
      const start=performance.now()
      let step=0
      while (performance.now()-start<seconds*1000) {
        const path=sample.paths[step%2]
        const selector=`.gm-grid > [data-token="${path.id}"]`
        const actor=gm.locator(selector)
        const forward=Number(await actor.getAttribute('data-x'))===path.x && Number(await actor.getAttribute('data-y'))===path.y
        const destination=forward?path.to:path
        if (interact) {
          await actor.scrollIntoViewIfNeeded()
          const box=(await actor.boundingBox())!
          const cell=(await gm.locator('.gm-grid').boundingBox())!.width/sample.board.columns
          const sign=forward?1:-1
          const left=box.x+box.width/2, top=box.y+box.height/2
          await gm.mouse.move(left,top)
          await gm.mouse.down()
          await gm.mouse.move(left+sign*(path.to.x-path.x)*cell,top+sign*(path.to.y-path.y)*cell*.58,{steps:12})
        }
        const sent=performance.now()
        if (interact) await gm.mouse.up()
        else await actor.press(forward?path.key:path.reverse)
        await player.waitForFunction(({selector,destination})=>{
          const token=document.querySelector<HTMLElement>(selector)
          return token?.dataset.x===String(destination.x) && token.dataset.y===String(destination.y)
        },{selector,destination:{x:destination.x,y:destination.y}},{timeout:5000}).catch(async error=>{
          const states=await Promise.all([gm,player].map(page=>page.evaluate(selector=>{
            const actor=document.querySelector<HTMLElement>(selector)
            const view=document.querySelector<HTMLElement>('.gm-map-scroll')
            return {position:[actor?.dataset.x,actor?.dataset.y],grab:document.body.dataset.grab,
              aiming:view?.dataset.aiming,pan:view?.dataset.pan,zoom:document.querySelector('[aria-label=Zoom]')?.textContent}
          },selector)))
          console.error({step,selector,destination:[destination.x,destination.y],gm:states[0],player:states[1]})
          throw error
        })
        const acknowledged=performance.now()
        if (acknowledged-start<=seconds*1000) times.push(acknowledged-sent)
        await expect(stage(player)).not.toHaveAttribute('data-moving',/./)
        step++
        if (interact && step%2===0 && performance.now()-start<seconds*1000) await cameraAndAim()
      }
      return times
    }
    const profiler=process.env.PROFILE ? await context.newCDPSession(process.env.PROFILE==='viewer'?player:gm) : undefined
    if (profiler) {
      await profiler.send('Profiler.enable')
      await profiler.send('Profiler.start')
    }
    const [editor,viewer,moves]=await Promise.all([render(gm,seconds*1000),render(player,seconds*1000),travel(),point(gm),point(player)])
    if (profiler) {
      const {profile}=await profiler.send('Profiler.stop')
      await writeFile(`${report}.${run}.${cycle}.cpuprofile`,JSON.stringify(profile))
      await profiler.detach()
    }
    for (const data of [editor,viewer]) expect(data.draws.some(draw=>draw.effects)).toBe(true)
    if (interact) for (const kind of ['drag','pan','wheel','aim'] as const) expect(editor.inputs[kind].length,kind).toBeGreaterThan(0)
    const stats=(data:typeof editor)=>({...summarize(data.draws),resolution:data.resolution,syntheticCasts:data.casts,calls:data.calls,uploads:data.uploads,
      pointerToHandlerMs:quantiles(data.dispatch),handlerToSubmissionMs:quantiles(data.submission),
      pointerToSubmissionMs:quantiles(data.delays),unrenderedPointers:data.unrendered,
      wheelDispatchMs:quantiles(data.wheelDispatch),wheelSubmissionMs:quantiles(data.wheelSubmission),
      inputToSubmissionMs:interact?Object.fromEntries(Object.entries(data.inputs).map(([kind,samples])=>[kind,quantiles(samples)])):undefined,
      slowestSubmissions:data.draws.slice().sort((left,right)=>right.cpu-left.cpu).slice(0,Math.ceil(data.draws.length*.01)),
      tasks:data.tasks,peakBytes:data.draws.reduce((peak,draw)=>Math.max(peak,draw.bytes),0)})
    expect(errors).toEqual([])
    for (const page of [gm,player]) await expect(stage(page),page===gm?'GM':'viewer').not.toHaveAttribute('data-effects','true')
    await expect(player.locator('body')).toHaveAttribute('data-received','1')
    const workers = process.env.WORKER_MEMORY==='1' ? await lightWorkerMemory() : undefined
    if (workers) expect(workers).toHaveLength(2)
    await switchMap(1)
    await switchMap(0)
    const record={cycle,publicDispatchMs,commandToPublicDomMs:quantiles(moves),editor:stats(editor),viewer:stats(viewer),
      workers,gmMemory:await memory(gm),viewerMemory:await memory(player)}
    records.push(record)
    await checkpoint(false)
    console.log('cycle',cycle+1,record.editor.frameMs,record.viewer.frameMs,'moves',moves.length,'dispatch',publicDispatchMs,'heap',record.gmMemory.heap)
    await player.close()
    if (workers) await expect.poll(async()=> (await lightWorkerMemory()).length).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  }
  await context.close()
  if (process.env.WORKER_MEMORY==='1') await expect.poll(lightWorkerMemory).toHaveLength(0)
  await checkpoint(true)
  return {replay,run,seconds,seed:32,storm,interact,metadata,browser:browser.version(),os:[platform(),release()],cpu:cpus()[0].model,records}
}

async function runQuiet(run:number) {
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const seconds=process.env.SMOKE?2:Number(process.env.SECONDS_PER_RUN ?? 60)
  try {
    await openDisplay(page,0)
    const stage=page.locator('canvas[data-battlefield=ready]')
    const furnished=await page.evaluate(()=>({...window.testScene,noIdle:true as const}))
    expect(furnished.tokens.length).toBeGreaterThan(0)
    const phases=[]
    for (const phase of ['empty','furnished','rain','settled']) {
      await page.evaluate(({phase,scene})=>{
        if (phase==='empty') window.emitScene({...scene,tokens:[],overlays:[],relief:undefined,lighting:undefined})
        else if (phase==='rain') window.emitScene({...scene,weather:{rain:true,snow:false,fog:false}})
        else window.emitScene(scene)
      },{phase,scene:furnished})
      await expect(stage).toHaveAttribute('data-battlefield','ready')
      await expect.poll(()=>page.locator('.gm-public-map [data-token]').count()).toBe(phase==='empty'?0:furnished.tokens.length)
      const sample=await stage.evaluate(async(element,{seconds,warmup})=>{
        const canvas=element as HTMLCanvasElement
        const draws=()=>Number(canvas.dataset.draws)
        const after=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms))
        await after(warmup)
        const before=draws(),start=performance.now()
        await after(seconds*1000)
        if (!canvas.isConnected || document.hidden) throw Error('Inactive quiet measurement')
        return {draws:draws()-before,ms:performance.now()-start}
      },{seconds,warmup:process.env.SMOKE?1500:10000})
      console.log(run,phase,sample)
      if (phase==='rain') expect(sample.draws).toBeGreaterThan(0)
      else expect(sample.draws).toBe(0)
      phases.push({phase,...sample})
    }
    return {replay,run,seconds,phases}
  } finally {
    await page.close()
  }
}

async function runReplay(storm:boolean, run:number) {
  const mobile=process.env.PHONE==='1'
  const page=await browser.newPage(mobile?viewport(true):{viewport:{width:1920,height:1080}})
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript({content:'window.__name=fn=>fn'})
  await page.addInitScript(instrument)
  const {ids,paths}=await openDisplay(page,storm?60:30)
  const stage=page.locator('canvas[data-battlefield=ready]')
  const lights=storm?16:8
  const extra=lights-Number(await stage.getAttribute('data-sources'))
  const metadata=await page.evaluate(({storm,extra})=>{
    const canvas=document.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')!
    const gl=canvas.getContext('webgl2') ?? canvas.getContext('webgl')!
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const scene=window.testScene
    let remaining=extra
    const tokens=scene.tokens.map(token=>{
      if (!token.sprite || token.lights?.length || remaining<=0) return token
      remaining--
      return {...token,lights:[{id:'torch-basic' as const,on:true}]}
    })
    window.emitScene({...scene,tokens,weather:{rain:true,snow:false,fog:storm},noIdle:true,
      ...(storm && {surface:'water' as const,atmosphere:{climate:'storm' as const,sky:'dusk' as const,
        intensity:90,wind:55,seconds:0,paused:false}})})
    return {gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      backend:gl.getParameter(gl.VERSION),width:canvas.width,height:canvas.height,dpr:devicePixelRatio,
      coldReady:window.trace.ready,viewport:[innerWidth,innerHeight]}
  },{storm,extra})
  await expect(stage).toHaveAttribute('data-sources',String(lights))
  const cdp=await page.context().newCDPSession(page)
  const memory=async()=>{
    await cdp.send('HeapProfiler.collectGarbage')
    return {heap:(await cdp.send('Runtime.getHeapUsage')).usedSize,...await cdp.send('Memory.getDOMCounters')}
  }
  const workload=async (duration:number)=>page.evaluate(async ({paths,ids,storm,duration})=>{
    const trace=window.trace
    trace.draws.length=trace.tasks.length=trace.uploads=trace.calls=0
    const board=document.querySelector<HTMLElement>('.gm-public-map')!
    const view=document.querySelector<HTMLElement>('.gm-public-viewport')!
    const timings:number[]=[],casts:number[]=[],inputs:number[]=[]
    const pointer=(event:PointerEvent)=>{if (event.buttons) inputs.push(performance.now())}
    view.addEventListener('pointermove',pointer)
    const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
    const visuals=['burn','zap','raise','ward','portal','frostburn','missile','gas','leech','freeze']
    const cells=Array.from({length:96},(_,index)=>({x:2+index%12,y:2+Math.floor(index/12)}))
    const start=await frame()
    let prior=start, nextCast=0, nextStep=0, nextZoom=0
    while (prior-start<duration) {
      const now=await frame(), time=now-start
      timings.push(now-prior)
      prior=now
      if (time>=nextStep) {
        const scene=window.testScene
        const travel=paths.map(({id,path})=>{
          const token=scene.tokens.find(actor=>actor.id===id)!
          return {id,path:token.x===path[0].x && token.y===path[0].y ? path : [...path].reverse()}
        })
        window.emitScene({...scene,tokens:scene.tokens.map(token=>{
          const route=travel.find(step=>step.id===token.id)
          return route?{...token,...route.path[1]}:token
        })},travel)
        nextStep+=1500
      }
      if (time>=nextZoom) {
        if (nextZoom) window.camera(1.52+.25*Math.sin(nextZoom/1300),.5+.15*Math.cos(nextZoom/2000))
        nextZoom+=650
      }
      if (time<nextCast) continue
      casts.push(performance.now())
      for (let index=0;index<(storm?11:1);index++) {
        const field=index===10 ? {shape:'cube',origin:cells[0],cells} : undefined
        const detail={attacker:ids[0],targets:field?[]:[ids[1+(casts.length+index)%(ids.length-1)]],field,
          visual:field?'fog':visuals[(casts.length+index)%visuals.length],delivery:'remote',gesture:'cast',damageType:'magic',result:'contact'}
        if (board.dispatchEvent(new CustomEvent('battlefield-impact',{cancelable:true,detail}))) throw Error('not native')
      }
      nextCast+=storm?900:600
    }
    view.removeEventListener('pointermove',pointer)
    const nextDraw=(times:number[])=>{
      const deltas:number[]=[]
      let index=0
      for (const time of times) {
        while (index<trace.draws.length && trace.draws[index].end<time) index++
        if (index===trace.draws.length) break
        deltas.push(trace.draws[index].end-time)
      }
      return deltas
    }
    const data={timings,draws:trace.draws,uploads:trace.uploads,calls:trace.calls,tasks:trace.tasks,
      pointer:nextDraw(inputs),cast:nextDraw(casts),casts:casts.length*(storm?11:1)}
    trace.draws=[]
    return data
  },{paths,ids,storm,duration})
  const smoke=process.env.SMOKE==='1'
  if (process.env.CAPTURE && run===1) {
    await Promise.all([workload(1800), (async()=>{
      await expect(stage).toHaveAttribute('data-effects','true')
      await page.evaluate(()=>new Promise<void>(resolve=>{
        const start=performance.now()
        const frame=(now:number)=>now-start>=350 ? resolve() : requestAnimationFrame(frame)
        requestAnimationFrame(frame)
      }))
      await page.screenshot({path:process.env.CAPTURE!})
    })()])
    await expect(stage).not.toHaveAttribute('data-effects','true')
  }
  const warm=await workload(smoke?1500:10000)
  await expect(stage).not.toHaveAttribute('data-effects','true')
  const before=await memory()
  if (process.env.PROFILE) { await cdp.send('Profiler.enable');await cdp.send('Profiler.start') }
  const seconds=smoke?4:Number(process.env.SECONDS_PER_RUN ?? 60)
  const {width,height}=page.viewportSize()!
  const drive=async()=>{
    const start=performance.now()
    await page.mouse.move(width*.5,height*.5)
    await page.mouse.down()
    while (performance.now()-start<seconds*1000) {
      const phase=(performance.now()-start)/570
      await page.mouse.move(width*(.5+.17*Math.sin(phase)),height*(.5+.12*Math.cos(phase)))
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    }
    await page.mouse.up()
  }
  const [data]=await Promise.all([workload(seconds*1000),drive()])
  if (process.env.PROFILE) await writeFile(`${report}.${run}.cpuprofile`,JSON.stringify((await cdp.send('Profiler.stop')).profile))
  await expect(stage).not.toHaveAttribute('data-effects','true')
  const after=await memory()
  const cycles=[after]
  for (let cycle=1;cycle<Number(process.env.CYCLES ?? 1);cycle++) {
    const [repeat]=await Promise.all([workload(seconds*1000),drive()])
    await expect(stage).not.toHaveAttribute('data-effects','true')
    const counters=await memory()
    cycles.push(counters)
    console.log('repeat',cycle+1,'heap',counters.heap,'listeners',counters.jsEventListeners,'casts',repeat.casts,'p95',summarize(repeat.draws).frameMs.p95)
  }
  expect(errors).toEqual([])
  expect(data.draws.some(draw=>draw.effects)).toBe(true)
  expect(data.pointer.length).toBeGreaterThan(0)
  const result={run,replay,seconds,mobile,seed:32,lights,actors:ids.length,quality:'auto',
    os:`${platform()} ${release()}`,cpu:cpus()[0].model,browser:browser.version(),...metadata,
    firstCastMs:warm.cast[0],...summarize(data.draws),rafMs:quantiles(data.timings),pointerMs:quantiles(data.pointer),
    castMs:quantiles(data.cast),casts:data.casts,uploads:data.uploads,calls:data.calls,
    peakTextureBytes:data.draws.reduce((peak,draw)=>Math.max(peak,draw.bytes),0),tasks:data.tasks,before,after,cycles,
    slowestSubmissions:[...data.draws].sort((left,right)=>right.cpu-left.cpu).slice(0,Math.ceil(data.draws.length*.01))}
  console.log(run,replay,result.fps,result.frameMs,result.pointerMs,'cpu',result.cpuMs,'tasks',data.tasks.length)
  await page.close()
  return result
}
try {
  if (replay) {
    for (let run=1;run<=(process.env.SMOKE?1:Number(process.env.RUNS ?? 3));run++) {
      results.push(replay==='quiet' ? await runQuiet(run) : replay==='live' || replay==='live-storm' ? await runLive(replay==='live-storm',run) : await runReplay(replay==='storm',run))
      await writeFile(report,JSON.stringify(results,null,2)+'\n')
    }
  } else for (const mobile of [false, true])
    for (const count of [6, 30, 60]) {
      const label = (mobile ? 'phone' : 'desktop') + '-' + count
      if (process.env.ONLY && !label.includes(process.env.ONLY)) continue
      const page = await browser.newPage(viewport(mobile))
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const cdp = await page.context().newCDPSession(page)
      const heap = async () => {
        await cdp.send('HeapProfiler.collectGarbage')
        return (await cdp.send('Runtime.getHeapUsage')).usedSize
      }
      await page.addInitScript({ content: 'window.__name=fn=>fn' })
      await page.addInitScript(instrument)
      const { paths, ids } = await openDisplay(page, count)
      await page.waitForTimeout(500)
      const before = await heap()
      const startup = await page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')!
        const gl = c.getContext('webgl2') ?? c.getContext('webgl')!
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const { first, ready, decodes, uploads } = window.trace
        return {
          gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
          resolution: [c.width, c.height],
          first,
          ready,
          decodes,
          uploads,
          bytes: +c.dataset.textureBytes!,
        }
      })
      if (!startup.ready)
        console.log(
          errors,
          await page.evaluate(() => [
            window.trace,
            document.querySelector('canvas[data-battlefield]')?.getAttribute('data-draws'),
          ]),
        )
      expect(startup.ready).toBeGreaterThan(0)
      const data = await page.evaluate(
        async ({ ids, paths }) => {
          const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
          const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
          const board = document.querySelector<HTMLElement>('.gm-public-map')!
          const view = document.querySelector<HTMLElement>('.gm-public-viewport')!
          const c = board.querySelector<HTMLCanvasElement>('canvas[data-battlefield]')!
          const trace = window.trace
          const collect = async (action: () => Promise<void>) => {
            const start = trace.draws.length
            const uploads = trace.uploads
            await action()
            await wait(100)
            return { draws: trace.draws.slice(start), uploads: trace.uploads - uploads }
          }
          const drive = async (fn: (i: number) => void, ms = 2350) => {
            const start = await frame()
            for (let i = 0; i < 600; i++) {
              const now = await frame()
              if (now - start >= ms) break
              fn(i)
            }
          }
          const idle = await collect(async () => {
            await wait(1500)
          })
          window.camera(2)
          await wait(350)
          const pan = await collect(() =>
            drive((i) => {
              view.scrollLeft = (view.scrollWidth - view.clientWidth) * (0.5 + 0.43 * Math.sin(i * 0.075))
            }),
          )
          const zoom = await collect(async () => {
            const initial = board.style.getPropertyValue('--gm-cell')
            await drive(
              (i) =>
                board.style.setProperty('--gm-cell', parseFloat(initial) * (0.8 + 0.18 * Math.cos(i * 0.085)) + 'px'),
              7000,
            )
            board.style.setProperty('--gm-cell', initial)
          })
          const follow = await collect(() =>
            drive((i) => window.camera(1.55 + 0.45 * Math.cos(i * 0.1), 0.5 + 0.13 * Math.sin(i * 0.1))),
          )
          window.camera(1)
          await wait(350)
          const lights: number[] = [],
            local: number[] = []
          const update = async (test: () => boolean, send: () => void) => {
            const begin = performance.now()
            send()
            while (!test()) {
              await frame()
              if (performance.now() - begin > 3500) throw Error('No matching frame')
            }
            return performance.now() - begin
          }
          const lighting = await collect(async () => {
            for (const ambient of ['dark', 'lit', 'dim', 'dark', 'lit', 'dim'] as const) {
              const s = window.testScene
              const draws = c.dataset.draws
              lights.push(
                await update(
                  () => c.dataset.ambient === ambient && c.dataset.draws !== draws,
                  () => window.emitScene({ ...s, lighting: { ...s.lighting!, ambient } }),
                ),
              )
            }
          })
          const movement = await collect(async () => {
            // Nine consecutive validated, reversible, one-cell steps on each route.
            for (let i = 0; i < 2; i++) {
              const s = window.testScene
              const travel = paths.map(({ id, path }) => ({
                id,
                path: Array.from({ length: 10 }, (_, j) => path[(i + j) % 2]),
              }))
              const tokens = s.tokens.map((t) => {
                const route = travel.find((r) => r.id === t.id)
                return route ? { ...t, ...route.path.at(-1) } : t
              })
              local.push(
                await update(
                  () => !!c.dataset.moving,
                  () => window.emitScene({ ...s, tokens }, travel),
                ),
              )
              while (c.dataset.moving) await frame()
            }
          })
          const burst = async () => {
            for (const damageType of ['fire', 'cold', 'shock', 'acid', 'magic', 'fire', 'shock', 'cold']) {
              board.dispatchEvent(
                new CustomEvent('battlefield-impact', {
                  cancelable: true,
                  detail: { attacker: ids[0], targets: ids.slice(1), damageType, result: 'damage' },
                }),
              )
              await wait(440)
            }
            await wait(1950)
          }
          const combat = await collect(burst)
          const settled = await collect(async () => {
            await wait(1200)
          })
          return {
            pan,
            zoom,
            follow,
            lighting,
            movement,
            combat,
            lights,
            local,
            idle: idle.draws.length,
            settled: settled.draws.length,
            bytes: +c.dataset.textureBytes!,
            peak: Math.max(...trace.draws.map((d) => d.bytes)),
            uploads: trace.uploads,
          }
        },
        { ids, paths },
      )
      await page.evaluate(() => (window.trace.draws.length = 0))
      const after = await heap()
      const repeat = await page.evaluate(async (ids) => {
        const board = document.querySelector<HTMLElement>('.gm-public-map')!
        const start = window.trace.draws.length
        const uploads = window.trace.uploads
        const sends: number[] = []
        for (let i = 0; i < 24; i++) {
          sends.push(performance.now())
          board.dispatchEvent(
            new CustomEvent('battlefield-impact', {
              cancelable: true,
              detail: {
                attacker: ids[0],
                targets: ids.slice(1),
                damageType: ['fire', 'cold', 'shock', 'acid', 'magic', 'fire', 'shock', 'cold'][i % 8],
                result: 'damage',
              },
            }),
          )
          await new Promise((resolve) => setTimeout(resolve, 440))
        }
        await new Promise((resolve) => setTimeout(resolve, 1950))
        const draws = window.trace.draws.slice(start)
        return {
          draws,
          uploads: window.trace.uploads - uploads,
          delays: sends.map((t) => draws.find((d) => d.end >= t)?.end! - t),
        }
      }, ids)
      const longTasks = await page.evaluate(() => {
        window.trace.draws.length = 0
        return window.trace.tasks
      })
      const warm = await heap()
      const phases = Object.fromEntries(
        (['pan', 'zoom', 'follow', 'lighting', 'movement', 'combat'] as const).map((name) => {
          const { draws, uploads } = data[name]
          return [name, { ...summarize(draws), uploads }]
        }),
      )
      const spikes = (draws: Draw[]) =>
        draws.flatMap((d, i) =>
          i && d.time - draws[i - 1].time > 75
            ? [
                {
                  at: Math.round(d.end),
                  previousEnd: Math.round(draws[i - 1].end),
                  gap: Math.round(d.time - draws[i - 1].time),
                  previousActive: draws[i - 1].effects,
                  active: d.effects,
                },
              ]
            : [],
        )
      expect(errors).toEqual([])
      expect(data.combat.draws.some((d) => d.effects)).toBe(true)
      const { first, ready, decodes, ...metadata } = startup
      const result = {
        label,
        browser: browser.version(),
        ...metadata,
        startupMs: Math.round(ready),
        mountToDrawMs: Math.round(ready - first),
        imageDecodeMs: quantiles(decodes),
        phases,
        ambientMs: quantiles(data.lights),
        localTravelMs: quantiles(data.local),
        idle: [data.idle, data.settled],
        texturePeak: data.peak,
        textureEnd: data.bytes,
        totalUploads: data.uploads,
        heap: { before, after, growth: after - before, warm, warmGrowth: warm - after },
        sustained: { ...summarize(repeat.draws), uploads: repeat.uploads, nextDrawMs: quantiles(repeat.delays) },
        longTasks,
        zoomGaps: spikes(data.zoom.draws),
        combatGaps: spikes(data.combat.draws),
        sustainedGaps: spikes(repeat.draws),
      }
      console.log(
        label,
        metadata.gpu,
        Object.entries(phases).map(([k, v]) => [k, v.fps, v.cpuMs.p95]),
        result.idle,
        result.heap.growth,
        result.sustained.fps,
        result.heap.warmGrowth,
        result.combatGaps,
      )
      results.push(result)
      await writeFile(process.env.REPORT ?? 'docs/pixi/performance.json', JSON.stringify(results, null, 2) + '\n')
      await page.close()
    }
} finally {
  await browser.close()
}
