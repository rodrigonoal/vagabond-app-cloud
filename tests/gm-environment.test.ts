import { expect, test } from 'vitest'
import { gmScenery, sceneryDraft } from '../packages/domain/src/gm-scenery'
import { gmSquareVisibility } from '../packages/domain/src/gm-movement'
import { gmSurfaces, isGmEncounter, newEncounter } from '../packages/domain/src/gm-table'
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
