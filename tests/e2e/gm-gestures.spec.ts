import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { selectChoice } from './selection'
import { test, expect, type Page } from '@playwright/test'
import { isPresentationMessage, gmPresentationChannel, initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { Loadout } from '@vagabond/domain/sprite'
import { battleFixture } from '../fixtures/gm-battle'

const channel = gmPresentationChannel('a'.repeat(24))

async function open(page: Page, renderer:'legacy'|'pixi') {
  await page.setViewportSize({width: 1320, height: 900})
  await page.addInitScript(() => { window.name = 'vagabond-player-view-' + 'a'.repeat(24) })
  await page.goto(`/gm-apresentacao?battlefield=${renderer}`)
}
async function send(page: Page, data: object) {
  await page.evaluate(([key, payload]) => {
    const bc = new BroadcastChannel(key)
    bc.postMessage(payload)
    bc.close()
  }, [channel, data] as const)
}
const moves: [Loadout, Partial<CombatEffect>][] = [
  [{right:'sword', left:'shield'}, {gesture:'swing'}],
  [{left:'sword'}, {gesture:'swing',hand:'left'}],
  [{right:'sword',both:true}, {gesture:'two'}],
  [{right:'hammer',both:true}, {gesture:'swing'}],
  [{right:'spear',both:true}, {gesture:'swing'}],
  [{right:'sword',left:'shield'}, {gesture:'bash'}],
  [{right:'bow',both:true}, {gesture:'bow'}],
  [{right:'crossbow',both:true}, {gesture:'bolt'}],
  [{right:'gun'}, {gesture:'bullet'}],
  [{right:'staff'}, {gesture:'cast',damageType:'magic'}],
  [{right:'knife'}, {gesture:'throw',flight:{prop:'knife',hand:'right',returning:false}}],
  [{right:'cards',left:'knife'}, {gesture:'card'}],
  [{}, {gesture:'fist'}],
  [{left:'focus'}, {gesture:'cast',damageType:'fire'}],
]
function review(ancestry = 'human', facing:'west'|'east' = 'west') {
  const { hero, encounter } = battleFixture()
  encounter.columns = 15
  encounter.rows = 13
  encounter.tokens = []
  encounter.enemies = []
  encounter.heroIds = []
  delete encounter.lighting
  const heroes = moves.map(([gear], i) => {
    const id = i+1, x = i%4*3+2, y = 2+Math.floor(i/4)*4
    encounter.heroIds.push(id)
    encounter.tokens.push({ id, heroId:id, x,y, kind:'hero', name:'', symbol:'initials',color:'blue',facing })
    return { ...hero, id, name:'Actor '+id, combat:{...hero.combat!, sprite:{ancestry, ...gear}} }
  })
  encounter.tokens.push({ id: 99, kind:'npc', name:'Target', x:0, y:6, symbol:'skull', color:'red', publication:{visible:true} })
  // This comparison expects an identical resting raster after each gesture.
  return projectGmScene({encounter,heroes}, {...initialGmPresentationSettings, idleAnimations:false,names:false,heroHealth:false,healthBars:false}, 'pt')
}

test('native gestures release mirrored Imbue and recover at gameplay scale', async ({page,context},info) => {
  test.setTimeout(90000)
  await open(page,'pixi')
  const stage = page.locator('canvas[data-battlefield="ready"]')
  const grid = page.locator('.gm-public-map')
  const errors:string[] = []
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if (/Combat art unavailable|Battlefield unavailable/.test(message.text())) errors.push(message.text())})
  const publish = async (revision:number) => {
    const scene = review('human',revision===1 ? 'west':'east')
    scene.grid.rows = 17
    expect(isPresentationMessage({type:'scene',scene,revision})).toBe(true)
    await send(page,{type:'scene',scene,revision})
  }
  await expect(async()=>{
    await publish(1)
    await expect(stage).toBeVisible({timeout:500})
  }).toPass({timeout:15000})
  await page.evaluate(async()=>{
    document.documentElement.style.setProperty('--gm-tempo','1')
    const modulePath='/src/sheet/gm-vfx.ts'
    await (await import(modulePath)).combatAtlas()
  })
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  let west:Buffer | undefined
  for (const facing of ['west','east'] as const) {
    if (facing==='east') {
      await publish(2)
      await expect(grid.locator('[data-token="1"]')).toHaveAttribute('data-facing','east')
      await context.clock.runFor(500)
      await expect(stage).toBeVisible()
    }
    const baseline = await stage.screenshot({path:info.outputPath(`${facing}-rest.png`)})
    if (west) expect(baseline.equals(west)).toBe(false)
    else west = baseline
    const events = moves.map(([,move],index):CombatEffect=>({attacker:index+1,targets:[index===13 ? 13 : 14],
      result:'damage',damageType:'slash',...move,...(index<2 && {method:'imbue',visual:'burn',hand:index?'left':'right'})}))
    expect(await grid.evaluate((board,events)=>events.every(detail=>
      !board.dispatchEvent(new CustomEvent('battlefield-impact',{detail,cancelable:true}))),events)).toBe(true)
    await context.clock.runFor(32)
    await expect(stage).toHaveAttribute('data-effects','true')
    await context.clock.runFor(96)
    for (const id of [3,4,5]) await expect(grid.locator(`[data-token="${id}"]`)).toHaveAttribute('data-motion','Great axe')
    const action = await stage.screenshot({path:info.outputPath(`${facing}-release.png`)})
    expect(action.equals(baseline)).toBe(false)
    const flames = await grid.evaluate(async (board,{image,facing})=>{
      const frame = new Image()
      frame.src = 'data:image/png;base64,'+image
      await frame.decode()
      const surface = document.createElement('canvas')
      surface.width = frame.width
      surface.height = frame.height
      const context = surface.getContext('2d')!
      context.drawImage(frame,0,0)
      const canvas = board.querySelector('canvas[data-battlefield]')!.getBoundingClientRect()
      return [1,2].map(id=>{
        const mark = board.querySelector(`[data-token="${id}"]`)!.getBoundingClientRect()
        const side = (facing==='east')===(id===1) ? 1 : -1
        const center = mark.left+mark.width*.5-canvas.left
        const left = center+(side===1 ? .55 : -1.1)*mark.width
        const {data} = context.getImageData(left,mark.bottom-mark.width-canvas.top,mark.width*.55,mark.width*.7)
        let warm = 0
        for (let offset=0;offset<data.length;offset+=4) {
          if (data[offset]>165 && data[offset]-data[offset+1]>55 && data[offset+2]<100) warm++
        }
        return warm
      })
    },{image:action.toString('base64'),facing})
    for (const warm of flames) expect(warm).toBeGreaterThan(3)
    await context.clock.runFor(80)
    await stage.screenshot({path:info.outputPath(`${facing}-travel.png`)})
    await context.clock.runFor(1650)
    await expect(stage).not.toHaveAttribute('data-effects','true')
    expect((await stage.screenshot({path:info.outputPath(`${facing}-settled.png`)})).equals(baseline)).toBe(true)
  }
  const block = () => grid.evaluate(board=>board.dispatchEvent(new CustomEvent('battlefield-impact',{
    cancelable:true,detail:{attacker:2,targets:[1],guard:true,damageType:'blunt',result:'resist'},
  })))
  expect(await block()).toBe(false)
  await context.clock.runFor(48)
  await expect(grid.locator('[data-gesture="block"]')).toHaveAttribute('data-token','1')
  await stage.screenshot({path:info.outputPath('native-block.png')})
  await context.clock.runFor(1200)
  const preference = await page.evaluateHandle(()=>({
    changed:new Promise<void>(resolve=>matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>resolve(),{once:true})),
  }))
  await page.emulateMedia({reducedMotion:'reduce'})
  await preference.evaluate(({changed})=>changed)
  await preference.dispose()
  await context.clock.runFor(32)
  expect(await block()).toBe(false)
  await context.clock.runFor(48)
  await expect(stage).toHaveAttribute('data-effects','true')
  await expect(grid.locator('[data-gesture]')).toHaveCount(0)
  await context.clock.runFor(256)
  await expect(stage).not.toHaveAttribute('data-effects','true')
  expect(errors).toEqual([])
})

