import { chromium, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { gmPresentationSettingsKey } from '@vagabond/domain/gm-presentation'
import { gmStorageKey } from '@vagabond/domain/gm-table'
import { fixture } from './fixture'

const url = process.env.URL ?? 'http://127.0.0.1:5221'
const native = process.argv.includes('--native')
const out = 'docs/pixi/' + (native ? 'native' : 'legacy')
await mkdir(out, { recursive:true })
const browser = await chromium.launch({ args:['--enable-gpu'] })
try {
  for(const seed of (process.env.SEEDS ?? '7,19,32,49,81,106').split(',').map(Number)) {
    const west=process.argv.includes('--west')
    const f = fixture(seed,false,west)
    const context = await browser.newContext({ viewport:{width:1440,height:960},hasTouch:true })
    context.on('page',p=>p.on('pageerror', e=>console.error(e.message)).on('console',m=>{if(m.type()==='error'||m.text().includes('Battlefield unavailable'))console.error(m.text().slice(0,200))}))
    await context.addInitScript({content:'window.__name = fn => fn'})
    await context.addInitScript(entries=>{
      if(location.protocol!=="http:" || window!==window.top)return
      for(const [key,value] of entries) if (!localStorage.getItem(key)) localStorage.setItem(key,value)
    },[[gmStorageKey,f.stored],[gmPresentationSettingsKey,JSON.stringify(f.settings)]])
    const gm = await context.newPage()
    await gm.goto(url+'/mesa-local/gm?battlefield='+(native?'pixi':'legacy'))
    const button = (name:string)=>gm.getByRole('button',{name,exact:true}).first()
    await gm.locator('.gm-grid > [data-token]').first().waitFor()
    if(await button('Diorama').getAttribute('aria-pressed')!=='true')await button('Diorama').click()
    const [player]=await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
    await player.locator('.gm-public-map > [data-token]').first().waitFor()
    await expect(player.locator('[data-token="'+f.privateId+'"]')).toHaveCount(0)
    for(const [name,page] of [['gm',gm],['player',player]] as const) {
      console.log(name,page.url(),await page.locator('[data-battlefield]').count())
      if(native){
        const canvas=page.locator('canvas[data-battlefield="ready"]')
        await canvas.waitFor()
        const ids=(await canvas.getAttribute('data-actor-ids'))?.split(',').map(Number)??[]
        expect(ids.length).toBeGreaterThan(0)
        if(name==='player')expect(ids).not.toContain(f.privateId)
        await expect(page.locator('.gm-grid .gm-marker > canvas.pixel-sprite, .gm-grid .gm-timber, .gm-grid .gm-prop-art')).toHaveCount(0)
      }
      await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))})
      await page.waitForTimeout(500)
      await page.screenshot({path:out+'/'+(west?'west-':'')+seed+'-'+name+'.png'})
    }
    if(native && seed===32 && !west){
      const canvas=gm.locator('canvas[data-battlefield]')
      const before=await canvas.getAttribute('data-draws')
      await gm.waitForTimeout(1000)
      expect(await canvas.getAttribute('data-draws')).toBe(before)
      const board=gm.locator('.gm-grid[data-diorama]').first()
      const width=async()=> (await board.boundingBox())!.width
      const start=await width()
      await button('Deslocar vista').click()
      const view=gm.locator('.gm-map-scroll').first()
      await view.scrollIntoViewIfNeeded()
      const box=(await view.boundingBox())!
      const x=box.x+box.width*.55,y=box.y+box.height*.52
      await gm.mouse.move(x,y)
      await gm.mouse.wheel(0,-100)
      await expect.poll(width).toBeGreaterThan(start)
      const afterWheel=await width()
      const cdp=await context.newCDPSession(gm)
      for(const d of [50,70,90]) {
        await cdp.send('Input.dispatchTouchEvent',{type:d===50?'touchStart':'touchMove',
          touchPoints:[{x:x-d,y,id:1},{x:x+d,y,id:2}]})
        await gm.waitForTimeout(110)
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await expect.poll(width).toBeGreaterThan(afterWheel)
      await gm.mouse.down()
      await gm.mouse.move(x-100,y-30,{steps:10})
      await gm.mouse.up()
      expect(await view.evaluate(v=>v.scrollLeft)).toBeGreaterThan(0)
      await gm.waitForTimeout(300)
      await gm.screenshot({path:out+'/pan.png'})
      await player.setViewportSize({width:390,height:844})
      await expect.poll(()=>player.locator('canvas[data-battlefield]').evaluate(c=>c.clientWidth)).toBeLessThanOrEqual(390)
      await player.waitForTimeout(400)
      await player.screenshot({path:out+'/narrow.png'})
      console.log({start,afterWheel,afterPinch:await width(),idleDraws:0})
    }
    console.log(seed,'ok')
    await context.close()
  }
} finally { await browser.close() }
