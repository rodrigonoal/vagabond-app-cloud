import { expect, type Page, type TestInfo } from '@playwright/test'
import {gmStorageKey, gmBackup} from '@vagabond/domain/gm-table'
import {enableGmAccount} from './account-navigation'
import {liveFixture} from '../fixtures/gm-live'

export const origin = process.env.PAIR_BUILD ? 'http://127.0.0.1:4579' : 'http://127.0.0.1:4580'
export const identity = 'QA-Presentation-96baa99f'
export async function launchPair(page:Page, faults:string[], fixture: Pick<ReturnType<typeof liveFixture>,'table'|'encounter'> = liveFixture()) {
  const context = page.context()
  const issues:string[] = []
  const publicMessages:unknown[]=[]
  await context.exposeBinding('__qaPublic',(_source, data)=>publicMessages.push(data))
  await context.route('**/*', route => {
    const req = route.request(), url = new URL(req.url())
    if (url.origin !== origin || req.method() !== 'GET') return route.abort()
    if (url.pathname.startsWith('/api/')) return route.fulfill({json:{items:[],total:0}})
    return route.fallback()
  })
  await enableGmAccount(context)
  context.on('request',req=>{
    if(req.resourceType()==='media'||/\.(wav|mp3|ogg|m4a|flac)(\?|$)/i.test(req.url())) issues.push(req.url())
  })
  context.on('console',msg=>{if(msg.text().startsWith('Audio attempt')) issues.push(msg.text())})
  await context.addInitScript(disabled=>{
    const side = () => location.pathname.includes('gm-apresentacao')?'player':'gm'
    Object.assign(window,{gmTraceEnabled:true,noGL:undefined})
    const send = BroadcastChannel.prototype.postMessage
    BroadcastChannel.prototype.postMessage = function(data){
      if (['scene','patch','impact','cue','health','request'].includes(data?.type))
        Reflect.get(window,'__qaPublic')(data)
      return send.call(this,data)
    }
    const open = window.open
    window.open = (url,name)=>open(url,name,'popup,width=1600,height=900,left=600,top=40')
    const canvas = HTMLCanvasElement.prototype
    canvas.getContext = new Proxy(canvas.getContext,{apply(target,receiver,args){
      if ((Reflect.get(window,'noGL') ?? disabled.includes(side())) && /webgl/.test(args[0])) return null
      return Reflect.apply(target,receiver,args)
    }})
    for (const [object,key] of [[HTMLMediaElement.prototype,'play'],[window.speechSynthesis,'speak'],[AudioNode.prototype,'connect']] as const) {
      if(object) Reflect.set(object,key,new Proxy(Reflect.get(object,key),{apply(target,receiver,args){
        console.error('Audio attempt '+key)
        return Reflect.apply(target,receiver,args)
      }}))
    }
    const timings:number[] = [], tasks:number[] = []
    new PerformanceObserver(list=>tasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask'})
    let last = 0
    const observer = new MutationObserver(records=>{
      if(!records.some(r=>r.attributeName==='data-draws')) return
      const now=performance.now()
      if(last) timings.push(now-last)
      last=now
    })
    const watch=()=>observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-draws']})
    window.addEventListener('DOMContentLoaded',watch)
    watch()
    Object.assign(window,{timings,tasks})
  },faults)
  const {table,encounter}=fixture
  table.sessions[0].name ||= identity
  encounter.name=identity
  encounter.notes='PRIVATE-QA-96baa99f'
  await page.goto(origin+'/sobre')
  expect(new URL(page.url()).origin).toBe(origin)
  expect(await page.evaluate(async ()=>(await (await fetch('/api/v1/auth/get-session')).json()).user.id))
    .toBe('00000000-0000-4000-8000-000000000001')
  expect(await page.evaluate(k=>localStorage.getItem(k),gmStorageKey)).toBeNull()
  await page.evaluate(([key,save])=>localStorage.setItem(key,save),[gmStorageKey,gmBackup(table)])
  await page.goto(origin+'/gm')
  await expect(page.locator('.gm-grid [data-token="1"]').first()).toBeVisible()
  expect(await page.evaluate(k=>localStorage.getItem(k),gmStorageKey)).toContain(identity)
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const win=async(view:Page)=>(await (await context.newCDPSession(view)).send('Browser.getWindowForTarget')).windowId
  expect(await win(page)).not.toBe(await win(player))
  await player.setViewportSize({width:1600,height:900})
  await expect(player.locator('.gm-public-marker[data-token="1"]')).toBeVisible()
  return {player,issues,publicMessages}
}
export async function capture(info:TestInfo,gm:Page,player:Page,label:string){
  await Promise.all([gm,player].map((p,i)=>p.screenshot({path:info.outputPath(label+(i?'-player':'-gm')+'.png')})))
}
export async function report(view:Page){
  return view.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('.gm-grid canvas[data-battlefield]')
    const gl=canvas?.dataset.battlefield==='ready'?canvas.getContext('webgl2'):null
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const t=(Reflect.get(window,'timings') as number[]).slice(3).sort((a,b)=>a-b)
    return {backend:canvas?.dataset.battlefield,renderer:ext&&gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      draws:canvas?.dataset.draws, lost:gl?.isContextLost(),visible:document.visibilityState,dpr:devicePixelRatio,
      size:[innerWidth,innerHeight],p:[.5,.95,.99].map(q=>t[Math.floor(q*t.length)]),tasks:Reflect.get(window,'tasks'),
      status:document.querySelector('.gm-link-status')?.textContent}
  })
}
