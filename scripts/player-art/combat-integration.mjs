// Run from the repository root with Node 24 after building the web app.
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve, join } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'

import { execFileSync } from 'node:child_process'
const root = 'docs/sprite-studies/production/combat/vfx/integration'
const variant = process.argv.find((s) => s.startsWith('--variant='))?.split('=')[1]
const flanks = process.argv.includes('--flanks')
const movies = process.argv.includes('--record')
const quick = process.argv.includes('--quick')
const out = root
mkdirSync(out, { recursive: true })
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch()
async function bundle(previous) {
  return (
    await build({
      stdin: {
        resolveDir: process.cwd(),
        loader: 'tsx',
        contents: `
    import {createRoot} from 'react-dom/client'
    import {flushSync} from 'react-dom'
    import {PublicMap} from './apps/web/src/sheet/GmPresentation'
    import {projectGmScene,initialGmPresentationSettings} from './packages/domain/src/gm-presentation'
    import {SheetTheme} from './apps/web/src/sheet/theme'
    import {livingFixture} from './tests/fixtures/gm-living'
    import {showImpact} from './apps/web/src/sheet/GmCombatEffects'
    import {hazardField} from './apps/web/src/sheet/gm-effect-field'

    import {gmCreatureFootprint} from './packages/domain/src/gm-size'
    import {rememberTravel} from './apps/web/src/sheet/gm-travel'
    const i=${previous ? 0 : 1}
    const holder=document.body.appendChild(document.createElement('aside'))
    holder.id='view'+i
    holder.className='gm-presentation'
    holder.style.left=i*600+'px'
    const root=createRoot(holder)
    const selector='#view'+i+' .gm-public-map'
    window['stage'+i]=(name,zoom,tempo)=>{
      document.documentElement.style.setProperty('--gm-tempo',String(tempo))
      const {encounter:e,hero,table}=livingFixture('dual')
      const [caster,,enemy]=e.tokens
      e.columns=10
      e.rows=8
      const tactical=name.startsWith('flank')
      const ambient=['lit','dim','dark'].includes(name)?name:name==='ember'?'dark':name==='slime'?'lit':'dim'
      e.lighting={profile:'dungeon',level:'atmospheric',ambient}
      const pub={visible:true,showName:false,showHp:false,showTerrain:true}
      const west=name==='west'||name==='blade'
      const line=['west','east','staff','blade','dragon','eye','empty'].includes(name)
      const move=['ember','slime'].includes(name)
      const group=['lit','dim','dark'].includes(name)
      const [kind,direct]=name.split('-')
      e.tokens=[]
      delete hero.combat.weaponMagic
      hero.combat.sprite={...hero.combat.sprite,left:undefined,right:name==='staff'?'staff':name==='blade'?'sword':undefined}
      if(name==='blade'){
        hero.combat.loadout={right:'weapon:sword|1|1h'}
        hero.combat.weaponMagic=[{weapon:'sword-1',spell:'zap'}]
      }
      function add(profileId,x,y,id=2,props={}){
        const foe={...e.enemies[0],id:id+10,name:profileId,profileId}
        e.enemies.push(foe)
        const token={...enemy,...gmCreatureFootprint(foe),id,enemyId:foe.id,x,y,publication:pub,...props}
        e.tokens.push(token)
        return token
      }
      function floor(id,x,surface,extra={}){
        e.tokens.push({id,x,y:3,width:3,height:4,kind:'object',name:'',color:'ink',symbol:'initials',surface,publication:pub,...extra})
      }
      floor(45,2,undefined,{symbol:'wall',terrain:'wall',scenery:'curtainWall',width:6,height:1,y:1})
      if(tactical){
        e.surface=name.split('-')[1]
        if(e.surface==='stone')e.lighting.ambient='dark'
        e.tokens.push({...caster,x:3,y:4,facing:'east',publication:pub})
        const foe=add(i?'troll':'goblin',4,4,2,{size:'large'})
        const ally={...caster,id:7,heroId:2,x:4+(foe.width??1),y:i?5:4,publication:pub,facing:'west'}
        e.tokens.push(ally)
        if(i)add('guard',3,6,6,{side:'party'})
      }else if(move){
        if(name==='slime')floor(44,3,'grass')
        floor(43,6,'water',{terrain:'water'})
        add(name==='ember'?'elemental-fire':'green-slime',1,4,2,{facing:'east'})
        add('goblin',4,2,3)
      }else if(group){
        add('elemental-fire',1,3)
        add('gelatinous-cube',4,4,3)
        add('ghost',7,3,4)
        add('living-statue-crystal',6,6,5)
        add('skeleton-blazing-bones',2,6,6)
        add('goblin',4,2,7)
      }else{
        if(name==='dragon'||name==='eye')add(name==='dragon'?'dragon-hatchling':'ogler',1,4,1,{facing:'east'})
        else if(name!=='empty')e.tokens.push({...caster,x:west?8:1,y:4,facing:west?'west':'east',publication:pub})
        if(name!=='empty')add(name==='large'?'troll':name==='flight'?'harpy':'goblin',line?(west?2:7):name==='large'?4:5,4,2,name==='flight'?{movementMode:'fly'}:{})
        if(name==='crowd'||direct||['cold','acid','poison','magic'].includes(name)){
          add('orc',4,3,3)
          add('goblin',6,5,4)
          add('guard',7,3,5)
        }
      }
      const render=(path?)=>{
        const scene=projectGmScene({encounter:e,heroes:table.heroes},initialGmPresentationSettings,'en')
        if(path)rememberTravel(scene.tokens.find(t=>t.id===2),path)
        flushSync(()=>root.render(<SheetTheme mode="light"><PublicMap scene={scene} zoom={zoom} centerRequest={1}/></SheetTheme>))
      }
      render()
      window['play'+i]=()=>{
        if(group||tactical)return
        if(move){
          e.tokens.find(t=>t.id===2).x=7
          render(Array.from({length:7},(_,i)=>({x:i+1,y:4})))
          return
        }
        const damageType=line?'shock':['single','large','crowd','flight'].includes(name)?'fire':kind
        if(direct)return showImpact({attacker:1,targets:[2],result:'damage',damageType},selector)
        const area={tool:line?'line':'sphere',origin:{x:line?(west?8:1):5,y:4},end:{x:west?1:8,y:4},steps:line?0:1,widthSteps:0,heightSteps:0}
        const {field}=hazardField(e,undefined,{area,type:damageType,wall:false})
        showImpact({result:'contact',damageType,attacker:name==='empty'?0:1,targets:[],field},selector)
      }
    }
    document.getElementById('root').hidden=true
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
      plugins: [
        {
          name: 'offline-atlas',
          setup(build) {
            if (!previous && variant)
              build.onLoad({ filter: /gm-vfx\.ts$/ }, ({ path }) => ({
                loader: 'ts',
                contents: readFileSync(path, 'utf8').replace(
                  /(function pigment[^\{]+\{)/,
                  '$1 return ' + (variant === 'thin' ? '.58' : '1') + ';',
                ),
              }))
            if (previous && !flanks)
              build.onLoad(
                {
                  filter:
                    /[\\/](GmPresentation|GmLightFalloff|GmLighting|GmCombatEffects|CreatureSprite|Sprite|gm-vfx|gm-wave|gm-travel|gm-contact|gm-living|map-fit|weapon-light)\.tsx?$/,
                },
                ({ path }) => {
                  const file = path.slice(process.cwd().length + 1).replaceAll('\\', '/')
                  return {
                    loader: path.endsWith('x') ? 'tsx' : 'ts',
                    contents: execFileSync('git', ['show', '764ea75c:' + file], { encoding: 'utf8' }),
                  }
                },
              )
            build.onLoad({ filter: /combat-vfx\.png$/ }, () => ({
              loader: 'js',
              contents: 'export default window.cachedCombatAtlas',
            }))
          },
        },
      ],
      write: false,
      platform: 'browser',
      minify: true,
    })
  ).outputFiles[0].text
}
const bundles = await Promise.all([bundle(true), bundle(false)])
async function open() {
  const viewport = { width: 1200, height: 396 }
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto(host.resolvedUrls.local[0] + 'mesa-local/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/mesa-local/sw.js')
    await navigator.serviceWorker.ready
    localStorage.setItem('gm-local-installed', '1')
  })
  await context.setOffline(true)
  await page.reload()
  await page.waitForSelector('.gm-workspace')
  await page.addStyleTag({
    content: `
 body>aside.gm-presentation,body>aside.gm-presentation .gm-public-viewport{display:block!important;position:fixed!important;top:0!important;width:600px!important;height:396px!important;padding:0!important}
 body>aside.gm-presentation .gm-public-viewport{left:inherit!important}
 body>aside.gm-presentation#view1 .gm-public-viewport{left:600px!important}
 body>aside.gm-presentation#view0 .gm-public-viewport{left:0!important}
 `,
  })

  {
    const offline = await page.evaluate(async () => {
      for (const key of await caches.keys()) {
        const match = (await (await caches.open(key)).keys()).find((r) => r.url.includes('combat-vfx-'))
        if (match) {
          window.cachedCombatAtlas = match.url
          const response = await fetch(match.url)
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer())), (v) =>
            v.toString(16).padStart(2, '0'),
          ).join('')
        }
      }
    })
    if (offline !== createHash('sha256').update(readFileSync('apps/web/src/assets/combat-vfx.png')).digest('hex'))
      throw Error('Missing or stale offline atlas. Build first.')
    console.log('Offline atlas verified', offline)
  }

  await page.addStyleTag({ content: readFileSync('apps/web/src/sheet/gm-flanks.css', 'utf8') })
  for (const content of bundles) await page.addScriptTag({ content })
  return page
}
try {
  const page = await open()
  const scales = quick ? [1] : [1, 0.65, 0.5]
  const cases = [
    'single',
    'large',
    'crowd',
    'east',
    'west',
    'staff',
    'blade',
    'dragon',
    'eye',
    'empty',
    'cold',
    'acid',
    'poison',
    'magic',
    'flight',
    'ember',
    'slime',
    'lit',
    'dim',
    'dark',
    ...['slash', 'blunt', 'pierce', 'fire', 'shock', 'cold', 'acid', 'poison', 'magic'].map((t) => t + '-hit'),
  ]
  const pick = process.argv
    .find((s) => s.startsWith('--cases='))
    ?.slice(8)
    .split(',')
  if (flanks) {
    for (const zoom of scales)
      for (const surface of ['stone', 'grass', 'water', 'snow', 'wood']) {
        await page.evaluate(
          (args) => {
            window.stage0(...args)
            window.stage1(...args)
          },
          ['flank-' + surface, zoom, 1],
        )
        await page.waitForTimeout(540)
        const n = await page.locator('[data-flank]').count()
        if (n !== 2) throw Error('Missing flank ' + n)
        for (const style of ['chevrons', 'brackets', 'ground']) {
          await page.evaluate((style) => {
            for (const node of document.querySelectorAll('[data-flank] i')) {
              const icon = node.querySelector('svg')
              const d =
                style === 'chevrons' ? 'M11 3 6 8 11 13' : style === 'brackets' ? 'M5 2H10V14H5' : 'M4 8 12 4 12 12Z'
              node.style.marginTop = style === 'ground' ? '4px' : '0px'
              for (const path of icon.children) path.setAttribute('d', d)
              icon.lastElementChild.style.fill = style === 'ground' ? 'currentColor' : 'none'
            }
          }, style)
          await page.screenshot({ path: join(out, style + '-' + surface + '-' + zoom * 100 + '.jpg'), quality: 96 })
        }
        await page.locator('#view0 [data-token="2"]').hover({ force: true })
        await page.waitForTimeout(80)
        if ((await page.locator('#view0 [data-threatening]').count()) !== 2)
          throw Error(
            'Threat hover ' +
              (await page.locator('#view0 [data-token="2"]').evaluate((m) => {
                const b = m.getBoundingClientRect()
                return [
                  m.dataset.flanked,
                  getComputedStyle(m).pointerEvents,
                  document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.outerHTML.slice(0, 115),
                  document.querySelectorAll('[data-threatening]').length,
                ].join(' ')
              })),
          )
        await page.mouse.move(1, 1)
      }
  } else
    for (const zoom of scales)
      for (const tempo of movies ? [1, 3] : [3]) {
        let record = false
        for (const name of pick ?? cases) {
          await page.evaluate(
            (args) => {
              window.stage0(...args)
              window.stage1(...args)
            },
            [name, zoom, tempo],
          )
          await page.waitForFunction(
            () =>
              ![...document.querySelectorAll('aside.gm-presentation canvas.pixel-sprite')].some(
                (c) => c.dataset.art === 'fallback',
              ),
          )
          await page.waitForTimeout(record ? 156 : 380)
          if (!movies && ['ember', 'slime'].includes(name))
            await page.screenshot({ path: join(out, name + '-start-' + zoom * 100 + '.jpg'), quality: 96 })
          if (movies && !record) {
            await page.screencast.start({
              path: join(out, zoom * 100 + '-' + tempo + 'x.webm'),
              size: { width: 1200, height: 396 },
              quality: 96,
              fps: 30,
            })
            record = true
          }
          await page.evaluate(() => {
            window.play0()
            window.play1()
          })
          const still = ['lit', 'dim', 'dark'].includes(name)
          const movement = ['ember', 'slime'].includes(name)
          const ms = movement
            ? 390
            : still
              ? 35
              : name.endsWith('-hit')
                ? ({ pierce: 155, blunt: 185, slash: 141, shock: 204 }[name.split('-')[0]] ?? 314)
                : ['east', 'west', 'staff', 'blade', 'eye', 'dragon', 'empty'].includes(name)
                  ? 261
                  : 402
          if (movies) {
            await page.waitForTimeout(movement ? 1240 * tempo : still ? 790 : 120)
            await page.waitForSelector('.gm-wave,.gm-impact', { state: 'detached' })
          } else {
            await page.waitForTimeout(ms * tempo - 36)
            if (name === 'ember' && (await page.locator('#view1 [data-creature-light]').count()) !== 1)
              throw Error('Natural light count')
            if (name === 'slime' && !(await page.locator('#view1 [data-material=gel]').count()))
              throw Error('Slime not registered')
            await page.screenshot({
              path: join(out, (variant ? variant + '-' : '') + name + '-' + zoom * 100 + '.jpg'),
              quality: 96,
            })
          }
          if (movement && !movies) {
            await page.waitForTimeout(1610)
            await page.screenshot({ path: join(out, name + '-water-' + zoom * 100 + '.jpg'), quality: 96 })
          }
          console.log(name, zoom, tempo)
          await page.evaluate(() => document.querySelectorAll('.gm-impact,[data-transient]').forEach((n) => n.remove()))
        }
        if (record) await page.screencast.stop()
      }
} finally {
  await browser.close()
  await host.close()
}
