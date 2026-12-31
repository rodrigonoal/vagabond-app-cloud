import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { activations, planActivation } from '@vagabond/domain/gm-activations'
import { benefits, planClassReport } from '@vagabond/domain/gm-class-action'
import { fixture, locationFixture } from '../../scripts/battlefield/fixture'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { spellById } from '@vagabond/domain/abilities'
import { battleFixture } from '../fixtures/gm-battle'
import { gestureCue } from '../../apps/web/src/sheet/gm-gesture-cue'
import { sceneCues } from '@vagabond/domain/gm-atmosphere'
import { gmPresentationSettingsKey, projectGmScene } from '@vagabond/domain/gm-presentation'
import { narrativeSpells, projectImpact, spellVisuals, type CombatEffect, type SpellVisual } from '@vagabond/domain/gm-combat-effect'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { deliveryIds } from '@vagabond/domain/spell-calculator'
import { planStrike, reviewStrike, startStrike } from '@vagabond/domain/gm-offense'
import { openDisplay } from '../../scripts/battlefield/workload'
import { reduceMotion } from './gm-motion'

const calibration: SpellVisual[] = ['burn', 'zap', 'raise', 'ward', 'portal', 'frostburn']
const canvas = 'canvas[data-battlefield="ready"]'
const phases = [65, 115, 195, 360, 530, 1050]
if (process.platform === 'darwin') test.use({launchOptions:{args:['--enable-gpu','--use-angle=metal']}})

function resolvedSpell(sample:ReturnType<typeof fixture>, visual:SpellVisual, mode:CombatEffect['mode'] = visual === 'leech' ? 'both' : 'effect') {
  const table = readGmBackup(sample.stored)!
  const session = table.sessions[0]
  const encounter = session.encounters[0]
  const hero = table.heroes[0]
  hero.level = 6
  hero.mana = hero.maxMana = 12
  hero.hp = 4
  hero.combat = {...hero.combat!,spells:[visual],castMax:12,handsReady:true}
  const victim = encounter.enemies.find(enemy => enemy.profileId === 'bandit')!
  if (process.env.SPELLCRAFT_GALLERY) victim.hp=victim.maxHp=20
  if (visual === 'cure' || visual === 'hymn') victim.hp = 1
  if (visual === 'raise') Object.assign(victim,{hp:0,remains:'natural'})
  const action = gmHeroActions(hero,'remote').find(item => item.id === 'spell-'+visual)!
  const strike = startStrike({type:'hero',id:hero.id},action,'remote',hero)
  if (visual === 'missile' && mode === 'effect') mode = 'both'
  strike.mode = mode
  strike.outcome = 'pass'
  strike.targets = [{type:'creature',id:victim.id,name:victim.name}]
  if(visual==='portal') {
    const entrance=encounter.tokens.find(token=>token.enemyId===victim.id)!
    strike.targets=[]
    strike.aim={x:entrance.x,y:entrance.y}
    strike.portalExit={x:entrance.x+1,y:entrance.y}
  }
  if (visual === 'polymorph') strike.beast = 'wolf'
  if (visual === 'missile' && mode !== 'damage') strike.damageSteps = 2
  if (reviewStrike(encounter,table.heroes,strike)?.deals) strike.parts[0].raw = 5
  if (visual === 'raise') expect(strike.parts[0].raw).toBeUndefined()
  const plan = planStrike(table,session.id,encounter,strike)
  expect(plan,`${visual} ${mode}`).toBeDefined()
  const committed = plan!.apply(table)
  expect(committed).not.toBe(table)
  const board = committed.sessions[0].encounters[0]
  if (visual === 'raise') expect(board.enemies.filter(enemy => enemy.raisedBy === hero.id)).toHaveLength(1)
  const scene = projectGmScene({encounter:board,heroes:committed.heroes,view:{diorama:true,east:new Set()}},
    {...sample.settings,idleAnimations:false},'pt')
  expect(scene.tokens.some(token => token.id === sample.privateId)).toBe(false)
  if (narrativeSpells.has(visual)) {
    expect(plan!.effects,visual).toEqual([])
    return {scene,event:undefined}
  }
  const openings=board.spellZones?.find(zone=>zone.kind==='portal')?.cells
  const event = projectImpact({...plan!.effects[0],gesture:visual === 'missile' ? 'missile' : 'cast',delivery:'remote',
    ...(openings && {field:{shape:'cube' as const,origin:openings[0],cells:openings}})},scene)
  expect(event?.visual,visual).toBe(visual)
  expect(event?.mode,visual).toBe(mode)
  if (visual === 'missile') expect(event?.bolts).toBe(mode === 'damage' ? undefined : 3)
  if (visual === 'leech') expect(event?.drain).toBe(mode === 'both' ? 'return' : undefined)
  return {scene,event:event!}
}