test('discrete player gestures use existing silhouettes and recover at gameplay scale', async ({page},info) => {
  test.setTimeout(80000)
  await open(page,'legacy')
  const grid = page.locator('.gm-public-map')
  for (const [index, ancestry] of ['human','orc','harpy'].entries()) {
    const revision = index + 1
    const scene = review(ancestry)
    expect(isPresentationMessage({type:'scene',scene,revision})).toBe(true)
    await expect(async () => {
      await send(page,{type:'scene',scene,revision})
      await expect(grid.locator('canvas[data-grounded]')).toHaveCount(moves.length,{timeout:450})
    }).toPass({timeout:15000})
    await page.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','6'))
    if (!index) await grid.screenshot({path:info.outputPath('rest.png')})
    await page.waitForTimeout(100)
    const original = await grid.locator('canvas.pixel-sprite').evaluateAll(nodes=>nodes.map(el=>(el as HTMLCanvasElement).toDataURL()))
    // A screenshot can take longer than a projectile's entire flight. Capture
    // the actual nodes while they are on the board, including the brief flash.
    const flights = await grid.evaluateHandle(board => {
      const props = new Set<string>()
      const observer = new MutationObserver(changes => {
        for (const change of changes) for (const node of change.addedNodes) {
          if (node instanceof HTMLElement && node.matches('.gm-projectile[data-prop]'))
            props.add(node.dataset.prop!)
        }
      })
      observer.observe(board, {childList:true, subtree:true})
      return {observer, props}
    })
    for (const [i,[,move]] of moves.entries()) {
      await send(page,{ type:'impact', revision, sequence:index*moves.length+i+1, attacker:i+1,
        targets:[99], result:'damage', damageType:'slash', ...move })
    }
    await expect(grid.locator('.gm-gesture-arm')).toHaveCount(moves.length,{timeout:2000})
    await expect(grid.locator('.gm-gesture-body')).toHaveCount(moves.length)
    for (const index of [2,3,4]) await expect(grid.locator(`[data-token="${index + 1}"]`)).toHaveAttribute('data-motion','Great axe')
    await grid.screenshot({path:info.outputPath(ancestry+'-action.png')})
    await expect(grid.locator('[data-gesture]')).toHaveCount(0)
    const seen = await flights.evaluate(({observer, props}) => {
      observer.disconnect()
      return [...props]
    })
    await flights.dispose()
    expect(seen).toEqual(expect.arrayContaining(['arrow','bolt','bullet','flash','knife','card','missile']))
    expect(await grid.locator('canvas.pixel-sprite').evaluateAll(nodes=>nodes.map(el=>(el as HTMLCanvasElement).toDataURL()))).toEqual(original)
    await expect(grid.locator('.gm-projectile,.gm-impact')).toHaveCount(0,{timeout:9000})
  }
})


