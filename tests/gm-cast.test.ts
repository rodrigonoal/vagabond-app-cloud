import {it,expect} from 'vitest'
import {gmHeroActions} from '@vagabond/domain/gm-action-range'
import {planStrike,reviewStrike,startStrike} from '@vagabond/domain/gm-offense'
import {applyPresentationUpdate,initialGmPresentationSettings,projectGmScene} from '@vagabond/domain/gm-presentation'
import type {DeliveryId} from '@vagabond/domain/spell-calculator'
import {castAt,reportedCast} from '../apps/web/src/sheet/gm-cast'
import {castFixture} from './fixtures/gm-cast'

function scene(delivery:DeliveryId,spell='zap'){
  const {table,hero,session,encounter}=castFixture()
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
