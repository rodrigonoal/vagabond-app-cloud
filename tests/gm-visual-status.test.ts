import { describe, expect, it } from 'vitest'
import { hexStatuses, hexedTokens } from '@vagabond/domain/gm-visual-status'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { gestureCue } from '../apps/web/src/sheet/gm-gesture-cue'
import { battleFixture } from './fixtures/gm-battle'
import { advancedPlayClass } from './fixtures/class-play'

describe('battlefield visual cues', () => {
  it('only carries the active Hex target out of a Witch sheet and drops it on expiration', () => {
    const choices = { ...advancedPlayClass('wizard',1), heroClass:'witch' }
    const sheet = deriveCharacter(choices)
    const tracking = { hex:{ target:'Goblin', effects:[{ spellId:'burn' }] } }
    expect(gmSharedSheetContext(sheet,tracking).combat.hexTarget).toBe('Goblin')
    expect(gmSharedSheetContext(sheet,{}).combat.hexTarget).toBeUndefined()
    expect(gmSharedSheetContext(deriveCharacter(advancedPlayClass('wizard',1)),tracking).combat.hexTarget).toBeUndefined()
  })

  it('resolves unique names, transfers, independent effects and duplicate names', () => {
    const { table, encounter, hero } = battleFixture()
    Object.assign(hero.combat!,{classId:'witch',hexTarget:'  GOBLIN '})
    const targets = () => [...hexedTokens(encounter,table.heroes)]
    expect(targets()).toEqual([2])
    hero.combat!.hexTarget = 'Troll'
    expect(targets()).toEqual([5])
    encounter.enemies[0].name='Troll'
    expect(targets()).toEqual([])
    encounter.enemies[0].effects=[{id:1,name:'Maldição',timing:'scene'}]
    encounter.enemies[1].effects=[{id:1,name:'Hex',timing:'manual'}]
    expect(targets()).toEqual([2,3])
    expect(hexStatuses(encounter,table.heroes).casters.size).toBe(0)
    encounter.enemies[0].effects=[]
    expect(targets()).toEqual([3])
  })

  it('respects disclosure on both ends and never transmits the target string or private spell', () => {
    const { table, encounter, hero } = battleFixture()
    Object.assign(hero.combat!,{classId:'witch',hexTarget:'Goblin'})
    const source=encounter.tokens[0], target=encounter.tokens.find(t=>t.id===2)!
    target.publication={showName:false,visible:true,showConditions:true}
    const scene = (conditions=true) => projectGmScene({encounter,heroes:table.heroes},{...initialGmPresentationSettings,conditions},'pt')
    const visible = () => scene().tokens.filter(t=>t.hexed)
    const eyes = () => scene().tokens.find(t => t.id === source.id)?.hexCaster
    expect(eyes()).toBe(true)
    encounter.hexes = [{heroId: hero.id, enemyId: null, spells: []}]
    expect(eyes()).toBeUndefined()
    encounter.hexes = []
    expect(visible()).toHaveLength(1)
    expect(JSON.stringify(visible())).not.toMatch(/hexTarget|Goblin|burn/)
    expect(scene(false).tokens.some(t=>t.hexed)).toBe(false)
    for (const token of [source,target]) {
      const publication=token.publication
      for (const flag of ['visible','showEffects','showConditions']) {
        token.publication={...publication,[flag]:false}
        expect(visible()).toHaveLength(0)
        expect(eyes()).toBeUndefined()
      }
      token.publication=publication
    }
    encounter.enemies[0].conditions=['invisible']
    expect(visible()).toHaveLength(0)
  })

  it('exposes the rage treatment only for barbarians with a disclosed active condition', () => {
    const { table, encounter, hero } = battleFixture()
    encounter.tokens[0].publication = { visible:true, showConditions:true }
    const scene = () => projectGmScene({encounter,heroes:table.heroes},initialGmPresentationSettings,'pt').tokens[0]
    hero.conditions = ['berserk']
    expect(scene().conditions).toContain('berserk')
    expect(scene().rage).toBeUndefined()
    hero.combat!.classId = 'barbarian'
    expect(scene().rage).toBe(true)
    hero.conditions.push('incapacitated')
    expect(scene().rage).toBeUndefined()
    hero.conditions = ['berserk','invisible']
    expect(scene().rage).toBeUndefined()
    hero.conditions = ['berserk']
    encounter.tokens[0].publication.showConditions = false
    expect(scene().rage).toBeUndefined()
    expect(scene().conditions).toBeUndefined()
  })

  it('publishes the visible Rage accent without private conditions and requires an opt-in for preparation', () => {
    const { table, encounter, hero } = battleFixture()
    const source = encounter.tokens[0]
    source.publication = {visible:true}
    const scene = (combatEffects = true) => projectGmScene({encounter,heroes:table.heroes},
      {...initialGmPresentationSettings, combatEffects},'pt').tokens[0]
    hero.combat!.classId = 'barbarian'
    hero.conditions = ['berserk']
    expect(scene().rage).toBe(true)
    expect(scene().conditions).toBeUndefined()
    expect(scene(false).rage).toBeUndefined()
    hero.combat!.sprite = {ancestry:'draken'}
    hero.combat!.breathPrepared = true
    expect(scene().breathReady).toBeUndefined()
    source.publication.showConditions = true
    expect(scene().breathReady).toBe(true)
    source.publication.showEffects = false
    expect(scene().breathReady).toBeUndefined()
    source.publication.showEffects = true
    hero.hp = 0
    expect(scene().rage).toBeUndefined()
    expect(scene().breathReady).toBeUndefined()
  })

  it('identifies actions without changing the saved equipment or including its keys', () => {
    const combat = battleFixture().hero.combat!
    combat.loadout={left:'weapon:dagger|1|1h',right:'weapon:shortsword|1|1h'}
    combat.sprite={ancestry:'human',left:'knife',right:'sword'}
    const saved = JSON.stringify(combat)
    const cue = (name:string, weapon:string, id='weapon-1') =>
      gestureCue({kind:'melee',names:[name,name],weapon,id},combat)
    expect(cue('Dagger','dagger-1')).toEqual({hand:'left',gesture:'swing'})
    expect(cue('Sword','shortsword-1')).toEqual({hand:'right',gesture:'swing'})
    expect(cue('Dagger','dagger-1','throw-0')).toEqual({hand:'left',gesture:'throw'})
    expect(cue('Deck','playing-cards-1','throw-0').gesture).toBe('card')
    expect(cue('Organic Maul','','bully-2').gesture).toBe('bully')
    expect(JSON.stringify(combat)).toBe(saved)
  })
})
