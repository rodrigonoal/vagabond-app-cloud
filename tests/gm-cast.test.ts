import {it,expect} from 'vitest'
import {gmHeroActions} from '@vagabond/domain/gm-action-range'
import {endSpellFocus,planStrike,reviewStrike,startStrike} from '@vagabond/domain/gm-offense'
import {applyPresentationUpdate,initialGmPresentationSettings,projectGmScene} from '@vagabond/domain/gm-presentation'
import type {DeliveryId} from '@vagabond/domain/spell-calculator'
import {castAt,pickCast,reportedCast} from '../apps/web/src/sheet/gm-cast'
import {castFixture} from './fixtures/gm-cast'
import {activations,heroActivations,planActivation} from '@vagabond/domain/gm-activations'
import {spellVisuals} from '@vagabond/domain/gm-combat-effect'
import {gmBackup,readGmBackup} from '@vagabond/domain/gm-table'

it('records each active report from an owned grant without replaying or mutating the original',()=>{
  const {table,hero,encounter}=castFixture()
  hero.hp=1
  hero.maxHp=10
  hero.combat!.perks=[]
  for(const [id,{rule,flourish,group}] of activations){
    expect(spellVisuals,id).toContain(flourish.tone)
    const grant={id,names:[rule.name,rule.original] as [string,string],text:['',''] as [string,string]}
    hero.combat!.features=group==='class'?[grant]:[]
    hero.combat!.traits=group==='trait'?[grant]:[]
    hero.combat!.perks=group==='perk'?[id]:[]
    expect(heroActivations(hero).map(item=>item.rule.id),id).toContain(id)
    const report={heroId:hero.id,activation:id,targets:[1],healing:3,english:true}
    const result=planActivation(table,encounter,report)!
    expect(result.effects[0].flourish,id).toEqual(flourish)
    expect(readGmBackup(gmBackup(result.next))?.sessions[0].encounters[0].tokens[0].lastActivation?.id,id).toBe(id)
    expect(encounter.tokens[0].lastActivation).toBeUndefined()
  }
  expect(planActivation(table,encounter,{heroId:hero.id,activation:'sturdy',targets:[1],override:true,english:true})).toBeUndefined()
})

function scene(delivery:DeliveryId,spell='zap'){
  const {table,hero,session,encounter}=castFixture()
  if (!hero.combat!.spells.includes(spell)) hero.combat!.spells.push(spell)
  const action=gmHeroActions(hero,delivery).find(a=>a.id==='spell-'+spell)!
  const strike=startStrike({type:'hero',id:hero.id},action,delivery,hero)
  const cast=(token?:number,toggled?:number[])=>castAt(encounter,table.heroes,encounter.tokens[0],strike,
    {token,toggled,point:encounter.tokens.find(t=>t.id===token)??{x:7,y:4}})
  const resolve=(placed:ReturnType<typeof cast>,result:'fail'|'pass'|'critical'='pass',allow=false)=>
    reportedCast(encounter,table.heroes,hero,placed,result,false,false,allow,(_,en)=>en)
  const plan=(s:typeof strike)=>planStrike(table,session.id,encounter,s)!
  const project=(placement:ReturnType<typeof cast>)=>projectGmScene({encounter,heroes:table.heroes,cast:placement.share},initialGmPresentationSettings,'en')
  return {table,hero,encounter,strike,cast,plan,resolve,project}
}

it.each(['blink','portal'])('ends the saved %s grant when the caster stops focusing',spell=>{
  const {table,encounter,strike,plan,hero}=scene('remote',spell)
  strike.concentrate=true
  const cast=castAt(encounter,table.heroes,encounter.tokens[0],strike,{token:2,point:{x:6,y:3},destination:{x:7,y:4}})
  const next=readGmBackup(gmBackup(plan(cast.draft).next))!
  const session=next.sessions[0],board=session.encounters[0]
  if(spell==='portal')expect(board.spellZones?.[0].duration).toBe('focus')
  else expect(board.enemies[0].effects?.[0]).toMatchObject({timing:'manual',blinkCaster:encounter.tokens[0].id})
  const result=endSpellFocus(next,session.id,board,hero.id,spell).sessions[0].encounters[0]
  expect(result.spellZones??[]).toEqual([])
  expect(result.enemies[0].effects??[]).toEqual([])
})

