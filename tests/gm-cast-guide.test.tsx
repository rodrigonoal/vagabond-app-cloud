// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { GmCastGuide } from '../apps/web/src/sheet/GmCastGuide'
import { projectGround } from '../apps/web/src/sheet/GmRelief'

afterEach(cleanup)

const origin = { x: 1, y: 3 }
const area = { origin, end: { x: 7, y: 3 }, steps: 0, widthSteps: 0, heightSteps: 0 }
const ground = projectGround([{ ...origin, level: 1, material: 'rock', rim: 'climb', walkable: true }], .5)

it('keeps the elevated public cone and line on the cell edge, with only the supplied recipients', () => {
  const marks = [{ x: 3, y: 3, width: 2, height: 2 }]
  const { container, rerender } = render(<GmCastGuide ground={ground} hex={false} cast={{ area: { ...area, tool: 'cone' }, marks }} />)
  const points = () => container.querySelector('polygon')?.getAttribute('points')?.split(' ').map(Number)
  const target = () => container.querySelector('[data-recipient]')
  expect(points()).toEqual([2, 1.35, 5, 2.1, 5, expect.closeTo(.6)])
  expect(container.querySelectorAll('[data-recipient]')).toHaveLength(1)
  expect(target()?.getAttribute('cx')).toBe('4')
  expect(target()?.getAttribute('rx')).toBe('0.84')
  rerender(<GmCastGuide ground={ground} hex={false} cast={{ area: { ...area, tool: 'line', widthSteps: 1 }, marks: [] }} />)
  expect(points()).toEqual([2, expect.closeTo(.85), 2, 1.85, 8, 1.85, 8, expect.closeTo(.85)])
  expect(target()).toBeNull()
  rerender(<GmCastGuide ground={ground} hex={false} cast={{ marks }} />)
  expect(points()).toBeUndefined()
  expect(container.querySelectorAll('ellipse')).toHaveLength(1)
  rerender(<GmCastGuide ground={ground} hex={false} cast={{ marks: [] }} />)
  expect(container.firstChild).toBeNull()
})

it('projects tilted round areas, follows a changed aura origin and preserves nonadjacent cubes', () => {
  const round = (tool: 'sphere' | 'aura', x: number) => <GmCastGuide ground={ground} hex={false}
    cast={{ area: { ...area, tool, origin: { x, y: 3 } }, marks: [] }} />
  const { container, rerender } = render(round('sphere', 1))
  const ellipse = () => container.querySelector('ellipse')!
  expect(ellipse().getAttribute('cy')).toBe('1.35')
  expect(ellipse().getAttribute('ry')).toBe('0.5')
  rerender(round('aura', 2))
  expect(ellipse().getAttribute('cx')).toBe('2.5')
  expect(ellipse().getAttribute('rx')).toBe('2')
  rerender(round('aura', 3))
  expect(ellipse().getAttribute('cx')).toBe('3.5')
  rerender(<GmCastGuide ground={ground} hex={false}
    cast={{ area: { ...area, tool: 'cube', steps: 1 }, cubes: [origin, { x: 6, y: 4 }], marks: [] }} />)
  expect(Array.from(container.querySelectorAll('rect'), r => [r.getAttribute('x'), r.getAttribute('y')]))
    .toEqual([['1', '1.1'], ['6', '2']])
  rerender(<GmCastGuide ground={ground} hex={false} cast={{ area: { ...area, tool: 'glyph' }, marks: [] }} />)
  expect(container.querySelector('rect')?.getAttribute('width')).toBe('1')
})
