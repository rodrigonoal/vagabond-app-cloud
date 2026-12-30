import { test, expect } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { castFixture } from '../fixtures/gm-cast'
import { savedGmTable } from './gm-workspace-navigation'
import { stage } from './gm-native'
import { launchPair, origin } from './presentation-pair'

test('Congelar holds a public cone through discussion, then resolves manual rolls once', async ({page,context,baseURL}, info) => {
  test.setTimeout(210_000)
  page.setDefaultTimeout(25_000)
  const issues:string[] = []
  context.on('weberror', error => issues.push(error.error().message))
  context.on('request', request => {
    if (request.resourceType() === 'media' || /\.(ogg|wav|mp3|m4a|flac)(\?|$)/i.test(request.url())) issues.push(request.url())
  })
  context.on('console', message => {
    if (message.type() === 'error') issues.push(message.text())
  })
  await context.addInitScript(measure => {
    const open = window.open
    window.open = (url,name) => open(url,name,'popup,width=1600,height=900')
    const impacts:CombatEffect[] = []
    Object.assign(window, {gmTraceEnabled:measure, impacts})
    document.addEventListener('battlefield-impact', event => impacts.push((event as CustomEvent<CombatEffect>).detail), true)
    window.AudioContext = new Proxy(window.AudioContext, {
      construct(target,args) {
        console.error('Unexpected Web Audio')
        return Reflect.construct(target,args)
      },
    })
    HTMLMediaElement.prototype.play = new Proxy(HTMLMediaElement.prototype.play, {
      apply(target,receiver,args) {
        console.error('Unexpected playback')
        return Reflect.apply(target,receiver,args)
      },
    })
  }, !!process.env.GM_MEASURE)

  const { table, hero, encounter } = castFixture()
  hero.combat!.spells = ['freeze','cure','burn']
  hero.mana = hero.maxMana = 8
  for (const enemy of encounter.enemies) enemy.hp = enemy.maxHp = 10
  encounter.tokens.find(t => t.id === 4)!.y = 6 // just outside the eastward cone
  await page.setViewportSize({width:1440,height:900})
  const button = (name:string) => page.getByRole('button',{name, exact:true}).first()
  const pair = baseURL === origin ? await launchPair(page,[],{table,encounter}) : undefined
  if (!pair) {
    await page.goto('/mesa-local/sobre')
    await page.evaluate(([key,save]) => localStorage.setItem(key,save), [gmStorageKey,gmBackup(table)])
    await page.goto('/mesa-local/gm')
  }
  await button('Diorama').click()
  const player = pair?.player ?? (await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()]))[0]
  const windowId = async (target: typeof page) =>
    (await (await context.newCDPSession(target)).send('Browser.getWindowForTarget')).windowId
  expect(await windowId(player)).not.toBe(await windowId(page))
  await player.setViewportSize({width:1600,height:900})
  await stage(player).waitFor()
  const impacts = () => player.evaluate(() => Reflect.get(window,'impacts') as CombatEffect[])
  const measure = async (label:string) => {
    if (!process.env.GM_MEASURE) return () => Promise.resolve()
    const stop = await stage(player).evaluateHandle((canvas, reveal) => {
      const frames:number[] = []
      let previous = 0
      let active = false
      if (!reveal) document.addEventListener('battlefield-impact', () => {active = true}, {capture:true,once:true})
      const observer = new MutationObserver(() => {
        if (!active && reveal) active = !!document.querySelector('.gm-public-marker[data-token="6"]')
        if (!active) return
        const time = performance.now()
        if (previous) frames.push(time-previous)
        previous = time
      })
      observer.observe(canvas,{attributes:true,attributeFilter:['data-draws']})
      return () => {
        observer.disconnect()
        frames.sort((a,b) => a-b)
        return { samples:frames.length, p95:frames[Math.floor(frames.length*.95)], peak:frames.at(-1) }
      }
    }, label === 'Reveal')
    return async () => console.log(label, await stop.evaluate(read => read()))
  }
  const marker = (id:number) => page.locator('.gm-grid [data-token="'+id+'"]')
  const strip = page.locator('.gm-cast')
  const cast = async (name:string) => {
    await button('Conjurar').click()
    await page.locator('.gm-spell-list').getByRole('button',{name, exact:true}).click()
  }
  const cone = async (name = 'Congelar') => {
    await cast(name)
    await strip.getByRole('combobox',{name:/Método de entrega/}).click()
    await page.locator('[data-option-id="cone"]').click()
    await marker(3).hover()
    await expect(stage(player)).toHaveAttribute('data-cast','')
    await marker(3).click()
    await east()
  }
  const east = async () => {
    await expect(stage(page)).toHaveAttribute('data-recipients','3')
    await expect(stage(player)).toHaveAttribute('data-cast','cone')
    await expect(stage(player)).toHaveAttribute('data-recipients','2')
    await expect(player.locator('[data-token="6"]')).toHaveCount(0)
    await expect(player.locator('body')).not.toContainText(/Bat 5|Mana/)
  }
  const resources = async () => {
    const saved = (await savedGmTable(page))!
    return {mana:saved.heroes[0].mana,ally:saved.heroes[1].hp,hp:saved.sessions[0].encounters[0].enemies.map(e=>e.hp)}
  }
  const initial = {mana:8,ally:3,hp:[10,10,10,10,10]}
  const undo = async () => {
    await button('Desfazer').click()
    await expect.poll(resources).toEqual(initial)
  }
  const clear = async () => {
    await expect(strip).toHaveCount(0)
    await expect(stage(player)).toHaveAttribute('data-cast','')
    await expect(stage(player)).toHaveAttribute('data-recipients','0')
    await expect(stage(player)).not.toHaveAttribute('data-effects','true')
  }

  await marker(1).click()
  await cone()
  await page.screenshot({path:info.outputPath('gm-preview.png')})
  await marker(5).click()
  await expect(stage(player)).toHaveAttribute('data-recipients','1')
  await marker(3).click()
  await east()
  await player.reload()
  await stage(player).waitFor()
  await east()
  await player.screenshot({path:info.outputPath('cone-preview.png')})
  await player.waitForTimeout(30_000)
  await east()
  await page.keyboard.press('Escape')
  await clear()
  expect(await resources()).toEqual(initial)
  expect(await impacts()).toEqual([])

  await cone()
  const missTiming = await measure('Miss')
  await strip.locator('[data-result=fail]').click()
  await expect.poll(impacts).toMatchObject([{visual:'freeze',method:'cone',result:'miss',targets:[2,3]}])
  await clear()
  await missTiming()
  expect(await resources()).toEqual({...initial,mana:6})
  await undo()

  await cone()
  await strip.locator('[data-result=pass]').click()
  await strip.getByLabel('Dano',{exact:true}).fill('3')
  await east()
  expect(await impacts()).toHaveLength(1)
  const frames = !!process.env.GM_CAST_FRAMES
  if (frames) {
    await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
    await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  }
  const firstFrame = process.env.GM_MEASURE ? await player.evaluate(() => Reflect.get(window,'gmTrace')().frames.length) : 0
  if (process.env.GM_MEASURE) {
    await strip.locator('[data-confirm]').evaluate(el => el.addEventListener('click', () =>
      Reflect.set(window,'confirmedAt', performance.timeOrigin + performance.now()), {capture:true, once:true}))
    await player.evaluate(() => document.addEventListener('battlefield-impact', () => requestAnimationFrame(() =>
      Reflect.set(window,'receivedAt', performance.timeOrigin + performance.now())), {capture:true, once:true}))
  }
  await strip.locator('[data-confirm]').click()
  await expect.poll(impacts).toMatchObject([
    {result:'miss'},
    {visual:'freeze',result:'contact',targets:[],field:{shape:'cone',origin:{x:4,y:4},cone:{aim:{x:6,y:4},length:3,width:3}}},
    {visual:'freeze',result:'damage',delivery:'wave',targets:[2,3],hurt:[2,3]},
  ])
  if (frames) {
    let previous = 0
    for (const ms of [96,208,272,320,336,352,400,480,640,880]) {
      await context.clock.runFor(ms - previous)
      await Promise.all([
        page.screenshot({path:info.outputPath('gm-cone-'+ms+'.png')}),
        player.screenshot({path:info.outputPath('cone-'+ms+'.png')}),
      ])
      previous = ms
    }
    await context.clock.resume()
  }
  await clear()
  expect(new Set((await impacts()).map(event=>event.stamp?.eventId)).size).toBe(3)
  expect(await resources()).toEqual({...initial,mana:6,hp:[7,7,10,10,7]})
  for (const id of [2,3,4]) {
    const health = player.locator('[data-token="'+id+'"] .gm-public-health span')
    await expect(health).toHaveAttribute('style',id===4 ? /100%/ : /70%/)
  }
  if (process.env.GM_MEASURE) {
    const confirmedAt = await page.evaluate(() => Reflect.get(window,'confirmedAt'))
    const receivedAt = await player.evaluate(() => Reflect.get(window,'receivedAt'))
    console.log('Confirmation to player frame (ms)', receivedAt - confirmedAt)
    console.log('Player frames',await player.evaluate(start => {
      const {frames, counts, stats} = Reflect.get(window,'gmTrace')()
      const resolve = frames.slice(start)
      frames.sort((a:number,b:number) => a-b)
      return {resolve,p50:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],counts,stats}
    }, firstFrame))
  }
  // Reveal the third, previously concealed recipient after the spell is
  // over. The new public health bar may show its current state, but no
  // historical hit may play, including after a move and a reload.
  const hidden = player.locator('.gm-public-marker[data-token="6"]')
  await expect(hidden).toHaveCount(0)
  await marker(6).click({button:'right'})
  const revealTiming = await measure('Reveal')
  if (frames) await context.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1500))
  await page.getByRole('menuitem',{name:'Mostrar aos jogadores'}).click()
  await expect(hidden).toBeVisible()
  if (frames) {
    let previous = 0
    for (const ms of [64,192,320,480,640]) {
      await context.clock.runFor(ms - previous)
      await Promise.all([
        page.screenshot({path:info.outputPath('gm-reveal-'+ms+'.png')}),
        player.screenshot({path:info.outputPath(ms===192?'reveal.png':'reveal-'+ms+'.png')}),
      ])
      previous=ms
    }
    await context.clock.resume()
  }
  await expect(hidden.locator('.gm-public-health span')).toHaveAttribute('style',/70%/)
  if (process.env.GM_MEASURE) {
    await player.waitForTimeout(540)
    await revealTiming()
  }
  await marker(6).press('ArrowUp')
  await expect(hidden).toHaveAttribute('data-y','2')
  expect(await impacts()).toHaveLength(3)
  await player.reload()
  await stage(player).waitFor()
  await expect(hidden).toHaveAttribute('data-y','2')
  expect(await impacts()).toEqual([])
  await button('Desfazer').click()
  await expect(hidden).toHaveAttribute('data-y','3')
  await button('Desfazer').click()
  await expect(hidden).toHaveCount(0)
  await undo()
  await marker(1).click()
  await cone('Combustão')
  await strip.locator('[data-result=pass]').click()
  await strip.getByLabel('Dano',{exact:true}).fill('2')
  const fireTiming = await measure('Fire')
  if (frames) await context.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1500))
  await strip.locator('[data-confirm]').click()
  await expect.poll(async () => (await impacts()).slice(-2)).toMatchObject([
    {visual:'burn',field:{shape:'cone'}},
    {visual:'burn',delivery:'wave',targets:[2,3]},
  ])
  if (frames) {
    let previous = 0
    for (const ms of [96,272,352,480,592,880]) {
      await context.clock.runFor(ms - previous)
      await player.screenshot({path:info.outputPath('fire-'+ms+'.png')})
      previous = ms
    }
    await context.clock.resume()
  }
  await clear()
  await fireTiming()
  expect((await resources()).hp).toEqual([8,8,10,10,8])
  await player.emulateMedia({reducedMotion:'reduce'})
  await player.reload()
  await stage(player).waitFor()
  await clear()
  expect(await impacts()).toEqual([])
  await undo()

  await cast('Restauração')
  await strip.locator('[data-step=effectSteps] button').last().click()
  await marker(7).click()
  await expect(stage(player)).toHaveAttribute('data-cast','ring')
  await expect(stage(player)).toHaveAttribute('data-recipients','1')
  await strip.getByLabel('Cura',{exact:true}).fill('4')
  await strip.locator('[data-confirm]').click()
  await expect.poll(impacts).toMatchObject([
    {visual:'cure',targets:[7],result:'absorb',cues:expect.arrayContaining(['heal']),recovered:4},
  ])
  await clear()
  await expect(player.locator('[data-token="7"]')).toContainText('7/8 PV')
  expect(await resources()).toEqual({...initial,mana:7,ally:7})
  await player.close()
  await undo()
  expect([...issues,...(pair?.issues ?? [])]).toEqual([])
})
