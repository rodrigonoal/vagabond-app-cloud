import { expect, test } from '@playwright/test'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { liveFixture } from '../fixtures/gm-live'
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
  for (let round = 1; round <= 2; round++) {
    for (const result of ['miss','immune','absorb','resist','damage','weak','damage','damage','damage','damage']) {
      await picker.getByLabel('Resultado').selectOption(result)
      await send.click()
    }
    await expect.poll(events).toHaveLength(round*10)
    await expect(canvas).not.toHaveAttribute('data-effects','true')
    expect(new Set(await events()).size).toBe(round*10)
    expect(await health()).toEqual(before)
    console.log('Settled renderer',round,await stats())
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
