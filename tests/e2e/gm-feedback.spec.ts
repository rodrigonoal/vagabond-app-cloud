import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { feedbackFixture } from '../fixtures/gm-feedback'

test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })

test('persistent attachments, double contact in transit, replay and reduced motion in both windows', async ({page,context}) => {
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(feedbackFixture())])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const pages = [page,player]
  const stage = (view:typeof page) => view.locator('.gm-grid canvas[data-battlefield=ready]')
  const marker = page.locator('.gm-grid [data-token="8"]')
  await marker.click()
  for (const view of pages) {
    await expect(stage(view)).toHaveAttribute('data-actor-ids',/\b9\b/)
    await stage(view).evaluate(canvas=>{
      const sample=Reflect.get(canvas,'battlefieldSample')
      const board=canvas.closest('.gm-grid')!
      const log:{x:number,offset:number,drift:number}[]=[]
      // Send confirmed fixture events through the real presentation listener
      // while the actual travel animation owns the marker's base position.
      const hit=(eventId:number)=>({attacker:1,targets:[8],hurt:[8],damageType:'slash',result:'damage',
        stamp:{eventId,seed:eventId,time:Date.now()}})
      const play=(detail:ReturnType<typeof hit>)=>board.dispatchEvent(new CustomEvent('battlefield-impact',{detail}))
      board.addEventListener('battlefield-travel',()=>{
        const first=hit(31)
        play(first)
        setTimeout(()=>play(hit(32)),290)
        setTimeout(()=>play(first),960)
      },{once:true})
      new MutationObserver(()=>{
        const actor=sample(8).actor
        if(!actor)return
        const ring=actor.marks?.find((m:{kind:string})=>m.kind==='rage')
        log.push({x:actor.root,offset:(actor.x-actor.root)/actor.pixel,drift:ring?.at.x-actor.x})
      }).observe(canvas,{attributes:true,attributeFilter:['data-draws']})
      Reflect.set(canvas,'readFeedback',()=>log.splice(0))
      Reflect.set(canvas,'newImpact',()=>play(hit(33)))
    })
    await expect.poll(()=>stage(view).evaluate(canvas=>{
      const sample=Reflect.get(canvas,'battlefieldSample')
      return [sample(7).actor.glow!=null,sample(9).actor.marks.some((m:{kind:string})=>m.kind==='breath')]
    })).toEqual([true,true])
  }
  await expect(player.locator('.gm-grid [data-token="6"]')).toHaveCount(0)
  const grid=(await page.locator('.gm-grid').boundingBox())!
  await page.mouse.click(grid.x+grid.width*8.5/14,grid.y+grid.height*2.5/10)
  const read=(view:typeof page)=>stage(view).evaluate(canvas=>Reflect.get(canvas,'readFeedback')()) as
    Promise<{x:number,offset:number,drift:number}[]>
  for(const view of pages)await expect(view.locator('.gm-grid [data-token="8"]')).toHaveAttribute('data-x','8')
  await page.waitForTimeout(1700)
  for(const view of pages){
    const frames=await read(view)
    expect(frames.some(f=>f.x>3.5 && f.x<8.5 && Math.abs(f.offset)>.01)).toBe(true)
    expect(frames.every(f=>Math.abs(f.drift)<.00001 && Math.abs(f.offset)<=2.801)).toBe(true)
    // The GM animation springs back by ~1.15px. Count each outward kick,
    // including the second one after the moving target passes the attacker.
    const threshold=view===player ? 1 : 2
    const peaks=frames.filter((f,i)=>Math.abs(f.offset)>threshold && (!i||Math.abs(frames[i-1].offset)<=threshold))
    expect(peaks).toHaveLength(2)
    if (view===player) expect(frames.every(f=>Math.abs(f.offset)<.001 || peaks.some(p=>Math.sign(p.offset)===Math.sign(f.offset)))).toBe(true)
    expect(frames.at(-1)).toMatchObject({offset:0,x:8.5})
    await view.emulateMedia({reducedMotion:'reduce'})
    await stage(view).evaluate(canvas=>Reflect.get(canvas,'newImpact')())
  }
  await page.waitForTimeout(700)
  for (const view of pages) {
    const frames=await read(view)
    expect(frames.length).toBeGreaterThan(0)
    expect(frames.every(f=>!f.offset)).toBe(true)
  }
})
