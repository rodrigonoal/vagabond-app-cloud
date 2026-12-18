import { expect, it } from 'vitest'
import { spells } from '@vagabond/rulebook/magic'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmAreaBounds, gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmOffenseTargets, startStrike, reviewStrike, planStrike } from '@vagabond/domain/gm-offense'
import { initialGmPresentationSettings, projectGmScene, presentationUpdate, isPresentationMessage } from '@vagabond/domain/gm-presentation'
import { gmBackup, patchGmEncounter, readGmBackup } from '@vagabond/domain/gm-table'
import { liveFixture } from './fixtures/gm-live'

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
