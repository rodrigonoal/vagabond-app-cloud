import { expect, test } from 'vitest'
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
