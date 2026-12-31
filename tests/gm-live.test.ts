import { expect, it } from 'vitest'
import { spells } from '@vagabond/rulebook/magic'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmAreaBounds, gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmOffenseTargets, startStrike, reviewStrike, planStrike } from '@vagabond/domain/gm-offense'
import { initialGmPresentationSettings, projectGmScene, presentationUpdate, isPresentationMessage } from '@vagabond/domain/gm-presentation'
import { gmBackup, patchGmEncounter, readGmBackup } from '@vagabond/domain/gm-table'
import { liveFixture } from './fixtures/gm-live'
import { gmBlink, gmParticipantMovement, gmRecordManualMove, newGmMovement } from '@vagabond/domain/gm-movement'
import { crossPortal } from '@vagabond/domain/gm-spell-zones'

it('links two Portal surfaces, charges the caster per being and lets objects pass back for free',()=>{
  const {hero,table,encounter,session}=liveFixture()
  const action=gmHeroActions(hero,'remote').find(item=>item.id==='spell-portal')!
  const strike=startStrike({type:'hero',id:hero.id},action,'remote',hero)
  const source=encounter.tokens.find(item=>item.heroId===hero.id)!
  const first={x:1,y:1},second={x:7,y:1}
  Object.assign(source,first)
  strike.aim=first
  strike.portalExit={x:8,y:1}
  expect(planStrike(table,session.id,encounter,strike)).toBeUndefined()
  hero.combat!.perks.push('portalmancer')
  expect(planStrike(table,session.id,encounter,strike)?.next.sessions[0].encounters[0].spellZones?.[0].cells)
    .toEqual([first, {x:8,y:1}])
  hero.combat!.perks.pop()
  strike.portalExit=second
  const cast=planStrike(table,session.id,encounter,strike)!.next
  const saved=readGmBackup(gmBackup(cast))!
  const board=saved.sessions[0].encounters[0]
  const zone=board.spellZones![0]
  expect(zone).toMatchObject({kind:'portal',cells:[first,second],duration:'round'})
  const mana=saved.heroes[0].mana!
  expect(crossPortal(saved,session.id,board,zone.id,source.id,second,'unwilling-fail')).toBe(saved)
  expect(crossPortal(saved,session.id,board,zone.id,source.id,{x:9,y:1},'willing')).toBe(saved)
  const empty={...saved,heroes:saved.heroes.map(actor=>({...actor,mana:0}))}
  expect(crossPortal(empty,session.id,board,zone.id,source.id,second,'willing')).toBe(empty)
  const moved=crossPortal(saved,session.id,board,zone.id,source.id,{x:8,y:1},'unwilling-pass')
  expect(moved.heroes[0].mana).toBe(mana-1)
  const after=moved.sessions[0].encounters[0]
  expect(after.tokens.find(item=>item.id===source.id)).toMatchObject({x:8,y:1})
  const crate=after.tokens.find(item=>item.id===51)!
  Object.assign(crate,second)
  expect(crossPortal(moved,session.id,after,zone.id,crate.id,first)).toBe(moved)
  crate.width=1
  const returned=crossPortal(moved,session.id,after,zone.id,crate.id,first)
  expect(returned.heroes[0].mana).toBe(mana-1)
  expect(returned.sessions[0].encounters[0].tokens.find(item=>item.id===crate.id)).toMatchObject(first)
})

it('grants Blink without moving the target or using its movement on cast',()=>{
  const {hero,table,encounter,session}=liveFixture()
  hero.combat!.spells.push('blink')
  const action=gmHeroActions(hero,'remote').find(item=>item.id==='spell-blink')!
  const strike=startStrike({type:'hero',id:hero.id},action,'remote',hero)
  strike.targets=[{type:'hero',id:hero.id,name:hero.name}]
  strike.outcome='pass'
  const next=planStrike(table,session.id,encounter,strike)!.next
  const saved=readGmBackup(gmBackup(next))!
  const target=saved.sessions[0].encounters[0].tokens.find(token=>token.heroId===hero.id)!
  const before=encounter.tokens.find(token=>token.heroId===hero.id)!
  expect([target.x,target.y,target.movement]).toEqual([before.x,before.y,before.movement])
  expect(saved.heroes.find(item=>item.id===hero.id)?.effects).toContainEqual(expect.objectContaining({name:'Teletransporte',timing:'round'}))
  const board=saved.sessions[0].encounters[0]
  const actor={...target,x:1,y:1,speeds:{walk:5}}
  const other={...board.tokens.find(item=>item.enemyId)!,x:3,y:1}
  board.tokens=[actor,other]
  const end={x:7,y:1}
  expect(gmBlink(board,actor,saved.heroes,other)).toBe(actor)
  expect(gmBlink(board,actor,saved.heroes,{x:8,y:1})).toBe(actor)
  const moved=gmBlink(board,actor,saved.heroes,end)
  expect(moved).toMatchObject({...end,movement:{spent:0,traveled:0,forfeited:true}})
  expect(gmParticipantMovement(moved,saved.heroes[0]).remaining).toBe(5)
  expect(gmRecordManualMove(board,moved,actor,saved.heroes)).toBe(moved)
  expect(gmBlink(board,moved,saved.heroes,{x:6,y:1})).toBe(moved)
  const spent={...actor,movement:{...newGmMovement(actor),spent:5}}
  expect(gmBlink(board,spent,saved.heroes,end)).toBe(spent)
  const walked=gmRecordManualMove({...board,trackTurns:false},actor,{x:2,y:1},saved.heroes)
  expect(gmBlink(board,walked,saved.heroes,end)).toBe(walked)
  expect(gmBlink(board,actor,saved.heroes.map(item=>({...item,conditions:['blinded']})),end)).toMatchObject(end)
  expect(gmBlink(board,actor,saved.heroes.map(item=>({...item,conditions:['restrained']})),end)).toBe(actor)
  board.tokens=[actor,{...other,kind:'object',terrain:'wall',symbol:'wall',enemyId:undefined}]
  expect(gmBlink(board,actor,saved.heroes,end)).toBe(actor)
})

