import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { gmBackup, gmStorageKey, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import { party } from '../fixtures/gm-expedition'
import { tavernEncounter } from '../fixtures/legacy-tavern'
import { bullyTable } from '../fixtures/gm-bully'
import { selectChoice } from './selection'
import { presentationFixture } from '../fixtures/gm-presentation'
import { fixture, locationFixture } from '../../scripts/battlefield/fixture'
import { livingFixture } from '../fixtures/gm-living'
import { clearAtmosphere } from '@vagabond/domain/gm-atmosphere'

test.use({ viewport: { width: 1490, height: 1090 } })
test('Three.js retains independent focus, Ward and burning marks with FX off', async ({page}) => {
  await page.goto('/sobre')
  const result = await page.evaluate(async () => {
    const moduleAt = (path:string) => import(path)
    const {Effects} = await moduleAt('/src/battlefield/effects.ts')
    const {Actors} = await moduleAt('/src/battlefield/actors.ts')
    const {Plates,paint} = await moduleAt('/src/battlefield/plates.ts')
    const {Textures} = await moduleAt('/src/battlefield/textures.ts')
    const {LightField} = await moduleAt('/src/battlefield/light-field.ts')
    const {options} = await moduleAt('/src/battlefield/view-options.ts')
    options.quality = 'off'
    const pieces = new Plates(), actors = new Actors(), textures = new Textures(), field = new LightField()
    const effects = new Effects(document.createElement('div'),pieces,actors,()=>{},()=>{})
    await pieces.reconcile([{key:'actor1',art:'test-actor',x:2,y:3,w:1,h:1,z:8,source:()=>paint(32,32).canvas}],textures)
    const body = pieces.actor(1)
    const counts:number[] = []
    const sync = (focus:string[],warded=false,burning=false,health=1) => {
      effects.sync({appearances:new Map([[1,{east:true,focus,warded,burning,health}]])})
      if (effects.update()) throw Error('Reconstruction scheduled a transient')
      counts.push(pieces.effects.size)
    }
    sync(['life','bless'],true,true)
    const {ward,fire,focus} = effects.residues.get(1)
    const blessing = focus[1].texture
    const distinct = focus[0].texture !== blessing && focus[0].y < focus[1].y
    const left = focus[1].x
    body.x += 1
    effects.update()
    const followed = Math.abs(focus[1].x-left-1)<.001
    sync(['bless'],true)
    const retained = focus[0].visible && focus[0].texture===blessing && ward.visible && fire.destroyed
    sync(['bless'])
    const detached = ward.destroyed && focus[0].visible
    body.visible = false
    effects.update()
    const hidden = !focus[0].visible
    body.visible = true
    sync(['bless'],true,true,0)
    sync(['life'])
    effects.reset()
    counts.push(pieces.effects.size)
    effects.destroy()
    actors.destroy()
    pieces.destroy()
    field.destroy()
    textures.destroy()
    return {distinct,followed,retained,detached,hidden,counts}
  })
  expect(result).toEqual({distinct:true,followed:true,retained:true,detached:true,hidden:true,counts:[4,2,1,0,1,0]})
})

test('Three.js worker matches directional lighting across relief and aperture edits', async ({page}) => {
  test.setTimeout(150_000)
  const compiled = process.env.LIGHT_WORKER
  if (compiled) await page.route('**/compiled-worker.js', route => route.fulfill({path:compiled,contentType:'text/javascript'}))
  await page.goto('/sobre')
  const result = await page.evaluate(async ({domain,compiled}) => {
    const moduleAt = (path:string) => import(path)
    const {LightField} = await moduleAt('/src/battlefield/light-field.ts')
    const {illumination,equippedLight} = await moduleAt(domain)
    const {projectGround} = await moduleAt('/src/sheet/GmRelief.tsx')
    const {paintLightFilm,density,windowLights} = await moduleAt('/src/sheet/gm-light-film.ts')
    const {visualLights,projectedSource} = await moduleAt('/src/sheet/gm-light-model.ts')
    const owner = new LightField()
    const original = window.Worker
    if (compiled) window.Worker = class extends original {
      constructor(_url:URL|string, options?:WorkerOptions) {
        super('/compiled-worker.js', options)
      }
    }
    owner.startWorker()
    window.Worker = original
    await new Promise<void>((ready, failed) => {
      owner.worker.addEventListener('message', ready, {once:true})
      owner.worker.addEventListener('error', failed, {once:true})
    })
    const columns = 13, rows = 9
    let panes = 0
    for (const level of [-2,0,2]) for (const facing of ['west','east']) for (const door of ['open','closed'])
      for (const ambient of ['lit','dark','dim']) for (const enabled of [true,false]) {
        const relief = level ? [{x:6,y:4,level,material:'stone',walkable:true,rim:'climb'}] : []
        const ground = projectGround(relief,.58)
        const actors = [
          {id:1,x:8,y:4,kind:'hero',facing,lights:[equippedLight({id:'bullseye-lantern',slot:'right'})]},
          {id:2,x:3,y:4,kind:'hero',facing,lights:[{id:'torch-basic',on:enabled,slot:'left'}]},
          {id:3,x:5,y:4,kind:'object',terrain:'wall',door},
          {id:4,x:2,y:0,kind:'object',scenery:'lancet',door},
          {id:5,x:5,y:6,kind:'object',lights:[{id:'fixture',band:'near',on:true}]},
        ]
        const field = illumination(columns,rows,actors,relief,ambient)
        if (field.emitters.length !== (enabled ? 3 : 2)) throw Error('Missing light source')
        const offsets = new Map()
        for (const [index,emitter] of field.emitters.entries()) {
          const point = projectedSource(actors.find(actor=>actor.id===emitter.carrier),emitter,ground)
          if (point) offsets.set(index,point)
        }
        const film = {field,columns,rows,actors,lights:visualLights(field,actors),ground,offsets,
          surface:level ? 'water' : 'wood',lighting:{ambient,profile:'tavern',level:enabled?'soft':'atmospheric'},
          cold:new Set([1]),windows:windowLights(columns,rows,actors),decorations:[]}
        panes += film.windows.length
        const margin = ambient==='dim' ? 0 : 8
        owner.builds++
        const raster = await owner.raster(film,margin,margin,String(owner.builds))
        const reference = new Uint8ClampedArray((columns+2*margin)*(rows+2*margin)*density*density*4)
        paintLightFilm(film,reference,margin,margin)
        if (!raster || raster.length!==reference.length) throw Error('Missing or incomplete worker frame')
        const index = reference.findIndex((value,index)=>value!==raster[index])
        if (index!==-1) throw Error(JSON.stringify({level,facing,door,ambient,enabled,index,expected:reference[index],actual:raster[index]}))
      }
    owner.destroy()
    return {panes,films:owner.builds}
  },{domain:'/@fs/'+resolve('packages/domain/src/gm-lights.ts').replaceAll('\\','/'),compiled:!!compiled})
  expect(result.films).toBe(72)
  expect(result.panes).toBeGreaterThan(0)
})

test('Three.js discards superseded light jobs and recovers when workers fail', async ({page}) => {
  await page.goto('/sobre')
  const cases = await page.evaluate(async () => {
    const moduleAt = (path:string) => import(path)
    const {LightField} = await moduleAt('/src/battlefield/light-field.ts')
    const {Textures} = await moduleAt('/src/battlefield/textures.ts')
    const {renderLight} = await moduleAt('/src/battlefield/lighting.ts')
    const {projectGround} = await moduleAt('/src/sheet/GmRelief.tsx')
    const original = window.Worker
    const results = []
    for (const failure of ['blocked','error','timeout','replace']) {
      let posted = 0
      window.Worker = new Proxy(original, {construct(target,args) {
        if (failure==='blocked') throw new DOMException('Blocked worker','SecurityError')
        const worker = Reflect.construct(target,args) as Worker
        worker.postMessage = () => { posted++ }
        return worker
      }})
      const owner = new LightField(), textures = new Textures()
      const film = (position:number) => ({columns:12,rows:8,field:{emitters:[]},ground:projectGround([], .58),
        actors:[{id:1,x:Math.floor(position),y:4,kind:'object'}],
        lighting:{ambient:'dark',level:'soft',profile:'tavern'},cold:new Set(),
        decorations:[{id:1,x:position,y:4,radius:3,color:'#ffd180'}]})
      const change = (position:number) => owner.sync({film:film(position),smooth:true},[],textures)
      const initial = change(1)
      if (owner.worker) await new Promise<void>(ready => owner.worker.addEventListener('message',ready,{once:true}))
      await initial
      const obsolete = Array.from({length:40},(_,index)=>change(2+index/10))
      const settled = Promise.allSettled(obsolete)
      const previous = owner.worker
      if (failure==='replace') {
        owner.reset(textures)
        if (owner.projectedFilm || owner.pending.size) throw Error('Old floor retained')
        previous.dispatchEvent(new MessageEvent('message',{data:{id:2,pixels:new Uint8ClampedArray(4)}}))
      }
      const final = change(3)
      const queued = owner.pending.size
      if (failure==='error') previous.dispatchEvent(new ErrorEvent('error',{cancelable:true}))
      await final
      const cancelled = (await settled).filter(entry=>entry.status==='rejected' && entry.reason.name==='AbortError').length
      const pixels = (canvas:HTMLCanvasElement)=>canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data
      const expected = pixels(renderLight(film(3),true))
      const actual = pixels(owner.endpoint)
      if (expected.length!==actual.length || expected.some((value,index)=>value!==actual[index])) throw Error(failure)
      results.push({failure,posted,queued,cancelled,pending:owner.pending.size})
      owner.destroy()
      textures.destroy()
    }
    window.Worker = original
    return results
  })
  expect(cases).toEqual([
    {failure:'blocked',posted:0,queued:0,cancelled:0,pending:0},
    {failure:'error',posted:1,queued:2,cancelled:39,pending:0},
    {failure:'timeout',posted:1,queued:2,cancelled:39,pending:0},
    {failure:'replace',posted:1,queued:0,cancelled:40,pending:0},
  ])
})

test('Three.js flat multi-cell footprints leave the artwork visible and steady', async ({page}, info) => {
  await page.setViewportSize({width:1440,height:960})
  await page.addInitScript(([key, stored]) => localStorage.setItem(key, stored), [gmStorageKey, fixture(32).stored])
  await page.goto('/mesa-local/gm?battlefield=3d')
  const stage = page.locator('canvas[data-engine=three3d][data-battlefield=ready][data-board=flat]')
  await stage.screenshot({path:info.outputPath('wide-actors.png')})
  const cells = page.locator('[data-world-actor] .gm-footprint-cell')
  await expect(cells).toHaveCount(8)
  expect(await cells.evaluateAll(elements => elements.every(element =>
    getComputedStyle(element, '::before').backgroundColor === 'rgba(0, 0, 0, 0)'))).toBe(true)
  expect(await stage.evaluate(async canvas => {
    const sizes = new Set<string>()
    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame)
      const {x, y, width, height} = canvas.getBoundingClientRect()
      sizes.add([x, y, width, height].join(','))
    }
    return sizes.size
  })).toBe(1)
})

