import { expect, it } from 'vitest'
import { reliefIndex, type GmReliefCell } from '@vagabond/domain/gm-relief'
import { fracture, span, rise, paintCut, paintRise } from '../apps/web/src/sheet/gm-cutaway'

const cell = (x: number, y: number, level = -1): GmReliefCell => ({
  x,
  y,
  level,
  walkable: true,
  material: 'sand',
  rim: 'climb',
})
const bitmap = (width: number, height: number, color = 0) =>
  ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4).fill(color),
  }) as ImageData

it('keeps the core of every hazard and opens every internal edge independent of relief order', () => {
  const cells = [cell(11, 11), cell(12, 11, -2), cell(12, 12, -2)]
  const at = reliefIndex(cells)
  const [a, b, c] = cells.map((t) => fracture(t, at))
  for (const s of [a, b, c]) expect(s.distance(24, 14)).toBeGreaterThan(1)
  expect(a.distance(span - 1, 14)).toBeGreaterThan(1)
  expect(b.distance(0, 14)).toBeGreaterThan(1)
  expect(b.distance(24, rise - 1)).toBeGreaterThan(1)
  expect(c.distance(24, 0)).toBeGreaterThan(1)
  expect(a.distance(0, 0)).toBeLessThan(0)
  expect(a.distance(24, rise - 1)).toBeLessThanOrEqual(0)
  expect(a.back).toEqual(fracture(cells[0], reliefIndex([...cells].reverse())).back)
})

it('keeps the opening within its footprint, with visible wall, shadow and a darker floor for deep holes', () => {
  const face = bitmap(128, 40, 205),
    floor = bitmap(96, 96, 164)
  const sample = (level: number, walkable: boolean) => {
    const dest = bitmap(span * 2, rise)
    const c = { ...cell(0, 0, level), walkable }
    paintCut(dest, c, reliefIndex([c]), 0, 0, face, floor, () => (level === -2 ? -0.69 : -0.42))
    for (let y = 0; y < rise; y++)
      expect(dest.data.slice((y * 2 + 1) * span * 4, (y + 1) * span * 8).some(Boolean)).toBe(false)
    return (y: number) => dest.data[(y * span * 2 + 24) * 4]
  }
  const low = sample(-1, true),
    deep = sample(-2, true),
    gap = sample(-2, false)
  expect(low(7)).toBeGreaterThan(low(16))
  expect(low(20)).toBeGreaterThan(deep(20))
  expect(deep(20)).toBeGreaterThan(gap(20))
})

it('renders a raised crest with an exposed face and a short translucent contact shadow', () => {
  const dest = bitmap(span, 3 * rise)
  const c = cell(0, 1, 1)
  paintRise(dest, c, reliefIndex([c]), 0, 0, bitmap(128, 40, 200), bitmap(96, 96, 80), (p) => (p.y === 1 ? 0.36 : 0))
  const alpha = (y: number) => dest.data[(y * span + 24) * 4 + 3]
  expect(alpha(0)).toBe(0)
  expect(alpha(rise)).toBe(255)
  expect(alpha(2 * rise - 2)).toBe(255)
  expect(alpha(2 * rise)).toBeGreaterThan(0)
  expect(alpha(2 * rise + 7)).toBe(0)
})

it('projects continuous cool shadows south-east, longer at greater heights and separated from the deck', () => {
  const project = (level: number, material: GmReliefCell['material'], host: 'snow' | 'grass' | 'wood') => {
    const cells = [1, 2, 3].map((x) => ({ ...cell(x, 3, level), material }))
    const dest = bitmap(span * 6, rise * 7)
    const at = reliefIndex(cells)
    const shift = (p: { x: number; y: number }) => ((at(p.x, p.y)?.level ?? 0) * 0.4 * span) / rise
    for (const c of cells) {
      paintRise(dest, c, at, 0, 0, bitmap(128, 40, 200), bitmap(96, 96, 80), shift, host)
    }
    return (x: number, y: number, channel = 3) => dest.data[((y + 4 * rise) * dest.width + x) * 4 + channel]
  }
  const low = project(1, 'stone', 'snow')
  const high = project(2, 'stone', 'grass')
  const bridge = project(1, 'bridge', 'wood')
  const edge = 4 * span
  for (let x = span + 12; x < edge + 9; x++) expect(low(x, 3)).toBeGreaterThan(0)
  expect(low(edge + 18, 0)).toBe(0)
  expect(high(edge + 18, 0)).toBeGreaterThan(0)
  expect(low(edge + 2, 0, 2)).toBeGreaterThan(low(edge + 2, 0, 0))
  expect(high(edge + 2, 0, 1)).toBeGreaterThan(high(edge + 2, 0, 0))
  const middle = Math.floor(span * 2.5)
  expect(low(middle, -6)).toBe(255)
  expect(bridge(middle, -6)).toBeLessThan(100)
  expect(bridge(middle, -6)).toBeGreaterThan(0)
  expect(bridge(middle - span, -6)).toBe(255)
})
