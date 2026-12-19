import { describe, expect, it } from 'vitest'
import { illumination } from '@vagabond/domain/gm-lights'
import { reliefIndex, type GmRelief } from '@vagabond/domain/gm-relief'
import type { GmSurface, GmToken } from '@vagabond/domain/gm-table'
import { density, LampVisibility, paintLightFilm } from '../apps/web/src/sheet/gm-light-film'
import { castShadow, visualLights, type CastLamp } from '../apps/web/src/sheet/gm-light-model'

const lamp: GmToken = {
  id: 1,
  kind: 'object',
  name: '',
  color: 'ink',
  symbol: 'box',
  x: 3,
  y: 4,
  lights: [{ id: 'fixture', band: 'near', on: true }],
}
function raster(surface: GmSurface, relief: GmRelief = [], actor = lamp, ambient: 'lit' | 'dark' = 'lit', visibility?: LampVisibility, extra: GmToken[] = []) {
  const columns = 13,
    rows = 9
  const actors = [actor, ...extra]
  const field = illumination(columns, rows, actors, relief, ambient)
  const coverage = JSON.stringify(field)
  const pixels = new Uint8ClampedArray(columns * rows * density * density * 4)
  const at = reliefIndex(relief)
  paintLightFilm(
    {
      visibility,
      actors,
      columns,
      rows,
      surface,
      field,
      ground: {
        at,
        relief,
        shift: (p) => (at(p.x, p.y)?.level ?? 0) * 0.14,
        base: () => 0,
        inverse: (p) => p,
        pitch: 0.6,
      },
      lighting: { ambient, profile: 'tavern', level: 'atmospheric' },
      cold: new Set(),
      decorations: [],
    },
    pixels,
  )
  expect(JSON.stringify(field)).toBe(coverage)
  const read = (x: number, y = 4.5) => {
    const i = 4 * (Math.floor(y * density) * columns * density + Math.floor(x * density))
    return [...pixels.slice(i, i + 4)]
  }
  return Object.assign(read, { pixels })
}
describe('visual lighting', () => {
  it('preserves every light sample across movement, facing, blocker and relief edits', () => {
    const cache = new LampVisibility()
    const wall: GmToken = { ...lamp, id: 3, lights: [], terrain: 'wall', x: 5 }
    const torch: GmToken = { ...lamp, id: 2, x: 8, kind: 'hero', lights: [{ id: 'bullseye-lantern', on: true }] }
    for (const raised of [false, true, false]) {
      const relief: GmRelief = raised ? [{x: 6, y: 4, level: 2, walkable: true, material: 'stone', rim: 'climb'}] : []
      for (const facing of ['east', 'west', 'east'] as const) {
        for (const x of [5, 6, 5]) {
          const actors = [{ ...torch, facing }, { ...wall, x }]
          for (const position of [3, 4, 3]) {
            const render = (visibility?: LampVisibility) => raster('water', relief, { ...lamp, x: position }, 'dark', visibility, actors).pixels
            expect(Buffer.compare(new Uint8Array(render(cache).buffer), new Uint8Array(render().buffer))).toBe(0)
          }
        }
      }
    }
  })
  it('centres a wide fire and follows a carried flame without moving mechanical coverage', () => {
    const hearth = { ...lamp, scenery: 'fireplace' as const, width: 2 }
    const field = illumination(13, 9, [hearth], undefined, 'dark')
    expect(field.emitters[0].origin.x).toBe(3)
    const fire = raster('wood', [], hearth)
    expect(fire(4)[3]).toBeGreaterThan(fire(3.5)[3])
    expect(fire(4)[3]).toBeGreaterThan(fire(4.5)[3])
    const carried: GmToken = { ...lamp, kind: 'hero', facing: 'east', lights: [{ id: 'torch-basic', on: true }] }
    const held = illumination(13, 9, [carried], undefined, 'dark')
    expect(visualLights(held, [carried])[0].x).toBeCloseTo(3.93)
    expect(held.emitters[0].origin).toEqual({ x: 3, y: 4 })
    const torch = raster('wood', [], carried)
    expect(torch(3.93)[3]).toBeGreaterThan(torch(3.1)[3])
  })
  it('falls off through the interior and the final square with no ring', () => {
    const read = raster('stone', [], lamp, 'dark')
    // Composite the translucent film against a fixed neutral floor.
    const brightness = (x: number) => {
      const [r, g, b, a] = read(x)
      return 110 + ((0.21 * r + 0.72 * g + 0.07 * b - 110) * a) / 255
    }
    const samples = [3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5].map(brightness)
    for (let i = 1; i < samples.length; i++) expect(samples[i - 1]).toBeGreaterThan(samples[i])
    expect(read(10.5)).toEqual([9, 13, 42, 150])
  })
  it('keeps projected light continuous on either side of a high ledge', () => {
    for (const level of [2, -2]) {
      const relief: GmRelief = Array.from({ length: 9 }, (_, i) => ({
        x: 2 + (i % 3),
        y: 3 + Math.floor(i / 3),
        level,
        walkable: true,
        material: 'stone',
        rim: 'climb',
      }))
      const read = raster('stone', relief, lamp, 'dark')
      const red = Array.from({ length: 25 }, (_, i) => read(4 + i / density)[0])
      expect(new Set(red).size).toBeGreaterThan(10)
      expect(Math.max(...red.slice(1).map((v, i) => Math.abs(v - red[i])))).toBeLessThan(18)
      expect(read(6)[0]).toBeLessThan(raster('stone', [], lamp, 'dark')(6)[0])
    }
  })
  it('diffuses snow, keeps foliage muted and confines broken reflections to nearby water', () => {
    const alpha = (surface: GmSurface) => raster(surface)(3.5)[3]
    expect(alpha('snow')).toBeGreaterThan(alpha('wood'))
    expect(alpha('wood')).toBeGreaterThan(alpha('stone'))
    expect(alpha('stone')).toBeGreaterThan(alpha('grass'))
    const snow = raster('snow'),
      water = raster('water')
    expect(snow(3.5, 4.49)).toEqual(snow(3.5, 4.51))
    expect(water(3.5)[3]).toBeGreaterThan(alpha('stone'))
    expect(water(7)[3]).toBe(0)
    expect(raster('wood')(3.5)[2]).toBeGreaterThan(raster('dirt')(3.5)[2])
  })
  it('casts in proportion to height and position, with fill from visible lamps only', () => {
    const key: CastLamp = { x: 1, y: 3, id: 1, radius: 6, level: 0, lift: 0.7, covered: new Set([7]) }
    const cast = (lights: CastLamp[], height = 1) => castShadow(lights, [7], 4, 3, 0, height)!
    const base = cast([key])
    expect(base.angle).toBe(0)
    expect(cast([key], 2).length).toBeCloseTo(2 * base.length)
    expect(cast([{ ...key, level: 2 }]).length).toBeLessThan(base.length)
    expect(cast([{ ...key, x: 3 }]).length).toBeLessThan(base.length)
    expect(cast([{ ...key, x: 0 }]).opacity).toBeLessThan(base.opacity)
    const fill = { ...key, x: 7, id: 2 }
    expect(cast([key, fill]).opacity).toBeCloseTo(base.opacity / 2)
    expect(cast([key, { ...fill, covered: new Set() }])).toEqual(base)
  })
})
