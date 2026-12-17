import { projectedArea } from '../apps/web/src/battlefield/area'
import { routeClocks, sampleRoute } from '../apps/web/src/battlefield/motion'
import { describe, expect, it } from 'vitest'
import { project, unproject, zoomAt } from '../apps/web/src/battlefield/projection'
import { gmCellAt } from '@vagabond/domain/gm-grid'

describe('battlefield camera', () => {
  for (const zoom of [0.5, 0.65, 1, 1.5, 2.5])
    it('preserves the tactical cell at ' + zoom, () => {
      const initial = { left: -102.5, top: 79.375, cell: 53, pitch: 0.58 }
      const anchor = { x: 7.25, y: 9.75 }
      const pointer = project(initial, anchor)
      const result = zoomAt(initial, pointer, initial.cell * zoom)
      expect(gmCellAt(unproject(result, pointer), false)).toEqual({ x: 7, y: 9 })
      expect(project(result, anchor).x).toBeCloseTo(pointer.x)
      expect(project(result, anchor).y).toBeCloseTo(pointer.y)
    })
})

it('follows validated corners and projected height without cutting across a wall', () => {
  const steps = [
    { x: -1, y: -0.58, row: 2, time: 0, depth: 0, lip: 0, offset: 0 },
    { x: 0, y: -0.58, row: 2, time: 135, depth: 0, lip: 0, offset: 0.5 },
    { x: 0, y: 0, row: 3, time: 270, depth: 0.17, lip: 0, offset: 1 },
  ]
  expect(sampleRoute(steps, 0.25)).toMatchObject({ x: -0.5, y: -0.58, direction: 1 })
  expect(sampleRoute(steps, 0.75)).toMatchObject({ x: 0, y: -0.29, depth: -0.085, row: 2.5 })
  expect(sampleRoute(steps, 1)).toMatchObject({ x: 0, y: 0, depth: 0 })
})

it('projects directional templates from the elevated edge of the origin cell', () => {
  const area = { tool: 'cone' as const, origin: { x: 1, y: 3 }, steps: 2, widthSteps: 1, heightSteps: 1 }
  const ground = { pitch: 0.58, shift: () => 0.5 }
  expect(projectedArea(area, ground)).toBeUndefined()
  const shape = projectedArea({ ...area, end: { x: 5, y: 3 } }, ground)
  expect(shape?.points?.slice(0, 2)).toEqual([2, 3 * 0.58])
  expect(projectedArea({ ...area, tool: 'sphere' }, ground)).toMatchObject({ x: 1.5, y: 3 * 0.58, round: true })
})

it('keeps staggered torch routes on their individual animation clocks', () => {
  const moving = (id: number, progress: number, duration: number) => ({
    id,
    samples: [],
    animation: { effect: { getComputedTiming: () => ({ progress, duration }) } } as Animation,
  })
  const early = moving(2, 0.75, 400)
  const late = moving(9, 0, 500)
  const clocks = routeClocks([early, late])
  expect(clocks.timeline).toBe(late.animation)
  expect(clocks.sample(early, 0)).toBe(0.75)
  expect(clocks.sample(early, 0.1)).toBe(0.875)
  expect(clocks.sample(early, 0.5)).toBe(1)
  expect(clocks.sample(late, 0.5)).toBe(0.5)
})
