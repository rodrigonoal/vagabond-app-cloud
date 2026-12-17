// Run after a production build. Real components, installed art, isolated offline browser.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { resolve } from 'node:path'

import { heightStudy } from './environment-height.mjs'
import { inspectPair } from './environment-parity.mjs'

const details=!!process.env.GM_DETAILS
const hill = !!process.env.GM_HILL
const fixedZoom=Number(process.env.GM_FIXED_ZOOM)
const matrix=!!process.env.GM_MATRIX || fixedZoom>0
const narrow=process.env.GM_MATRIX==='phone'
const paired=matrix || details || !!process.env.GM_PAIRED
const out = resolve('test-results-art', process.env.STUDY || 'offline')
mkdirSync(out, { recursive: true })
const source = resolve(process.env.REVIEW_ROOT || '.')
const host = await preview({ root: resolve(source,'apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const url = host.resolvedUrls.local[0]
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
page.on('pageerror', (error) => console.error(error))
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
  const factor=Number(process.env.GM_HEIGHT)
  const bundle = await build({
    plugins: [1,1.5,2].includes(factor)?[{name:'height-study', setup(api){
      api.onLoad({filter:/GmRelief\.tsx$/},async({path})=>{
        const {readFileSync}=await import('node:fs')
        const lifts=[-.72,-.36,0,.36,.72,.96].map(v=>v*factor)
        return {contents:readFileSync(path,'utf8').replace(/const lifts = .*\n/,'const lifts = '+JSON.stringify(lifts)+'\n'),loader:'tsx'}
      })
    }}]:[],
    stdin: {
      resolveDir: source,
      loader: 'tsx',
      contents: `
    import {createRoot} from 'react-dom/client'
    import {flushSync} from 'react-dom'
    import {PublicMap} from './apps/web/src/sheet/GmPresentation'
    import {projectGmScene,initialGmPresentationSettings} from './packages/domain/src/gm-presentation'
    import {GmMap} from './apps/web/src/sheet/GmMap'
    import {SheetTheme} from './apps/web/src/sheet/theme'
    import {party} from './tests/fixtures/gm-expedition'
    import {sceneryLights} from './packages/domain/src/gm-lights'
    import {gmAreaCoverage} from './packages/domain/src/gm-area-geometry'
    import {gmEnvironments} from './packages/domain/src/gm-encounter-layout'
    import {recipeFor} from './packages/domain/src/gm-environment-recipes'
    import {generateGmTacticalDraft} from './packages/domain/src/gm-tactical-draft'
    import {gmBackup,readGmBackup,initialGmTable,gmStorageKey} from './packages/domain/src/gm-table'
    import {gmMovementCells,gmParticipantMovement,gmSquareVisibility} from './packages/domain/src/gm-movement'
    import {gmFootprintsOverlap} from './packages/domain/src/gm-grid'
    import {metersPerSquare} from './packages/domain/src/distance'
    let heroes
    const nothing=()=>{}
    const studies = {heights:'field',trenches:'field',shoreCut:'bank',collapse:'field',terraces:'field',shoals:'flooded',torchlight:'dungeon'}
    Object.assign(window,{gmEnvironments:[...gmEnvironments,'snow','fishing','jungle',...(${hill}?Object.keys(studies):[])],study,view})
    let board,root,pub
    window.setGrid=visible=>{board={...board,gridStyle:{visible}}}
    window.publish=zoom=>{
      if(!pub){
        const pane=document.body.appendChild(document.createElement('aside'))
        pane.className='gm-presentation'
        pub=createRoot(pane)
      }
      const scene=projectGmScene({encounter:board,heroes},initialGmPresentationSettings,'pt')
      flushSync(()=>pub.render(<SheetTheme mode="light"><PublicMap scene={scene} zoom={zoom} centerRequest={board.id}/></SheetTheme>))
    }
    function study({name,seed,size,coherence,scale,replay}){
      heroes=party()
      const variant=name==='snow'||name==='fishing'?name:undefined
      const environment=studies[name]??(name==='jungle'?'clearing':variant==='snow'?'woodlandCamp':variant?'sailingShip':name)
      const layout={environment,variant}
      const args={layout,heroes,seed,size,distance:'standard'}
      const creatures=(name==='heights'||name==='trenches')?['harpy','archer','thug']:name==='shoals'?['harpy','electric-eel','dragon-young']:['bandit','archer',seed===106?'dragon-young':'thug']
      const draft=replay ? {board:replay,status:'ready'} : generateGmTacticalDraft({...args,mode:'full',manual:creatures.map(profileId=>({profileId,copies:1}))},gmAreaCoverage)
      const bare=generateGmTacticalDraft({...args,mode:'geometry'},gmAreaCoverage)
      if(!draft.board||bare.status!=='ready')throw Error(name+' '+seed+' '+draft.status+' '+bare.status)
      const table=initialGmTable()
      if(${!!process.env.GM_RECORD_SCENES})window.snapshot=JSON.stringify({...draft.board,discoveries:undefined})
      table.heroes=heroes
      table.sessions[0].encounters[0]=draft.board
      // Review-only edits use the ordinary save/load path. Keep the
      // benchmark relief, then stress high and sunken surfaces separately.
      if(coherence){
        const b=draft.board
        const ambient=seed===32||seed===5?'lit':seed===49?'dim':'dark'
        b.lighting={profile:name==='jungle'?'jungle':b.lighting?.profile??'dungeon',level:'atmospheric',ambient}
        const party=b.tokens.filter(t=>t.kind==='hero')
        if(!party.length)throw Error('Missing carriers')
        if(seed!==32 && seed!==5){
          const level=seed===49?2:-1
          if(b.relief?.length) b.relief=b.relief.map(({trim,...c})=>({...c,level}))
          else {
            const {x,y}=party[0]
            b.relief=[]
            for(let u=Math.max(0,x-1);u<=Math.min(b.columns-1,x+(party[0].width??1));u++)
            for(let v=Math.max(0,y-1);v<=y+(party[0].height??1)-1;v++)
              if(!b.tokens.some(t=>t.terrain==='wall'&&gmFootprintsOverlap(t,{x:u,y:v})))
                b.relief.push({x:u,y:v,level,material:'stone',walkable:true,rim:'climb',...(u===x&&v===y&&{edges:{south:'stairs'}})})
          }
          for(const [i,t] of party.slice(0,seed===49?1:2).entries())t.lights=[{id:i?'torch-frigidflame':'torch-basic',on:true}]
        }
      }
      if(name==='heights'||name==='trenches')(${heightStudy.toString()})(draft.board,heroes,name==='trenches')
      if(name==='torchlight'){
        draft.board.lighting.ambient='dark'
        draft.board.tokens.filter(t=>t.kind==='hero').slice(0,2).forEach((t,i)=>{
          t.lights=[{id:i?'torch-frigidflame':'torch-basic',on:true}]
        })
      }
      if(['collapse','terraces','shoreCut'].includes(name)){
        const b=draft.board, beach=name==='shoreCut', raised=name==='terraces'
        b.tokens=b.tokens.filter(t=>t.kind!=='object'||(beach&&t.surface))
        b.relief=[]
        const put=(x,y,material,level,access)=>{
          b.relief.push({x,y,material,level,walkable:material!=='gap',rim:'climb',...(access&&{edges:{south:access}})})
        }
        if(beach) {
          for(const [x,y] of [[8,3],[9,3],[8,4],[9,4],[10,4],[9,5],[10,5],[9,6],[9,7]])put(x,y,'sand',-2)
        } else {
          for(const [i,material] of ['rock','sand','earth','timber','ice','stone'].entries()){
            const x=3+(i%3)*3, y=i<3?2:6
            for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])put(x+u,y+v,material,raised?1+i%2:-1-i%2,
              raised&&u===0&&v===1?['ramp','ladder','stairs'][i%3]:undefined)
          }
          if(!raised) {
            put(4,4,'gap',-2)
            for(let x=6;x<11;x++)put(x,9,'gap',-2)
          }
        }
      }
      // A disposable copy of the furnished benchmark, with both bed axes
      // and the standard dwarf, human and centaur party at the tables.
      if(scale && name==='tavern' && seed===32){
        const b=draft.board
        b.tokens=b.tokens.filter(t=>t.kind!=='enemy')
        const prop=b.tokens.find(t=>t.scenery==='table'&&t.width===2)
        for(const [id,x,y,width,height,scenery] of [[901,5,4,2,1,'bed'],[902,8,3,1,2,'bed'],[903,6,9,1,2,'bench']]){
          const piece={...prop,id,x,y,width,height,scenery,footprint:undefined,mirrored:false}
          if(b.tokens.some(t=>gmFootprintsOverlap(piece,t)))throw Error('Scale fixture collision')
          b.tokens.push(piece)
        }
        b.enemies=[]
      }
      if(${details} && name==='dungeon'){
        // Exercise both axes of a closed door and the unstyled arch
        // fallback on a disposable copy of a generated encounter.
        let side=false
        for(const t of draft.board.tokens.filter(t=>t.door)){
          if(t.y===0){delete t.doorway;continue}
          if(t.y===draft.board.rows-1 || (!side && t.height>1)){
            t.door='closed'
            t.terrain='wall'
            if(t.height>1)side=true
          }
        }
      }
      if(${paired}) for(const t of draft.board.tokens)t.publication={visible:true,showTerrain:true}
      const saved=gmBackup(table)
      localStorage.setItem(gmStorageKey,saved)
      board=readGmBackup(localStorage.getItem(gmStorageKey)).sessions[0].encounters[0]
      const actors=board.tokens.filter(t=>t.kind!=='object')
      const walls=board.tokens.filter(t=>t.terrain==='wall')
      const see=gmSquareVisibility(board)
      const immobile=actors.filter(t=>{
        const moves=gmMovementCells(board,t,gmParticipantMovement(t,heroes.find(h=>h.id===t.heroId),board.enemies.find(e=>e.id===t.enemyId)),heroes)
        if(moves.some(pt=>walls.some(w=>gmFootprintsOverlap({...t,...pt},w))))throw Error('Collision '+name)
        return !moves.length
      })
      return { scene:coherence?board.tokens.map(({x,y,width,height,scenery,kind,lights,door})=>[x,y,width,height,scenery,kind,lights,door]):undefined, fires:board.tokens.filter(t=>t.kind==='object'&&sceneryLights(t).some(s=>s.on)).length,level:board.relief?.[0]?.level,metres:(board.relief?.[0]?.level??0)*metersPerSquare,ladders:board.relief?.filter(c=>Object.values(c.edges??{}).includes('ladder')).length,material:board.relief?.[0]?.material,shape:board.relief?.map(c=>c.x+','+c.y).join('/'),raised:board.relief?.length,light:board.lighting,name,seed,size,status:draft.status,w:board.columns,h:board.rows,immobile:immobile.length,
        targets:actors.filter(t=>actors.some(o=>t!==o&&see(t,o))).length,doors:board.tokens.filter(t=>t.door).length,
        scenery:board.tokens.filter(t=>t.scenery).length,first:recipeFor(environment,variant)?.required[0]}
    }
    function view(populated){
      if(!root){
        document.getElementById('root').hidden=true
        const holder=document.body.appendChild(document.createElement('main'))
        holder.className='gm-workspace gm-desk'
        root=createRoot(holder)
      }
      const rendered=populated?board:{...board,enemies:[],tokens:board.tokens.filter(t=>t.kind==='object')}
      const encounter=window.flat?{...rendered,relief:undefined,lighting:undefined}:rendered
      flushSync(()=>root.render(<SheetTheme mode="light"><GmMap sizedParticipants encounter={encounter} heroes={heroes}
        edit={nothing} onSelect={nothing} saveUnderlay={nothing} onPlace={nothing} cancelPlacement={nothing} onHeroAppearance={nothing}/></SheetTheme>))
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
    loader: { '.css': 'empty', '.png': 'dataurl' },
    write: false,
    platform: 'browser',
    minify: true,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.addStyleTag({
    content: `
    body > main.gm-workspace {display:block!important;position:fixed;inset:0 auto auto 0;width:900px;height:520px;padding:0}
    body > main .gm-map-scroll{position:fixed!important;inset:0 auto auto 0!important;width:900px!important;height:520px!important;max-height:none!important;z-index:500;background:#ded6c9}
  `,
  })
  if (process.env.GM_NEUTRAL)
    await page.evaluate(() => localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ neutral: true })))
  const names = (await page.evaluate(() => window.gmEnvironments)).filter((s) =>
    new RegExp(process.argv[2] || '.').test(s),
  )
  const report = []
  const coherence = paired || !!process.env.GM_COHERENCE
  if(paired){
    await page.setViewportSize(narrow?{width:780,height:690}:{width:1800,height:520})
    await page.addStyleTag({content:`
    body > aside.gm-presentation,body > aside .gm-public-viewport{display:block!important;position:fixed!important;inset:0 auto auto 900px!important;width:900px!important;height:520px!important;padding:0;z-index:501}
    `})
  }
  if(narrow)await page.addStyleTag({content:`
    body > main.gm-workspace,body > main .gm-map-scroll,body > aside.gm-presentation,body > aside .gm-public-viewport{width:390px!important;height:690px!important}
    body > aside.gm-presentation,body > aside .gm-public-viewport{left:390px!important}
  `})
  for (const name of names) {
    for (const [index, seed] of (details ? [name==='sweetWorkshop'?5:32] : coherence ? [32, 49, 106] : [32, 7, 19, 49, 81, 106, 13, 42, 64, 97])
      .slice(0, Number(process.argv[3] || 10))
      .entries()) {
      const size = coherence
        ? seed === 49
          ? 'large'
          : 'medium'
        : ['medium', 'small', 'medium', 'large', 'medium', 'medium', 'small', 'large', 'medium', 'veryLarge'][index]
      const replay = process.env.GM_REPLAY_SCENES && JSON.parse(gunzipSync(readFileSync(
        resolve(process.env.GM_REPLAY_SCENES,name+'-'+seed+'.json.gz'))).toString())
      const entry = await page
        .evaluate((args) => window.study(args), { name, seed, size, coherence, scale:!!process.env.GM_SCALE, replay })
        .catch((error) => {
          console.error(error.message)
          process.exitCode = 1
        })
      if (!entry) continue
      if(process.env.GM_RECORD_SCENES)
        writeFileSync(out+'/'+name+'-'+seed+'.json.gz',gzipSync(await page.evaluate(()=>window.snapshot)))
      report.push(entry)
      for (const populated of coherence ? [true] : [true, false]) {
        await page.evaluate(
          async ({ populated, zoomOut }) => {
            window.view(populated)
            const main = document.querySelector('body > main')
            const button = Array.from(main.querySelectorAll('button')).find((b) => b.textContent === 'Diorama')
            if (button.getAttribute('aria-pressed') !== 'true') button.click()
            const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
            await frame()
            main.querySelector('[aria-label="Ajustar e centralizar mapa"]').click()
            await frame()
            for (let step = 0; step < zoomOut; step++) {
              main.querySelector('[aria-label="Diminuir zoom"]').click()
              await frame()
            }
            await Promise.all([...main.querySelectorAll('img')].map((img) => img.decode()))
            await frame()
            const top = main.querySelector('.gm-map-scroll').getBoundingClientRect().top
            for (const ridge of main.querySelectorAll('.gm-rock-bed img')) {
              const rect = ridge.getBoundingClientRect()
              if (!rect.width || rect.top < top - 1) throw Error('Hidden or clipped rock at ' + rect.top)
            }
          },
          { populated, zoomOut: Number(process.env.GM_REVIEW_ZOOM_OUT || 0) },
        )
        const margin = await page.locator('body > main .gm-map-scroll').getAttribute('data-surroundings')
        if (populated) entry.surroundings = margin
        if (process.env.GM_NEUTRAL && margin) throw Error('Neutral setting ignored')
        if (margin)
          await page.evaluate(async () => {
            const nodes = document.querySelectorAll('body > main .gm-surroundings image')
            await Promise.all(
              [...new Set([...nodes].map((n) => n.getAttribute('href')))].map(async (src) => {
                const img = new Image()
                img.src = src
                await img.decode()
              }),
            )
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          })
        if (populated) {
          await page.waitForFunction(
            () =>
              !document.querySelector('body > main span.pixel-sprite, body > main .gm-cutaway:not([data-painted="true"])') &&
              document.querySelectorAll('body > main canvas[data-miniature]').length >= 3 &&
              [...document.querySelectorAll('body > main canvas.pixel-sprite')].every((c) => {
                const ctx = c.getContext('2d')
                return ctx && ctx.getImageData(0, 0, c.width, c.height).data.some((a, i) => i % 4 === 3 && a)
              }),
          )
          entry.lights = await page.locator('body > main [data-emitter]').count()
          if (coherence && entry.lights !== (name==='torchlight'?2:['heights','trenches'].includes(name)?1:index) + entry.fires) throw Error('Review lights missing for ' + name)
        }
        if(paired){
          if(matrix) {
            for(const zoom of fixedZoom ? [fixedZoom] : process.env.GM_HEIGHT?[.5,.65,1]:[.5,.65,1,1.75]) for(const show of process.env.GM_HEIGHT?[false,true]:[zoom===.65||zoom===1]) {

              await page.evaluate(visible=>{
                window.setGrid(visible)
                window.view(true)
              },show)
              const key=zoom*100+(show?'-grid':'-bare')
              entry[key]=await page.evaluate(inspectPair,{name,seed,zoom,lights:entry.lights})
              await page.screenshot({path:out+'/'+name+'-'+seed+'-'+key+'.jpg',quality:90})
            }
            continue
          }
          for(const wide of [false,true]){
            entry[wide?'wide':'fit']=await page.evaluate(inspectPair,{name,seed,wide,lights:entry.lights}).catch(error=>{
              console.error(error.message.split('\n')[0])
              process.exitCode=1
            })
            await page.screenshot({path:out+'/'+name+'-'+seed+(wide?'-wide':'')+'.jpg',quality:90})
          }
          if(details && name==='dungeon'){
            entry.tactical=await page.evaluate(async()=>{
              const main=document.querySelector('body > main')
              const button=Array.from(main.querySelectorAll('button')).find(b=>/Tática|Tactical/.test(b.textContent))
              button.click()
              await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
              const art=[...main.querySelectorAll('.gm-masonry img')]
              await Promise.all(art.map(im=>im.decode()))
              return [...new Set(art.map(im=>im.src.split('/').pop().split('.')[0]))]
            })
            await page.screenshot({path:out+'/doors.jpg',clip:{x:0,y:0,width:900,height:520}})
          }
          if(entry.fit && entry.wide && entry.fit.width.some((w,i)=>w<=entry.wide.width[i]))throw Error('Zoom did not change '+name+' '+seed)
          continue
        }
        if (populated && index === 0 && process.env.GM_RELIEF_TIMINGS) {
          entry.render = await page.evaluate(() => {
            const results = {}
            for (const flat of [true, false]) {
              window.flat = flat
              const times = []
              for (let i = 0; i < 15; i++) {
                const t = performance.now()
                window.view(true)
                document.querySelector('body > main .gm-grid').getBoundingClientRect()
                if (i >= 3) times.push(performance.now() - t)
              }
              results[flat ? 'flatMs' : 'reliefMs'] = times.sort((a, b) => a - b)[6]
            }
            return results
          })
        }
        await page.screenshot({
          path: out + '/' + name + '-' + seed + (populated ? '' : '-empty') + '.jpg',
          quality: 90,
          clip: { x: 0, y: 0, width: 900, height: 520 },
        })
        if (populated && process.env.GM_BOUNDARIES) {
          entry.views = { normal: await page.evaluate(() => {
            const box = document.querySelector('body > main .gm-grid').getBoundingClientRect()
            return [box.x,box.y,box.width,box.height]
          }) }
          for (const [view, change] of [
            ['wide', -2],
            ['max', 10],
          ]) {
            entry.views[view] = await page.evaluate(async (delta) => {
              const main = document.querySelector('body > main')
              const zoom = main.querySelector(
                delta < 0 ? '[aria-label="Diminuir zoom"]' : '[aria-label="Aumentar zoom"]',
              )
              const frame = () => new Promise((r) => requestAnimationFrame(r))
              for (let i = 0; i < Math.abs(delta) && !zoom.disabled; i++) {
                zoom.click()
                await frame()
              }
              await frame()
              const pane = main.querySelector('.gm-map-scroll')
              pane.scrollTo(0, 0)
              await frame()
              const box = main.querySelector('.gm-grid').getBoundingClientRect()
              const percent = main.querySelector('.gm-map-zoom-level').textContent
              if (delta > 0 && percent.trim() !== '250%') throw Error('Missing maximum zoom ' + percent)
              return {
                percent,
                x: box.x,
                y: box.y,
                width: box.width,
                height: box.height,
                scroll: [pane.scrollWidth, pane.scrollHeight],
              }
            }, change)
            await page.screenshot({
              path: out + '/' + name + '-' + seed + '-' + view + '.jpg',
              quality: 92,
              clip: { x: 0, y: 0, width: 900, height: 520 },
            })
          }
        }
        if (process.env.GM_NEUTRAL && coherence) {
          const style = await page.addStyleTag({ content: 'body > main .gm-map-scroll{background:#302837!important}' })
          await page.screenshot({
            path: out + '/' + name + '-' + seed + '-matte.jpg',
            quality: 90,
            clip: { x: 0, y: 0, width: 900, height: 520 },
          })
          await style.evaluate((node) => node.remove())
        }
      }
    }
    writeFileSync(out + '/' + name + '.json', JSON.stringify(report.filter((row) => row.name === name)))
    console.log(
      name,
      report
        .filter((r) => r.name === name && (r.status !== 'ready' || r.immobile))
        .map((r) => [r.seed, r.status, r.immobile]),
    )
  }
} finally {
  await browser.close()
  host.httpServer.close()
}
