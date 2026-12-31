import { expect, it } from 'vitest'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import { comboAvailable, comboSteps, declareCombo, gmComboOptions } from '@vagabond/domain/gm-combo'
import { gmDruidBeasts } from '@vagabond/domain/gm-druid'
import { endEnemyForm, feralShift } from '@vagabond/domain/gm-spell-forms'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { gmResolutionPreview, prepareGmEnemyDamage } from '@vagabond/domain/gm-resolution'
import { enemyMenu, prepareAttack } from '../apps/web/src/sheet/gm-attack-flow'
import { battleFixture } from './fixtures/gm-battle'

function monster(profileId:string) {
  const fixture = battleFixture()
  const actor = fixture.creature
  actor.profileId = profileId
  actor.goblinRole = undefined
  const actions = gmCreatureActions(actor)
  const source = actions.find(a=>a.kind==='combo')!
  return {...fixture,actor,actions,source,options:gmComboOptions(actor,source,actions)}
}

it('keeps the delayed variant attack out of the Undead Dragon claw and bite sequence', () => {
  const { actions, options } = monster('zombie-dragon')
  expect(actions[0]).toMatchObject({ names: ['Ataque especial', 'Special Attack'], recharge: 'Cd4' })
  expect(options[0].steps.map(action => action.names[1])).toEqual(['(+1) Claw', '(+1) Claw', 'Bite'])
})

it('maps every bestiary combo to actual actions or the druid form choice',()=>{
  let found=0
  const {actor} = monster('troll')
  for (const profileId of gmReferenceProfileById.keys()) {
    actor.profileId = profileId
    const actions = gmCreatureActions(actor)
    for (const combo of actions.filter(a=>a.kind==='combo')) {
      found++
      if (profileId==='druid') continue
      const options = gmComboOptions(actor,combo,actions)
      expect(options.length,profileId).toBeGreaterThan(0)
      for (const {steps} of options) {
        expect(steps.length,profileId).toBeGreaterThan(0)
        expect(steps.every(a=>actions.includes(a) && a.kind!=='combo' && a.id!=='manual'),profileId).toBe(true)
      }
    }
  }
  expect(found).toBeGreaterThanOrEqual(124)
  expect(monster('dragon-young').options[0].steps.map(a=>a.names[1])).toEqual(['Claw','Claw','Bite'])
})

it('offers only usable branches and counts repeated casts against their daily limit',()=>{
  const {options,actor,source,actions,encounter,table} = monster('dragon-turtle')
  expect(options).toHaveLength(2)
  actor.recharges=[{action:options[0].steps[2].id,die:6}]
  expect(enemyMenu(encounter,table.heroes,actor,actions,false).options(source)).toEqual([options[1]])
  const mage=monster('archmage')
  const cast=mage.actions.find(a=>a.names[1]==='Blizzard')!
  mage.actor.dailyUses=[{action:cast.id,spent:1}]
  expect(comboAvailable(mage.actor,[cast])).toBe(true)
  expect(comboAvailable(mage.actor,[cast,cast])).toBe(false)
})

it('preserves the bite after a variable number of tendrils and uses surviving arms',()=>{
  expect(comboSteps(monster('roper').options[0],2).map(a=>a.names[1])).toEqual(['Tendril','Tendril','Bite'])
  const {actor,source,actions} = monster('titio-embrulhadora')
  actor.winter={arms:[3,5]}
  expect(gmComboOptions(actor,source,actions)[0].steps).toHaveLength(6)
})

it('resolves each numbered beam before saving its effect and defense',()=>{
  const {options,actions}=monster('ogler')
  const faces=[0,.55,.99]
  const steps=declareCombo(options[0].steps,actions,()=>faces.shift()!)
  expect(steps.map(a=>a.names[1])).toEqual(['Charm','Death','Paralysis','Bite'])
  expect(steps.map(a=>a.save)).toEqual(['will','fortitude','fortitude','reflex'])
  expect(steps[0].range).toEqual({feet:null})
})

it('uses the transformed profile for the druid action and restores it afterwards',()=>{
  const {actor,encounter,actions}=monster('druid')
  const beast=gmDruidBeasts.find(b=>b.hd<=2)!
  expect(feralShift(encounter,actor.id,'troll')).toBeUndefined()
  const changed=feralShift(encounter,actor.id,beast.id)!
  expect(changed.enemies[0].profileId).toBe(beast.id)
  expect(gmCreatureActions(changed.enemies[0])).not.toEqual(actions)
  expect(endEnemyForm(changed,actor.id).enemies[0].profileId).toBe('druid')
})

it('uses fixed damage only after the defense and rejects a corrupt saved step',()=>{
  const {actor,source,options,actions,encounter,table}=monster('troll')
  const steps=options[0].steps
  const claw=steps[0]
  const menu=enemyMenu(encounter,table.heroes,actor,actions,false)
  const targets=menu.targets(claw)
  expect(targets.map(t=>t.name)).toEqual(['Vera'])
  const draft=prepareAttack(actor,claw,targets,undefined,{source:source.id,index:0,steps:steps.map(a=>a.id)})
  expect(gmResolutionPreview(draft,claw,actor,targets[0]).outcome).toBeUndefined()
  expect(draft.rawDamage).toBeUndefined()
  expect(prepareGmEnemyDamage({...draft,outcome:'fail'},claw,actor,targets[0]).rawDamage).toBe(3)
  actor.pendingResolution=draft
  expect(readGmBackup(gmBackup(table))).toBeTruthy()
  draft.combo!.index=2
  expect(readGmBackup(gmBackup(table))).toBeFalsy()
})