it('quick casts Portal on two surfaces without treating occupants as travelers',()=>{
  const {table,encounter,strike,plan,resolve}=scene('remote','portal')
  const first={x:6,y:3},second={x:7,y:4}
  const place=(destination?:typeof first,exitToken?:number)=>castAt(encounter,table.heroes,encounter.tokens[0],strike,
    {point:first,token:2,destination,exitToken})
  expect(place().placed).toBe(false)
  const cast=place(second)
  expect(cast.draft.targets).toEqual([])
  const next=plan(resolve(cast).strike!).next
  const board=next.sessions[0].encounters[0]
  const project=(encounter:typeof board)=>projectGmScene({encounter,heroes:next.heroes},initialGmPresentationSettings,'en')
  expect(project(board).spellZones).toEqual([{kind:'portal',cells:[first,second],side:1}])
  const privateCast=place({x:7,y:3},6)
  expect(privateCast.share).toBeUndefined()
  expect(project(plan(privateCast.draft).next.sessions[0].encounters[0]).spellZones).toEqual([])
})

it.each(['remote','cube'] as const)('adds and removes exact %s picks and prices only those selected',delivery=>{
  const {table,encounter,strike,project}=scene(delivery)
  const place=(aim:ReturnType<typeof pickCast>)=>castAt(encounter,table.heroes,encounter.tokens[0],strike,aim)
  const first=pickCast({},{x:6,y:3},2,delivery==='cube',false)
  const both=pickCast(first,{x:6,y:5},4,delivery==='cube',true)
  const placed=place(both)
  expect(placed.marks.map(token=>token.id)).toEqual([2,4])
  const cost=delivery==='cube'?1:0
  expect(reviewStrike(encounter,table.heroes,placed.draft)?.mana).toBe(cost)
  expect(place(pickCast(both,{x:6,y:3},2,delivery==='cube',true)).marks.map(token=>token.id)).toEqual([4])
  const hidden=place(pickCast(both,{x:7,y:3},6,delivery==='cube',true))
  expect(reviewStrike(encounter,table.heroes,hidden.draft)?.mana).toBe(cost+1)
  expect(project(hidden).cast?.marks).toEqual([2,4])
  if(delivery==='cube') expect(project(hidden).cast?.cubes).toEqual([{x:6,y:3},{x:6,y:5}])
})

it('reproduces Area +4 without a die and resolves from the placement in one command',()=>{
  const {table,encounter,strike,cast,resolve,plan}=scene('aura')
  strike.parts[0].raw=5
  const old=reviewStrike(encounter,table.heroes,strike)!
  expect([old.check,old.mana,old.limited,old.ready]).toEqual(['pass',1,false,false])
  expect(cast().marks.map(t=>t.id)).toEqual([2,3,4,5])
  const p=plan(resolve(cast(undefined,[4])).strike!)
  expect(p.next.heroes[0].mana).toBe(3)
  expect(p.next.sessions[0].encounters[0].enemies.map(e=>e.hp)).toEqual([0,0,1,0,1])
  expect(p.apply(p.next)).toBe(p.next)
  expect(table.heroes[0].mana).toBe(4)
})

it('shares a clean shape with public recipients only and includes an ally on the boundary',()=>{
  const {cast,project,encounter}=scene('sphere')
  const s=cast()
  expect(s.marks.map(t=>t.id).sort()).toEqual([2,3,4,6,7])
  expect(project(s).cast).toEqual({area:{tool:'sphere',origin:{x:7,y:4},steps:0,heightSteps:0,widthSteps:0},marks:[7,2,3,4]})
  expect(project(cast(6)).cast).toBeUndefined()
  encounter.tokens[0].publication={visible:false}
  expect(project(s).cast).toBeUndefined()
})