test('status changes, movement, shielding and reduced motion stay local to the disclosed actors', async ({page},info) => {
  await open(page,'legacy')
  const scene=review()
  scene.tokens=scene.tokens.slice(0, 3)
  scene.grid.rows=5
  const [actor, enemy, quiet] = scene.tokens
  actor.conditions=[]
  Object.assign(enemy,{kind:'marker',sprite:{id:'goblin'},conditions:['charmed']})
  const grid=page.locator('.gm-public-map')
  const fighter=grid.locator('[data-token="1"]'), foe=grid.locator('[data-token="2"]')
  const update=(revision:number)=>send(page,{type:'scene',scene,revision})
  await expect(async()=>{
    await update(1)
    await expect(foe.locator('[data-profile=goblin]')).toBeVisible({timeout:500})
  }).toPass({timeout:15000})
  const width = () => fighter.locator('canvas.pixel-sprite').evaluate(el => el.getBoundingClientRect().width)
  const normalWidth = await width()
  const original=await fighter.locator('.pixel-sprite').evaluate(el=>(el as HTMLCanvasElement).toDataURL())
  await grid.screenshot({path:info.outputPath('idle.png')})
  actor.conditions=['berserk']
  actor.rage=true
  enemy.hexed=true
  await update(2)
  await expect(foe.locator('.gm-hex')).toHaveCount(1)
  await expect(fighter.locator('.gm-rage')).toHaveCount(1)
  expect(await width()/normalWidth).toBeCloseTo(1.05)
  await expect(fighter.locator('[data-condition=berserk]')).toHaveCount(0)
  const offset = () => foe.evaluate(el=>el.querySelector('.gm-hex')!.getBoundingClientRect().left-el.getBoundingClientRect().left)
  await foe.locator('.gm-hex').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
  const before=await offset()
  enemy.x++
  await update(3)
  await expect(foe).toHaveAttribute('data-x',String(enemy.x))
  expect(Math.abs(await offset()-before)).toBeLessThan(1)
  await grid.screenshot({path:info.outputPath('active.png'),animations:'disabled'})
  await page.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','5'))
  const hit = { type:'impact', attacker:enemy.id,targets:[actor.id],guard:true,damageType:'blunt',result:'resist' }
  await send(page,{...hit,sequence:1,revision:3})
  await expect(fighter).toHaveAttribute('data-gesture','block')
  await expect(foe).not.toHaveAttribute('data-gesture')
  await expect(grid.locator('[data-token="'+quiet.id+'"] .gm-gesture-arm')).toHaveCount(0)
  await expect(fighter.locator('.gm-gesture-rim')).toHaveCount(1)
  await grid.screenshot({path:info.outputPath('block.png')})
  await expect(fighter).not.toHaveAttribute('data-gesture')
  actor.conditions=[]
  delete actor.rage
  delete enemy.hexed
  await update(4)
  await expect(foe.locator('.gm-hex')).toHaveCount(0)
  await expect(fighter.locator('.gm-rage')).toHaveCount(0)
  expect(await fighter.locator('.pixel-sprite').evaluate(el=>(el as HTMLCanvasElement).toDataURL())).toBe(original)
  await page.emulateMedia({reducedMotion:'reduce'})
  actor.conditions=['berserk']
  actor.rage=true
  enemy.hexed=true
  await update(5)
  await expect(fighter.locator('.gm-rage')).toHaveCSS('animation-name','none')
  await expect(foe.locator('.gm-hex svg')).toHaveCSS('animation-name','none')
  await send(page,{...hit,attacker:1,targets:[2],gesture:'swing',sequence:2,revision:5})
  await page.waitForTimeout(650)
  await expect(grid.locator('.gm-gesture-arm,.gm-projectile')).toHaveCount(0)
})

