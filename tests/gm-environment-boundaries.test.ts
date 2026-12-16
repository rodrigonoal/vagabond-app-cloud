import { describe, it, expect } from 'vitest'
import type { GmToken } from '@vagabond/domain/gm-table'
import { illumination } from '@vagabond/domain/gm-lights'
import { reliefIndex } from '@vagabond/domain/gm-relief'
import { density, paintLightFilm, windowLights } from '../apps/web/src/sheet/gm-light-film'
import { masonryLayout, wallWindows } from '../apps/web/src/sheet/GmMasonry'
import { distantScenery } from '../apps/web/src/sheet/GmSurroundings'
import { continueContour } from '../apps/web/src/sheet/gm-perimeter'
import { dioramaBackdrop } from '../apps/web/src/sheet/gm-diorama-backdrop'

const windowToken: GmToken = {
  id: 1,
  kind: 'object',
  name: '',
  color: 'ink',
  symbol: 'box',
  scenery: 'lancet',
  terrain: 'wall',
  x: 3,
  y: 0,
  width: 2,
}
describe('light through architecture', () => {
  function film(ambient: 'lit' | 'dim' | 'dark', actors: GmToken[], emitters = 0) {
    const columns = 10,
      rows = 9
    const pixels = new Uint8ClampedArray(columns * rows * density * density * 4)
    const field = illumination(columns, rows, actors, undefined, ambient)
    const snapshot = JSON.stringify(field)
    paintLightFilm(
      {
        actors,
        columns,
        rows,
        ground: { at: reliefIndex(), shift: () => 0, inverse: (p) => p, base: () => 0, pitch: 0.58, relief: undefined },
        field,
        lighting: { ambient, level: 'atmospheric', profile: 'station' },
        cold: new Set(),
        decorations: [],
        windows: windowLights(columns, rows, actors),
      },
      pixels,
    )
    expect(JSON.stringify(field)).toEqual(snapshot)
    expect(field.emitters).toHaveLength(emitters)
    return (x: number, y: number) => {
      const i = 4 * (Math.floor(y * density) * columns * density + Math.floor(x * density))
      return [...pixels.slice(i, i + 4)]
    }
  }
  it('softens a cool patch immediately inside a sill, obeys nearby walls and leaves darkness intact', () => {
    const day = film('lit', [windowToken]),
      dim = film('dim', [windowToken]),
      dark = film('dark', [windowToken])
    const near = day(3.5, 1.3)
    expect(near[2]).toBeGreaterThan(near[0])
    expect(near[3]).toBeGreaterThan(day(3.5, 2.4)[3])
    expect(near[3]).toBeLessThan(56)
    expect(day(3.5, 4)[3]).toBe(0)
    expect(day(1.5, 1.3)[3]).toBe(0)
    expect(dim(4.5, 1.3)[3]).toBeGreaterThan(52)
    expect(dim(3.5, 1.3)[3] - 52).toBeLessThan(near[3])
    expect(dark(3.5, 1.3)).toEqual([9, 13, 42, 150])
    const blocked = film('dim', [windowToken, { ...windowToken, scenery: undefined, id: 2, x: 2, y: 1, width: 5 }])
    expect(blocked(3.5, 2.1)).toEqual([32, 36, 68, 52])
  })
  it('keeps a local warm pool in daylight without shining through a wall', () => {
    const fire: GmToken = { ...windowToken, terrain: undefined, scenery: 'fire', width: 1, x: 4, y: 4 }
    const wall: GmToken = { ...windowToken, id: 2, scenery: undefined, x: 5, y: 1, width: 1, height: 7 }
    const day = film('lit', [fire, wall], 1)
    const [red, green, blue, alpha] = day(4.5, 4.5)
    expect(red).toBeGreaterThan(green)
    expect(green).toBeGreaterThan(blue)
    expect(alpha).toBeGreaterThan(day(3.5, 4.5)[3])
    expect(day(3.5, 4.5)[3]).toBeGreaterThan(0)
    expect(day(6.5, 4.5)[3]).toBe(0)
    expect(day(0.5, 4.5)[3]).toBe(0)
    expect(film('lit', [{ ...fire, lights: [] }])(4.5, 4.5)[3]).toBe(0)
  })
  it.each(['fire', 'cookpot', 'fireplace'] as const)(
    'gives %s the same range and occlusion as a torch until the GM intervenes',
    (scenery) => {
      const flame: GmToken = { ...windowToken, terrain: undefined, width: 1, x: 7, y: 4, scenery }
      const wall: GmToken = { ...windowToken, scenery: undefined, id: 2, x: 9, y: 2, width: 1, height: 7 }
      const lit = (item: GmToken) => illumination(16, 12, [item, wall], undefined, 'dark')
      const torch = lit({ ...flame, scenery: undefined, lights: [{ id: 'torch-basic', on: true }] })
      const fire = lit(flame)
      expect(fire.emitters).toHaveLength(1)
      expect(fire.emitters[0].feet).toBe(30)
      expect(fire.emitters[0].cells).toEqual(torch.emitters[0].cells)
      expect(fire.at({ x: 1, y: 4 }).condition).toBe('lit')
      expect(fire.at({ x: 0, y: 4 }).condition).toBe('dark')
      expect(fire.at({ x: 10, y: 4 }).condition).toBe('dark')
      for (const lights of [[], [{ id: 'fixture' as const, on: false }]]) {
        expect(lit({ ...flame, lights }).emitters).toHaveLength(0)
      }
      const override = lit({ ...flame, lights: [{ id: 'fixture', on: true, band: 'close' }] })
      expect(override.emitters.map((e) => e.feet)).toEqual([5])
    },
  )
  it('registers bay light only at windows across joined walls and excludes the tavern sign', () => {
    const wall: GmToken = { ...windowToken, scenery: undefined, symbol: 'wall', x: 0, width: 6 }
    const tokens = [wall, { ...wall, id: 2, x: 6 }]
    const layout = masonryLayout(tokens)
    expect(wallWindows(layout, tokens).map((w) => w.x)).toEqual([4.5, 10.5])
    const bays = wallWindows(layout, tokens, { x: 4, y: 3 })
    expect(bays).toEqual([{ id: 2, x: 10.5, y: 0.78 }])
    expect(windowLights(12, 9, tokens, bays)).toHaveLength(1)
    expect(windowLights(12, 9, [wall], bays)).toHaveLength(0)
  })
  it('uses the interior normal of each edge and lets an explicit fixture take over', () => {
    for (const [x, y, nx, ny] of [
      [3, 0, 0, 1],
      [0, 2, 1, 0],
      [3, 8, 0, -1],
      [9, 2, -1, 0],
    ]) {
      const panes = windowLights(10, 9, [{ ...windowToken, x, y, width: nx ? 1 : 2, height: nx ? 2 : 1 }])
      expect(panes).toHaveLength(2)
      expect(panes[0]).toMatchObject({ nx, ny })
    }
    expect(windowLights(10, 9, [{ ...windowToken, controlled: true }])).toEqual([])
    const door = { ...windowToken, scenery: undefined, door: 'open' as const }
    expect(windowLights(10, 9, [door])).toHaveLength(2)
    expect(windowLights(10, 9, [{ ...door, y: 3 }])).toEqual([])
    expect(windowLights(10, 9, [{ ...door, door: 'closed' }])).toEqual([])
  })
})
describe('landscape apron', () => {
  it('continues radial lighting past the grid without creating more mechanical cells', () => {
    const columns = 9,
      rows = 9,
      padding = 6
    const light: GmToken = {
      ...windowToken,
      scenery: undefined,
      terrain: undefined,
      width: 1,
      x: 1,
      y: 4,
      lights: [{ id: 'torch-basic', on: true }],
    }
    const field = illumination(columns, rows, [light], undefined, 'dark')
    const width = (columns + padding * 2) * density
    const pixels = new Uint8ClampedArray(width * width * 4)
    paintLightFilm(
      {
        actors: [light],
        field,
        columns,
        rows,
        ground: { at: reliefIndex(), shift: () => 0, inverse: (p) => p, base: () => 0, pitch: 0.58, relief: undefined },
        lighting: { ambient: 'dark', level: 'atmospheric', profile: 'forest' },
        cold: new Set(),
        decorations: [],
      },
      pixels,
      padding,
      padding,
    )
    const alpha = (x: number, y: number) => pixels[4 * ((padding + y) * density * width + (padding + x) * density) + 3]
    expect(alpha(-2.5, 4.5)).toEqual(alpha(1.5, 0.5))
    expect(alpha(-4.5, 4.5)).toBeLessThan(alpha(-4.5, -0.5))
    expect(field.cells).toHaveLength(columns * rows)
  })
  it('attaches both banks to the actual edge and leaves interior vertices alone', () => {
    const path = continueContour(
      [
        [2, 0],
        [3, 0],
        [4, 0],
        [4, 1],
        [2, 1],
      ],
      10,
      7,
      false,
    )
    expect(path).toContainEqual([2, 0])
    expect(path).toContainEqual([4, 0])
    expect(path.filter(([, y]) => y > 0)).toEqual([
      [4, 1],
      [2, 1],
    ])
    expect(path.some(([, y]) => y < -8)).toBe(true)
  })
  it('overlaps tree crowns while keeping every plate outside the board and independent of ids and ambient light', () => {
    const tokens = Array.from({ length: 24 }, (_, i) => ({
      ...windowToken,
      x: i % 12,
      y: Math.floor(i / 12),
      id: i + 1,
      scenery: 'oak' as const,
    }))
    const scene = { columns: 16, rows: 12, surface: 'grass', kind: 'forest', pitch: 0.58, tokens } as const
    const nearby = distantScenery(scene)
    expect(nearby.length).toBeGreaterThan(4)
    expect(nearby.length).toBeGreaterThan(tokens.length)
    const jungle = distantScenery({ ...scene, lighting: { profile: 'jungle', level: 'atmospheric' } })
    expect(jungle.length).toBeGreaterThan(nearby.length)
    expect(jungle.some((p) => p.id === 'mangrove')).toBe(true)
    const desert = distantScenery({ ...scene, kind: 'desert', surface: 'sand' })
    const ocean = distantScenery({ ...scene, kind: 'sea', surface: 'sea' })
    expect(ocean.length).toBeLessThan(desert.length)
    expect(desert.length).toBeLessThan(nearby.length / 3)
    expect(
      nearby.some((a) =>
        nearby.some(
          (b) => a !== b && a.x + a.width > b.x && b.x + b.width > a.x && a.y + a.height > b.y && b.y + b.height > a.y,
        ),
      ),
    ).toBe(true)
    expect(
      distantScenery({
        ...scene,
        tokens: tokens.map((t) => ({ ...t, id: t.id + 500 })),
        lighting: { profile: 'forest', ambient: 'dark', level: 'soft' },
      }),
    ).toEqual(nearby)
    for (const a of nearby) {
      expect(a.x + a.width <= 0 || a.x >= 16 || a.y + a.height <= 0 || a.y >= 12).toBe(true)
      for (const b of nearby)
        if (a !== b)
          expect(
            Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, (a.y + a.height - b.y - b.height) * scene.pitch),
          ).toBeGreaterThan(0.18)
    }
  })
  it('reserves road, entrance and water extensions on both axes', () => {
    for (const surface of ['dirt', 'water'] as const) {
      const road = { ...windowToken, scenery: undefined, terrain: undefined, x: 5, y: 0, width: 4, height: 14, surface }
      const gate = { ...road, surface: undefined, id: 3, mapRole: 'opening' as const, x: 0, y: 4, height: 2, width: 16 }
      const plates = distantScenery({
        columns: 16,
        rows: 14,
        surface: 'grass',
        kind: 'forest',
        pitch: 0.58,
        tokens: [road, gate],
      })
      expect(plates.length).toBeGreaterThan(10)
      for (const p of plates) {
        expect(p.x + p.width <= 5 || p.x >= 9).toBe(true)
        expect(p.y + p.height <= 4 || p.y >= 6).toBe(true)
      }
    }
  })
  it('distinguishes streets and enclosed rooms', () => {
    expect(dioramaBackdrop('cobblestone', undefined, [{ scenery: 'townhouse' }])).toBe('street')
    expect(dioramaBackdrop('wood', undefined, [{ scenery: 'carWindow' }])).toBeUndefined()
    expect(dioramaBackdrop('stone', undefined, [{ scenery: 'lancet' }])).toBeUndefined()
  })
})