for (const crossing of [false,true]) test(crossing ? 'Three.js snowy cart wheel crossing in both views' :
  'Three.js snowy cart keeps the moving torch bearer selectable on the first click', async ({page,context},info)=>{
  test.setTimeout(210_000)
  await context.addInitScript(() => {
    sessionStorage.setItem('vagabond-fx:' + location.pathname, JSON.stringify({
      quality: 'low', motion: true, contrast: false, flashes: false,
    }))
  })
  const table=readGmBackup(locationFixture('snowyLight').stored)!
  const board=table.sessions[0].encounters[0]
  const bearer=board.tokens.find(token=>token.kind==='hero' && !token.height)!
  const hero=table.heroes.find(entry=>entry.id===bearer.heroId)!
  hero.combat={...hero.combat!,...livingFixture('torch').hero.combat!}
  const start = crossing ? 11 : 9
  Object.assign(bearer,{x:start,y:8,facing:'east',lights:[{id:'torch-basic',on:true,slot:'left'}]})
  const cart=board.tokens.find(token=>token.scenery==='bench')!
  Object.assign(board.tokens.find(token=>token.kind==='enemy')!,{x:13,y:7})
  Object.assign(cart,{scenery:'cart',x:10,y:9,width:2,height:1})
  const slush=board.tokens.find(token=>token.scenery==='slush')!
  Object.assign(slush,{x:9,y:9,width:1,height:1})
  board.atmosphere={...clearAtmosphere,climate:'sugarfall',wind:52,intensity:80}
  const saved=gmBackup(table)
  expect(readGmBackup(saved)).toBeTruthy()
  await context.addInitScript(() => {
    const hold = { ready:false, waiting:false, release:()=>{} }
    Object.assign(window,{lightProbe:hold})
    window.Worker = class extends Worker {
      constructor(url:URL|string, options?:WorkerOptions) {
        super(url,options)
        if (!String(url).includes('light-film.worker')) return
        this.addEventListener('message',event=>{
          if (!event.data) hold.ready = true
          else if (hold.waiting && event.isTrusted) {
            event.stopImmediatePropagation()
            hold.waiting = false
            hold.release = () => this.dispatchEvent(new MessageEvent('message',{data:event.data}))
          }
        })
      }
    }
  })
  await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[gmStorageKey,saved])
  await page.goto('/mesa-local/gm?battlefield=3d')
  const diorama=page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed')!=='true') await diorama.click()
  const [viewer]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const stage='canvas[data-engine=three3d][data-battlefield=ready][data-board=diorama]'
  const token=`.gm-grid [data-token="${bearer.id}"]`
  for (const view of [page,viewer]) {
    await expect(view.locator(stage)).toBeVisible({timeout: 30_000})
    const sea = view.locator('.gm-grid > [data-paving="sea"]')
    await expect(sea.first()).toBeAttached()
    if (view === page) await expect(sea.first()).toHaveAttribute('data-semantic','water')
    expect(await sea.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).backgroundImage === 'none'))).toBe(true)
    const road = view.locator('.gm-grid > [data-paving="cobblestone"]:not([data-terrain])')
    await expect(road.first()).toBeAttached()
    expect(await road.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)'))).toBe(true)
    await view.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','5'))
  }
  await viewer.screenshot({path:info.outputPath(crossing ? 'wheel-before.png' : 'cart-before.png')})
  await viewer.waitForFunction(()=>Reflect.get(window,'lightProbe').ready)
  await viewer.evaluate(()=>{ Reflect.get(window,'lightProbe').waiting = true })
  const routes = await Promise.all([page,viewer].map(view => view.locator('.gm-grid').evaluateHandle((grid, id) => {
    const clocks: Animation[] = []
    grid.addEventListener('battlefield-travel', event => {
      const trip = (event as CustomEvent).detail
      if (trip.id !== id) return
      trip.animation.pause()
      trip.animation.currentTime = 0
      clocks.push(trip.animation)
    }, { once: true })
    return clocks
  }, bearer.id)))
  const torch = (view: typeof page) => view.locator(stage).evaluate((canvas, id) => ({
    offset: Reflect.get(canvas, 'battlefieldLamps')?.get(id),
    carrier: Reflect.get(canvas, 'battlefieldCarriers')?.get(id),
  }), bearer.id)
  await page.locator(token).press('ArrowRight')
  await expect(viewer.locator(token)).toHaveAttribute('data-x',String(start+1))
  await viewer.waitForFunction(()=>!Reflect.get(window,'lightProbe').waiting,undefined,{timeout:15_000})
  await expect(viewer.locator(stage)).toHaveAttribute('data-moving',String(bearer.id))
  for (const phase of crossing ? [.25,.5,.75] : [.25,.75]) {
    await Promise.all(routes.map(route => route.evaluate(([clock], fraction) => { clock.currentTime = fraction * Number(clock.effect!.getComputedTiming().duration) }, phase)))
    await Promise.all([page,viewer].map(view=>expect.poll(() => torch(view), {
      timeout: 20_000, message: `Torch at ${phase} in ${view.url()}`,
    }).toEqual({ offset: expect.closeTo(phase - 1, 2), carrier: expect.closeTo(start + .5 + phase, 2) })))
    if (phase===.25) await viewer.evaluate(()=>Reflect.get(window,'lightProbe').release())
    if (crossing) {
      await Promise.all([page, viewer].map(async view => {
        const label = view === page ? '.gm-marker-caption' : '.gm-public-marker-label'
        const clearance = await view.evaluate(selector => {
          const caption = document.querySelector(selector)!.getBoundingClientRect()
          const wheel = document.querySelector('.gm-grid [data-prop="cart"]')!.getBoundingClientRect()
          return { captionHeight: caption.height, wheelHeight: wheel.height, gap: wheel.top - caption.bottom }
        }, `${token} ${label}`)
        expect(clearance.captionHeight).toBeGreaterThan(0)
        expect(clearance.wheelHeight).toBeGreaterThan(0)
        expect(clearance.gap).toBeGreaterThan(0)
        await view.screenshot({path:info.outputPath(`wheel-${view===page?'gm':'player'}-${phase}.png`)})
      }))
    } else await viewer.screenshot({path:info.outputPath(phase === .25 ? 'cart-approach.png' : 'cart-step.png')})
  }
  await diorama.focus()
  await expect(page.locator(token)).not.toBeFocused()
  await expect(page.locator(stage)).toHaveAttribute('data-moving',String(bearer.id))
  const bounds=(await page.locator(token).boundingBox())!
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height*.56)
  await expect(page.locator(token)).toBeFocused()
  await expect(page.locator(`.gm-grid [data-token="${cart.id}"]`)).toHaveAttribute('data-x','10')
  await Promise.all(routes.map(route => route.evaluate(([clock]) => clock.play())))
  for (const view of [page,viewer]) {
    await expect(view.locator(stage)).not.toHaveAttribute('data-moving',String(bearer.id))
    expect((await torch(view)).offset).toBeCloseTo(0, 2)
  }
  await viewer.screenshot({path:info.outputPath(crossing ? 'wheel-after.png' : 'cart-after.png')})
})

