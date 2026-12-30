import { writeFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import { liveFixture } from '../fixtures/gm-live'
import { launchPair, origin } from './presentation-pair'
import { stage } from './gm-native'
import { savedGmTable } from './gm-workspace-navigation'
import { selectChoice } from './selection'

// Keep the same actions, scene, camera and metrics in the short regression and the full soak.
const duration = process.env.GM_PRESENTATION_SOAK === '1' ? 30 * 60_000 : 0
test.use({serviceWorkers:'block', viewport:{width:1440,height:900}})

function distribution(values:number[]) {
  const sorted = [...values].sort((a,b) => a-b)
  const at = (p:number) => Number(sorted[Math.ceil(sorted.length*p)-1]?.toFixed(2))
  return {samples:values.length,p50:at(.5),p95:at(.95),p99:at(.99),peak:at(1)}
}

async function assertDraw(view:Page) {
  const canvas = stage(view)
  await expect(canvas).toHaveAttribute('data-engine','three3d')
  await expect(canvas).toHaveAttribute('data-actor-ids',/\b23\b/)
  await expect(canvas).toHaveAttribute('data-draws',/^[1-9]/)
  return canvas.evaluate(el => {
    const gl = (el as HTMLCanvasElement).getContext('webgl2')
    if (!gl || gl.isContextLost() || document.hidden) throw Error('Missing visible WebGL scene')
    const extension = gl.getExtension('WEBGL_debug_renderer_info')
    return {backend:gl.getParameter(extension?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      viewport:[innerWidth,innerHeight], dpr:devicePixelRatio}
  })
}

test('sustained GM play keeps the 5-hero public scene current across 100 moves and 10 casts', async ({page,context,browser}, info) => {
  test.setTimeout(duration + 360_000)
  const fixture = liveFixture()
  const {hero,session,encounter} = fixture
  const issues:string[] = []
  context.on('weberror', err => issues.push(err.error().message))
  context.on('console', message => { if (message.type()==='error') issues.push(message.text()) })
  const name = 'QA-Presentation-Soak-'+Date.now()
  session.name = name
  encounter.gridStyle = {visible:false}
  encounter.tokens.find(t=>t.id===44)!.y = 7
  hero.mana = hero.maxMana = 20
  Object.assign(encounter.enemies[0],{hp:25,maxHp:25,armor:0})
  const pair = await launchPair(page,[],fixture)
  const seed = (await savedGmTable(page))!
  expect(seed.sessions[0].name).toBe(name)
  expect(seed.heroes).toHaveLength(5)
  expect(seed.sessions[0].encounters[0].enemies).toHaveLength(16)
  const button = (label:string) => page.getByRole('button',{name:label,exact:true}).first()
  const marker = (id:number) => page.locator('.gm-grid [data-token="'+id+'"]')
  const open = async () => {
    const [player] = await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
    await player.setViewportSize({width:1600,height:900})
    await assertDraw(player)
    expect(new URL(player.url()).origin).toBe(origin)
    return player
  }
  await button('Diorama').click()
  let player = pair.player
  // Run reconnects first. Both final windows must stay open for the entire measured interval.
  for (let i=0;i<2;i++) {
    await player.reload()
    await assertDraw(player)
    await player.close()
    player = await open()
  }
  const views = [page,player]
  const clients = await Promise.all(views.map(view=>context.newCDPSession(view)))
  const windows = await Promise.all(clients.map(client=>client.send('Browser.getWindowForTarget')))
  expect(windows[0].windowId).not.toEqual(windows[1].windowId)
  const initial = {name,encounter:encounter.name,browser:browser.version(),os:process.platform,views:await Promise.all(views.map(assertDraw))}
  console.log(initial)
  const display = stage(player)
  const receipts = await player.evaluateHandle(()=>{
    const observed:{ids:number[],overlap:number} = {ids:[],overlap:0}
    document.addEventListener('battlefield-impact',event => {
      observed.ids.push((event as CustomEvent).detail.sequence)
      if (document.querySelector('.gm-public-map canvas[data-effects=true]')) observed.overlap++
    },true)
    return observed
  })
  const mirror = player.locator('.gm-public-marker[data-token="23"]')
  const ids = () => receipts.evaluate(r=>r.ids)
  const listeners = await Promise.all(views.map(view=>view.evaluate(()=>Reflect.get(window,'gmTrace')().counts.listeners)))
  // The trace retains only the latest 2048 frames. Drain actual canvas draw intervals
  // once per round to keep the 30-minute sample outside the app's measured heap.
  const draws = await Promise.all(views.map(view=>view.evaluateHandle(()=>{
    let last = 0
    const times:number[] = []
    const observer = new MutationObserver(()=>{
      const now = performance.now()
      if (last) times.push(now-last)
      last = now
    })
    observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-draws']})
    return () => times.splice(0)
  })))
  const intervals = views.map(() => [] as number[])
  const metrics = async (view:Page,index:number) => {
    // Resource accounting samples every 30 draws. Never compare a transition's empty
    // texture set against a fully mounted board. This fixture has animated water.
    const first = await view.evaluate(()=>Reflect.get(window,'gmTrace')().counts.draws)
    await view.waitForFunction(draw=>Reflect.get(window,'gmTrace')().counts.draws>=draw+60,first,{timeout:15000})
    const trace = await view.evaluate(() => Reflect.get(window,'gmTrace')())
    const current = await draws[index].evaluate(read=>read())
    intervals[index].push(...current)
    expect(listeners[index]).toBeGreaterThan(0)
    expect(trace.counts).toMatchObject({contexts:1,observers:1,listeners:listeners[index]})
    expect(trace.counts.scheduled).toBeGreaterThanOrEqual(0)
    expect(trace.counts.scheduled).toBeLessThanOrEqual(1)
    expect(trace.canvases).toBe(1)
    expect(trace.stats.particles).toBe(0)
    if (index===1) expect(trace.counts).toMatchObject({saves:0,commits:0})
    const client = clients[index]
    await client.send('HeapProfiler.collectGarbage')
    const {usedSize} = await client.send('Runtime.getHeapUsage')
    return {heapMiB:Math.round(usedSize/1048576),counts:trace.counts,resources:trace.stats,
      batch:distribution(current),frames:distribution(intervals[index])}
  }
  const timings:number[] = []
  const samples = []
  const started = Date.now()
  for (let round=1;round<=10;round++) {
    // Load the primary board before the action batch so asynchronous sprite textures
    // are fully resident when comparing the same steady scene at the end of each batch.
    if (round%2===0) {
      const scenes = page.getByRole('combobox',{name:'Encontro',exact:true})
      await selectChoice(scenes,'2')
      await expect(player.getByText('Vera no pátio')).toBeVisible()
      await expect(mirror).toHaveCount(0)
      await selectChoice(scenes,'1')
      await expect(mirror).toHaveAttribute('data-x','3')
      await Promise.all(views.map(assertDraw))
    }
    for (let move=0;move<10;move++) {
      const x = move%2 ? '3' : '2'
      // The public DOM may change before the canvas. Wait for the first actual draw at the new position.
      await player.evaluate(x=>{
        const canvas = document.querySelector('.gm-public-map canvas[data-battlefield]')!
        Reflect.deleteProperty(window,'drawnAt')
        const observer = new MutationObserver(()=>{
          if (document.querySelector('.gm-public-marker[data-token="23"]')?.getAttribute('data-x')!==x) return
          Reflect.set(window,'drawnAt',performance.timeOrigin+performance.now())
          observer.disconnect()
        })
        observer.observe(canvas,{attributes:true,attributeFilter:['data-draws']})
      },x)
      await marker(23).evaluate(el=>el.addEventListener('keydown',()=>{
        Reflect.set(window,'movedAt',performance.timeOrigin+performance.now())
      },{capture:true,once:true}))
      await marker(23).press(move%2 ? 'ArrowRight' : 'ArrowLeft')
      await expect(marker(23)).toHaveAttribute('data-x',x)
      await expect(mirror).toHaveAttribute('data-x',x)
      await player.waitForFunction(()=>Reflect.has(window,'drawnAt'),null,{timeout:5000})
      const began = await page.evaluate(()=>Reflect.get(window,'movedAt'))
      timings.push(await player.evaluate(()=>Reflect.get(window,'drawnAt')) - began)
      const wait = started+duration*timings.length/100-Date.now()
      if (wait>0) await page.waitForTimeout(wait)
    }
    // Use the desk's actual action and round controls.
    for (const id of [23,24,25]) {
      await marker(id).click()
      const action = page.getByRole('region',{name:'Participante selecionado'}).getByRole('button',{name:'Ação realizada'})
      await action.click()
      await expect(action).toHaveAttribute('aria-pressed','true')
    }
    await button('Limpar Ações realizadas').click()
    await button('Aumentar Rodada').click()
    await marker(1).click()
    await button('Conjurar').click()
    await page.locator('.gm-spell-list').getByRole('button',{name:'Relâmpago'}).click()
    await marker(2).click()
    await expect(display).toHaveAttribute('data-recipients','1')
    const cast = page.locator('.gm-cast')
    await cast.locator('[data-step=damageSteps] button').last().click()
    await cast.locator('[data-result=pass]').click()
    await cast.getByLabel('Dano',{exact:true}).fill('2')
    await expect(cast.locator('[data-mana]')).toHaveText('1 Mana')
    await cast.locator('[data-confirm]').click()
    await expect.poll(ids).toHaveLength((round-1)*4+1)
    const state = async () => {
      const table = (await savedGmTable(page))!
      const session = table.sessions[0]
      return [session.name,session.time.round,session.encounters[0].enemies[0].hp,table.heroes[0].mana]
    }
    await expect.poll(state).toEqual([name,round,25-2*round,20-round])
    const settings = page.locator('summary[aria-label="Visibilidade da apresentação"]')
    const picker = page.locator('.gm-impact-picker')
    await settings.click()
    await picker.locator('summary').click()
    for (const n of [6,7]) await picker.getByRole('checkbox',{name:new RegExp('Batedor '+n+' ')}).check()
    const send = picker.getByRole('button',{name:'Exibir efeito'})
    await send.click()
    await expect(display).toHaveAttribute('data-effects','true')
    await send.click()
    await send.click()
    await expect.poll(ids).toHaveLength(round*4)
    expect(new Set(await ids()).size).toBe(round*4)
    expect(await state()).toEqual([name,round,25-2*round,20-round])
    await picker.locator('summary').click()
    await settings.click()
    await expect(page.locator('.gm-link-status')).toHaveAttribute('data-state','connected')
    await expect(player.locator('body')).not.toContainText(/Sentinela oculta|QA-Presentation-|PRIVATE-QA/)
    await expect(player.locator('[data-token="46"]')).toHaveCount(0)
    for (const view of views) {
      await assertDraw(view)
      await expect(stage(view)).not.toHaveAttribute('data-effects','true')
      await expect(stage(view)).not.toHaveAttribute('data-moving',/23/)
      await expect(stage(view)).toHaveAttribute('data-cast','')
      if (round===1 || round===10) await view.screenshot({path:info.outputPath((view===page?'gm':'player')+'-'+round+'.png')})
    }
    const snapshot = {round,elapsed:Date.now()-started,overlap:await receipts.evaluate(r=>r.overlap),
      latency:distribution(timings),views:await Promise.all(views.map(metrics))}
    samples.push(snapshot)
    console.log(JSON.stringify(snapshot))
    await writeFile(info.outputPath('soak.json'),JSON.stringify({initial,samples,timings,issues:[...issues,...pair.issues]},null,2))
    expect([...issues,...pair.issues]).toEqual([])
  }
  expect(Date.now()-started).toBeGreaterThanOrEqual(duration)
  expect(timings).toHaveLength(100)
  expect(await receipts.evaluate(r=>r.overlap)).toBeGreaterThan(0)
  for (const index of [0,1]) {
    const warm = samples[1].views[index]
    const end = samples.at(-1)!.views[index]
    expect(end.counts.draws).toBeGreaterThan(warm.counts.draws)
    expect(end.heapMiB).toBeLessThan(warm.heapMiB+32)
    for (const key of ['geometries','textures','materials','programs','objects'])
      expect(end.resources[key],key).toBeLessThanOrEqual(warm.resources[key]+2)
  }
})
