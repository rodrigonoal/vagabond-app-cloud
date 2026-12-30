import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { liveFixture } from '../fixtures/gm-live'
import { battleFixture } from '../fixtures/gm-battle'
import { castFixture } from '../fixtures/gm-cast'
import { stage } from './gm-native'
import { savedGmTable } from './gm-workspace-navigation'
import { selectChoice } from './selection'

test('moving a raging hero, repeated public impacts and a scene switch stay independent', async ({ context, page }, info) => {
  test.setTimeout(150_000)
  page.setDefaultTimeout(18000)
  const { table, encounter, hero } = liveFixture()
  const barbarian = table.heroes.find(h => h.id === 3)!
  barbarian.conditions = ['berserk']
  barbarian.heroClass = 'Bárbara'
  barbarian.combat = { ...hero.combat!, classId: 'barbarian', sprite: { ancestry:'orc', right:'sword' } }
  encounter.tokens.find(t => t.id === 23)!.publication = { visible:true, showConditions:true, showEffects:true }
  encounter.gridStyle = { visible:false }
  const errors: string[] = []
  context.on('weberror', err => errors.push(err.error().message))
  await context.addInitScript(() => {
    const open = window.open
    window.open = (url,name) => open(url,name,'popup,width=1600,height=900')
    Reflect.set(window,'gmTraceEnabled',true)
  })
  await page.setViewportSize({width:1550,height:950})
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const button = (name:string) => page.getByRole('button',{name,exact:true}).first()
  const [player] = await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  await player.setViewportSize({width:1600,height:900})
  await stage(player).waitFor()
  const marker = (id:number) => page.locator('.gm-grid [data-token="'+id+'"]')
  const mirror = player.locator('.gm-public-marker[data-token="23"]')
  const canvas = stage(player)
  await expect(mirror).toBeVisible()
  await expect(player.locator('body')).not.toContainText('Sentinela oculta')
  await expect(player.locator('[data-token="46"]')).toHaveCount(0)
  await player.evaluate(() => {
    const impacts: number[] = []
    document.addEventListener('battlefield-impact', event => impacts.push((event as CustomEvent).detail.sequence),true)
    Reflect.set(window,'received',impacts)
  })
  for (const id of [1,2,23]) await marker(id).click()
  await expect(canvas).toHaveAttribute('data-reach','0')
  await expect(canvas).toHaveAttribute('data-cast','')
  await button('Diorama').click()
  const facing = await mirror.getAttribute('data-facing')
  await page.locator('.gm-map-orientation').getByRole('button',{name:'Girar à direita'}).click()
  await expect(mirror).not.toHaveAttribute('data-facing',String(facing))
  await player.getByRole('button',{name:'Aumentar zoom'}).click()
  const tracking = await canvas.evaluateHandle(el => {
    const sample = Reflect.get(el,'battlefieldSample')
    const offsets: number[] = []
    if (sample) {
      const watch = new MutationObserver(() => {
        const actor = sample(23).actor
        const rage = actor?.marks?.find((mark:{kind:string}) => mark.kind === 'rage')
        if (rage) offsets.push(Math.abs(actor.x - rage.at.x))
      })
      watch.observe(el, { attributes:true, attributeFilter:['data-draws'] })
    }
    return sample ? offsets : null
  })
  for (const key of ['ArrowLeft','ArrowRight','ArrowRight','ArrowLeft','ArrowLeft','ArrowRight']) {
    await marker(23).press(key)
    await expect(mirror).toHaveAttribute('data-x',(await marker(23).getAttribute('data-x'))!)
  }
  await expect(mirror).toHaveAttribute('data-x','3')
  await expect(canvas).not.toHaveAttribute('data-moving', /23/)
  const offsets = await tracking.jsonValue()
  if (offsets) {
    expect(offsets.length).toBeGreaterThan(0)
    expect(Math.max(...offsets)).toBeLessThan(.001)
  }
  await player.getByRole('button',{name:'Ajustar e centralizar mapa'}).click()
  await player.screenshot({path:info.outputPath('party.png')})
  await marker(1).click()
  for (const [view,token,name] of [[page,marker(23),'gm'],[player,mirror,'player']] as const) {
    const box = (await token.boundingBox())!
    await view.screenshot({path:info.outputPath('rage-'+name+'.png'),clip:{
      x:box.x-box.width,y:box.y-2*box.height,width:box.width*3,height:box.height*4,
    }})
  }
  const health = async () => (await savedGmTable(page))!.heroes.map(h => [h.hp,h.mana])
  const before = await health()
  const settings = page.locator('summary[aria-label="Visibilidade da apresentação"]')
  await settings.click()
  const picker = page.locator('.gm-impact-picker')
  await picker.locator('summary').click()
  await picker.getByRole('checkbox',{name:/Batedor 6 /}).check()
  await picker.getByRole('checkbox',{name:/Batedor 7 /}).check()
  const send = picker.getByRole('button',{name:'Exibir efeito'})
  const events = () => player.evaluate(() => Reflect.get(window,'received') as number[])
  const stats = () => player.evaluate(() => Reflect.get(window,'gmTrace')().stats)
  let first: Record<string,number> | undefined
  for (let round = 1; round <= 2; round++) {
    for (const result of ['miss','immune','absorb','resist','damage','weak','damage','damage','damage','damage']) {
      await picker.getByLabel('Resultado').selectOption(result)
      await send.click()
    }
    await expect.poll(events).toHaveLength(round*10)
    await expect(canvas).not.toHaveAttribute('data-effects','true')
    expect(new Set(await events()).size).toBe(round*10)
    expect(await health()).toEqual(before)
    const current = await stats()
    if (first) {
      for (const key of ['geometries','textures','objects','materials','programs'])
        expect(current[key], key).toBeLessThanOrEqual(first[key] + 1)
    } else first = current
  }
  await send.click()
  await expect(canvas).toHaveAttribute('data-effects','true')
  await settings.click()
  await selectChoice(page.getByRole('combobox',{name:'Encontro',exact:true}),'2')
  await expect(player.getByText('Vera no pátio')).toBeVisible()
  await expect(mirror).toHaveCount(0)
  await expect(canvas).not.toHaveAttribute('data-effects','true')
  await expect(canvas).toHaveAttribute('data-cast','')
  await player.screenshot({path:info.outputPath('quiet.png')})
  expect(errors).toEqual([])
})