test('Three.js uses published health and facing through recovery and Desk camera changes', async ({
  page,
  context,
}, info) => {
  test.setTimeout(300_000)
  const table = initialGmTable()
  table.heroes = party()
  const board = tavernEncounter(1, table.heroes, false)
  table.sessions[0].encounters[0] = board
  const rider = board.tokens.find((t) => t.heroId === 3)!
  rider.facing = 'north'
  const [enemy, secret] = board.tokens.filter((t) => t.kind === 'enemy')
  secret.publication = { visible: false }
  board.enemies.find((e) => e.id === secret.enemyId)!.name = 'GM_SECRET'
  Object.assign(board.enemies.find((e) => e.id === enemy.enemyId)!, {
    hp: 7,
    maxHp: 12,
    name: 'Esqueleto 1',
    profileId: 'skeleton',
  })
  board.tokens.find((t) => t.scenery === 'cabinet')!.publication = { visible: false }
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  const tactical = page.locator('canvas[data-engine=three3d][data-battlefield=ready][data-board=flat]')
  await expect(tactical).toBeVisible({timeout: 30_000})
  const flatActor = page.locator('.gm-grid [data-world-actor]').first()
  await expect(flatActor).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.locator('.gm-grid').screenshot({ path: info.outputPath('tactical.png') })
  await button('Diorama').click()
  const stage = 'canvas[data-engine=three3d][data-battlefield=ready]'
  await page.locator(stage).waitFor()
  await expect(page.locator('.gm-grid [data-world-actor]')).toHaveCount(board.tokens.filter(token => token.kind !== 'object').length)
  await expect(page.locator('.gm-grid canvas.pixel-sprite, .gm-grid .gm-prop-art')).toHaveCount(0)
  const [viewer] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
  const canvas = viewer.locator(stage)
  await canvas.waitFor()
  const target = (id: number) => '.gm-grid [data-token="' + id + '"]'
  const rival = viewer.locator(target(enemy.id))
  const bar = rival.locator('.gm-public-health > span')
  const fraction = () =>
    bar.evaluate((b) => b.getBoundingClientRect().width / b.parentElement!.getBoundingClientRect().width)
  await expect.poll(fraction,{timeout:30000}).toBeCloseTo(7 / 12, 2)
  await expect(viewer.locator('.gm-grid')).not.toContainText('GM_SECRET')
  await expect(viewer.locator('.gm-grid [data-prop=cabinet], .gm-grid canvas.pixel-sprite')).toHaveCount(0)
  expect((await canvas.getAttribute('data-actor-ids'))?.split(',').map(Number)).not.toContain(secret.id)
  // The source comparison exists only on development builds. A projected
  // stage must never resolve the GM's hidden token through this path.
  const projection = await canvas.evaluate((node,[visible,hidden])=>{
    const source=Reflect.get(node,'battlefieldPortrait')
    return source && [!!source(visible),!!source(hidden)]
  },[enemy.id,secret.id])
  if(projection)expect(projection).toEqual([true,false])
  await page.locator(target(enemy.id)).press('Enter')
  await button('Reduzir PV em 1').click()
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  const historyFrames = await Promise.all([page,viewer].map(view=>view.locator(stage).evaluateHandle(node=>{
    let played=false
    const observer=new MutationObserver(records=>{
      if (node.hasAttribute('data-effects') || records.some(record=>record.oldValue==='true')) played=true
    })
    observer.observe(node,{attributes:true,attributeFilter:['data-effects'],attributeOldValue:true})
    return () => { observer.disconnect(); return played }
  })))
  await page.getByRole('button', { name: /^Desfazer/ }).first().click()
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await page.getByRole('button', { name: /^Refazer/ }).first().click()
  await expect.poll(fraction).toBeCloseTo(0.5, 2)
  for (const view of [page,viewer]) await expect(view.locator(stage)).not.toHaveAttribute('data-effects','true')
  for (const frames of historyFrames) expect(await frames.evaluate(stop=>stop())).toBe(false)
  await button('Aumentar PV em 1').click()
  await expect(canvas).toHaveAttribute('data-effects', 'true')
  await expect.poll(fraction).toBeCloseTo(7 / 12, 2)
  await viewer.screenshot({ path: info.outputPath('healing.png') })
  const gm = page.locator(target(rider.id)),
    display = viewer.locator(target(rider.id))
  await gm.press('Enter')
  for (const direction of ['east', 'south', 'west', 'north']) {
    await page.locator('.gm-map-orientation').getByRole('button', { name: 'Girar à direita' }).click()
    await expect(display).toHaveAttribute('data-facing', direction)
  }
  await button('Tática').click()
  await expect(tactical).toBeVisible({timeout: 30_000})
  await expect(page.locator('[data-battlefield]')).toHaveCount(1)
  await gm.press('ArrowDown')
  await expect(display).toHaveAttribute('data-y', String(rider.y + 1))
  await expect(canvas).toBeVisible()
  await button('Diorama').click()
  await expect(page.locator(stage)).toHaveCount(1)
})

