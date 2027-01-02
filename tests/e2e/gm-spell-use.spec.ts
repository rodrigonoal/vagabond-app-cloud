import {test, expect} from '@playwright/test'
import {gmStorageKey,gmBackup,readGmBackup} from '@vagabond/domain/gm-table'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import {battleFixture} from '../fixtures/gm-battle'
import {selectChoice} from './selection'

if (process.platform === 'darwin') test.use({launchOptions:{args:['--enable-gpu','--use-angle=metal']}})

for (const legacy of [false, true]) test('GM opens a linked Portal, resolves consent and grants a separate Blink move' + (legacy ? ' · legacy' : ''),async({page,context},info)=>{
  test.setTimeout(60000)
  const {table,hero,encounter}=battleFixture()
  hero.combat!.spells=['portal','blink']
  encounter.tokens[0].publication={visible:true,showEffects:true,showConditions:true}
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([key,data])=>{if(!localStorage.getItem(key))localStorage.setItem(key,data)},[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm' + (legacy ? '?battlefield=legacy' : ''))
  const saved=async()=>readGmBackup((await page.evaluate(key=>localStorage.getItem(key),gmStorageKey))!)!
  const marker=(id:number)=>page.locator(`.gm-grid [data-token="${id}"]`)
  const grid=page.locator('.gm-grid').first()
  const pick=async(x:number,y:number)=>{
    const bounds=(await grid.boundingBox())!
    await page.mouse.click(bounds.x+bounds.width*(x+.5)/encounter.columns,bounds.y+bounds.height*(y+.5)/encounter.rows)
  }
  const cast=async(spell:string)=>{
    await marker(1).click()
    await selectChoice(page.getByRole('region',{name:'Participante selecionado'}).getByLabel('Ação para consultar'),'spell-'+spell)
  }
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await player.setViewportSize({width:390,height:844})
  await cast('portal')
  await marker(2).click()
  await expect(page.locator('.gm-cast-target')).toContainText('Saída')
  await pick(1,6)
  await page.locator('.gm-cast [data-confirm]').click()
  const openings = async (count: number) => {
    for (const view of [page,player]) {
      await expect(view.locator('[data-zone=portal]')).toHaveCount(legacy ? count : 0)
      if (!legacy) {
        const canvas = view.locator('canvas[data-engine=three3d][data-battlefield=ready]').first()
        await expect(canvas).toHaveAttribute('data-surfaces', count ? 'portal' : '')
        await expect.poll(() => canvas.evaluate(el => {
          const guides = Reflect.get(el, 'battlefieldGuides') as import('../../apps/web/src/battlefield/tactical').Guides
          return guides.surfaces?.filter(z => z.kind === 'portal').flatMap(z => z.cells).length ?? 0
        })).toBe(count)
      }
    }
  }
  await openings(2)
  await player.locator('.gm-grid').first().screenshot({path:info.outputPath('portal-player.png')})
  const mana=(await saved()).heroes[0].mana!
  await page.getByRole('button',{name:/Atravessar · Goblin/}).click()
  await pick(1,6)
  const cross=page.locator('.gm-target-tools').getByRole('button',{name:/1 Mana/})
  await page.getByLabel('Travessia',{exact:true}).selectOption('unwilling-fail')
  await expect(cross).toBeDisabled()
  await page.getByLabel('Travessia',{exact:true}).selectOption('unwilling-pass')
  await page.screenshot({path:info.outputPath('portal-gm.png')})
  await cross.click()
  await expect.poll(async()=>(await saved()).heroes[0].mana).toBe(mana-1)
  await expect.poll(async()=>(await saved()).sessions[0].encounters[0].tokens.find(token=>token.id===2)?.y).toBe(6)
  await cast('blink')
  await marker(1).click()
  await page.locator('.gm-cast [data-result=pass]').click()
  await page.locator('.gm-cast [data-confirm]').click()
  await page.locator('[data-spell-travel]').getByRole('button',{name:/Teletransporte/}).click()
  await pick(1,3)
  await page.getByRole('button',{name:'Abrir mão do Movimento'}).click()
  await expect.poll(async()=>(await saved()).sessions[0].encounters[0].tokens[0]).toMatchObject({x:1,y:3,movement:{forfeited:true,spent:0}})
  await expect(page.locator('[data-spell-travel]').getByRole('button',{name:/Teletransporte/})).toBeDisabled()
  await page.getByRole('button',{name:'Aumentar Rodada'}).first().click()
  await openings(0)
  await expect(page.locator('[data-spell-travel]')).toHaveCount(0)
  await expect.poll(async()=>(await saved()).sessions[0].encounters[0].tokens[0].movement?.forfeited).toBeUndefined()
})

test('GM splits three purchased missiles and publishes exactly the two confirmed allocations', async({page,context},info)=>{
  const {table}=battleFixture()
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([key,backup])=>localStorage.setItem(key,backup),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const views=[page,player]
  for (const view of views) await view.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','1'))
  const receipts=await Promise.all(views.map(view=>view.locator('canvas[data-battlefield=ready]').evaluateHandle(()=>{
    const events:CombatEffect[]=[]
    document.addEventListener('battlefield-impact',event=>{
      const detail=(event as CustomEvent<CombatEffect>).detail
      if (detail.visual==='missile') events.push(detail)
    },true)
    return events
  })))
  await page.locator('.gm-grid [data-token="1"]').click()
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  await selectChoice(inspector.getByLabel('Ação para consultar'),'spell-missile')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  const form=inspector.locator('.gm-strike')
  await form.getByLabel('Modo').selectOption('both')
  await form.getByLabel('+ Dados',{exact:true}).fill('2')
  for (const target of ['creature-1','creature-2']) await form.getByLabel('Adicionar alvo').selectOption(target)
  const confirm=form.getByRole('button',{name:'Confirmar magia'})
  const bolts=form.getByLabel('Projéteis',{exact:true})
  await expect(bolts).toHaveAttribute('max','2')
  await expect(form).toContainText('Projéteis restantes: 2')
  await bolts.fill('2')
  await expect(form).toContainText('Projéteis restantes: 1')
  const damage=form.getByLabel('Dano informado',{exact:true})
  await damage.nth(0).fill('3')
  await expect(confirm).toBeDisabled()
  await damage.nth(1).fill('4')
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  await confirm.click()
  await expect.poll(()=>receipts[1].evaluate(events=>events.length)).toBe(2)
  await context.clock.runFor(192)
  for (const view of views) await expect(view.locator('canvas[data-battlefield=ready]')).toHaveAttribute('data-effects','true')
  const travel=await player.locator('.gm-grid').screenshot({path:info.outputPath('split-missile.png')})
  await context.clock.runFor(144)
  const contact=await player.locator('.gm-grid').screenshot({path:info.outputPath('split-contact.png')})
  expect(travel.equals(contact)).toBe(false)
  await context.clock.runFor(1800)
  for (const view of views) await expect(view.locator('canvas[data-battlefield=ready]')).not.toHaveAttribute('data-effects','true')
  const [local,remote]=await Promise.all(receipts.map(events=>events.jsonValue()))
  expect(local).toHaveLength(2)
  expect(remote).toHaveLength(2)
  expect(remote).toMatchObject([{targets:[2],bolts:1},{targets:[3],bolts:2}])
  expect(local.map(event=>event.stamp)).toEqual(remote.map(event=>event.stamp))
  expect(new Set(remote.map(event=>event.stamp?.eventId)).size).toBe(2)
  await expect.poll(async()=>{
    const stored=await page.evaluate(key=>localStorage.getItem(key),gmStorageKey)
    return stored && readGmBackup(stored)?.sessions[0].encounters[0].enemies.slice(0,2).map(enemy=>enemy.hp)
  }).toEqual([8,7])
})

test('casts on a map cell and shares the cloud, then uses blue fire for Frostburn',async({page,context},info)=>{
  const {hero,table}=battleFixture()
  hero.combat!.spells=['gas','frostburn','ward','polymorph','aqua']
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>{if(!localStorage.getItem(k))localStorage.setItem(k,v)},[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const marker=(id:number)=>page.locator('.gm-grid [data-token="'+id+'"]')
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  const action=(id:string)=>selectChoice(inspector.getByLabel('Ação para consultar'),'spell-'+id)
  const form=inspector.locator('.gm-strike')
  const confirm=form.getByRole('button',{name:'Confirmar magia'})
  const grid=page.locator('.gm-grid').first()
  await page.getByRole('button',{name:'Diorama',exact:true}).first().click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await marker(1).click()
  await action('gas')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await expect(form.getByRole('combobox',{name:'Resultado',exact:true})).toHaveValue('pass')
  await expect(form.getByLabel('Modo')).toHaveValue('effect')
  await form.getByRole('button',{name:/Posicionar nuvem/}).click()
  await marker(2).click()
  await confirm.click()
  for (const view of [page,player]) await expect(view.locator('[data-zone=gas] i').first()).toBeVisible()
  await grid.screenshot({path:info.outputPath('gas.png')})
  await page.getByRole('button',{name:/Dispersar gás/}).click()
  await expect(grid.locator('[data-zone=gas]')).toHaveCount(0)
  await action('frostburn')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await form.getByLabel('Modo').selectOption('effect')
  await form.getByLabel('Adicionar alvo').selectOption('creature-1')
  await expect(form.getByRole('combobox',{name:'Resultado',exact:true})).toHaveValue('pass')
  const views=[page,player]
  const coldPixels=async(view:typeof page)=>{
    const bytes=await view.locator('.gm-grid').screenshot()
    return view.evaluate(async png=>{
      const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),char=>char.charCodeAt(0))],{type:'image/png'}))
      const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d')!
      ctx.drawImage(image,0,0)
      const {data}=ctx.getImageData(0,0,image.width,image.height)
      image.close()
      let count=0
      for (let offset=0;offset<data.length;offset+=4) {
        if (data[offset+2]>205 && data[offset+1]>135 && data[offset+2]-data[offset]>65) count++
      }
      return count
    },bytes.toString('base64'))
  }
  for (const view of views) await view.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','4'))
  const active='canvas[data-battlefield=ready][data-effects=true]'
  await Promise.all(views.map(view=>expect(view.locator(active)).toHaveCount(0)))
  const before=await Promise.all(views.map(coldPixels))
  const impacts=views.map(async(view,index)=>{
    const target=view.locator('.gm-grid [data-token="2"]')
    await expect.poll(()=>view.evaluate(selector=>({
      active:!!document.querySelector(selector),
      frostburn:document.querySelector('.gm-grid [data-token="2"]')?.getAttribute('data-frostburn')
    }),active),{message:index?'Player Frostburn':'GM Frostburn',intervals:[30,80,120]}).toEqual({active:true,frostburn:'true'})
    await expect(target).toHaveAttribute('data-frostburn','true')
    await expect.poll(()=>coldPixels(view),{timeout:3000}).toBeGreaterThan(before[index]+16)
  })
  await Promise.all([...impacts,confirm.click()])
  await grid.screenshot({path:info.outputPath('blue.png')})
})

