// Run from the repository root with Node 24 after building the web app.
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { resolve, join } from 'node:path'
import { mkdirSync, readFileSync } from 'node:fs'

const root = 'docs/sprite-studies/production/combat/vfx'
const before = process.argv.includes('--before')
const movies = process.argv.includes('--record')
const quick = process.argv.includes('--quick')
const out = join(root, before ? 'before' : 'review')
mkdirSync(out, { recursive: true })
const host = await preview({ root: resolve('apps/web'), preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch()
const bundle = await build({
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
    const panes=[false,true].map((populated,i)=>{
      const holder=document.body.appendChild(document.createElement('aside'))
      holder.id='view'+i
      holder.className='gm-presentation'
      holder.style.left=i*600+'px'
      const root=createRoot(holder)
      const {encounter,table}=livingFixture('dual')
      const actors=encounter.tokens
      encounter.columns=10
      encounter.rows=8
      encounter.tokens=populated?[actors[0],actors[2],actors[3]]:[]
      Object.assign(actors[0],{x:1,y:4})
      Object.assign(actors[2],{x:7,y:4})
      Object.assign(actors[3],{x:4,y:2})
      for(const token of actors)token.publication={visible:true,showName:false,showHp:false}
      encounter.tokens.push({id:42,x:3,y:1,width:5,height:1,kind:'object',name:'',color:'ink',symbol:'wall',terrain:'wall',scenery:'curtainWall',publication:{visible:true}})
      return {encounter,table,root,holder,populated}
    })
    window.stage=(ambient,zoom,tempo)=>{
      document.documentElement.style.setProperty('--gm-tempo',String(tempo))
      for(const {root,encounter,table} of panes){
        encounter.lighting={profile:'dungeon',level:ambient==='off'?'off':'atmospheric',ambient:ambient==='off'?'lit':ambient}
        const scene=projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'en')
        flushSync(()=>root.render(<SheetTheme mode="light"><PublicMap scene={scene} zoom={zoom} centerRequest={1}/></SheetTheme>))
      }
    }
    window.play=(damageType,shape,result="damage")=>{
      for(const [i,{encounter,populated}] of panes.entries()){
        const selector='#view'+i+' .gm-public-map'
        if(shape==='target'){
          if(populated)showImpact({attacker:1,targets:[2],result,damageType},selector)
          continue
        }
        const tool=shape??({fire:'sphere',shock:'line',cold:'cone',acid:'sphere',slash:'glyph'}[damageType]??'sphere')
        const directed=['line','wall','cone'].includes(tool)
        const area={tool:tool==='wall'?'line':tool,origin:{x:directed?1:5,y:4},end:{x:8,y:4},steps:tool==='sphere'?1:0,widthSteps:0,heightSteps:0}
        const {field}=hazardField(encounter,undefined,{area,type:damageType,wall:tool==='wall'})
        const strike={result:'contact',damageType,attacker:0,targets:[],field}
        showImpact(strike,selector)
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
const study = ['fire', 'shock', 'cold', 'acid', 'slash']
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

  if (before && bundle.outputFiles[0].text.includes('cachedCombatAtlas'))
    throw Error('Use the earlier checkout for before images')
  if (!before) {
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
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.evaluate(() => window.stage('lit', 1, 1))
  await page.waitForSelector('#view1 [data-token="3"] canvas')
  await page.waitForTimeout(330)
  return page
}
try {
  const page = await open()
  async function checkPaint(selector, expected = 1) {
    const visible = await page.locator(selector).evaluateAll(
      (list) =>
        list.filter((canvas) => {
          const ctx = canvas.getContext('2d')
          return (
            !ctx.imageSmoothingEnabled &&
            ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 128)
          )
        }).length,
    )
    if (visible !== expected) throw Error('Missing artwork ' + selector + ' ' + visible + '/' + expected)
  }
  if (movies) {
    for (const name of study)
      for (const tempo of [1, 3]) {
        await page.evaluate((t) => window.stage('lit', 1, t), tempo)
        await page.screencast.start({
          path: join(out, name + (tempo === 1 ? '-normal' : '-slow') + '.webm'),
          size: { width: 1200, height: 396 },
          quality: 96,
          fps: 30,
        })
        await page.waitForTimeout(240)
        await page.evaluate((id) => window.play(id), name)
        await page.waitForSelector('.gm-wave', { state: 'detached' })
        await page.waitForTimeout(270)
        await page.evaluate((id) => window.play(id, 'target'), name)
        await page.waitForSelector('.gm-impact', { state: 'detached' })
        await page.waitForTimeout(275)
        await page.screencast.stop()
        console.log('recorded', name, tempo)
      }
  } else if (process.argv.includes('--extras')) {
    await page.evaluate(() => window.stage('lit', 1, 3))
    for (const name of [
      'blunt',
      'pierce',
      'magic',
      'poison',
      'untyped',
      'immune',
      'miss',
      'absorb',
      'resist',
      'weak',
      'contact',
    ]) {
      const result = ['immune', 'miss', 'absorb', 'resist', 'weak', 'contact'].includes(name)
      await page.evaluate(
        ([id, result]) => window.play(result ? 'slash' : id, 'target', result ? id : 'damage'),
        [name, result],
      )
      await page.waitForTimeout(
        3 * ({ blunt: 195, pierce: 165, magic: 301, poison: 349, untyped: 180, weak: 190, contact: 164 }[name] ?? 236) -
          30,
      )
      await checkPaint('.gm-impact canvas')
      await page.screenshot({
        path: join(out, name + '-target.jpg'),
        clip: { x: 808, y: 65, width: 310, height: 245 },
        quality: 96,
      })
      await page.evaluate(() => document.querySelectorAll('.gm-impact,[data-transient]').forEach((n) => n.remove()))
    }
    for (const [name, shape] of [
      ['shock', 'wall'],
      ['fire', 'wall'],
      ['fire', 'aura'],
      ['acid', 'line'],
      ['cold', 'sphere'],
      ['magic', 'cone'],
    ]) {
      await page.evaluate(([id, shape]) => window.play(id, shape), [name, shape])
      await page.waitForTimeout(name === 'shock' ? 850 : 1220)
      await page.screenshot({ path: join(out, name + '-' + shape + '.jpg'), quality: 96 })
      await page.evaluate(() => document.querySelectorAll('[data-transient]').forEach((n) => n.remove()))
    }
  } else {
    const timings = { fire: 381, shock: 250, cold: 410, acid: 405, slash: 180 }
    for (const light of quick || before ? ['lit'] : ['lit', 'dim', 'dark', 'off'])
      for (const zoom of quick || before || light === 'off' ? [1] : [0.5, 0.65, 1]) {
        await page.evaluate(([light, zoom]) => window.stage(light, zoom, 3), [light, zoom])
        await page.waitForTimeout(130)
        if (zoom === 1 && light === 'lit') {
          for (const name of study) {
            await page.evaluate((id) => window.play(id, 'target'), name)
            await page.waitForTimeout(3 * { slash: 142, fire: 263, shock: 215, cold: 316, acid: 393 }[name] - 30)
            if (!before) await checkPaint('.gm-impact canvas')
            await page.screenshot({
              path: join(out, name + '-target.jpg'),
              clip: { x: 808, y: 65, width: 310, height: 245 },
              quality: 96,
            })
            await page.evaluate(() =>
              document.querySelectorAll('.gm-impact,[data-transient]').forEach((n) => n.remove()),
            )
          }
        }
        for (const name of study) {
          await page.evaluate((id) => window.play(id), name)
          await page.waitForTimeout((before ? 380 : timings[name]) * 3 - 40)
          if (light === 'off' && (await page.locator('.gm-flash').count())) throw Error('Unexpected secondary light')
          if (!before) await checkPaint('.gm-wave', 2)
          const counts = await page.locator('.gm-wave').evaluateAll((nodes) => nodes.map((n) => n.dataset.cells))
          if (counts.length !== 2 || counts[0] !== counts[1])
            throw Error('Missing or inconsistent field ' + name + ' ' + counts)
          await page.screenshot({ path: join(out, name + '-' + light + '-' + zoom * 100 + '.jpg'), quality: 96 })
          await page.evaluate(() => document.querySelectorAll('[data-transient]').forEach((n) => n.remove()))
          console.log(name, light, zoom, counts[0])
        }
      }
  }
  await page.context().close()
} finally {
  await browser.close()
  await host.close()
}