test('native flank and measurement previews leave the saved marker in place until confirmation', async ({
  page,
}, info) => {
  const table = initialGmTable()
  table.heroes = party().slice(0, 1)
  const hero = table.heroes[0]
  const board = table.sessions[0].encounters[0]
  board.heroIds = [hero.id]
  board.enemies = [1, 2].map((id) => ({
    id,
    name: 'Morcego gigante ' + id,
    profileId: 'bat-giant',
    hp: 4,
    maxHp: 4,
    armor: 0,
    morale: 8,
    attacks: '',
    conditions: [],
  }))
  board.tokens = board.enemies.map(({ id }) => ({
    kind: 'enemy',
    symbol: 'skull',
    color: 'red',
    id,
    name: '',
    enemyId: id,
    x: id,
    y: 1,
  }))
  board.tokens.push({
    id: 10,
    name: '',
    heroId: hero.id,
    x: 1,
    y: 2,
    kind: 'hero',
    color: hero.color,
    symbol: hero.symbol,
  })
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button', { name: 'Diorama', exact: true }).click()
  const grid = page.locator('.gm-grid')
  const marker = grid.locator('[data-token="10"]')
  await grid.locator('canvas[data-engine=three3d][data-battlefield=ready]').waitFor()
  await marker.press('Enter')
  await expect(grid.locator('[data-threatening]')).toHaveCount(2)
  await expect(grid.locator('.gm-flanks svg')).toHaveCount(0)
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const movement = inspector.locator('.gm-movement-panel')
  if ((await movement.getAttribute('open')) === null) await movement.locator(':scope > summary').click()
  const measure = inspector.getByRole('button', { name: 'Medir destino' })
  await measure.click()
  const box = (await grid.boundingBox())!
  const position = { x: (box.width * 3.5) / board.columns, y: (box.height * 4.5) / board.rows }
  await grid.click({ position })
  await expect(marker).toHaveAttribute('data-x', '1')
  const saved = readGmBackup((await page.evaluate((k) => localStorage.getItem(k), gmStorageKey))!)!
  expect(saved.sessions[0].encounters[0].tokens.find((t) => t.id === 10)?.x).toBe(1)
  await page.screenshot({ path: info.outputPath('flank.png') })
  await measure.click()
  await grid.click({ position })
  await expect(marker).toHaveAttribute('data-x', '3')
  await expect(grid.locator('[data-threatening]')).toHaveCount(0)
})

