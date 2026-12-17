import { describe, expect, it } from 'vitest'
import { projectGround } from '../apps/web/src/sheet/GmRelief'
import { surfaceHighlights } from '../apps/web/src/sheet/gm-surface-light'
import { floorLightKey } from '../apps/web/src/sheet/gm-light-film'
import { illumination } from '@vagabond/domain/gm-lights'
import type { GmReliefCell } from '@vagabond/domain/gm-relief'

const floor = (x: number, y: number, level: number): GmReliefCell =>
  ({ x, y, level, material: 'rock', rim: 'climb', walkable: true })

describe('orthographic terrain and light receivers', () => {
  it('keeps projected tops, cliff faces and openings selectable without moving the tactical grid', () => {
    const relief = [floor(1, 4, 1), floor(2, 4, 2), floor(3, 4, 3), floor(4, 4, -2)]
    const ground = projectGround(relief, .58)
    const flat = projectGround(relief, 1)
    for (const cell of relief) {
      expect(flat.shift(cell)).toBe(0)
      const top = { x: cell.x + .5, y: cell.y - ground.shift(cell) + .1 }
      expect(Math.floor(ground.inverse(top).y)).toBe(4)
      expect(ground.base(cell, { kind: 'hero' })).toBe(ground.shift(cell))
    }
    expect(ground.shift(relief[0]) * ground.pitch).toBeCloseTo(.4)
    expect(ground.shift(relief[1]) * ground.pitch).toBeCloseTo(.8)
    expect(ground.shift(relief[2]) * ground.pitch).toBeCloseTo(1.2)
    expect(Math.floor(ground.inverse({ x: 3.5, y: 3.25 }).y)).toBe(4)
    expect(ground.shift(relief[3])).toBeCloseTo(-.69)
    expect(ground.base(relief[3],{kind:'enemy',movementMode:'fly'})).toBe(0)
    expect(Math.floor(ground.inverse({ x: 2.5, y: 4.9 }).y)).toBe(4)
    expect(Math.floor(ground.inverse({ x: 4.5, y: 4.2 }).y)).toBe(4)
    expect(ground.base(relief[0], { kind: 'hero', width: 2 })).toBe(ground.shift(relief[1]))
  })

  const tree = { id: 1, x: 3, y: 3, kind: 'object', scenery: 'oak', symbol: 'box' } as const
  const lamp = { id: 2, x: 1.5, y: 3.5, radius: 6, lift: .5, level: 0, color: '#ffc788', covered: new Set([24]) }
  it('reuses the floor film only while its lighting, materials and occlusion stay the same', () => {
    const hero = { id: 3, x: 5, y: 5, kind: 'hero', symbol: 'box' } as const
    const film = {
      columns: 7, rows: 7, actors: [tree, hero], ground: projectGround([], .58),
      lighting: { level: 'atmospheric', profile: 'forest' } as const,
      field: illumination(7, 7, [tree, hero], [], 'dark'), cold: new Set<number>(), decorations: [],
    }
    const key = floorLightKey(film)
    expect(floorLightKey({ ...film, actors: [tree, { ...hero, x: 4 }] })).toBe(key)
    expect(floorLightKey({ ...film, actors: [{ ...tree, terrain: 'wall' }, hero] })).not.toBe(key)
    expect(floorLightKey({ ...film, ground: projectGround([floor(2, 4, 1)], .58) })).not.toBe(key)
    const bearer = { ...hero, lights: [{ id: 'torch-basic', on: true }] } as const
    const carried = (x: number) => {
      const actors = [tree, { ...bearer, x, lights: [...bearer.lights] }]
      return floorLightKey({ ...film, actors, field: illumination(7, 7, actors, [], 'dark') })
    }
    expect(carried(4)).not.toBe(key)
    expect(carried(4)).not.toBe(carried(5))
  })
  it('lights opposite sides independently and grades the top of a table above its legs', () => {
    const blue = { ...lamp, id: 3, x: 5.5, color: '#73adff' }
    const lights = surfaceHighlights(tree, [tree], 7, 0, [lamp, blue], false)
    expect(lights).toHaveLength(2)
    expect(lights[0].x).toBeLessThan(.5)
    expect(lights[1].x).toBeGreaterThan(.5)
    expect(lights[1].color).toBe(blue.color)
    const table = surfaceHighlights({ ...tree, scenery: 'table' }, [tree], 7, 0, [lamp], false)
    expect(table[0].y).toBeLessThan(lights[0].y)
    expect(surfaceHighlights(tree, [tree], 7, 0, [lamp], true)[0].power).toBeLessThan(lights[0].power)
    expect(surfaceHighlights(tree, [tree], 7, 0, [{ ...lamp, lift: 2 }], false)[0].y).toBeLessThan(lights[0].y)
  })
  it('keeps the illuminated wall face, excludes objects behind it and preserves the exact field', () => {
    const wall = { ...tree, scenery: undefined, id: 4, x: 2, terrain: 'wall' } as const
    const field = illumination(7, 7, [tree, wall,
      { id: 2, x: 1, y: 3, kind: 'light', symbol: 'box', lights: [{ id: 'torch-basic', on: true }] },
    ], undefined, 'dark')
    const before = structuredClone(field.cells)
    const source = { ...lamp, covered: new Set(field.emitters[0].cells) }
    expect(surfaceHighlights(wall, [wall], 7, 0, [source], false)).toHaveLength(1)
    expect(surfaceHighlights(tree, [tree], 7, 0, [source], false)).toHaveLength(0)
    expect(field.cells).toEqual(before)
  })
})
