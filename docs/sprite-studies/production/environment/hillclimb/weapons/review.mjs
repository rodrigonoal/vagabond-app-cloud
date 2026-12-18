// Run from the repository root to review the production renderer in isolation.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const file = (name) => fileURLToPath(new URL(name, import.meta.url))
const viewport = { width: 992, height: 744 }
const browser = await chromium.launch()
try {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
      import {createRoot} from 'react-dom/client'
      import {flushSync} from 'react-dom'
      import {Sprite} from './apps/web/src/art/Sprite'
      import {weaponCanvas} from './apps/web/src/art/weapon-light'
      import {party} from './tests/fixtures/gm-expedition'
      const base=party()[1].combat.sprite
      const root=createRoot(document.getElementById('root'))
      const gear=[
        ['Cold · torch', 'knife','torch',{right:'cold'}],
        ['Fire · poison','axe','sword',{right:'fire',left:'poison'}],
        ['Fire · east','axe','sword',{right:'fire',left:'poison'},true],
        ['Shock','spear',null,{right:'shock'}],
        ['Magic · shade','staff',null,{right:'magic'},true],
        ['Acid · shade','hammer','shield',{right:'acid'}],
      ]
      const rows=[['Plain',0,0],['Faint',5,0.55],['Medium',3.8,1],['Bright',2.5,1.35]]
      window.mount=(expire=false)=>flushSync(()=>root.render(<>
        <header><span>Hand study</span>{gear.map(([name])=><span key={name}>{name}</span>)}</header>
        {rows.map(([name,cycle,strength])=>
        <section key={name} className="gm-grid" data-dense="true" data-grid="square" data-diorama="true"
          style={{'--gm-imbue-cycle':cycle+'s','--gm-imbue-strength':strength}}>
          <aside>{name}{cycle>0&&<small>{cycle}s · {strength}×</small>}</aside>
          {gear.map(([title,right,left,active,east],i)=><div key={title}>
            <button type="button" className="gm-marker" data-kind="hero" data-token={i===2?1:i}>
              <Sprite portrait={{...base,left,right,both:!left}} east={east} litHands={{left:0}} handLight={{left:'warm'}}
                imbuements={cycle&&!expire?active:undefined}/>
            </button>
          </div>)}
        </section>)}
      </>))
      window.plates=()=>{
        const rack=document.getElementById('rack')
        for(const [j,item] of ['knife','sword','spear','axe','hammer','club','staff','shield','bow','gun','crossbow','sling','whip','fist','bottle'].entries()){
          const element=['cold','poison','shock','fire','acid','blunt','magic','slash','pierce'][j%9]
          const pair=rack.appendChild(document.createElement('article'))
          const plain=weaponCanvas(item), active=weaponCanvas(item,element), east=weaponCanvas(item,element,true)
          const {width:w,height:h}=plain
          const [original,lit,flip]=[plain,active,east].map(c=>new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer))
          if(!lit.some((pixel,i)=>pixel!==original[i]) || lit.some((pixel,i)=>
            pixel!==flip[i+w-1-2*(i%w)] || (pixel>>>24)!==(original[i]>>>24)))
            throw new Error('Bad projectile registration for '+item)
          pair.append(plain,active)
          const label=pair.appendChild(document.createElement('span'))
          label.textContent=item+' · '+element
        }
      }
      window.mount()
      window.plates()`,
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
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: 'test-results-art/weapon-study', size: viewport },
  })
  const page = await context.newPage()
  page.on('pageerror', console.error)
  await page.setContent('<main id="root"></main><main hidden id="rack"></main>')
  for (const f of ['art/sprites.css', 'sheet/gm-diorama.css', 'sheet/gm-contact.css'])
    await page.addStyleTag({ path: 'apps/web/src/' + f })
  await page.addStyleTag({
    content: `
 body{margin:0;color:#e5ddcd;background:#1e1b21;font:600 14px/1.5 system-ui;text-align:center}
 header,section.gm-grid{display:grid;grid-template-columns:128px repeat(6,144px);align-items:center}
 header{height:48px}
 aside small{display:block;color:#bbb3a3}
 section.gm-grid{--gm-cell:117px;--gm-marker-size-x:117px;--gm-marker-size-y:117px;--scene-depth:2;height:174px}
 section.gm-grid div{display:grid;place-items:center;box-sizing:border-box;padding-top:82px;height:174px;background:#645e5b}
 section.gm-grid div:nth-last-child(-n+2){--gm-shade:brightness(.58);background:#292c35}
 section.gm-grid .gm-marker{position:relative;display:block;width:117px;height:65px;border:0;background:none;padding:0}
 #rack:not([hidden]){display:grid;grid-template-columns:repeat(5,1fr);background:#39333c}
 #rack article{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:185px auto;place-items:center;height:246px}
 #rack article:nth-child(even){background:#302b34}
 #rack span{grid-column:span 2}
 #rack canvas{image-rendering:pixelated}
 `,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const check = await page.evaluate(() => {
    const beams = [...document.querySelectorAll('canvas[data-imbued-hand]')]
    const wrong = beams.flatMap((node) => {
      const sprite = node.parentElement.querySelector('.pixel-sprite')
      const a = node.getBoundingClientRect(),
        b = sprite.getBoundingClientRect()
      if (!node.getContext('2d').getImageData(0, 0, node.width, node.height).data.some(Boolean))
        return ['empty']
      return ['left', 'top', 'width', 'height']
        .filter((k) => Math.abs(a[k] - b[k]) > 0.1)
        .map((k) => [k, a[k], b[k]])
    })
    return { count: beams.length, wrong }
  })
  assert.equal(check.count, 24)
  assert.deepEqual(check.wrong, [])
  assert.equal(await page.locator('#rack canvas').count(), 30)
  console.log(
    await page.evaluate(async () => {
      const intervals = []
      const start = performance.now()
      const used = () => Math.round(performance.memory.usedJSHeapSize / 1048576)
      const initialHeapMiB = used()
      let last
      await new Promise((done) =>
        requestAnimationFrame(function tick(clock) {
          if (last) intervals.push(clock - last)
          last = clock
          if (clock - start < 8750) requestAnimationFrame(tick)
          else done()
        }),
      )
      intervals.sort((a, b) => a - b)
      return {
        initialHeapMiB,
        finalHeapMiB: used(),
        samples: intervals.length,
        medianMs: intervals[Math.floor(intervals.length * 0.5)],
        p95Ms: intervals[Math.floor(intervals.length * 0.95)],
      }
    }),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(
    await page.evaluate(
      () => document.getAnimations().filter((a) => a.animationName?.includes('gm-weapon')).length,
    ),
    0,
  )
  await page.screenshot({ path: file('paused.png') })
  await page.evaluate(() => window.mount(true))
  assert.equal(await page.locator('.gm-weapon-light').count(), 0)
  assert.equal(
    await page.evaluate(
      () =>
        new Set(
          [...document.querySelectorAll('section')].map((row) =>
            [...row.querySelectorAll('canvas')].map((c) => c.toDataURL()).join(),
          ),
        ).size,
    ),
    1,
  )
  await page.evaluate(() => {
    document.querySelector('#root').hidden = true
    document.querySelector('#rack').hidden = false
    for (const c of document.querySelectorAll('#rack canvas'))
      c.style.width = c.width * Math.min(2, 94 / c.width) + 'px'
  })
  await page.screenshot({ path: file('plates.png') })
  await context.close()
  await page.video().saveAs(file('facing.webm'))
} finally {
  await browser.close()
}
