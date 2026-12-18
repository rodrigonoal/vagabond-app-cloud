import { expect, it } from 'vitest'
import { gmBackup, readGmBackup, currentGmEncounter, currentGmSession, type GmTable } from '@vagabond/domain/gm-table'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmProtectedArmor } from '@vagabond/domain/gm-resolution'
import { startStrike, planStrike, type Strike } from '@vagabond/domain/gm-offense'
import { syncSpellZones } from '@vagabond/domain/gm-spell-zones'
import { endEnemyForm } from '@vagabond/domain/gm-spell-forms'
import { battleFixture } from './fixtures/gm-battle'

const active = (table:GmTable) => currentGmEncounter(currentGmSession(table))
function cast(id:string,patch:Partial<Strike>={}) {
  const { table, encounter, hero, creature,session } = battleFixture()
  hero.combat!.spells=[id]
  const action = gmHeroActions(hero,'remote').find(a=>a.id==='spell-'+id)!
  const draft = startStrike({id:hero.id,type:'hero'},action,'remote',hero)
  draft.targets=[{type:'creature',id:creature.id,name:creature.name}]
  Object.assign(draft,patch)
  const plan=()=>planStrike(table,session.id,encounter,draft)
  const done=()=>{
    const result=plan()!.next
    expect(readGmBackup(gmBackup(result))).toBeTruthy()
    return active(result)
  }
  return {table,hero,creature,encounter,plan,draft,done}
}
it('defaults to success, places gas on empty cells and applies only cloud-owned conditions',()=>{
  const { draft,plan,creature }=cast('gas',{targets:[], aim:{x:1,y:2}})
  expect(draft.outcome).toBe('pass')
  creature.conditions=['vulnerable']
  const result=plan()!.next
  const board=active(result)
  expect(board.spellZones?.[0]).toMatchObject({kind:'gas',duration:'round',cells:[{x:1,y:2}]})
  const token=board.tokens.find(t=>t.enemyId===creature.id)!
  token.x=1
  token.y=2
  const inside=syncSpellZones(result)
  expect(active(inside).enemies[0].conditions).toContain('sickened')
  const saved = readGmBackup(gmBackup(inside))!
  active(saved).spellZones=[]
  expect(active(syncSpellZones(saved)).enemies[0].conditions).toEqual(['vulnerable'])
  draft.outcome='fail'
  expect(active(plan()!.next).spellZones).toBeUndefined()
})
it('uses the entire delivery area and the critical duration',()=>{
  const area=[{x:4,y:3},{x:5,y:3},{x:6,y:3}]
  const {done}=cast('gas',{area,outcome:'critical'})
  const result=done()
  expect(result.spellZones?.[0]).toMatchObject({cells:area,duration:'hour'})
  expect(result.enemies[0].conditions).toEqual(['sickened','vulnerable'])
})
it('Frostburn keeps Cold damage and fire art and checks immunity',()=>{
  const {done,plan,draft,creature}=cast('frostburn',{mode:'effect'})
  expect(plan()!.effects[0]).toMatchObject({damageType:'cold',visual:'frostburn'})
  expect(done().enemies[0].effects).toMatchObject([{condition:'burning',die:4},{speedPenalty:10}])
  draft.outcome='critical'
  expect(done().enemies[0].effects).toMatchObject([{condition:'burning',die:6}])
  draft.targets[0].defense='immune'
  expect(done().enemies[0].effects).toEqual(creature.effects)
})
it('adds armor for Ward and applies the critical Zap condition',()=>{
  expect(gmProtectedArmor(cast('ward').done().enemies[0])).toBe(3)
  expect(cast('zap',{mode:'effect',outcome:'critical'}).done().enemies[0].conditions).toContain('paralyzed')
})
it('fills water and pushes a Small target only within the configured boost',()=>{
  const {done,draft,creature,plan}=cast('aqua',{aim:{x:4,y:2}})
  expect(done().spellZones?.[0].kind).toBe('water')
  draft.water='push'
  expect(plan()).toBeUndefined()
  creature.profileId='frog-toad'
  creature.goblinRole=undefined
  expect(done().tokens.find(t=>t.enemyId===1)?.y).toBe(2)
})
it('uses the beast profile while preserving HP and restores the original creature',()=>{
  const {done,creature}=cast('polymorph',{beast:'bat-giant'})
  const board=done()
  expect(board.enemies[0]).toMatchObject({profileId:'bat-giant',hp:creature.hp})
  expect(board.tokens.find(t=>t.enemyId===1)?.movementMode).toBe('fly')
  const rest=endEnemyForm(board,1)
  expect(rest.enemies[0].profileId).toBe('goblin')
  expect(rest.tokens.find(t=>t.enemyId===1)?.movementMode).toBeUndefined()
})
it('raises a body and checks Cadáver Explosivo before changing the profile',()=>{
  const {done,hero,draft,creature,plan}=cast('raise')
  expect(plan()).toBeUndefined()
  creature.hp=0
  creature.remains='natural'
  expect(done().enemies[0]).toMatchObject({undead:true,kind:'npc',profileId:'goblin',hp:18})
  draft.explosive=true
  expect(plan()).toBeUndefined()
  hero.combat!.perks.push('infesting-burst')
  expect(done().enemies[0]).toMatchObject({profileId:'zombie-boomer',hp:13,armor:0,morale:12})
})
