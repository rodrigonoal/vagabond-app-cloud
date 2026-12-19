import { expect, test, type Page } from '@playwright/test'
import { fixture, locationFixture } from '../../scripts/battlefield/fixture'
import { gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { sceneCues } from '@vagabond/domain/gm-atmosphere'
import { gmPresentationSettingsKey, projectGmScene } from '@vagabond/domain/gm-presentation'
import { projectImpact, spellVisuals, type CombatEffect, type SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { planStrike, reviewStrike, startStrike } from '@vagabond/domain/gm-offense'
import { openDisplay } from '../../scripts/battlefield/workload'
import { reduceMotion } from './gm-motion'

const calibration: SpellVisual[] = ['burn', 'zap', 'raise', 'ward', 'portal', 'frostburn']
const canvas = 'canvas[data-battlefield="ready"]'
const phases = [65, 115, 195, 360, 530, 1050]

function resolvedSpell(sample:ReturnType<typeof fixture>, visual:SpellVisual) {
  const table = readGmBackup(sample.stored)!
  const session = table.sessions[0]
  const encounter = session.encounters[0]
  const hero = table.heroes[0]
  hero.level = 6
  hero.mana = hero.maxMana = 12
  hero.hp = 4
  hero.combat = {...hero.combat!,spells:[visual],castMax:12,handsReady:true}
  const victim = encounter.enemies.find(enemy => enemy.profileId === 'bandit')!
  if (visual === 'cure' || visual === 'hymn') victim.hp = 1
  if (visual === 'raise') Object.assign(victim,{hp:0,remains:'natural'})
  const action = gmHeroActions(hero,'remote').find(item => item.id === 'spell-'+visual)!
  const strike = startStrike({type:'hero',id:hero.id},action,'remote',hero)
  strike.mode = visual === 'leech' ? 'both' : 'effect'
  strike.outcome = 'pass'
  strike.targets = [{type:'creature',id:victim.id,name:victim.name}]
  if (visual === 'polymorph') strike.beast = 'wolf'
  if (visual === 'missile') strike.damageSteps = 2
  if (reviewStrike(encounter,table.heroes,strike)?.deals) strike.parts[0].raw = 5
  if (visual === 'raise') expect(strike.parts[0].raw).toBeUndefined()
  const plan = planStrike(table,session.id,encounter,strike)
  expect(plan,visual).toBeDefined()
  const committed = plan!.apply(table)
  expect(committed).not.toBe(table)
  const board = committed.sessions[0].encounters[0]
  if (visual === 'raise') expect(board.enemies.filter(enemy => enemy.raisedBy === hero.id)).toHaveLength(1)
  const scene = projectGmScene({encounter:board,heroes:committed.heroes,view:{diorama:true,east:new Set()}},
    {...sample.settings,idleAnimations:false},'pt')
  expect(scene.tokens.some(token => token.id === sample.privateId)).toBe(false)
  const event = projectImpact({...plan!.effects[0],gesture:visual === 'missile' ? 'missile' : 'cast',delivery:'remote'},scene)
  expect(event?.visual,visual).toBe(visual)
  if (visual === 'missile') expect(event?.bolts).toBe(3)
  if (visual === 'leech') expect(event?.drain).toBe('return')
  return {scene,event:event!}
}

test('Portal never renders a concealed destination in the public view',async ({page,context,baseURL})=>{
  const sample = fixture(32)
  const {scene,event} = resolvedSpell(sample,'portal')
  const hidden = {...event,targets:[sample.privateId]}
  expect(projectImpact(hidden,scene)).toBeUndefined()
  expect(projectImpact({...event,targets:[sample.privateId,...event.targets]},scene)).toEqual(event)
  await openDisplay(page,6,true,baseURL)
  await page.evaluate(scene=>window.emitScene(scene),scene)
  const stage = page.locator(canvas)
  await expect(stage).toBeVisible()
  await expect(page.locator(`[data-token="${sample.privateId}"]`)).toHaveCount(0)
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const before = await stage.screenshot()
  await page.evaluate(event=>window.emitImpact(event),hidden)
  await context.clock.runFor(320)
  expect(await stage.getAttribute('data-effects')).toBeNull()
  expect((await stage.screenshot()).equals(before)).toBe(true)
  await page.evaluate(event=>window.emitImpact(event),event)
  await context.clock.runFor(320)
  expect(await stage.getAttribute('data-effects')).toBe('true')
  expect((await stage.screenshot()).equals(before)).toBe(false)
})

test('committed GM spell receipts render through the public channel',async ({page,context,baseURL},info)=>{
  test.setTimeout(240_000)
  const sample = fixture(32)
  const receipts = spellVisuals.map(visual => resolvedSpell(sample,visual))
  await openDisplay(page,6,true,baseURL)
  await page.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','1'))
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const stage = page.locator(canvas)
  for (const {scene,event} of receipts) {
    await page.evaluate(scene=>window.emitScene(scene),scene)
    await context.clock.runFor(150)
    const before = await stage.screenshot()
    await page.evaluate(event=>window.emitImpact(event),event)
    await context.clock.runFor(192)
    if (event.visual === 'missile') await stage.screenshot({path:info.outputPath('three-bolts.png')})
    await context.clock.runFor(event.result === 'absorb' || event.result === 'immune' ? 64 : 168)
    expect(await stage.getAttribute('data-effects'),event.visual).toBe('true')
    expect((await stage.screenshot()).equals(before),event.visual).toBe(false)
    await context.clock.runFor(1200)
    expect(await stage.getAttribute('data-effects'),event.visual).toBeNull()
  }
})

test('snowy lighthouse publishes one bell and keeps player preferences independent',async ({page,context},info)=>{
  test.setTimeout(120_000)
  const sample=locationFixture('snowyLight')
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[gmStorageKey,sample.stored])
  await page.goto('/mesa-local/gm')
  const diorama=page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed')!=='true') await diorama.click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  await expect(player.locator(canvas)).toBeVisible({ timeout: 20_000 })
  await player.getByRole('button',{name:'Efeitos locais'}).click()
  await player.getByRole('combobox',{name:'Qualidade'}).selectOption('low')
  await player.keyboard.press('Escape')
  await player.reload()
  await expect(player.locator(canvas)).toBeVisible()
  const views = [page, player]
  const signals = await Promise.all(views.map(view => view.evaluateHandle(()=>{
    const received: string[] = []
    window.addEventListener('battlefield-atmosphere',event=>{
      const cue = (event as CustomEvent).detail.cue
      if (cue) received.push(cue)
    })
    return received
  })))
  const openAtmosphere = async (target: Page) => {
    const mapTools = target.getByRole('button', { name: 'Ferramentas do mapa', exact: true })
    if (await mapTools.isVisible() && await mapTools.getAttribute('aria-expanded') === 'false') await mapTools.click()
    const env = target.locator('.gm-environment:not([open]) > summary')
    if (await env.isVisible()) await env.click()
    const btn = target.getByRole('button', { name: 'Atmosfera', exact: true })
    await btn.click()
    return btn
  }
  await player.getByRole('button',{name:'Efeitos locais'}).click()
  await expect(player.getByRole('combobox',{name:'Qualidade'})).toHaveValue('low')
  await player.keyboard.press('Escape')
  const open = await openAtmosphere(page)
  const dialog=page.getByRole('dialog',{name:'Atmosfera'})
  await expect(dialog.getByRole('combobox',{name:'Qualidade'})).toHaveValue('auto')
  await dialog.getByRole('combobox',{name:'Clima'}).selectOption('sugarfall')
  await dialog.getByRole('button',{name:'Aplicar'}).click()
  await open.click()
  const saved=await page.evaluate(key=>localStorage.getItem(key),gmStorageKey)
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  for (const [index, cue] of sceneCues.entries()) {
    if (index) await open.click()
    await dialog.getByRole('combobox',{name:'Sinal'}).selectOption(cue)
    await dialog.getByRole('button',{name:'Acionar'}).click()
    for (const signal of signals) await expect.poll(() => signal.evaluate(events => events.slice())).toEqual(sceneCues.slice(0,index+1))
    await page.keyboard.press('Escape')
    await context.clock.runFor(530)
    await Promise.all(views.map((view,number) => view.screenshot({path:info.outputPath(`${cue}-${number}.png`)})))
    await context.clock.runFor(720)
  }
  for (const signal of signals) expect(await signal.evaluate(events => events.slice())).toEqual(sceneCues)
  expect(await page.evaluate(key=>localStorage.getItem(key),gmStorageKey)).toBe(saved)
  await page.keyboard.press('Control+z')
  await context.clock.runFor(100)
  await open.click()
  await expect(dialog.getByRole('combobox',{name:'Clima'})).toHaveValue('none')
})

for (const width of [1440,390]) test(`atmosphere stays local until applied and survives reload at ${width}`, async ({ browser },info) => {
  const context = await browser.newContext({viewport:{width,height:850},hasTouch:true})
  try {
    const gm = await context.newPage()
    await gm.goto('/mesa-local/gm')
    await expect(gm.locator(canvas)).toBeVisible()
    const compact = gm.getByRole('button',{name:'Ferramentas da mesa',exact:true})
    if (await compact.isVisible()) await compact.tap()
    const [player] = await Promise.all([context.waitForEvent('page'),gm.getByRole('button',{name:'Exibir aos jogadores'}).tap()])
    await expect(player.locator(canvas)).toBeVisible()
    if (width < 570) {
      const controls = (await player.locator('.gm-public-controls').boundingBox())!
      const dock = (await player.locator('.gm-public-inspection-dock').boundingBox())!
      expect(dock.y + dock.height).toBeLessThan(controls.y)
    }
    const ensureEnv = async () => {
      if (await compact.isVisible() && await compact.getAttribute('aria-expanded') === 'true') await compact.tap()
      const mapTools = gm.getByRole('button', { name: 'Ferramentas do mapa', exact: true })
      if (await mapTools.isVisible() && await mapTools.getAttribute('aria-expanded') !== 'true') await mapTools.tap()
      const env = gm.locator('.gm-environment:not([open]) > summary')
      if (await env.isVisible()) await env.tap()
    }
    const open = gm.getByRole('button',{name:'Atmosfera',exact:true})
    const dialog = gm.getByRole('dialog',{name:'Atmosfera'})
    const climate = dialog.getByRole('combobox',{name:'Clima'})
    const before = await player.locator(canvas).screenshot()
    await ensureEnv()
    await open.tap()
    await climate.selectOption('sugarfall')
    const buildup = dialog.getByRole('checkbox',{name:'Acumular neve'})
    await expect(buildup).not.toBeChecked()
    await buildup.check()
    await dialog.getByRole('combobox',{name:'Tom do céu'}).selectOption('dusk')
    await dialog.getByRole('button',{name:'Prévia',exact:true}).tap()
    expect(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true)
    await gm.screenshot({path:info.outputPath('panel.png')})
    expect((await player.locator(canvas).screenshot()).equals(before)).toBe(true)
    await dialog.getByRole('button',{name:'Aplicar'}).tap()
    await expect.poll(async () => (await player.locator(canvas).screenshot()).equals(before)).toBe(false)
    await ensureEnv()
    await open.tap()
    await dialog.getByRole('button',{name:'Acionar'}).tap()
    await player.screenshot({path:info.outputPath('bell.png')})
    await gm.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(open).toBeFocused()
    await gm.reload()
    await expect(gm.locator(canvas)).toBeVisible()
    if (await compact.isVisible()) await compact.tap()
    await ensureEnv()
    await open.tap()
    await expect(climate).toHaveValue('sugarfall')
    await expect(buildup).toBeChecked()
    await dialog.getByRole('button',{name:'Restaurar padrão'}).tap()
    await expect(buildup).toHaveCount(0)
    await dialog.getByRole('button',{name:'Aplicar'}).tap()
    await ensureEnv()
    await open.tap()
    await climate.selectOption('snow')
    await expect(buildup).not.toBeChecked()
  } finally { await context.close() }
})

async function dispatch(page: Page, event: CombatEffect) {
  expect(await page.locator('.gm-grid').first().evaluate((grid, detail) =>
    grid.dispatchEvent(new CustomEvent('battlefield-impact', { cancelable: true, detail })), event)).toBe(false)
}

test('native spell replay on the actual table and authorized presentation', async ({ page, context }, info) => {
  test.setTimeout(240_000)
  const errors: string[] = []
  const sample = fixture(32)
  await context.addInitScript(([key, backup, settingsKey, settings]) => {
    if (location.pathname === '/mesa-local/gm') {
      localStorage.setItem(key, backup)
      localStorage.setItem(settingsKey, settings)
    }
  }, [gmStorageKey, sample.stored, gmPresentationSettingsKey, JSON.stringify(sample.settings)])
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/mesa-local/gm')
  const diorama = page.getByRole('button', { name: 'Diorama', exact: true }).first()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  const [player] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  const before = await page.evaluate(key => localStorage.getItem(key), gmStorageKey)
  const views = [page, player]
  for (const view of views) {
    view.on('pageerror', error => errors.push(error.message))
    view.on('console', message => { if (/Combat art unavailable|Battlefield unavailable/.test(message.text())) errors.push(message.text()) })
    await expect(view.locator(canvas)).toHaveAttribute('data-engine', 'three3d', { timeout: 20_000 })
    await expect(view.locator(canvas)).toBeVisible()
    await view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '1'))
  }
  await context.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const ids = (await player.locator(canvas).getAttribute('data-actor-ids'))!.split(',').map(Number)
  expect(ids).not.toContain(sample.privateId)
  const attacker = sample.paths[0].id
  expect(ids).toContain(attacker)
  const recipient = ids.find(id => id !== attacker && sample.board.tokens.some(token => token.id === id && token.kind === 'enemy'))!
  expect(recipient).toBeDefined()
  const captures = process.env.SPELL_CAPTURES === '1'
  const matrix = process.env.SPELL_MATRIX === '1' ? spellVisuals : calibration
  for (const visual of matrix) {
    const event: CombatEffect = { attacker, targets: [recipient], gesture: 'cast', visual, damageType: 'magic', result: 'contact', delivery: 'remote' }
    const baseline = await Promise.all(views.map(view => view.locator(canvas).screenshot()))
    await Promise.all(views.map(view => dispatch(view,event)))
    let previous = 0
    for (const time of captures && calibration.includes(visual) ? phases : [360,1050]) {
      await context.clock.runFor(time-previous)
      previous = time
      await Promise.all(views.map(async (view, index) => {
        const stage = view.locator(canvas)
        if (time === 360) {
          expect(await stage.getAttribute('data-effects'), `${visual} in view ${index}`).toBe('true')
          expect((await stage.screenshot()).equals(baseline[index]), `${visual} in view ${index}`).toBe(false)
        }
        if (captures && calibration.includes(visual)) await stage.screenshot({ path: info.outputPath(`${visual}-${index}-${time}.png`) })
        if (time === 1050) expect(await stage.getAttribute('data-effects')).toBeNull()
      }))
    }
  }
  const burst: CombatEffect = {attacker,targets:[recipient],visual:'missile',bolts:10000,gesture:'missile',delivery:'remote',result:'damage',damageType:'magic'}
  await Promise.all(views.map(view=>dispatch(view,burst)))
  await context.clock.runFor(128)
  await reduceMotion(player)
  await context.clock.runFor(64)
  expect(await player.locator(canvas).getAttribute('data-effects')).toBeNull()
  expect(await page.locator(canvas).getAttribute('data-effects')).toBe('true')
  await context.clock.runFor(900)
  await dispatch(player, { attacker, targets: [recipient], visual: 'ward', result: 'contact', damageType: 'magic' })
  await player.clock.runFor(100)
  expect(await player.locator(canvas).getAttribute('data-effects')).toBe('true')
  await player.clock.runFor(220)
  expect(await player.locator(canvas).getAttribute('data-effects')).toBeNull()
  expect(await page.evaluate(key => localStorage.getItem(key), gmStorageKey)).toBe(before)
  expect(errors).toEqual([])
})