test('build Spellcraft gallery from projected receipts',async ({page,context,baseURL})=>{
  test.skip(!process.env.SPELLCRAFT_GALLERY,'Opt-in screenshot export')
  test.setTimeout(600_000)
  const output=process.env.SPELLCRAFT_GALLERY!
  mkdirSync(output,{recursive:true})
  const sample=fixture(32)
  const table=readGmBackup(sample.stored)!
  const board=table.sessions[0].encounters[0]
  const [actor,ally]=table.heroes
  actor.hp=ally.hp=1
  actor.mana=actor.maxMana=10
  const attacker=board.tokens.find(token=>token.heroId===actor.id)!.id
  const friend=board.tokens.find(token=>token.heroId===ally.id)!.id
  const target=board.tokens.find(token=>board.enemies.some(enemy=>enemy.id===token.enemyId && enemy.profileId==='bandit'))!.id
  const project=(state:typeof table)=>projectGmScene({encounter:state.sessions[0].encounters[0],heroes:state.heroes,view:{diorama:true,east:new Set()}},
    {...sample.settings,idleAnimations:false},'pt')
  const shots:{id:string;name:string;original:string;group:string;source:string}[]=[]
  const study=!!process.env.SPELLCRAFT_STUDY
  await page.setViewportSize({width:1920,height:1200})
  await openDisplay(page,6,true,baseURL)
  await page.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','1'))
  const stage=page.locator(canvas)
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const capture=async (id:string,name:string,original:string,group:string,source:string,scene:ReturnType<typeof project>,effect:CombatEffect,ms:number,focus=effect.targets[0]??target)=>{
    if(process.env.SPELLCRAFT_SAMPLE && !new RegExp(process.env.SPELLCRAFT_SAMPLE).test(id)) return
    const event=projectImpact(effect,scene)
    expect(event,id).toBeDefined()
    await page.evaluate(scene=>window.emitScene(scene),scene)
    await context.clock.runFor(150)
    const center=await page.locator(`[data-token="${focus}"]`).first().boundingBox()
    if(!center) throw Error(`No target for ${id}`)
    const wide=group==='delivery' || study && !!effect.field
    const width=wide?880:480, height=wide?660:360
    const line=effect.method==='line'
    const clip={x:Math.max(0,Math.min(1920-width,Math.round(center.x+center.width/2-width/2+(line?180:0)))),
      y:Math.max(0,Math.min(1200-height,Math.round(center.y+center.height/2-height*.55+(line?-80:wide && effect.method!=='aura'?135:0)))),width,height}
    const before=await page.screenshot({clip,type:'jpeg',quality:94})
    const count=Number(await stage.getAttribute('data-spell-instances'))
    await page.evaluate(event=>window.emitImpact(event),event!)
    await context.clock.runFor(32)
    await context.clock.fastForward(ms-32)
    await context.clock.runFor(32)
    await expect(stage,id).toHaveAttribute('data-effects','true')
    const sprite=effect.flourish?.sprite || effect.cues?.some(cue=>['inspiration','valor','resolve','step-up'].includes(cue))
    const instances=Number(await stage.getAttribute('data-spell-instances'))
    if(sprite) expect(instances,id).toBe(count)
    else expect(instances,id).toBeGreaterThan(count)
    const frame=await page.screenshot({clip,type:'jpeg',quality:94,path:`${output}/${id}.jpg`})
    expect(frame.equals(before),id).toBe(false)
    if (study) writeFileSync(`${output}/${id}-idle.jpg`,before)
    shots.push({id,name,original,group,source})
    await context.clock.fastForward(1550)
    await context.clock.runFor(32)
  }
  if (study) {
    const point=(id:number)=>{
      const {x,y}=board.tokens.find(token=>token.id===id)!
      return {x,y}
    }
    for(const visual of spellVisuals){
      const rule=spellById.get(visual)!
      const {scene,event}=resolvedSpell(sample,visual,'effect')
      for(const method of deliveryIds){
        const id=`${visual}-${method}`
        if(narrativeSpells.has(visual)) {
          expect(projectImpact({visual,method,attacker,targets:[target],result:'contact',damageType:'untyped',mode:'effect'},scene),id).toBeUndefined()
          continue
        }
        const origin=point(['aura','line','cone'].includes(method)?attacker:target)
        const cells=[]
        for(let row=-5;row<=3;row++) for(let column=-3;column<=3;column++){
          if(method==='line'?column>0 && row===0:method==='cone'?row<0 && Math.abs(column)<=-row/2:
            method==='glyph' || method==='cube'?column===0 && row===0:Math.hypot(column,row)<=2.5)
            cells.push({x:origin.x+column,y:origin.y+row})
        }
        const spatial=method!=='remote' && method!=='touch' && method!=='imbue'
        const effect:CombatEffect=spatial ? {visual,method,attacker,targets:[],gesture:'cast',result:'contact',mode:'effect',
          damageType:event!.damageType,field:{shape:method,origin,cells}} :
          {...event!,method,gesture:method==='imbue'?'swing':event!.gesture,delivery:method==='touch'?'touch':method==='remote'?'remote':undefined}
        const time=spatial ? method==='aura'?720:method==='sphere'?650:method==='line'?610:570 :
          method==='imbue'?145:visual==='missile'?method==='touch'?350:490:
          method==='remote' && !['blink','portal','raise','cure','hymn'].includes(visual)?590:435
        await capture(id,rule.name,rule.original,method,visual,scene,effect,time,method==='aura'||method==='line'?attacker:target)
      }
    }
    writeFileSync(`${output}/frames.json`,JSON.stringify(shots))
    console.log(`${shots.length} projected delivery frames`)
    return
  }
  for(const [id,item] of activations){
    const targets=item.target==='heal'?[friend]:item.target==='many'?[target,friend]:[target]
    const report=planActivation(table,board,{activation:id,targets,heroId:actor.id,override:true,english:true,healing:2})!
    await capture(id,item.rule.name,item.rule.original,item.group,item.owner || 'perk',project(report.next),report.effects[0],95)
  }
  for(const benefit of Object.keys(benefits) as (keyof typeof benefits)[]){
    actor.combat!.features=[{id:benefit==='step-up'||benefit==='revelator-lay-on-hands'?benefit:'virtuoso',names:['Test','Test'],text:['Test','Test']}]
    const plan=planClassReport(table,board,{heroId:actor.id,benefit,english:true,recipient:ally.id,roll:2})!
    const event=plan.effects.find(effect=>effect.targets.includes(friend))!
    await capture(benefit,...benefits[benefit],'class','benefit',project(plan.next),event,95)
  }
  for(const visual of spellVisuals){
    const rule=spellById.get(visual)!
    if(narrativeSpells.has(visual)) continue
    for(const mode of rule.damageBase?['effect','damage','both'] as const:['effect'] as const){
      const {scene,event}=resolvedSpell(sample,visual,mode)
      await capture(`spell-${visual}-${mode}`,rule.name,rule.original,'spell',mode,scene,event!,
        ['blink','portal','raise','cure','hymn'].includes(visual)?280:visual==='missile'?490:520)
    }
  }
  const scene=project(table)
  const position=(id:number)=>{
    const {x,y}=board.tokens.find(token=>token.id===id)!
    return {x,y}
  }
  for(const shape of ['sphere','aura','cone','line'] as const){
    const origin=position(shape==='sphere'?target:attacker)
    const cells=[]
    for(let row=-5;row<=3;row++) for(let column=-3;column<=3;column++){
      if(shape==='line'?column>0 && row===0:shape==='cone'?row<0 && Math.abs(column)<=-row/2:Math.hypot(column,row)<=2.5)
        cells.push({x:origin.x+column,y:origin.y+row})
    }
    for(const visual of ['burn','freeze','zap','ward'] as const){
      if(visual==='ward' && shape!=='line') continue
      const event:CombatEffect={attacker,targets:[],visual,mode:visual==='ward'?'effect':'damage',method:shape,gesture:'cast',
        damageType:visual==='burn'?'fire':visual==='freeze'?'cold':visual==='zap'?'shock':'untyped',result:'contact',field:{shape,origin,cells}}
      const times=shape==='sphere'?[visual==='zap'?400:410,555,735]:shape==='aura'?[446,720,1100]:shape==='line'?
        visual==='zap'?[410,555,790]:[402,712,1060]:[430,610,790]
      for(const [index,time] of times.entries()){
        const label={sphere:'Esfera',aura:'Aura',cone:'Cone',line:'Linha'}[shape]
        const frames=shape==='line' && visual!=='zap'?['Subida','Muro','Dissipação']:['Início','Propagação','Limite']
        await capture(`delivery-${shape}-${visual}-${index}`,`${label} · ${spellById.get(visual)!.name}`,`${shape} ${visual}`,
          'delivery',frames[index],scene,event,time,shape==='aura'||shape==='line'?attacker:target)
      }
    }
  }
  const base:CombatEffect={attacker,targets:[target],result:'contact',damageType:'magic'}
  const extras:Record<string,Partial<CombatEffect>>={
    'sneak-attack':{cues:['sneak-attack'],gesture:'swing',result:'damage',damageType:'slash'},
    'feral-shift':{cues:['feral-shift'],targets:[attacker]},bully:{cues:['bully'],result:'damage',damageType:'blunt'},
    breath:{cues:['breath'],damageType:'fire',result:'damage'},cardistry:{gesture:'card',cues:['cardistry'],result:'damage'},
    'sorcerer-quickening':{visual:'burn',gesture:'cast',cues:['sorcerer-quickening']},
    tap:{visual:'leech',gesture:'cast',cues:['tap']},'magus-arcane-surge':{visual:'zap',gesture:'swing',method:'imbue',cues:['magus-arcane-surge']},
    'hunters-mark':{cues:['hunters-mark']},hex:{cues:['hex']},save:{cues:['save']},armor:{cues:['armor']},cleanse:{cues:['cleanse']},
    condition:{cues:['condition']},flank:{cues:['flank'],result:'damage'},critical:{critical:true,result:'damage'},
    weak:{result:'weak'},resist:{result:'resist'},immune:{result:'immune'},absorb:{result:'absorb'},miss:{result:'miss'},
  }
  for(const [id,options] of Object.entries(extras)){
    const view=structuredClone(scene)
    const token=view.tokens.find(item=>item.id===target)!
    if(id==='hunters-mark') token.marked=true
    if(id==='hex') token.hexed=true
    const early=['tap','sorcerer-quickening','magus-arcane-surge','sneak-attack'].includes(id)
    await capture(id,id,id,'combat','renderer fixture',view,{...base,...options},early?55:id==='cardistry'?410:90,early?attacker:options.targets?.[0]??target)
  }
  writeFileSync(`${output}/shots.js`,`window.shots=${JSON.stringify(shots,null,2)}\n`)
  console.log(`${shots.length} checked frames in ${output}`)
})

