import { impactStamp } from '@vagabond/domain/gm-combat-effect'
import { acceptsCue, sceneCues } from '@vagabond/domain/gm-atmosphere'
import { expect, it } from 'vitest'
import { creatureVariants, gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { changeEnemyHp, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { initialGmPresentationSettings, isPresentationMessage, projectGmScene } from '@vagabond/domain/gm-presentation'
import { remainsByProfile, remainsFor, remainsPlates } from '@vagabond/domain/gm-remains'
import { gmResolutionPreview, type GmResolutionDraft } from '@vagabond/domain/gm-resolution'
import { acceptsImpact, confirmedImpact, projectImpact } from '@vagabond/domain/gm-combat-effect'
import { presentationFixture } from './fixtures/gm-presentation'

it('assigns every bestiary profile and keeps the elemental overrides explicit', () => {
  expect([...remainsByProfile.keys()].sort()).toEqual([...gmReferenceProfileById.keys()].sort())
  expect(new Set([...remainsByProfile.values(),'acid','fallen'])).toEqual(new Set(remainsPlates))
  const { creature } = presentationFixture()
  creature.hp = 0
  expect(remainsFor(creature)).toBeUndefined()
  for (const [profileId, plate] of remainsByProfile)
    expect(remainsFor({ ...creature, profileId, remains: 'natural' })).toBe(plate)
  for (const [remains, plate] of [['fire','ash'],['cold','ice'],['acid','acid']] as const)
    expect(remainsFor({ ...creature, remains })).toBe(plate)
})

it('round trips every natural appearance and projects identical plates in both languages', () => {
  const { table, encounter, creature } = presentationFixture()
  let reviewed = 0
  for (const [profileId, profile] of gmEncounterCreatureById) {
    for (const [variant] of creatureVariants(profile).entries()) {
      Object.assign(creature, { hp: 0, name: profile.name, profileId, variant, remains: 'natural' })
      const restored = readGmBackup(gmBackup(table))!
      const board = restored.sessions[0].encounters[0]
      const plate = remainsByProfile.get(profileId)!
      expect(remainsFor(board.enemies[0])).toBe(plate)
      for (const language of ['pt','en'] as const) {
        const scene = projectGmScene({encounter:board, heroes:restored.heroes},initialGmPresentationSettings,language)
        expect(scene.tokens.find(t => t.id===2)?.remains).toBe(plate)
        expect(isPresentationMessage({type:'scene',scene,revision:1})).toBe(true)
      }
      expect(changeEnemyHp(board,creature.id,1).enemies[0].remains).toBeUndefined()
      reviewed++
    }
  }
  expect(reviewed).toBe(326)
})

it('round trips a confirmed death, rejects invalid plates, clears it on healing and preserves the underlying creature', () => {
  const { table, encounter, creature } = presentationFixture()
  Object.assign(creature,{ hp:0, profileId:'skeleton', remains:'natural' })
  const restored = readGmBackup(gmBackup(table))!
  expect(restored.sessions[0].encounters[0].enemies[0]).toEqual(creature)
  const scene = projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'en')
  const target = scene.tokens.find(t => t.id === 2)!
  expect(target.remains).toBe('bones')
  for (const key of ['sprite','health','conditions','effects','facing']) expect(target).not.toHaveProperty(key)
  expect(isPresentationMessage({type:'scene',scene,revision:1})).toBe(true)
  expect(isPresentationMessage({type:'scene',scene:{...scene,tokens:[{...target,remains:'bad'}]},revision:1})).toBe(false)
  const raised = changeEnemyHp(encounter, creature.id, 1)
  expect(raised.enemies[0].remains).toBeUndefined()
  expect(raised.enemies[0].profileId).toBe('skeleton')
  expect(readGmBackup(gmBackup(table).replace('"natural"','"unknown"'))).toBeUndefined()
})

it('sends only visible participants, suppresses stale, duplicate and malformed impacts in both directions', () => {
  const { table, encounter } = presentationFixture()
  const scene = projectGmScene({encounter, heroes:table.heroes},initialGmPresentationSettings,'pt')
  const input = { attacker:1, targets:[2,2,3,4,5], damageType:'fire' as const, result:'absorb' as const, privateNotes:'secret' }
  const impact = projectImpact(input,scene)!
  expect(impact).toEqual({attacker:1,targets:[2],damageType:'fire',result:'absorb'})
  expect(projectImpact({...input,attacker:3},scene)).toBeUndefined()
  const split = {...input,visual:'missile' as const,result:'damage' as const,bolts:2}
  expect(projectImpact(split,scene)).toEqual({attacker:1,targets:[2],visual:'missile',damageType:'fire',result:'damage',bolts:2})
  for (const bolts of [0,1.3,10001]) expect(projectImpact({...split,bolts},scene)).toBeUndefined()
  expect(projectImpact({...split,visual:'burn'},scene)).toBeUndefined()
  expect(projectImpact({...input,visual:'leech',drain:'return'},scene)).toBeUndefined()
  expect(projectImpact({...input,result:'damage',visual:'leech',drain:'loss'},scene)?.drain).toBe('loss')
  expect(projectImpact({...input,targets:[3]},scene)).toBeUndefined()
  const message = {...impact, type:'impact',sequence:1,revision:4}
  expect(acceptsImpact(message,scene,4,0)).toBe(true)
  expect(acceptsImpact({...message,attacker:2,targets:[1]},scene,4,0)).toBe(true)
  expect(acceptsImpact(message,scene,4,1)).toBe(false)
  expect(acceptsImpact(message,scene,5,0)).toBe(false)
  expect(acceptsImpact({...message,recovered:8},scene,4,0)).toBe(false)
  expect(acceptsImpact({...message,cues:['hunters-mark']},scene,4,0)).toBe(false)
  const heal = {...message,result:'contact' as const,cues:['heal' as const],recovered:4}
  const hidden = {...scene,tokens:scene.tokens.map(token => ({...token,health:undefined}))}
  expect(projectImpact(heal,hidden)).toBeUndefined()
  expect(projectImpact(heal,scene)?.recovered).toBeUndefined()
  expect(acceptsImpact(heal,scene,4,0)).toBe(false)
  for (const patch of [{targets:[3]}, {targets:[1,1]}, {targets:[]}, {damageType:'bad'}, {result:'bad'}, {sequence:0}])
    expect(acceptsImpact({...message,...patch},scene,4,0)).toBe(false)
})

it('rejects expired or misidentified impacts and stale or malformed cue packets', () => {
  const { table, encounter } = presentationFixture()
  const scene = projectGmScene({encounter, heroes:table.heroes},initialGmPresentationSettings,'pt')
  const stamp = impactStamp(4,7,1000)
  const event = {type:'impact',revision:4,sequence:7,attacker:1,targets:[2],damageType:'fire',result:'damage',stamp}
  expect(acceptsImpact(event,scene,4,6,1050)).toBe(true)
  const scoped = { ...scene, sceneId: 'a'.repeat(24) }
  const identified = { ...event, stamp: impactStamp(4,7,1000,scoped.sceneId) }
  expect(acceptsImpact(identified,scoped,4,6,1050)).toBe(true)
  expect(acceptsImpact(identified,{...scoped,sceneId:'b'.repeat(24)},4,6,1050)).toBe(false)
  expect(acceptsImpact(event,scoped,4,6,1050)).toBe(false)
  expect(acceptsImpact({...identified,stamp:{...identified.stamp,eventId:6}},scoped,4,6,1050)).toBe(false)
  expect(acceptsImpact(event,scene,4,6,2500)).toBe(false)
  expect(acceptsImpact(event,scene,4,6,100)).toBe(false)
  expect(acceptsImpact({...event,sequence:8},scene,4,6,1050)).toBe(false)
  const cue = { type:'cue', revision:4, sequence:7, kind:'bell' }
  for (const kind of sceneCues) expect(acceptsCue({...cue,kind},4,6)).toBe(true)
  for (const patch of [{sequence:7.5},{sequence:6},{revision:3},{kind:'unknown'},{private:true},{type:'impact'}])
    expect(acceptsCue({...cue,...patch},4,6)).toBe(false)
  expect(acceptsCue(cue,4,7)).toBe(false)
  const published = {...cue,sceneId:scoped.sceneId,time:1000}
  expect(acceptsCue(published,4,6,scoped.sceneId,2099)).toBe(true)
  expect(acceptsCue(published,4,6,scoped.sceneId,2100)).toBe(false)
  expect(acceptsCue(published,4,6,scoped.sceneId,899)).toBe(false)
  expect(acceptsCue(published,4,6,'b'.repeat(24),1100)).toBe(false)
  expect(acceptsCue(cue,4,6,scoped.sceneId,1100)).toBe(false)
  expect(acceptsCue({...published,private:true},4,6,scoped.sceneId,1100)).toBe(false)
})

it('uses adjudicated outcomes and never assumes a defense from missing HP loss', () => {
  const { creature, hero } = presentationFixture()
  const draft: GmResolutionDraft = { key:'strike',action:'a',defense:'save',outcome:'fail',modifier:0,reduction:0,
    rawDamage:5,damageType:'cold',special:'' }
  const target = {type:'hero' as const, id:hero.id, name:hero.name, participant:hero}
  const action = { id:'a', names:['A','A'] as [string,string],kind:'melee' as const, procedure:'5 (1d10) cold damage.' }
  const resolve = (d: GmResolutionDraft) => confirmedImpact(d,gmResolutionPreview(d,action,creature,target))
  expect(resolve(draft)).toBe('resist') // Level two Druid, Tempest against cold
  hero.heroClass = 'Guerreira'
  expect(resolve(draft)).toBe('damage')
  expect(resolve({...draft,outcome:'pass'})).toBe('miss')
  expect(resolve({...draft,damage:0})).toBe('contact')
  const combat = { attacks:[],spells:[],perks:[],modes:[],modifiers:[],fatigue:0,luck:0 }
  hero.combat = {...combat,halfDamageType:'cold'}
  expect(resolve(draft)).toBe('resist')
  hero.combat = {...combat,damageImmunities:['cold']}
  expect(resolve(draft)).toBe('immune')
  expect(resolve({...draft,damage:1})).toBe('damage')
  const review = gmResolutionPreview(draft,action,creature,target)
  expect(confirmedImpact({...draft,weakRoll:2},{...review,damageDefense:{immune:false,weak:true,reduction:0}})).toBe('weak')
})