test('GM wards a creature, spends mana to protect it and reverses a borrowed beast profile', async({page})=>{
  const {hero,table}=battleFixture()
  hero.combat!.spells=['ward','polymorph']
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const marker=(id:number)=>page.locator('.gm-grid [data-token="'+id+'"]')
  const inspector=page.getByRole('region',{name:'Participante selecionado'})
  const action=(id:string)=>selectChoice(inspector.getByLabel('Ação para consultar'),id)
  const form=inspector.locator('.gm-strike')
  const add=()=>form.getByLabel('Adicionar alvo').selectOption('creature-1')
  const confirm=form.getByRole('button',{name:'Confirmar magia'})
  await marker(1).click()
  await action('spell-ward')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await add()
  await confirm.click()
  await expect(marker(2).locator('.gm-ward-ring')).toBeVisible()
  await action('weapon-0')
  await add()
  await form.getByRole('button',{name:'Acertou',exact:true}).click()
  await form.getByLabel('Dano informado',{exact:true}).fill('8')
  await form.getByText('Reação · Escudo Arcano',{exact:false}).click()
  await form.getByLabel(/Redução informada/).fill('3')
  await form.getByRole('button',{name:'Aplicar redução'}).click()
  await expect(form).toContainText('−1 Mana')
  await form.getByRole('button',{name:'Cancelar',exact:true}).click()
  await action('spell-polymorph')
  await page.getByRole('button',{name:'Ajustes do feitiço'}).click()
  await form.getByLabel('Forma da fera').selectOption('bat-giant')
  await add()
  await confirm.click()
  const profile=()=>page.locator('canvas[data-battlefield=ready]').evaluate(canvas=>
    (canvas as HTMLCanvasElement & {battlefieldProfiles:Map<number,string>}).battlefieldProfiles.get(2))
  await expect.poll(profile).toBe('bat-giant')
  await marker(2).click()
  await inspector.getByRole('button',{name:'Voltar à forma original'}).click()
  await expect.poll(profile).toBe('goblin')
})