test('ten single-target resolutions stay responsive and spend only the confirmed amounts', async ({page,context}) => {
  test.setTimeout(135_000)
  const { table, encounter, hero } = castFixture()
  hero.mana = hero.maxMana = 20
  encounter.enemies[0].hp = encounter.enemies[0].maxHp = 25
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const marker = (id:number) => page.locator('.gm-grid [data-token="'+id+'"]')
  const button = (name:string) => page.getByRole('button',{name,exact:true}).first()
  const [player] = await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  await stage(player).waitFor()
  const results = await player.evaluateHandle(() => {
    const ids: number[] = []
    document.addEventListener('battlefield-impact',e => ids.push((e as CustomEvent).detail.sequence),true)
    return ids
  })
  const state = async () => {
    const gm = (await savedGmTable(page))!
    return [gm.heroes[0].mana,gm.sessions[0].encounters[0].enemies[0].hp]
  }
  const strip = page.locator('.gm-cast')
  await marker(1).click()
  let mana = hero.mana
  for (let i=1;i<=10;i++) {
    await button('Conjurar').click()
    await page.locator('.gm-spell-list').getByRole('button',{name:'Relâmpago'}).click()
    await marker(2).click()
    await expect(stage(player)).toHaveAttribute('data-recipients','1')
    await strip.locator('[data-result=pass]').click()
    const damage = strip.getByLabel('Dano',{exact:true})
    await damage.fill('1')
    mana -= parseInt(await strip.locator('[data-mana]').innerText(),10)
    await damage.press('Enter')
    await expect.poll(state).toEqual([mana,25-i])
    await expect.poll(() => results.jsonValue()).toHaveLength(i)
  }
  expect(new Set(await results.jsonValue()).size).toBe(10)
  await expect(stage(player)).not.toHaveAttribute('data-effects','true')
  await expect(player.locator('[data-token="2"] .gm-public-health span')).toHaveAttribute('style',/60%/)
  await button('Desfazer').click()
  await expect.poll(async () => (await state())[1]).toBe(16)
  expect(await results.jsonValue()).toHaveLength(10)
})

test('armor sparks on contact and only the damaging strike displaces the target', async ({page,context}, info) => {
  const { table, hero } = battleFixture()
  hero.combat!.sprite = { ancestry:'human', right:'sword' }
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/mesa-local/sobre')
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const button = (name:string) => page.getByRole('button',{name,exact:true}).first()
  const [player] = await Promise.all([context.waitForEvent('page'),button('Exibir aos jogadores').click()])
  await player.setViewportSize({width:1600,height:900})
  const canvas = stage(player)
  await canvas.waitFor()
  const receipts = await player.evaluateHandle(() => {
    const events: unknown[] = []
    document.addEventListener('battlefield-impact',e => events.push((e as CustomEvent).detail),true)
    return events
  })
  const offset = () => canvas.evaluate(el => {
    const actor = Reflect.get(el,'battlefieldSample')(2).actor
    return Math.abs((actor.x-actor.root)/actor.pixel)
  })
  const form = page.locator('.gm-strike')
  await page.locator('.gm-grid [data-token="1"]').click()
  await context.clock.install({time:new Date('2026-01-01T12:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T12:00:02Z'))
  for (const damage of [1,5]) {
    await button('Atacar').click()
    await expect(form.getByLabel('Adicionar alvo')).toHaveValue('creature-1')
    await form.getByRole('button',{name:'Acertou',exact:true}).click()
    await form.getByLabel('Dano informado',{exact:true}).fill(String(damage))
    await form.getByRole('button',{name:/Confirmar ataque/}).click()
    await expect.poll(async () => (await receipts.jsonValue()).length).toBe(damage===1 ? 1 : 2)
    expect((await receipts.jsonValue()).at(-1)).toMatchObject({
      targets:[2],...(damage===1 ? {result:'contact'} : {result:'damage',hurt:[2]}),cues:expect.arrayContaining(['armor']),
    })
    await context.clock.runFor(224)
    expect(await offset()).toBe(0)
    await context.clock.runFor(64)
    expect(Number(await canvas.getAttribute('data-spell-instances'))).toBeGreaterThan(0)
    if (damage===1) expect(await offset()).toBe(0)
    else expect(await offset()).toBeGreaterThan(1)
    await player.screenshot({path:info.outputPath('armor-'+damage+'.png')})
    await context.clock.fastForward(1100)
    await context.clock.runFor(32)
    expect(await offset()).toBe(0)
    expect((await savedGmTable(page))!.sessions[0].encounters[0].enemies[0].hp).toBe(damage===1 ? 9 : 6)
  }
})