test('Portal never renders a concealed destination in the public view',async ({page,context,baseURL})=>{
  const sample = fixture(32)
  const {scene,event} = resolvedSpell(sample,'portal')
  if (!event) throw Error('Expected a Portal receipt')
  const hidden = {...event,field:undefined,targets:[sample.privateId]}
  expect(projectImpact(hidden,scene)).toBeUndefined()
  expect(projectImpact({...event,targets:[sample.privateId,...event.targets]},scene)).toEqual(event)
  await openDisplay(page,6,true,baseURL)
  await page.evaluate(scene=>window.emitScene(scene),scene)
  const stage = page.locator(canvas)
  await expect(stage).toBeVisible()
  await expect(page.locator(`[data-token="${sample.privateId}"]`)).toHaveCount(0)
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  await context.clock.runFor(160)
  const delivered = await page.evaluateHandle(() => {
    const events:number[] = []
    document.addEventListener('battlefield-impact', () => events.push(performance.now()), true)
    return events
  })
  const instances = await stage.getAttribute('data-spell-instances')
  const before = await stage.screenshot()
  await page.evaluate(event=>window.emitImpact(event),hidden)
  await context.clock.runFor(320)
  expect(await stage.getAttribute('data-effects')).toBeNull()
  expect(await delivered.jsonValue()).toHaveLength(0)
  expect(await stage.getAttribute('data-spell-instances')).toBe(instances)
  await page.evaluate(event=>window.emitImpact(event),event)
  await context.clock.runFor(320)
  expect(await stage.getAttribute('data-effects')).toBe('true')
  expect(await delivered.jsonValue()).toHaveLength(1)
  expect(Number(await stage.getAttribute('data-spell-instances'))).toBeGreaterThan(Number(instances))
  expect((await stage.screenshot()).equals(before)).toBe(false)
})

