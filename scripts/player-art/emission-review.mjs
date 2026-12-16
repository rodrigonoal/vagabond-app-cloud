// Run after a production build. Real components, installed art, isolated offline browser.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const out = resolve('test-results-art', process.env.STUDY || 'emission')
mkdirSync(out, { recursive: true })
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const url = host.resolvedUrls.local[0]
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
page.on('pageerror', (error) => {
  console.error(error)
  process.exitCode = 1
})
page.setDefaultTimeout(15000)
try {
  await page.goto(url + 'mesa-local/')
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.register('/mesa-local/sw.js')
    await navigator.serviceWorker.ready
    if (!registration.active) throw Error('Missing local cache')
    localStorage.setItem('gm-local-installed', '1')
  })
  await context.setOffline(true)
  await page.reload()
  await page.waitForSelector('.gm-workspace')
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
    import {createRoot} from 'react-dom/client'
    import {flushSync} from 'react-dom'
    import {GmMap} from './apps/web/src/sheet/GmMap'
    import {SheetTheme} from './apps/web/src/sheet/theme'
    import {party} from './tests/fixtures/gm-expedition'
    import {PublicMap} from './apps/web/src/sheet/GmPresentation'
    import {masks,magical} from './apps/web/src/sheet/gm-emission'
    import {initialGmTable} from './packages/domain/src/gm-table'
    import {gmScenery} from './packages/domain/src/gm-scenery'
    import {projectGmScene,initialGmPresentationSettings} from './packages/domain/src/gm-presentation'
    import {lightIds,lightBand} from './packages/domain/src/light-items'
    const heroes=party(), nothing=()=>{}
    document.getElementById('root').hidden=true
    const holder=document.body.appendChild(document.createElement('main'))
    holder.className='gm-workspace gm-desk'
    const viewer=document.body.appendChild(document.createElement('aside'))
    viewer.className='gm-presentation'
    const desk=createRoot(holder), pub=createRoot(viewer)
    const board=initialGmTable().sessions[0].encounters[0]
    const hero=heroes[0]
    const portrait=hero.combat.sprite
    const prop={id:1,name:'',kind:'object',symbol:'box',color:'ink',publication:{visible:true,showTerrain:true},x:4,y:3}
    const frame=()=>new Promise(requestAnimationFrame)
    const hash=el=>{
      if(!el)return 'off'
      const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data
      return pixels.reduce((acc,v)=>Math.imul(acc^v,16777619),2166136261)
    }
    const fail=msg=>{throw Error(msg)}
    const carried=['torch-basic','torch-frigidflame','torch-sentry','torch-repel-beast','lamp','hooded-lantern','bullseye-lantern']
    window.sources=[...Object.keys(masks),...lightIds.map(id=>'fixed/'+id),...carried.map(id=>'held/'+id),...carried.map(id=>'east/'+id),'orb','flame','none','wall']
    window.check=async function(name){
      const east=name.startsWith('east/')
      const hand=east?'left':'right'
      const held=east||name.startsWith('held/')
      const fixed=name.startsWith('fixed/')
      const custom=['orb','flame','none'].includes(name)
      const id=name.split('/')[1]
      const mechanical=held||fixed||custom||magical.has(name)||['fire','cookpot','fireplace','altar'].includes(name)
      const lens=name==='wall'?'lancet':name
      const token={...prop}
      const extra=[]
      let surface='stone'
      if(held) {
        hero.combat={...hero.combat,heldLights:[{id,slot:hand}],sprite:{...portrait,both:false,left:undefined,right:undefined,[hand]:id.startsWith('torch')?'torch':'lantern'}}
        Object.assign(token,{kind:'hero',heroId:hero.id,facing:east?'east':'west'})
      }else if(['sconce','lantern','oak-window','wall'].includes(name)){
        surface=name==='wall'?'stone':'wood'
        if(name==='wall')extra.push({...prop,id:2,x:8,y:5,scenery:'riverOne'})
        if(name==='lantern'||name==='sconce'){
          extra.push({...prop,id:3,x:7,y:6,scenery:'fireplace',lights:[{id:'fixture',on:false}]})
          if(name==='lantern'){
            Object.assign(token,{scenery:'counter',width:2})
            extra.push({...prop,id:2,scenery:'counter',x:6,width:2})
          }else{
            extra.push({...prop,id:2,scenery:'counter',x:7,width:2})
            extra.push({...prop,id:4,symbol:'wall',terrain:'wall',x:1,y:1,height:3,windowLight:false})
          }
        }
        if(name!=='lantern')Object.assign(token,{x:1,y:0,symbol:'wall',terrain:'wall',width:name==='sconce'?2:6})
      }else if(!fixed&&!custom){
        const [width,height]=gmScenery[name].footprint
        Object.assign(token,{scenery:name,width,height})
      }
      const render=async(on,other)=>{
        const sourceId=name==='altar'?'candle-basic':id??'fixture'
        const source={id:sourceId,on,...(!lightBand(sourceId)&&{band:'close'}),...(id==='bullseye-lantern'&&{beam:'cone'}),...(held&&{slot:hand})}
        const primary=mechanical&&!custom?{...token,lights:[source]}:{...token,windowLight:on}
        const points=custom?[{x:5,y:4,light:{id:'fixture',squares:2.5,color:'#49debc',appearance:name,on}}]:undefined
        const secondary={...prop,id:12,x:4,y:2,lights:[{id:'torch-basic',on:true}]}
        const encounter={...board,columns:12,rows:9,surface,heroIds:held?[hero.id]:[],
          tokens:[...(custom?[]:[primary]),...extra,...(other?[secondary]:[])],
          lighting:{profile:'temple',ambient:'dark',level:'atmospheric',points}}
        const scene=projectGmScene({encounter,heroes},initialGmPresentationSettings,'pt')
        flushSync(()=>{
          desk.render(<SheetTheme mode="light"><GmMap sizedParticipants encounter={encounter} heroes={[...heroes]}
            edit={nothing} onSelect={nothing} saveUnderlay={nothing} onPlace={nothing} cancelPlacement={nothing} onHeroAppearance={nothing}/></SheetTheme>)
          pub.render(<SheetTheme mode="light"><PublicMap scene={scene} zoom={1} centerRequest={0}/></SheetTheme>)
        })
        const button=Array.from(holder.querySelectorAll('button')).find(b=>b.textContent==='Diorama')
        if(button?.getAttribute('aria-pressed')==='false')button.click()
        await frame()
        await Promise.all([...holder.querySelectorAll('img'),...viewer.querySelectorAll('img')].map(img=>img.decode()))
        await frame()
        const results=[holder,viewer].map((el,j)=>{
          const grid=el.querySelector('.gm-grid')
          const check=(v,msg)=>{if(!v)fail((j?'Presentation ':'Desk ')+name+' '+on+'/'+other+' '+msg)}
          check(grid?.hasAttribute('data-diorama'),'missing diorama')
          check(grid.querySelectorAll('[data-emitter]').length===Number(on&&mechanical)+Number(other),'coverage mismatch')
          const film=grid.querySelector('canvas.gm-light-falloff')
          const mask=grid.querySelector('[data-mask="'+lens+'"].gm-prop-emission')
          const miniature=grid.querySelector('canvas[data-miniature]')
          if(masks[lens]){
            check(!!mask===on,'wrong mask state')
            if(on){
              const data=mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data
              check(data.some((a,i)=>i%4===3&&a&&Math.max(data[i-1],data[i-2],data[i-3])>218),'empty mask')
              check(mask.getBoundingClientRect().width>0,'invisible mask')
            }
          }
          if(held)check(miniature,'missing portrait')
          if(custom)check(grid.querySelectorAll('[data-carrier="-1"]').length===Number(on&&name!=='none'),'unexpected visual')
          if(on||other){
            check(film,'missing light film')
            const data=film.getContext('2d').getImageData(0,0,film.width,film.height).data
            check(data.some((a,i)=>i%4===0&&a>20),'no illuminated pixels')
          }
          return {floor:hash(film),source:hash(mask??miniature)}
        })
        if(JSON.stringify(results[0])!==JSON.stringify(results[1]))fail('view mismatch '+name+' '+JSON.stringify(results))
        return results[0]
      }
      const dark=await render(false,false)
      const solo=await render(true,false)
      const pair=await render(true,true)
      const restored=await render(true,false)
      const off=await render(false,false)
      const second=await render(false,true)
      if(solo.floor===dark.floor||pair.floor===solo.floor||pair.floor===second.floor||
        solo.floor!==restored.floor||dark.floor!==off.floor||solo.source!==pair.source||
        restored.source!==solo.source||dark.source!==off.source||off.source!==second.source||
        (held&&solo.source===dark.source))fail(name+' independence failure '+JSON.stringify({dark,solo,pair,restored,off,second}))
      return {name,dark,solo,pair,restored,off,second}
    }
  `,
    },
    define: {
      'import.meta.url': 'location.href',
      'import.meta.env.PROD': 'true',
      'import.meta.env.DEV': 'false',
      'process.env.NODE_ENV': '"production"',
    },
    jsx: 'automatic',
    bundle: true,
    loader: { '.css': 'empty' },
    write: false,
    platform: 'browser',
    minify: true,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const names = await page.evaluate(() => window.sources)
  const report = []
  for (const name of names.filter((n) => new RegExp(process.argv[2] || '.').test(n))) {
    try {
      report.push(await page.evaluate((name) => window.check(name), name))
    } catch (error) {
      console.error(name, error.message.slice(0, 540))
      process.exitCode = 1
    }
  }
  writeFileSync(out + '/audit.json', JSON.stringify(report, null, 2))
  console.log(report.length + ' offline checks passed in both GM views')
} finally {
  await browser.close()
  await host.httpServer.close()
}
