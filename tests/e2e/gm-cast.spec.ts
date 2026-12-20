import {test,expect,type Locator} from '@playwright/test'
import {gmBackup,gmStorageKey} from '@vagabond/domain/gm-table'
import {castFixture} from '../fixtures/gm-cast'
import {savedGmTable} from './gm-workspace-navigation'
import {stage} from './gm-native'

if(process.env.GM_RECORD) test.use({video:{mode:'on',size:{width:1366,height:768}}})
for (const touch of [false,true]) test.describe(touch?'Touch':'Mouse',()=>{
  test.use({hasTouch:touch,viewport:{width:1366,height:768}})
  test('point, discuss and report a cast in two windows',async({page,context})=>{
    test.setTimeout(220000)
    page.setDefaultTimeout(30000)
    const {table}=castFixture()
    await page.goto('/mesa-local/sobre')
    await page.evaluate(([key,save])=>localStorage.setItem(key,save),[gmStorageKey,gmBackup(table)])
    await page.goto('/mesa-local/gm?gmTrace=1')
    const tap=(target:Locator)=>touch?target.tap():target.click()
    const button=(name:string)=>page.getByRole('button',{name,exact:true}).first()
    await tap(button('Diorama'))
    const [players]=await Promise.all([context.waitForEvent('page'),tap(button('Exibir aos jogadores'))])
    await players.setViewportSize({width:1060,height:840})
    const marker=(id:number)=>page.locator('.gm-grid [data-token="'+id+'"]')
    const strip=page.locator('.gm-cast')
    const mode=strip.getByLabel('Modo')
    const delivery=strip.getByLabel('Método de entrega')
    const amount=strip.getByLabel('Dano',{exact:true})
    const outcome=(result:string)=>strip.locator('[data-result='+result+']')
    const saved=()=>savedGmTable(page)
    const preview=async(kind:string,count?:number)=>{
      for(const win of [page,players]){
        await expect(stage(win)).toHaveAttribute('data-cast',kind,{timeout:15000})
        if(count!==undefined) await expect(stage(win)).toHaveAttribute('data-recipients',String(count))
      }
    }
    const start=async(spell='Relâmpago')=>{
      await tap(button('Conjurar'))
      await tap(page.locator('.gm-spell-list').getByRole('button',{name:spell,exact:true}))
      await expect(delivery).toHaveValue('remote')
    }
    const pause=async()=>{if(process.env.GM_RECORD) await page.waitForTimeout(1100)}
    const floor=async(x:number,y:number)=>{
      const p=await page.locator('.gm-grid').first().evaluate((el,[x,y])=>{
        const rect=el.getBoundingClientRect()
        return [rect.left+rect.width*(x+.5)/12,rect.top+rect.height*(y+.5)/9]
      },[x,y])
      if(touch) await page.touchscreen.tap(p[0],p[1])
      else await page.mouse.click(p[0],p[1])
    }
    const drag=async(dir:number)=>{
      const rect=await marker(1).boundingBox()
      if(!rect) throw Error('missing caster')
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      if(touch) {
        const cdp=await context.newCDPSession(page)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
        await page.waitForTimeout(400)
        for(let i=1;i<=5;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dir*i*rect.width/5,y}]})
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await cdp.detach()
      } else {
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x+rect.width*dir,y,{steps:5})
        await page.mouse.up()
      }
    }
    await stage(players).waitFor()
    await players.getByRole('button',{name:'Aumentar zoom'}).click()
    if(touch) await page.setViewportSize({width:1024,height:768})
    await drag(1)
    await expect(marker(1)).toHaveAttribute('data-x','5')
    await expect(marker(1)).toHaveAttribute('aria-pressed','true')
    await start()
    await tap(marker(2))
    await preview('ring',1)
    await expect(strip).toBeInViewport()
    await expect(amount).toHaveValue('')
    await tap(outcome('pass'))
    await expect(amount).toBeFocused()
    await expect(strip.getByRole('alert')).toContainText('dano')
    await pause()
    await tap(outcome('fail'))
    await preview('')
    await expect(marker(2)).not.toHaveAttribute('data-fallen','bat')
    await start()
    await delivery.selectOption('sphere')
    await floor(7,5)
    await preview('sphere')
    await pause()
    await floor(7,3)
    await pause()
    await floor(7,4)
    await preview('sphere')
    await expect(stage(page)).toHaveAttribute('data-recipients','5')
    await expect(stage(players)).toHaveAttribute('data-recipients','4')
    await expect(players.locator('[data-token="6"]')).toHaveCount(0)
    if(!touch){
      await players.reload()
      await preview('sphere')
      if(!process.env.GM_RECORD) await page.waitForTimeout(30500)
      await preview('sphere')
    }
    await amount.fill('5')
    await pause()
    if(!touch && !process.env.GM_RECORD){
      await page.evaluate(key=>{
        const write=Storage.prototype.setItem
        let attempts=0
        Storage.prototype.setItem=function(item,value){
          if(item!==key) return write.call(this,item,value)
          // Also fail localRecord's retry after it frees the previous backup.
          if(++attempts===2) Storage.prototype.setItem=write
          throw new DOMException('Full','QuotaExceededError')
        }
      },gmStorageKey)
      await tap(outcome('pass'))
      await expect(strip.getByRole('alert')).toBeVisible()
      await expect(amount).toHaveValue('5')
      await preview('sphere')
      expect((await saved())?.heroes[0].mana).toBe(4)
    }
    if(touch) await tap(outcome('pass'))
    else await outcome('pass').evaluate(el=>{el.dispatchEvent(new MouseEvent('click',{bubbles:true}));el.dispatchEvent(new MouseEvent('click',{bubbles:true}))})
    await preview('')
    await expect.poll(async()=> (await saved())?.heroes[0].mana).toBe(3)
    await expect(marker(3)).toHaveAttribute('data-fallen','bat')
    await pause()
    await tap(button('Desfazer'))
    await expect.poll(async()=> (await saved())?.heroes[0].mana).toBe(4)
    await expect(marker(3)).not.toHaveAttribute('data-fallen','bat')
    await start()
    await delivery.selectOption('aura')
    await tap(marker(2))
    await expect(marker(2)).not.toHaveAttribute('data-chosen-target','true')
    await expect(marker(3)).toHaveAttribute('data-chosen-target','true')
    await amount.fill('5')
    await pause()
    await tap(outcome('pass'))
    await preview('')
    await expect(marker(3)).toHaveAttribute('data-fallen','bat')
    await start('Despertar os mortos')
    await expect(mode).toHaveCount(0)
    await tap(marker(3))
    await expect(amount).toHaveCount(0)
    await pause()
    await tap(strip.getByRole('button',{name:'Aplicar',exact:true}))
    await preview('')
    await expect.poll(async()=> (await saved())?.sessions[0].encounters[0].enemies[1].undead).toBe(true)
    await start()
    await delivery.selectOption('touch')
    await tap(marker(7))
    await mode.selectOption('effect')
    await expect(amount).toHaveCount(0)
    await tap(outcome('critical'))
    await tap(strip.getByRole('button',{name:/Permitir desta vez/}))
    await preview('')
    await start()
    await tap(marker(2))
    await preview('ring',1)
    if(touch) await tap(button('Cancelar seleção de alvo'))
    else await page.keyboard.press('Escape')
    await preview('')
    await drag(-1)
    await expect(marker(1)).toHaveAttribute('data-x','4')
  })
})