test('committed GM spell receipts render through the public channel',async ({page,context,baseURL},info)=>{
  test.setTimeout(240_000)
  const sample = fixture(32)
  const receipts = spellVisuals.flatMap(visual => spellById.get(visual)?.damageBase ?
    (['effect','damage','both'] as const).filter(mode => visual !== 'missile' || mode !== 'effect')
      .map(mode => resolvedSpell(sample,visual,mode)) : [resolvedSpell(sample,visual)])
  await openDisplay(page,6,true,baseURL)
  await page.evaluate(()=>document.documentElement.style.setProperty('--gm-tempo','1'))
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const stage = page.locator(canvas)
  for (const {scene,event} of receipts) {
    if (!event) continue
    await page.evaluate(scene=>window.emitScene(scene),scene)
    await context.clock.fastForward(150)
    const before = await stage.screenshot()
    await page.evaluate(event=>window.emitImpact(event),event)
    await context.clock.fastForward(192)
    if (event.visual === 'missile' && event.bolts) await stage.screenshot({path:info.outputPath(`three-bolts-${event.mode}.png`)})
    await context.clock.fastForward(event.result === 'absorb' || event.result === 'immune' ? 64 : 168)
    expect(await stage.getAttribute('data-effects'),event.visual).toBe('true')
    expect((await stage.screenshot()).equals(before),event.visual).toBe(false)
    await context.clock.fastForward(1200)
    expect(await stage.getAttribute('data-effects'),event.visual).toBeNull()
  }
})

