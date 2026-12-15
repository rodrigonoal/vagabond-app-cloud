import { expect, test } from 'vitest'
import { gmScenery, sceneryDraft } from '../packages/domain/src/gm-scenery'
import { gmMovementCells, gmParticipantMovement, gmSquareVisibility } from '../packages/domain/src/gm-movement'
import { splitCloudDesk, restoreCloudDesk } from '../packages/domain/src/gm-cloud'
import { encounterSnapshot, gmBackup, readGmBackup, gmSurfaces, isGmEncounter, newEncounter } from '../packages/domain/src/gm-table'
import { groundStyle, sceneDepth } from '../apps/web/src/sheet/gm-environment'
import { presentationFixture } from './fixtures/gm-presentation'

test('legacy boards and uploads remain untextured', () => {
  const legacy = newEncounter(1)
  expect(isGmEncounter(legacy)).toBe(true)
  expect(groundStyle(legacy)).toBeUndefined()
  expect(isGmEncounter({ ...legacy, surface: 'unknown' })).toBe(false)
  for (const surface of gmSurfaces) {
    expect(isGmEncounter({ ...legacy, surface })).toBe(true)
    expect(groundStyle({ ...presentationFixture().encounter, surface })).toBeUndefined()
    expect(groundStyle({ surface, grid: { mode: 'hex', hexKm: 1 } })).toBeUndefined()
  }
})
test('depth follows the last occupied row and keeps actors visible on shared squares', () => {
  expect(sceneDepth(2, 1, 'hero')).toBeLessThan(sceneDepth(3, 1, 'object'))
  expect(sceneDepth(2, 2, 'enemy')).toBeGreaterThan(sceneDepth(3, 1, 'object'))
  expect(sceneDepth(0, 30, 'enemy')).toBeLessThan(70)
})

test('canopies and mirrors do not change tactical geometry or line of sight', () => {
  const tree = { ...sceneryDraft('oak'), id: 1, x: 2, y: 2, mirrored: true }
  const board = { ...newEncounter(1), tokens: [tree] }
  expect(isGmEncounter(board)).toBe(true)
  expect(isGmEncounter({ ...board, tokens: [{ ...tree, scenery: '../missing' }] })).toBe(false)
  expect(gmScenery.oak.overflow.left).toBeGreaterThan(.5)
  const left = { x: 0, y: 2 }, right = { x: 4, y: 2 }
  expect(gmSquareVisibility(board)(left, right)).toBe(true)
  const wall = gmSquareVisibility({ ...board, tokens: [{ ...tree, terrain: 'wall' }] })
  expect(wall(left, right)).toBe(false)
  expect(wall({ x: 0, y: 1 }, { x: 4, y: 1 })).toBe(true)
})

test('a narrow doorway admits a single figure and sight, but excludes a wide body until widened', () => {
  const { encounter, hero } = presentationFixture()
  const actor = { ...encounter.tokens[0], x: 1, y: 1 }
  const wall = { ...encounter.tokens[3], symbol: 'wall' as const, terrain: 'wall' as const, x: 2, y: 0 }
  const gate = { ...wall, id: 8, y: 1, symbol: 'door' as const, terrain: undefined, door: 'open' as const }
  const south = { ...wall, id: 9, y: 2, height: encounter.rows - 2 }
  const board = { ...encounter, tokens: [actor, wall, gate, south] }
  const movement = { ...gmParticipantMovement(actor, hero), remaining: 30, prone: false }
  const reachable = (height: number) => gmMovementCells(board, { ...actor, height }, movement, [hero])
    .some(cell => cell.x === 3 && cell.y === 1)
  expect(gmSquareVisibility(board)(actor, { x: 3, y: 1 })).toBe(true)
  expect(reachable(1)).toBe(true)
  expect(reachable(2)).toBe(false)
  board.tokens = [actor, wall, { ...gate, door: 'closed', terrain: 'wall' }, south]
  expect(gmSquareVisibility(board)(actor, { x: 3, y: 1 })).toBe(false)
  expect(reachable(1)).toBe(false)
  board.tokens = [actor, wall, { ...gate, height: 2 }, { ...south, y: 3, height: encounter.rows - 3 }]
  expect(reachable(2)).toBe(true)
})

test('campaign split, backup and import preserve the prepared and current scene independently', () => {
  const { table, encounter } = presentationFixture()
  delete encounter.underlay
  encounter.surface = 'cobblestone'
  encounter.tokens.push({ ...sceneryDraft('log'), id: 8, x: 7, y: 1, mirrored: true, terrain: 'difficult' })
  encounter.prepared = encounterSnapshot(encounter)
  encounter.tokens = encounter.tokens.map(item => item.id === 8 ? { ...item, mirrored: false, x: 3 } : item)
  encounter.surface = 'stone'
  const backup = readGmBackup(gmBackup(table))
  const cloud = restoreCloudDesk(JSON.parse(JSON.stringify(splitCloudDesk(table))))
  for (const restored of [backup, cloud]) {
    expect(restored?.sessions[0].encounters[0]).toEqual(encounter)
    expect(restored?.sessions[0].encounters[0].prepared?.surface).toBe('cobblestone')
    expect(restored?.sessions[0].encounters[0].prepared?.tokens.at(-1)).toMatchObject({ mirrored: true, x: 7 })
  }
})
