// Run after a production build. Real components, installed art, isolated offline browser.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const out = resolve('test-results-art', process.env.STUDY || 'offline')
mkdirSync(out, { recursive: true })
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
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
    import {gmAreaCoverage} from './packages/domain/src/gm-area-geometry'
    import {gmEnvironments} from './packages/domain/src/gm-encounter-layout'
    import {recipeFor} from './packages/domain/src/gm-environment-recipes'
    import {generateGmTacticalDraft} from './packages/domain/src/gm-tactical-draft'
    import {gmBackup,readGmBackup,initialGmTable,gmStorageKey} from './packages/domain/src/gm-table'
    import {gmMovementCells,gmParticipantMovement,gmSquareVisibility} from './packages/domain/src/gm-movement'
    import {gmFootprintsOverlap} from './packages/domain/src/gm-grid'
    import {metersPerSquare} from './packages/domain/src/distance'
    const heroes=party(), nothing=()=>{}
    Object.assign(window,{gmEnvironments:[...gmEnvironments,'snow','fishing'],study,view})
    let board,root
    function study({name,seed,size}){
      const variant=name==='snow'||name==='fishing'?name:undefined
      const environment=variant==='snow'?'woodlandCamp':variant?'sailingShip':name
      const layout={environment,variant}
      const args={layout,heroes,seed,size,distance:'standard'}
      const creatures=['bandit','archer',seed===106?'dragon-young':'thug']
      const draft=generateGmTacticalDraft({...args,mode:'full',manual:creatures.map(profileId=>({profileId,copies:1}))},gmAreaCoverage)
      const bare=generateGmTacticalDraft({...args,mode:'geometry'},gmAreaCoverage)
      if(!draft.board||bare.status!=='ready')throw Error(name+' '+seed+' '+draft.status+' '+bare.status)
      const table=initialGmTable()
      table.heroes=heroes
      table.sessions[0].encounters[0]=draft.board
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
      return {level:board.relief?.[0]?.level,metres:(board.relief?.[0]?.level??0)*metersPerSquare,ladders:board.relief?.filter(c=>Object.values(c.edges??{}).includes('ladder')).length,material:board.relief?.[0]?.material,shape:board.relief?.map(c=>c.x+','+c.y).join('/'),raised:board.relief?.length,light:board.lighting,name,seed,size,status:draft.status,w:board.columns,h:board.rows,immobile:immobile.length,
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
    loader: { '.css': 'empty' },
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
  const names = (await page.evaluate(() => window.gmEnvironments)).filter((s) =>
    new RegExp(process.argv[2] || '.').test(s),
  )
  const report = []
  for (const name of names) {
    for (const [index, seed] of [32, 7, 19, 49, 81, 106, 13, 42, 64, 97]
      .slice(0, Number(process.argv[3] || 10))
      .entries()) {
      const size = ['medium', 'small', 'medium', 'large', 'medium', 'medium', 'small', 'large', 'medium', 'veryLarge'][
        index
      ]
      const entry = await page
        .evaluate((args) => window.study(args), { name, seed, size })
        .catch((error) => {
          console.error(error.message)
          process.exitCode = 1
        })
      if (!entry) continue
      report.push(entry)
      for (const populated of [true, false]) {
        await page.evaluate(async (populated) => {
          window.view(populated)
          const main = document.querySelector('body > main')
          const button = Array.from(main.querySelectorAll('button')).find((b) => b.textContent === 'Diorama')
          if (button.getAttribute('aria-pressed') !== 'true') button.click()
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
          await frame()
          main.querySelector('[aria-label="Ajustar e centralizar mapa"]').click()
          await frame()
          await Promise.all([...main.querySelectorAll('img')].map((img) => img.decode()))
          await frame()
          const top = main.querySelector('.gm-map-scroll').getBoundingClientRect().top
          for (const ridge of main.querySelectorAll('.gm-rock-bed img')) {
            const rect = ridge.getBoundingClientRect()
            if (!rect.width || rect.top < top - 1) throw Error('Hidden or clipped rock at ' + rect.top)
          }
        }, populated)
        if(populated&&index===0&&process.env.GM_RELIEF_TIMINGS){
          entry.render=await page.evaluate(()=>{
            const results={}
            for(const flat of [true,false]){
              window.flat=flat
              const times=[]
              for(let i=0;i<15;i++){
                const t=performance.now()
                window.view(true)
                document.querySelector('body > main .gm-grid').getBoundingClientRect()
                if(i>=3) times.push(performance.now()-t)
              }
              results[flat?'flatMs':'reliefMs']=times.sort((a,b)=>a-b)[6]
            }
            return results
          })
        }
        await page.screenshot({
          path: out + '/' + name + '-' + seed + (populated ? '' : '-empty') + '.jpg',
          quality: 90,
          clip: { x: 0, y: 0, width: 900, height: 520 },
        })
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