test('GM activations reach the player once after confirmation and survive reload without replay',async ({page,context},info)=>{
  const {table,hero}=battleFixture()
  hero.combat!.perks=['provoker','second-wind','rally']
  await page.setViewportSize({width:1440,height:900})
  await page.addInitScript(([key,value])=>{if(!localStorage.getItem(key)) localStorage.setItem(key,value)},[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const diorama=page.getByRole('button',{name:'Diorama',exact:true}).first()
  if(await diorama.getAttribute('aria-pressed')!=='true') await diorama.click()
  const [player]=await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const views=[page,player]
  const listeners=await Promise.all(views.map(async view=>{
    await expect(view.locator(canvas)).toBeVisible()
    return view.evaluateHandle(()=>{
      const receipts:string[]=[]
      document.addEventListener('battlefield-impact',event=>receipts.push((event as CustomEvent).detail.flourish?.pattern),true)
      return receipts
    })
  }))
  await page.locator('.gm-grid [data-token="1"]').first().click()
  const control=page.locator('.gm-activation')
  const ability=control.getByRole('combobox',{name:'Ativação'})
  await ability.click()
  await expect(page.locator('[data-option-id="cross-counter"]')).toHaveCount(0)
  await page.locator('[data-option-id="provoker"]').click()
  await control.getByRole('combobox',{name:'Alvo'}).click()
  await page.locator('[data-option-id="2"]').click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  const widths=await control.locator('.choice-control,button[type=submit]').evaluateAll(nodes=>nodes.map(node=>node.clientWidth))
  expect(Math.max(...widths)-Math.min(...widths)).toBeLessThanOrEqual(2)
  await expect(page.locator('[role="listbox"],.MuiPopover-root,.MuiAutocomplete-popper')).toHaveCount(0)
  await page.screenshot({path:info.outputPath('gm-controls.png'),animations:'disabled'})
  for(const events of listeners) expect(await events.jsonValue()).toEqual([])
  await control.locator('button[type=submit]').click()
  for(const events of listeners) await expect.poll(()=>events.jsonValue()).toEqual(['bind'])
  await control.getByLabel('Todas · Mestre').check()
  await ability.click()
  await expect(page.locator('[data-option-id="cross-counter"]')).toHaveCount(1)
  await page.reload()
  await page.locator('.gm-grid [data-token="1"]').first().click()
  await expect(control.getByRole('status')).toContainText('Provocador')
  expect(await listeners[1].jsonValue()).toEqual(['bind'])
})

test('Hunter and Virtuoso commit once on the GM desk and refresh without replay', async ({page,context},info) => {
  const {table,hero,ally} = battleFixture()
  hero.combat!.classId = 'hunter'
  ally.combat = {...hero.combat!,classId:'bard'}
  await page.setViewportSize({width:1550,height:1010})
  await page.addInitScript(([key,value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key,value)
  },[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const diorama = page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const views = [page,player]
  const events = await Promise.all(views.map(async view => {
    await expect(view.locator(canvas)).toBeVisible()
    return view.evaluateHandle(() => {
      const received:string[] = []
      document.addEventListener('battlefield-impact',event => received.push(...((event as CustomEvent).detail.cues ?? [])),true)
      return received
    })
  }))
  const grid = page.locator('.gm-grid').first()
  await grid.locator('[data-token="1"]').click()
  await page.getByRole('combobox',{name:/Marca do Caçador ·/}).click()
  await page.getByRole('option').nth(1).click()
  for (const received of events) await expect.poll(() => received.jsonValue()).toEqual(['hunters-mark'])
  await grid.locator('[data-token="7"]').click()
  await page.getByRole('combobox',{name:/Virtuoso/}).click()
  await page.locator('[data-option-id="resolve"]').click()
  await page.getByRole('button',{name:'Passou · aplicar'}).click()
  for (const received of events) await expect.poll(() => received.jsonValue()).toContain('resolve')
  for (const [index,view] of views.entries()) {
    await expect(view.locator(canvas)).not.toHaveAttribute('data-effects','true')
    await expect.poll(async () => Number(await view.locator(canvas).getAttribute('data-spell-instances'))).toBeGreaterThan(0)
    await view.locator(canvas).screenshot({path:info.outputPath(`marked-${index}.png`)})
  }
  await player.reload()
  await expect(player.locator(canvas)).toBeVisible()
  await expect.poll(async () => Number(await player.locator(canvas).getAttribute('data-spell-instances'))).toBeGreaterThan(0)
  expect(await player.locator(canvas).getAttribute('data-effects')).toBeNull()
  await grid.locator('[data-token="1"]').click()
  await page.getByRole('combobox',{name:/Marca do Caçador ·/}).click()
  await page.getByRole('option',{name:'Sem marca'}).click()
  await expect(player.locator(canvas)).not.toHaveAttribute('data-spell-instances',/^[1-9]/)
})

test('only a confirmed Sneak Attack gathers a shadow before contact',async ({page,context},info) => {
  const {hero,table,encounter,session,creature} = battleFixture()
  hero.combat!.classId = 'rogue'
  hero.combat!.sneakDice = 2
  hero.combat!.attacks[0].sneak = true
  const action = gmHeroActions(hero,'remote').find(item => item.id === 'weapon-0')!
  const draft = startStrike({type:'hero',id:hero.id},action,'remote',hero)
  draft.roll = 11
  draft.parts = [{type:'slash',raw:8}]
  draft.targets = [{type:'creature',id:creature.id,name:creature.name}]
  await page.addInitScript(([key,value]) => localStorage.setItem(key,value),[gmStorageKey,gmBackup(table)])
  await page.goto('/mesa-local/gm')
  const diorama = page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const views = [page,player]
  for (const view of views) {
    await expect(view.locator(canvas)).toBeVisible()
    await view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','1'))
  }
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  for (const favorSneak of [false,true]) {
    const plan = planStrike(table,session.id,encounter,{...draft,favorSneak})!
    const scene = projectGmScene({encounter:plan.next.sessions[0].encounters[0],heroes:plan.next.heroes},fixture(32).settings,'pt')
    const event = projectImpact({...plan.effects[0],...gestureCue(action,hero.combat)},scene)!
    expect(!!event.cues?.includes('sneak-attack')).toBe(favorSneak)
    await Promise.all(views.map(view => dispatch(view,event)))
    await context.clock.fastForward(65)
    for (const [index,view] of views.entries()) {
      const stage = view.locator(canvas)
      expect(Number(await stage.getAttribute('data-spell-instances')) > 0).toBe(favorSneak)
      await stage.screenshot({path:info.outputPath(`${favorSneak ? 'sneak' : 'ordinary'}-${index}.png`)})
    }
    await context.clock.fastForward(1200)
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

test('dark battlefield separates outcomes, cleans up and honors local effects off', async ({page,context},info) => {
  const sample = fixture(32,true,true,true,'dark')
  await page.addInitScript(([key,stored,settingsKey,settings]) => {
    localStorage.setItem(key,stored)
    localStorage.setItem(settingsKey,settings)
  },[gmStorageKey,sample.stored,gmPresentationSettingsKey,JSON.stringify(sample.settings)])
  await page.setViewportSize({width:1440,height:960})
  await page.goto('/mesa-local/gm')
  const diorama = page.getByRole('button',{name:'Diorama',exact:true}).first()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  const [player] = await Promise.all([context.waitForEvent('page'),page.getByRole('button',{name:'Exibir aos jogadores'}).click()])
  const stage = player.locator(canvas)
  await expect(stage).toBeVisible()
  const ids = (await stage.getAttribute('data-actor-ids'))!.split(',').map(Number)
  const attacker = sample.paths[0].id
  const target = ids.find(id => sample.board.tokens.some(token => token.id === id && token.kind === 'enemy'))!
  expect(ids).toContain(attacker)
  expect(target).toBeDefined()
  const event:CombatEffect = {attacker,targets:[target],damageType:'slash',result:'damage'}
  const path = sample.paths[1]
  const selector = `.gm-grid > [data-token="${path.id}"]`
  const actor = page.locator(selector)
  await actor.scrollIntoViewIfNeeded()
  const box = (await actor.boundingBox())!
  const cell = (await page.locator('.gm-grid').first().boundingBox())!.width / sample.board.columns
  const left = box.x + box.width / 2
  const top = box.y + box.height / 2
  await page.mouse.move(left,top)
  await Promise.all([page,player].map(view => dispatch(view,{...event,visual:'zap',damageType:'shock',gesture:'cast',delivery:'remote'})))
  await page.mouse.down()
  await page.mouse.move(left + (path.to.x - path.x) * cell,top + (path.to.y - path.y) * cell * .58,{steps:8})
  await page.mouse.up()
  for (const view of [page,player]) {
    await expect(view.locator(selector)).toHaveAttribute('data-x',String(path.to.x))
    await expect(view.locator(selector)).toHaveAttribute('data-y',String(path.to.y))
  }
  await actor.press(path.reverse)
  await expect(player.locator(selector)).toHaveAttribute('data-x',String(path.x))
  await expect(player.locator(selector)).toHaveAttribute('data-y',String(path.y))
  await expect(stage).not.toHaveAttribute('data-effects','true')
  await player.evaluate(() => document.documentElement.style.setProperty('--gm-tempo','1'))
  await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const baseline = Number(await stage.getAttribute('data-spell-instances'))
  const cases:Record<string,Partial<CombatEffect>> = {
    damage:{}, miss:{result:'miss'}, resist:{result:'resist'}, weak:{result:'weak'}, immune:{result:'immune'},
    absorb:{result:'absorb'}, critical:{critical:true}, armor:{cues:['armor']}, save:{cues:['save']},
    heal:{result:'contact',cues:['heal'],recovered:1}, condition:{result:'contact',cues:['condition']},
    cleanse:{result:'contact',cues:['cleanse']}, defeat:{cues:['defeat']},
  }
  for (const [name,receipt] of Object.entries(cases)) {
    await dispatch(player,{...event,...receipt})
    // Physical strikes make contact at 260ms. Sample the actual result.
    await context.clock.fastForward(300)
    expect(Number(await stage.getAttribute('data-spell-instances')),name).toBeGreaterThan(baseline)
    await stage.screenshot({path:info.outputPath(`${name}.png`)})
    await context.clock.fastForward(1000)
    expect(Number(await stage.getAttribute('data-spell-instances')),name).toBe(baseline)
  }
  await context.clock.resume()
  await player.getByRole('button',{name:'Efeitos locais'}).click()
  await player.getByRole('combobox',{name:'Qualidade'}).selectOption('off')
  await player.keyboard.press('Escape')
  await dispatch(player,event)
  await player.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  expect(await stage.getAttribute('data-effects')).toBeNull()
  expect(await stage.getAttribute('data-spell-instances')).toBeNull()
  await expect(player.locator('.gm-impact,.gm-wave,.gm-projectile,.gm-vfx-plane')).toHaveCount(0)
})

test('spatial spell preview stays local and the default player renders public casts', async ({ page, context }, info) => {
  test.skip(process.env.VAGABOND_TEST_PREVIEW === '1', 'Development controls')
  test.setTimeout(90_000)
  const sample = fixture(32)
  const errors: string[] = []
  context.on('weberror', error => errors.push(error.error().message))
  context.on('console', message => {
    if (/Shader Error|WebGL: INVALID|Battlefield unavailable/.test(message.text())) errors.push(message.text())
  })
  await page.addInitScript(([key, backup, settingsKey, settings]) => {
    localStorage.setItem(key, backup)
    localStorage.setItem(settingsKey, settings)
  }, [gmStorageKey, sample.stored, gmPresentationSettingsKey, JSON.stringify(sample.settings)])
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/mesa-local/gm?spellfx=3d')
  const diorama = page.getByRole('button', { name: 'Diorama', exact: true }).first()
  if (await diorama.getAttribute('aria-pressed') !== 'true') await diorama.click()
  const controls = page.getByRole('group', { name: 'Prévia de magia' })
  await expect(controls).toBeVisible()
  const [player] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  await expect(player).toHaveURL(/gm-apresentacao\?battlefield=3d$/)
  const stage = page.locator(canvas)
  const display = player.locator(canvas)
  await expect(display).toBeVisible({ timeout: 20_000 })
  const ids = (await display.getAttribute('data-actor-ids'))!.split(',').map(Number)
  expect(ids).not.toContain(sample.privateId)
  const attacker = sample.paths[0].id
  const recipient = ids.find(id => sample.board.tokens.some(token => token.id === id && token.kind === 'enemy'))!
  await controls.getByLabel('Conjurador').selectOption(String(attacker))
  await controls.getByLabel('Alvo').selectOption(String(recipient))
  const before = await page.evaluate(key => localStorage.getItem(key), gmStorageKey)
  await context.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  for (const spell of ['Fogo', 'Mísseis', 'Raio']) {
    const baseline = await stage.screenshot()
    await controls.getByRole('button', { name: spell, exact: true }).click()
    await context.clock.fastForward(150)
    expect(await stage.getAttribute('data-effects')).toBe('true')
    expect(Number(await stage.getAttribute('data-spell-instances'))).toBeGreaterThan(0)
    expect(await display.getAttribute('data-effects')).toBeNull()
    const charge = await stage.screenshot({ path: info.outputPath(`charge-${spell}.png`) })
    expect(charge.equals(baseline)).toBe(false)
    const strike = spell === 'Fogo' ? 675 : spell === 'Raio' ? 575 : 445
    await context.clock.fastForward(strike - 150)
    expect(Number(await stage.getAttribute('data-spell-instances'))).toBeGreaterThan(spell === 'Fogo' ? 100 : 0)
    expect((await stage.screenshot({ path: info.outputPath(`strike-${spell}.png`) })).equals(charge)).toBe(false)
    await context.clock.fastForward(950)
    expect(await stage.getAttribute('data-spell-instances')).toBeNull()
  }
  for (const [damage, method] of [
    ['cold', 'cone'], ['acid', 'sphere'], ['poison', 'aura'], ['shock', 'line'], ['fire', 'cube'],
    ['magic', 'glyph'], ['blunt', 'touch'], ['slash', 'imbue'], ['pierce', 'remote'],
  ]) {
    await controls.getByLabel('Tipo de dano').selectOption(damage)
    await controls.getByLabel('Entrega').selectOption(method)
    const baseline = await stage.screenshot()
    await controls.getByTitle('Reproduzir magia').click()
    await context.clock.fastForward(method === 'remote' ? 670 : 550)
    expect(Number(await stage.getAttribute('data-spell-instances')), `${damage} ${method}`).toBeGreaterThan(0)
    expect((await stage.screenshot({ path: info.outputPath(`${damage}-${method}.png`) })).equals(baseline)).toBe(false)
    expect(await display.getAttribute('data-effects')).toBeNull()
    // The local aura has a 470ms windup and a 1100ms field lifetime.
    await context.clock.fastForward(method === 'aura' ? 1040 : 950)
    expect(await stage.getAttribute('data-spell-instances')).toBeNull()
  }
  expect(await page.evaluate(key => localStorage.getItem(key), gmStorageKey)).toBe(before)
  await dispatch(player, { attacker, targets: [recipient], visual: 'zap', gesture: 'cast', delivery: 'remote', result: 'contact', damageType: 'shock' })
  await context.clock.fastForward(560)
  expect(Number(await display.getAttribute('data-spell-instances'))).toBeGreaterThan(0)
  await display.screenshot({ path: info.outputPath('player.png') })
  await reduceMotion(player)
  await context.clock.runFor(64)
  expect(await display.getAttribute('data-spell-instances')).toBeNull()
  await page.setViewportSize({ width: 390, height: 844 })
  await context.clock.runFor(100)
  await controls.scrollIntoViewIfNeeded()
  expect(await controls.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  const baseline = await stage.screenshot()
  await controls.getByRole('button', { name: 'Fogo', exact: true }).click()
  await context.clock.fastForward(675)
  expect((await stage.screenshot()).equals(baseline)).toBe(false)
  await page.screenshot({ path: info.outputPath('phone.png') })
  expect(errors).toEqual([])
})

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
    if (narrativeSpells.has(visual)) {
      await context.clock.fastForward(360)
      for (const view of views) expect(await view.locator(canvas).getAttribute('data-effects')).toBeNull()
      continue
    }
    let previous = 0
    for (const time of captures && calibration.includes(visual) ? phases : [360,1050]) {
      await context.clock.fastForward(time-previous)
      previous = time
      await Promise.all(views.map(async (view, index) => {
        const stage = view.locator(canvas)
        if (time === 360) {
          expect(await stage.getAttribute('data-effects'), `${visual} in view ${index}`).toBe('true')
          expect((await stage.screenshot()).equals(baseline[index]), `${visual} in view ${index}`).toBe(false)
        }
        if (captures && calibration.includes(visual)) await stage.screenshot({ path: info.outputPath(`${visual}-${index}-${time}.png`) })
        if (time === 1050 && view === player) expect(await stage.getAttribute('data-effects'),visual).toBeNull()
      }))
    }
    // The GM animation retains its full 470ms windup, up to 300ms of
    // flight and 420ms of contact. The player check above stays at 1050ms.
    await context.clock.fastForward(160)
    expect(await page.locator(canvas).getAttribute('data-effects'),visual).toBeNull()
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