async function expectSmokeInFront(smoke: import('@playwright/test').Locator) {
  await expect(smoke).toBeVisible()
  expect(await smoke.evaluate(el=>{
    const sprite=el.parentElement!.querySelector('canvas.pixel-sprite')!
    return Number(getComputedStyle(el).zIndex) > (parseInt(getComputedStyle(sprite).zIndex) || 0)
  })).toBe(true)
}

test('polymorph swaps the player sprite at the smoke peak and restores the original',async ({page},info)=>{
  await open(page,'legacy')
  const scene=review()
  scene.grid={...scene.grid,columns:8,rows:5}
  scene.diorama=true
  scene.surface='grass'
  scene.tokens=scene.tokens.slice(0,2)
  const actor=scene.tokens[0]
  const before=actor.sprite
  const grid=page.locator('.gm-public-map')
  const fighter=grid.locator('[data-token="1"]')
  const update=(revision:number)=>send(page,{type:'scene',scene,revision})
  await expect(async()=>{
    await update(1)
    await expect(fighter.locator('canvas.pixel-sprite')).toBeVisible({timeout:500})
  }).toPass({timeout:15000})
  const portrait=()=>fighter.locator('canvas.pixel-sprite').evaluate(el=>(el as HTMLCanvasElement).toDataURL())
  const original=await portrait()
  await grid.screenshot({path:info.outputPath('original.png')})
  const smoke=fighter.locator('.form-smoke')
  actor.sprite={id:'wolf'}
  await update(2)
  await expectSmokeInFront(smoke)
  await smoke.evaluate(el=>{ const a=el.getAnimations()[0]; a.pause(); a.currentTime=245 })
  await expect(fighter.locator('[data-profile=wolf]')).toBeVisible()
  await grid.screenshot({path:info.outputPath('smoke.png')})
  await expect(smoke).toHaveCount(0)
  await grid.screenshot({path:info.outputPath('wolf.png')})
  actor.sprite=before
  await update(3)
  await expect(smoke).toBeVisible()
  await expect(smoke).toHaveCount(0)
  expect(await portrait()).toBe(original)
  await page.emulateMedia({reducedMotion:'reduce'})
  actor.sprite={id:'cat'}
  await update(4)
  await expect(fighter.locator('[data-profile=cat]')).toBeVisible()
  await expect(smoke).toHaveCount(0)
})

test('GM changes a druid into a wolf and back through the inspector',async ({page},info)=>{
  const { table,hero,encounter }=battleFixture()
  encounter.rows=30
  encounter.tokens[0].y=29
  hero.heroClass='Druida'
  hero.combat!.classId='druid'
  hero.combat!.spells=['polymorph']
  hero.combat!.sprite={ancestry:'orc',right:'sword'}
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{localStorage.setItem(k,v);localStorage.setItem('vagabond-gm-presentation-settings',JSON.stringify({idleAnimations:false}))},[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=legacy')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const actor=page.locator('.gm-grid .gm-marker[data-token="1"]')
  const portrait=()=>actor.locator('canvas.pixel-sprite').evaluate(el=>(el as HTMLCanvasElement).toDataURL())
  const original=await portrait()
  await actor.click()
  for (const form of ['wolf','original']) {
    await page.getByRole('button',{name:'Mudar de forma'}).click({timeout:5000})
    const dialog=page.getByRole('dialog',{name:'Mudar de forma'})
    await expect(dialog.locator('input[name=own-actions]')).toHaveCount(0)
    await selectChoice(dialog.getByRole('combobox',{name:'Forma da fera'}),form)
    await dialog.getByRole('button',{name:form==='wolf'?'Assumir forma':'Voltar à forma original'}).click()
    const smoke=actor.locator('.form-smoke')
    await expectSmokeInFront(smoke)
    if(form==='wolf') {
      await smoke.evaluate(el=>{ const a=el.getAnimations()[0]; a.pause(); a.currentTime=245 })
      await page.screenshot({path:info.outputPath('gm-smoke.png')})
    }
    await expect(actor.locator('.form-smoke')).toHaveCount(0)
    if(form==='wolf') {
      await expect(actor.locator('[data-profile=wolf]')).toBeVisible()
      await page.locator('.gm-grid').first().screenshot({path:info.outputPath('gm-wolf.png')})
    } else expect(await portrait()).toBe(original)
  }
})
