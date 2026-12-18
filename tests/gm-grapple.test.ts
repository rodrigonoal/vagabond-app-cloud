import { describe, it, expect } from 'vitest'
import { actorAttachments, changeGrapple, reconcileGrapples } from '@vagabond/domain/gm-grapple'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { gmReliefMove, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmApplyResolution, newGmResolution } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { board, bullyTable, grip } from './fixtures/gm-bully'

describe('Ordinary grappling · Alpha 5 p. 13', () => {
  it('distinguishes distant holds from adjacent contact, wielding and pulls', () => {
    const table = bullyTable(), actor = table.heroes[0].combat!
    actor.perks = []
    board(table).tokens[1].x = 5
    expect(grip(table, 'grapple')).toBe(table)
    actor.attacks.push({names:['Chicote', 'Whip'], grapple:true, range:10, damage:'d4'})
    const held = grip(table, 'grapple')
    const links = () => actorAttachments(board(held), held.heroes)
    expect(links().get(2)).toEqual({parent:1, pose:'reach'})
    expect(board(held).tokens[1].x).toBe(5)
    expect(grip(held, 'wield')).toBe(held)
    board(held).tokens[1].x = 4
    expect(links().get(2)).toEqual({parent:1, pose:'grapple'})
    board(held).tokens[1].x = 6
    expect(board(reconcileGrapples(held)).enemies[0].conditions).toEqual([])
  })

  it('does not charge extra for a smaller captive without Bully', () => {
    const table = bullyTable()
    table.heroes[0].combat!.perks = []
    for (const size of ['small','medium','large'] as const) {
      board(table).tokens[1].size = size
      const encounter = board(grip(table,'grapple'))
      expect(gmReliefMove(encounter, encounter.tokens[0], {x:3, y:4}, table.heroes).cost).toBe(size === 'small' ? 5 : 10)
    }
  })

  it('links only confirmed physical holds, leaving webs separate', () => {
    const table = bullyTable()
    const action: GmTacticalAction = {id:'hold', names:['Mordida','Bite'], kind:'melee', save:'reflex', procedure:'2 (d4) and Restrained'}
    const draft = newGmResolution(action,'hold')
    Object.assign(draft,{ target:{type:'hero',id:1,name:'Vera'}, rawDamage:2, outcome:'fail' })
    board(table).enemies[0].pendingResolution = draft
    const resolve = () => gmApplyResolution(table, 1, 1, 1, draft, action)
    const held = resolve()
    expect(board(held).tokens[0].grapple).toEqual({by:2, imposed:true})
    expect(changeGrapple(held,1,1,{by:2,target:1,mode:'release'}).heroes[0].conditions).toEqual([])
    action.names = ['Teia','Web']
    expect(resolve().heroes[0].conditions).toContain('restrained')
    expect(board(resolve()).tokens[0].grapple).toBeUndefined()
  })

  it('keeps an enemy hold through a save, projects only public links and restores half Speed on escape', () => {
    const table = bullyTable()
    table.heroes[0].speed = 12
    table.heroes[0].conditions = ['restrained']
    expect(actorAttachments(board(table), table.heroes).size).toBe(0)
    table.heroes[0].conditions = []
    const held = changeGrapple(table, 1, 1, { by:2, target:1, mode:'grapple' })
    const restored = readGmBackup(gmBackup(held))!
    const encounter = board(restored)
    const scene = () => projectGmScene({encounter,heroes:restored.heroes}, initialGmPresentationSettings, 'pt')
    expect(scene().tokens.find(t=>t.id===1)?.attachment).toEqual({parent:2,pose:'grapple'})
    encounter.tokens[1].publication = {visible:false}
    expect(scene().tokens.some(t=>t.attachment)).toBe(false)
    expect(gmParticipantMovement(encounter.tokens[0], restored.heroes[0]).remaining).toBe(0)
    const free = changeGrapple(restored, 1, 1, { by:2, target:1, mode:'escape' })
    expect(gmParticipantMovement(board(free).tokens[0], free.heroes[0]).remaining).toBe(15)
    expect(actorAttachments(board(free), free.heroes).size).toBe(0)
  })
})