it('routes every catalog spell through its own effect or damage mode',()=>{
  const {hero, encounter, table} = liveFixture()
  hero.combat!.spells = spells.map(s=>s.id)
  const actions = gmHeroActions(hero,'remote')
  for (const spell of spells) {
    const action = actions.find(a=>a.id==='spell-'+spell.id)!
    const strike = startStrike({id:hero.id,type:'hero'},action,'remote',hero)
    const review = reviewStrike(encounter,table.heroes,strike)
    expect(review,spell.id).toBeDefined()
    if (!spell.damageBase) expect(strike.mode,spell.id).toBe('effect')
    expect(review?.deals,spell.id).toBe(strike.mode==='damage' || spell.id==='missile')
  }
})

it('allows explicit cost-only decisions without changing a target or making a roll',()=>{
  const {hero, table, encounter, session} = liveFixture()
  const action=gmHeroActions(hero,'remote').find(a=>a.id==='spell-portal')!
  const strike=startStrike({type:'hero',id:hero.id},action,'remote',hero)
  expect(planStrike(table,session.id,encounter,strike)).toBeUndefined()
  strike.resourcesOnly=true
  strike.mana=2
  const plan=planStrike(table,session.id,encounter,strike)!
  expect(plan.next.heroes[0].mana).toBe(hero.mana! - 2)
  expect(plan.next.sessions[0].encounters[0]).toEqual(encounter)
  expect(plan.effects).toEqual([])
})

it('shows only eligible corpses and preserves each raised marker and its publication',()=>{
  const {hero, table, encounter, session} = liveFixture()
  const actor={type:'hero' as const,id:hero.id}
  const action=gmHeroActions(hero,'remote').find(a=>a.id==='spell-raise')!
  const strike=startStrike(actor,action,'remote',hero)
  for(const enemy of encounter.enemies) Object.assign(enemy,{hp:0,remains:'natural'})
  const recipients = gmOffenseTargets(encounter,table.heroes,actor,action)
  expect(recipients.some(r=>r.participant?.name==='Ferro')).toBe(false)
  strike.targets=recipients.filter(r=>[1,16].includes(r.id)).map(({id,type,name})=>({id,type,name}))
  const raised=planStrike(table,session.id,encounter,strike)!.next
  expect(readGmBackup(gmBackup(raised))).toBeTruthy()
  const project=(board:typeof encounter)=>projectGmScene({encounter:board,heroes:table.heroes},initialGmPresentationSettings,'pt')
  const scene=project(raised.sessions[0].encounters[0])
  expect(scene.tokens.find(t=>t.id===2)).toMatchObject({sprite:{id:'goblin'},x:4,y:3})
  expect(scene.tokens.find(t=>t.id===46)).toBeUndefined()
  expect(isPresentationMessage(presentationUpdate({type:'scene',revision:4,scene:project(encounter)},
    {type:'scene',revision:5,scene}))).toBe(true)
})

it('moves a saved aura with its source and hides the entire area with the source',()=>{
  const {table, encounter, session} = liveFixture()
  const aura={tool:'aura',sourceToken:7,origin:{x:1,y:5},steps:1,widthSteps:0,heightSteps:0} as const
  encounter.overlays=[{...aura,id:1,name:'Aura',color:'amber',opacity:.45,public:true}]
  const moved = patchGmEncounter(table,session.id,encounter.id,board=>({...board,
    tokens:board.tokens.map(t=>t.id===7 ? {...t,x:3} : t)}))
  const board = moved.sessions[0].encounters[0]
  expect(board.overlays![0].origin).toEqual({x:3,y:5})
  expect(readGmBackup(gmBackup(moved))).toBeTruthy()
  const project = () => projectGmScene({encounter:board,heroes:table.heroes,previewArea:aura},initialGmPresentationSettings,'pt')
  expect(project().overlays[0].origin.x).toBe(3)
  expect(project().overlays[0]).not.toHaveProperty('sourceToken')
  board.tokens.find(t=>t.id===7)!.publication={visible:false}
  expect(project().overlays).toEqual([])
  expect(project().previewArea).toBeUndefined()
  const remove = patchGmEncounter(moved,session.id,board.id,b=>({...b,tokens:b.tokens.filter(t=>t.id!==7)}))
  expect(remove.sessions[0].encounters[0].overlays).toEqual([])
})

it('keeps the chosen wall endpoints in saved and projected geometry',()=>{
  const {table, encounter} = liveFixture()
  const wall={tool:'line',wall:true,origin:{x:1,y:1},end:{x:4,y:5},steps:0,widthSteps:0,heightSteps:0} as const
  encounter.overlays=[{...wall,id:1,name:'Wall',color:'amber',opacity:.45,public:true}]
  expect(readGmBackup(gmBackup(table))).toBeTruthy()
  expect(gmAreaBounds(wall)).toMatchObject({width:5,forward:0})
  expect(gmAreaCoverage(wall)?.({x:7,y:9})).toBe(false)
  expect(projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'pt').overlays[0]).toMatchObject(wall)
})