it('keeps one portable aura, recomputes its recipients and charges upkeep only once per round',()=>{
  const {table,strike,cast,plan,resolve}=scene('aura')
  strike.concentrate=true
  strike.deliverySteps=1
  strike.parts[0].raw=0
  const saved=readGmBackup(gmBackup(plan(resolve(cast()).strike!).next))!
  const session=saved.sessions[0]
  const board=session.encounters[0]
  const owner=board.tokens[0]
  expect(owner.spellFocus).toMatchObject([{spell:'zap',aura:{deliverySteps:1,paidRound:board.time.round}}])
  const view=()=>projectGmScene({encounter:board,heroes:saved.heroes},{...initialGmPresentationSettings,conditions:true,combatEffects:true},'pt').tokens.find(item=>item.id===owner.id)
  expect(view()?.auras).toBeUndefined()
  owner.publication={visible:true,showConditions:true,showEffects:true}
  expect(view()?.auras).toEqual([{tone:'zap',radius:3}])
  expect(view()).not.toHaveProperty('spellFocus')
  owner.publication.showEffects=false
  expect(view()).toBeDefined()
  expect(view()?.auras).toBeUndefined()
  delete owner.publication
  const fire=()=>castAt(board,saved.heroes,owner,{...strike,concentrate:false,releaseFocus:true,outcome:'pass'},{}).draft
  expect(reviewStrike(board,saved.heroes,fire())?.mana).toBe(0)
  expect(reviewStrike(board,saved.heroes,{...fire(),deliverySteps:2})).toBeUndefined()
  expect(reviewStrike(board,saved.heroes,{...fire(),damageSteps:1})?.mana).toBe(1)
  board.time.round++
  expect(reviewStrike(board,saved.heroes,{...fire(),mana:0})).toBeUndefined()
  owner.x=8
  expect(fire().targets).not.toEqual(cast().draft.targets)
  const next=planStrike(saved,session.id,board,fire())!.next
  expect(next.heroes[0].mana).toBe(saved.heroes[0].mana!-1)
  expect(next.sessions[0].encounters[0].tokens[0].spellFocus).toHaveLength(1)
  const failed=planStrike(saved,session.id,board,{...fire(),outcome:'fail'})!.next
  expect(failed.sessions[0].encounters[0].tokens[0].spellFocus).toHaveLength(0)
  expect(reviewStrike(failed.sessions[0].encounters[0],failed.heroes,fire())).toBeUndefined()
  expect(table.heroes[0].mana).toBe(4)
})

it('charges for additional targets when beginning Focus even with willing recipients', () => {
  const { table, encounter, strike } = scene('remote', 'cure')
  strike.mode = 'effect'
  strike.targets = table.heroes.map(({ id, name }) => ({ type: 'hero', id, name }))
  const singleRound = reviewStrike(encounter, table.heroes, strike)!
  expect(reviewStrike(encounter, table.heroes, { ...strike, concentrate: true })?.mana).toBe(singleRound.mana + 1)
})

it('charges Ward maintenance once per recipient in the round',()=>{
  const {table,encounter,strike}=scene('aura','ward')
  const owner=encounter.tokens[0]
  const ally=encounter.tokens.find(token=>token.id===7)!
  ally.x=owner.x+1
  owner.spellFocus=[{spell:'ward',mode:'effect',aura:{deliverySteps:0,damageSteps:0,effectSteps:0,paidRound:encounter.time.round,wardTargets:[ally.id]}}]
  const fire=()=>castAt(encounter,table.heroes,owner,{...strike,mode:'effect',releaseFocus:true,outcome:'pass'},{toggled:[5]}).draft
  expect(reviewStrike(encounter,table.heroes,fire())).toMatchObject({mana:2,wardTargets:[ally.id,5]})
  owner.spellFocus[0].aura!.wardTargets!.push(5)
  owner.spellFocus[0].aura!.contested=true
  expect(reviewStrike(encounter,table.heroes,fire())?.mana).toBe(0)
  encounter.time.round++
  expect(reviewStrike(encounter,table.heroes,fire())?.mana).toBe(2)
})

it('casts a sphere on visible ground even with nobody inside its radius',()=>{
  const {table,encounter,strike,resolve,project,plan}=scene('sphere')
  const point={x:4,y:1}
  const placed=castAt(encounter,table.heroes,encounter.tokens[0],strike,{point})
  expect(placed.aimBlocked).toBe(false)
  expect(project(placed).cast).toMatchObject({area:{origin:point,tool:'sphere'},marks:[]})
  const report=plan(resolve(placed).strike!)
  expect(report.effects).toMatchObject([{visual:'zap',targets:[],result:'contact'}])
  expect(report.next.heroes[0].mana).toBe(3)
  expect(report.next.sessions[0].encounters[0].enemies).toEqual(encounter.enemies)
})

it('does not restore a cleared placement from a delayed frame',()=>{
  const {cast,project}=scene('sphere')
  const before=project(cast())
  const cleared={...before,cast:undefined}
  expect(applyPresentationUpdate(cleared,4,{type:'scene',scene:before,revision:3})).toBeUndefined()
})

it('counts a multi-cell creature once and refreshes the group if a bat moves',()=>{
  const {encounter,cast}=scene('sphere')
  const bat=encounter.tokens[2]
  bat.width=2
  const agreed=cast()
  expect(agreed.marks.filter(m=>m.id===bat.id)).toHaveLength(1)
  bat.x=1
  expect(cast().stamp).not.toEqual(agreed.stamp)
  expect(cast().marks).not.toContain(bat)
})

