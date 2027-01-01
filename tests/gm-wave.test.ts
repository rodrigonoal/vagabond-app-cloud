import { expect, it } from 'vitest'
import { lightningEnd, spellWave, wavePlan } from '../apps/web/src/sheet/gm-wave'

const flat = { shift: () => 0, pitch: 1 }
const origin = { x: 2, y: 2 }
const square = Array.from({ length: 9 }, (_, i) => ({ x: 1 + (i % 3), y: 1 + Math.floor(i / 3) }))

it('keeps the inner, outer and detached cube borders without seams between adjacent cells', () => {
  const cells = square.filter(point => point.x !== 2 || point.y !== 2).concat({x:6,y:6})
  const { tiles } = spellWave({shape:'cube',origin,cells},flat)
  expect(tiles).toHaveLength(9)
  expect(tiles.flatMap(tile => tile.sides)).toHaveLength(12 + 4 + 4)
  expect(tiles.every(tile => tile.delay === 0)).toBe(true)
  expect(tiles.some(tile => tile.x === 2.5 && tile.y === 2.5)).toBe(false)
})

it('sweeps widened lanes together, including empty elevated cells', () => {
  const cells = [3,4,5].flatMap(x => [1,2,3].map(y => ({x,y})))
  const {tiles} = spellWave({shape:'line',origin,cells},{pitch:.58,shift:point => point.x === 5 ? 1 : 0})
  expect(tiles.map(tile=>tile.delay)).toEqual([80,80,80,160,160,160,240,240,240])
  expect(tiles[7].y).toBeCloseTo(1.5*.58)
  expect(tiles[4].intensity).toBeGreaterThan(tiles[3].intensity)
  expect(tiles[4].intensity).toBe(tiles[7].intensity)
})

it('fades from the field center independently of projection and elevation', () => {
  for (const shape of ['sphere', 'cube', 'aura'] as const) {
    const field = { shape, origin: shape === 'cube' ? square[0] : origin, cells: square }
    const values = spellWave(field, flat).tiles.map(tile => tile.intensity)
    expect(values).toEqual(spellWave(field, { pitch: .58, shift: point => point.x }).tiles.map(tile => tile.intensity))
    expect(Math.max(...values)).toBe(1)
    expect(Math.min(...values)).toBeGreaterThan(0)
    expect(Math.min(...values)).toBeLessThan(.5)
    expect(new Set(values).size).toBe(3)
  }
})

it('carries shock down the central lane without jumping gaps in the disclosed field', () => {
  const cells = [3,4,5,7,8].flatMap(x => [1,2,3].map(y => ({x,y})))
  const field = { shape: 'line' as const, origin, cells }
  const layout = spellWave(field, flat)
  expect(lightningEnd(field, layout)).toMatchObject({ x: 5.5, y: 2.5 })
})

it('composes one cast over a square without moving, reordering or dropping targets', () => {
  const cells = structuredClone(square)
  const effect = { shape: 'sphere' as const, cells, origin }
  const result = wavePlan(effect, flat)
  expect(cells).toEqual(square)
  expect(result.plan.length).toBeLessThan(cells.length)
  expect(result.plan.filter((p) => p.primary)).toMatchObject([{ x: 2.5, y: 2.5, start: 0 }])
  expect(wavePlan(effect, flat)).toEqual(result)
})

it('anchors every eruption to disclosed terrain and projects elevation once', () => {
  const cells = square.filter(({ x, y }) => x !== 2 || y !== 2)
  const { plan } = wavePlan({ shape: 'cube', cells, origin }, flat)
  for (const point of plan) expect(cells).toContainEqual({ x: point.x - 0.5, y: point.y - 0.5 })
  const glyph = wavePlan({ shape: 'glyph', origin, cells: [origin] }, { shift: () => 1.18, pitch: 0.58 })
  expect(glyph.plan[0].y).toBeCloseTo((2.5 - 1.18) * 0.58)
})

it('leaves cover between connected spans and terminates on the far side', () => {
  const cells = [3, 4, 5, 7, 8, 9].map((x) => ({ x, y: 2 }))
  const { spans, plan } = wavePlan({ shape: 'line', origin, cells }, flat)
  expect(spans).toHaveLength(2)
  expect(spans[0].x + spans[0].length / 2).toBeLessThan(6.5)
  expect(spans[1].x - spans[1].length / 2).toBeGreaterThan(6.5)
  expect(spans[0].start).toBeLessThan(spans[1].start)
  expect(plan.at(-1)).toMatchObject({ x: 9.5, primary: true })
  const reverse = wavePlan({ shape: 'wall', origin: { x: 10, y: 2 }, cells }, flat)
  expect(reverse.spans[0].angle).toBeCloseTo(Math.PI)
  expect(reverse.spans[0].x).toBeGreaterThan(reverse.spans[1].x)
})

it('grows a cone away from its source and keeps the interior of a moving aura open', () => {
  const cells = square.map(({ x, y }) => ({ x: x + 2, y }))
  const { plan } = wavePlan({ shape: 'cone', cells, origin }, flat)
  expect(plan.length).toBeGreaterThan(1)
  expect(Math.min(...plan.map((p) => p.start))).toBeLessThan(Math.max(...plan.map((p) => p.start)))
  const wide = Array.from({ length: 64 * 64 }, (_, i) => ({ x: i % 64, y: Math.floor(i / 64) }))
  const aura = wavePlan({ shape: 'aura', origin: { x: 31, y: 31 }, cells: wide }, flat)
  expect(aura.plan.length).toBeLessThan(90)
  expect(aura.plan.every((c) => c.distance > 20)).toBe(true)
  expect(new Set(aura.plan.map((c) => c.start)).size).toBeGreaterThan(1)
})

it('centers a large actor aura even with one edge cut off, keeping relief samples on cells', () => {
  const cells = square.slice(3)
  const field = { shape: 'aura' as const, origin, cells }
  const layout = spellWave(field, { pitch: .6, shift: p => {
    expect(Number.isInteger(p.x) && Number.isInteger(p.y)).toBe(true)
    return 0
  } }, { ...origin, width: 2, height: 2 })
  expect(layout.ox).toBe(3)
  expect(layout.oy).toBeCloseTo(1.8)
  expect(layout.tiles).toHaveLength(cells.length)
  const intensity = (cell: number) => layout.tiles[layout.points.findIndex(p => p.index === cell)].intensity
  expect(intensity(1)).toBeCloseTo(intensity(5))
  expect(intensity(1)).toBeGreaterThan(intensity(0))
  expect(spellWave(field, flat, { x: 5, y: 1, width: 2 }).ox).toBe(2.5)
})
