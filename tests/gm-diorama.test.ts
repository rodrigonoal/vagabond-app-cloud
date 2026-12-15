import { expect, test } from 'vitest'
import { tavernEncounter } from '../apps/web/src/sheet/gm-tavern'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement, gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { encounterSnapshot, isGmEncounter } from '@vagabond/domain/gm-table'

test('the tavern is a deterministic ordinary encounter with room for four large heroes', () => {
  const centaur = gmRepresentativeHeroes()[2]
  const heroes = [7,11,13,16].map(id => ({ ...centaur, id }))
  const board = tavernEncounter(3, heroes, true)
  expect(isGmEncounter(board)).toBe(true)
  expect(board).toEqual(tavernEncounter(3, heroes, true))
  expect(board.prepared).toEqual(encounterSnapshot(board))
  expect(board.heroIds).toEqual([7,11,13,16])
  expect(board.enemies.map(enemy => enemy.profileId)).toEqual(['bandit','thug','archer'])
  for (const [i, token] of board.tokens.entries()) {
    expect(board.tokens.slice(i+1).some(other => gmFootprintsOverlap(token,other))).toBe(false)
    if (token.kind === 'hero') expect(gmFootprintCells(token)).toHaveLength(2)
    if (token.kind === 'object') continue
    const hero = heroes.find(h => h.id === token.heroId)
    const enemy = board.enemies.find(e => e.id === token.enemyId)
    const movement = { ...gmParticipantMovement(token,hero,enemy), remaining:30 }
    expect(gmMovementCells(board,token,movement,heroes).length).toBeGreaterThan(0)
  }
})

test('the bar blocks movement and sight, the door and central aisle stay open', () => {
  const heroes = gmRepresentativeHeroes()
  const board = tavernEncounter(1,heroes,false)
  const sees = gmSquareVisibility(board)
  expect(sees({x:9,y:2},{x:9,y:4})).toBe(false)
  expect(sees({x:6,y:10},{x:6,y:2})).toBe(true)
  const hero = board.tokens.find(t => t.heroId === 2)!
  const reach = gmMovementCells(board,hero,{...gmParticipantMovement(hero,heroes[1]),remaining:60},heroes)
  for (const y of [2,3,4,5,6,7,9,10]) expect(reach.some(p=>p.x===6 && p.y===y)).toBe(true)
  expect(reach.some(p=>p.x===9 && p.y===3)).toBe(false)
  expect(reach.some(p=>p.x===2 && p.y===3)).toBe(true)
})