test('Three.js swaps druid forms in both windows and restores the original portrait', async ({ page }) => {
  const { table, hero, encounter } = presentationFixture()
  Object.assign(hero, { name: 'Lua', heroClass: 'Druida', level: 10 })
  Object.assign(encounter.tokens[0], { x: 4, y: 4 })
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [viewer] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const views = [page, viewer]
  for (const view of views) await view.locator('canvas[data-engine=three3d][data-battlefield=ready]').waitFor()
  await page.locator('.gm-grid [data-token="1"]').click()
  for (const form of ['badger', 'dog', 'original']) {
    await page.getByRole('button', { name: 'Mudar de forma', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Mudar de forma' })
    await selectChoice(dialog.getByLabel('Forma da fera'), form)
    const effects = await Promise.all(views.map(view => view.locator('canvas[data-engine=three3d][data-battlefield=ready]').evaluateHandle(canvas => {
      let played = false
      const observer = new MutationObserver(records => {
        if (canvas.hasAttribute('data-effects') || records.some(record => record.oldValue === 'true')) {
          played = true
          observer.disconnect()
        }
      })
      observer.observe(canvas, { attributes: true, attributeFilter: ['data-effects'], attributeOldValue: true })
      return () => played
    })))
    await dialog.getByRole('button', { name: form === 'original' ? 'Voltar à forma original' : 'Assumir forma' }).click()
    await expect.poll(() => Promise.all(effects.map(effect => effect.evaluate(played => played()))),
      { timeout: 6000, message: `${form} transition on GM and player` }).toEqual([true, true])
    await Promise.all(effects.map(effect => effect.dispose()))
    for (const view of views) {
      await expect(view.locator('canvas[data-engine=three3d][data-battlefield=ready]')).not.toHaveAttribute('data-effects')
      await expect(view.locator('.gm-grid .form-smoke, .gm-grid canvas.pixel-sprite')).toHaveCount(0)
    }
  }
})

test('Three.js carries, moves and swings a captive in both windows without replacing the stage', async ({ page }, info) => {
  test.setTimeout(120_000)
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [gmStorageKey, gmBackup(bullyTable())])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [viewer] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const views = [page, viewer]
  const marker = (id: number, view = page) => view.locator(`.gm-grid .gm-marker[data-token="${id}"]`)
  const stages = await Promise.all(views.map(async view => {
    const stage = await view.locator('canvas[data-engine=three3d][data-battlefield=ready]').elementHandle()
    await view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '18'))
    return stage
  }))
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Registrar agarrão' }).click()
  for (const view of views) {
    await expect(marker(2, view)).toHaveAttribute('data-grappled-by', '1')
    await expect(marker(2, view)).toHaveCSS('transform', /matrix/)
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', { name: 'Escapou' })).toBeVisible()
  await marker(1).click()
  await inspector.getByRole('button', { name: 'Empunhar' }).click()
  for (const view of views) {
    await expect(marker(2, view)).toHaveAttribute('data-held-by', '1')
    await expect(marker(2, view)).toHaveAttribute('style', /--hold-left/)
    await expect(view.locator('.gm-grid canvas.pixel-sprite')).toHaveCount(0)
  }
  await marker(2).click()
  await expect(inspector.getByRole('button', { name: 'Escapou' })).toBeVisible()
  await marker(1).click()
  await marker(1).press('ArrowDown')
  await Promise.all(views.map(async view => {
    await expect(marker(2, view)).toHaveAttribute('data-y', '4')
    await expect(marker(1, view)).toHaveAttribute('data-motion', 'Walk')
    await expect(marker(1, view)).not.toHaveAttribute('data-motion', {timeout: 20_000})
  }))
  await selectChoice(inspector.getByLabel('Ação para consultar'), 'bully-2')
  const form = inspector.locator('.gm-strike')
  await form.getByRole('button', { name: 'No mapa' }).click()
  await marker(3).click()
  await form.getByRole('button', { name: 'Acertou', exact: true }).click()
  await form.getByLabel('Dano informado', { exact: true }).fill('4')
  const capture = async (index: number, state: string) => stages[index].screenshot({
    path: info.outputPath(`${index ? 'player' : 'gm'}-${state}.png`),
  })
  const before = await Promise.all(views.map((_, index) => capture(index, 'carry')))
  await form.getByRole('button', { name: /Confirmar ataque/ }).click()
  await Promise.all(views.map(async (view, index) => {
    await expect(marker(1, view)).toHaveAttribute('data-motion', 'Great axe')
    await view.waitForFunction(() => document.querySelector('.gm-grid [data-token="1"][data-phase="0.52"]') !== null,
      undefined, { polling: 'raf', timeout: 15_000 })
    expect((await capture(index, 'swing')).equals(before[index])).toBe(false)
    await expect(marker(1, view)).not.toHaveAttribute('data-motion', {timeout: 20_000})
    expect(await stages[index].evaluate(stage => stage.isConnected && stage.dataset.battlefield === 'ready')).toBe(true)
  }))
})
