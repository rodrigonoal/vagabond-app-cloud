import { describe, it, expect } from 'vitest'
import { currentGrapple, grapplePair, wieldedBeing, bullyAction, reconcileGrapples } from '@vagabond/domain/gm-grapple'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'
import { gmReliefMove } from '@vagabond/domain/gm-movement'
import { gmApplyResolution, newGmResolution } from '@vagabond/domain/gm-resolution'
import { startStrike, planStrike, reviewStrike } from '@vagabond/domain/gm-offense'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { board, bullyTable, grip } from './fixtures/gm-bully'

function setup() {
  const table = grip(grip(bullyTable(), 'grapple'), 'wield')
  const encounter = board(table)
  const { heroes } = table
  const get = () => wieldedBeing(encounter, heroes, 1)
  const attack = bullyAction(heroes[0], encounter.tokens[1])
  const strike = startStrike({ type: 'hero', id: 1 }, attack, 'touch', heroes[0])
  strike.targets.push({ type: 'creature', id: 2, name: 'Alvo' })
  return { table, heroes, encounter, get, strike }
}

describe('Bully · Alpha 5 p. 67', () => {
  it('distinguishes favor, dragging and deliberate wielding without moving either footprint', () => {
    const table = bullyTable(), encounter = board(table)
    const pair = () => grapplePair(encounter, table.heroes, 1, 2)
    expect(pair()?.favored).toBe(false)
    encounter.tokens[1].size = 'small'
    expect(pair()?.favored).toBe(true)
    expect(grip(table, 'wield')).toBe(table)
    const held = encounter.tokens[1]
    held.size = 'huge'
    expect(pair()).toBeUndefined()
    held.size = 'large'
    expect(pair()?.canWield).toBe(false)
    const dragged = grip(table, 'grapple')
    expect(grip(dragged, 'wield')).toBe(dragged)
    held.size = 'medium'
    const grappled = grip(table, 'grapple')
    expect(currentGrapple(board(grappled), table.heroes, 1)?.favored).toBe(false)
    expect(wieldedBeing(board(grappled), table.heroes, 1)).toBeUndefined()
    const lifted = grip(grappled, 'wield')
    const after = board(lifted)
    expect(gmReliefMove(after, after.tokens[0], { x: 3, y: 4 }, table.heroes).cost).toBe(10)
    expect(after.tokens[1]).toMatchObject({x: 4, y: 3, grapple: {by: 1, wielded:true}})
    expect(board(readGmBackup(gmBackup(lifted))!).tokens).toEqual(after.tokens)
    expect(board(grip(lifted, 'release')).tokens).toEqual(encounter.tokens)
    table.heroes[0].combat!.perks = []
    expect(pair()).toMatchObject({ canWield: false, favored: false })
  })

  it('applies one reported hit to two independent defenses, never double commits and keeps the grip', () => {
    const { strike, table, encounter, heroes } = setup()
    const preview = () => reviewStrike(encounter, heroes, strike)
    const plan = () => planStrike(table, 1, encounter, strike)
    expect(preview()?.weapon).toMatchObject({ difficulty: 9, damage: 'd4', defense: 9 })
    expect(plan()).toBeUndefined()
    strike.roll = 9
    expect(plan()).toBeUndefined()
    strike.parts[0].raw = 4
    const hit = plan()!
    expect(board(hit.next).enemies.map(e => e.hp)).toEqual([7, 6])
    expect(hit.effects).toEqual([{attacker:1, targets:[3, 2], damageType:'blunt', result:'damage', cues:['armor','bully']}])
    expect(wieldedBeing(board(hit.next), hit.next.heroes, 1)).toBeDefined()
    expect(hit.apply(hit.next)).toBe(hit.next)
    strike.roll = 4
    const miss = plan()!
    expect(miss.effects).toEqual([{attacker:1, targets:[3], damageType:'blunt', result:'miss'}])
    expect(board(miss.next).enemies.map(e => e.hp)).toEqual([9, 9])
    strike.roll = 18
    strike.parts[0].raw = 12
    expect(board(plan()!.next).tokens[1].grapple).toBeUndefined()
    strike.targets[0].id = 1
    expect(plan()).toBeUndefined()
  })

  it('requires an eligible guard and actual reduction, taking full damage even through armor', () => {
    const { table, encounter } = setup()
    const action: GmTacticalAction = {id:'club',names:['Clava','Club'],kind:'melee',save:'reflex',procedure:'1d6 Blunt damage'}
    const draft = newGmResolution(action,'guard')
    Object.assign(draft,{ target:{type:'hero',id:1,name:'Vera'}, defense:'guard', bullyGuard:2, rawDamage:6, reduction:3, outcome:'pass' })
    encounter.enemies[1].pendingResolution = draft
    const resolve = () => gmApplyResolution(table, 1, 1, 2, draft, action)
    expect(board(resolve()).enemies[0].hp).toBe(3)
    draft.outcome = 'fail'
    expect(board(resolve()).enemies[0].hp).toBe(9)
    draft.outcome = 'pass'
    draft.reduction = 0
    expect(board(resolve()).enemies[0].hp).toBe(9)
    action.save = 'will'
    expect(resolve()).toBe(table)
    action.save = 'reflex'
    draft.bullyGuard = 8
    expect(resolve()).toBe(table)
  })

  it('projects only visible links, breaks on loss of restraint, death or lost reach and preserves prior restraint', () => {
    const {table, heroes, encounter} = setup()
    const scene = () => projectGmScene({encounter,heroes}, initialGmPresentationSettings, 'pt')
    expect(scene().tokens.find(t=>t.id===2)?.attachment).toEqual({parent:1,pose:'two-handed'})
    encounter.tokens[0].publication = {visible:false}
    expect(scene().tokens.some(t=>t.attachment)).toBe(false)
    expect(scene().tokens.some(t=>t.id===2)).toBe(true)
    encounter.tokens[1].x = 8
    expect(board(reconcileGrapples(table)).enemies[0].conditions).toEqual([])
    encounter.tokens[1].x = 4
    encounter.enemies[0].conditions = []
    expect(board(reconcileGrapples(table)).tokens[1].grapple).toBeUndefined()
    const free = bullyTable()
    board(free).enemies[0].conditions = ['restrained']
    const held = grip(free, 'grapple')
    held.heroes[0].hp = 0
    expect(board(reconcileGrapples(held)).enemies[0].conditions).toEqual(['restrained'])
  })
})