it('distinguishes blank, zero, fizzle, condition-only critical and combined price',()=>{
  const {cast,resolve,strike,plan,encounter,table}=scene('sphere')
  expect(resolve(cast(3))).toMatchObject({field:'amount'})
  strike.parts[0].raw=0
  expect(resolve(cast(3)).strike).toBeDefined()
  strike.parts[0].raw=5
  const miss=plan(resolve(cast(3),'fail').strike!)
  expect(miss.effects.every(e=>e.result==='miss')).toBe(true)
  expect(miss.next.heroes[0].mana).toBe(3)
  expect(miss.next.sessions[0].encounters[0].enemies[1].hp).toBe(1)
  strike.mode='effect'
  const crit=plan(resolve(cast(3),'critical').strike!)
  expect(crit.next.sessions[0].encounters[0].enemies[1].conditions).toContain('paralyzed')
  strike.mode='both'
  expect(reviewStrike(encounter,table.heroes,cast(3).draft)?.mana).toBe(2)
})

it('validates corpse HD and rejects stale identities and disputed costs',()=>{
  const {cast,resolve,encounter,plan}=scene('remote','raise')
  expect(resolve(cast(2))).toMatchObject({override:false})
  encounter.enemies[0].hp=0
  const corpse=cast(2)
  expect(plan(resolve(corpse).strike!).next.sessions[0].encounters[0].enemies[0].undead).toBe(true)
  encounter.enemies=[]
  expect(resolve(corpse,'pass',true).strike).toBeUndefined()
  const sphere=scene('sphere')
  sphere.hero.mana=0
  expect(sphere.resolve(sphere.cast(2),'fail')).toMatchObject({override:true})
  expect(sphere.resolve(sphere.cast(2),'fail',true).strike?.mana).toBe(0)
})

it('restores a prepared glyph, releases it once at its own square and never pays twice',()=>{
  const {strike,cast,resolve,plan}=scene('glyph')
  const stored=readGmBackup(gmBackup(plan(resolve(cast(2)).strike!).next))!
  const session=stored.sessions[0], board=session.encounters[0], source=board.tokens[0]
  expect(source.spellFocus?.[0].glyph).toBe(board.overlays?.[0].id)
  const placed=castAt(board,stored.heroes,source,{...strike,releaseFocus:true,parts:[{...strike.parts[0],raw:4}]},{})
  expect(placed.marks.map(token=>token.id)).toEqual([2])
  expect(placed.share).toBeUndefined()
  const result=planStrike(stored,session.id,board,placed.draft)!
  expect(result.next.heroes[0].mana).toBe(stored.heroes[0].mana)
  const next=result.next.sessions[0].encounters[0]
  expect(next.overlays).toHaveLength(0)
  expect(next.tokens[0].spellFocus).toHaveLength(0)
  expect(planStrike(result.next,session.id,next,placed.draft)).toBeUndefined()
})

it('keeps only the chosen hand imbued until focus ends',()=>{
  const {strike,hero,encounter,table,plan}=scene('imbue')
  hero.combat!.loadout={right:'weapon:sword|1|1h',left:'weapon:dagger|1|1h'}
  const placed=castAt(encounter,table.heroes,encounter.tokens[0],strike,{token:1,point:encounter.tokens[0],hand:'left'})
  const stored=plan(placed.draft).next
  expect(stored.heroes[0].combat?.weaponMagic).toEqual([{spell:'zap',weapon:'dagger-1'}])
  const session=stored.sessions[0]
  expect(endSpellFocus(stored,session.id,session.encounters[0],hero.id,'zap').heroes[0].combat?.weaponMagic).toEqual([])
})

it('allows just the reported Touch exception and only prepares delayed delivery',()=>{
  const touch=scene('touch')
  touch.strike.parts[0].raw=5
  expect(touch.resolve(touch.cast(2))).toMatchObject({override:true})
  expect(touch.resolve(touch.cast(2),'pass',true).strike).toBeDefined()
  expect(touch.resolve(touch.cast(2))).toMatchObject({override:true})
  const glyph=scene('glyph')
  const prepared=glyph.plan(glyph.resolve(glyph.cast()).strike!)
  expect(prepared.next.sessions[0].encounters[0].overlays?.[0].tool).toBe('glyph')
  expect(prepared.effects).toEqual([])
  const imbue=scene('imbue')
  imbue.hero.combat!.loadout={right:'weapon:sword|1|1h'}
  const weapon=imbue.plan(imbue.resolve(imbue.cast(1)).strike!)
  expect(weapon.next.heroes[0].combat?.weaponMagic).toEqual([{weapon:'sword-1',spell:'zap'}])
  expect(weapon.next.heroes[0].mana).toBe(4)
})
