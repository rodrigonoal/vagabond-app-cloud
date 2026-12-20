import { describe, expect, it } from 'vitest'
import { projectGround } from '../apps/web/src/sheet/GmRelief'
import { surfaceField, surfaceSamples } from '../apps/web/src/sheet/gm-surface-light'
import { floorLightKey, visualWalls } from '../apps/web/src/sheet/gm-light-film'
import { illumination, lightWalls } from '@vagabond/domain/gm-lights'
import type { GmReliefCell } from '@vagabond/domain/gm-relief'

const floor = (x: number, y: number, level: number): GmReliefCell => ({
  x,
  y,
  level,
  material: 'rock',
  rim: 'climb',
  walkable: true,
})

describe('orthographic terrain and light receivers', () => {
  it('uses cutouts for props without weakening tactical walls or closed doors', () => {
    const wall = { id: 1, x: 1, y: 1, kind: 'object', terrain: 'wall', symbol: 'box' } as const
    const props = [
      wall,
      { ...wall, id: 2, x: 2, scenery: 'tent' as const, width: 2 },
      { ...wall, id: 3, x: 4, scenery: 'fire' as const },
      { ...wall, id: 4, x: 5, door: 'closed' as const },
    ]
    expect(visualWalls(8, props, .58)).toEqual(new Set([9, 13]))
    expect(visualWalls(8, props, 1)).toEqual(new Set([9, 10, 11, 12, 13]))
    expect(lightWalls(8, props)).toEqual(new Set([9, 10, 11, 12, 13]))
  })

  it('keeps projected tops, cliff faces and openings selectable without moving the tactical grid', () => {
    const relief = [floor(1, 4, 1), floor(2, 4, 2), floor(3, 4, 3), floor(4, 4, -2)]
    const ground = projectGround(relief, 0.58)
    const flat = projectGround(relief, 1)
    for (const cell of relief) {
      expect(flat.shift(cell)).toBe(0)
      const top = { x: cell.x + 0.5, y: cell.y - ground.shift(cell) + 0.1 }
      expect(Math.floor(ground.inverse(top).y)).toBe(4)
      expect(ground.base(cell, { kind: 'hero' })).toBe(ground.shift(cell))
    }
    expect(ground.shift(relief[0]) * ground.pitch).toBeCloseTo(0.4)
    expect(ground.shift(relief[1]) * ground.pitch).toBeCloseTo(0.8)
    expect(ground.shift(relief[2]) * ground.pitch).toBeCloseTo(1.2)
    expect(Math.floor(ground.inverse({ x: 3.5, y: 3.25 }).y)).toBe(4)
    expect(ground.shift(relief[3])).toBeCloseTo(-0.69)
    expect(ground.base(relief[3], { kind: 'enemy', movementMode: 'fly' })).toBe(0)
    expect(Math.floor(ground.inverse({ x: 2.5, y: 4.9 }).y)).toBe(4)
    expect(Math.floor(ground.inverse({ x: 4.5, y: 4.2 }).y)).toBe(4)
    expect(ground.base(relief[0], { kind: 'hero', width: 2 })).toBe(ground.shift(relief[1]))
  })

  const tree = { id: 1, x: 3, y: 3, kind: 'object', scenery: 'oak', symbol: 'box' } as const
  const lamp = { id: 2, x: 1.5, y: 3.5, radius: 6, lift: 0.5, level: 0, color: '#ffc788', covered: new Set([24]) }
  it('reuses the floor film only while its lighting, materials and occlusion stay the same', () => {
    const hero = { id: 3, x: 5, y: 5, kind: 'hero', symbol: 'box' } as const
    const film = {
      columns: 7,
      rows: 7,
      actors: [tree, hero],
      ground: projectGround([], 0.58),
      lighting: { level: 'atmospheric', profile: 'forest' } as const,
      field: illumination(7, 7, [tree, hero], [], 'dark'),
      cold: new Set<number>(),
      decorations: [],
    }
    const key = floorLightKey(film)
    expect(floorLightKey({ ...film, actors: [tree, { ...hero, x: 4 }] })).toBe(key)
    expect(floorLightKey({ ...film, actors: [{ ...tree, terrain: 'wall' }, hero] })).not.toBe(key)
    expect(floorLightKey({ ...film, ground: projectGround([floor(2, 4, 1)], 0.58) })).not.toBe(key)
    const bearer = { ...hero, lights: [{ id: 'torch-basic', on: true }] } as const
    const carried = (x: number) => {
      const actors = [tree, { ...bearer, x, lights: [...bearer.lights] }]
      return floorLightKey({ ...film, actors, field: illumination(7, 7, actors, [], 'dark') })
    }
    expect(carried(4)).not.toBe(key)
    expect(carried(4)).not.toBe(carried(5))
  })
  const ground = projectGround([], 0.58)
  const lighting = { profile: 'dungeon', level: 'atmospheric', ambient: 'dark' } as const
  const scene = {
    columns: 7,
    rows: 7,
    ground,
    lighting,
    cold: new Set<number>(),
    actors: [tree],
    field: illumination(7, 7, [tree], [], 'dark'),
    decorations: [lamp],
  }
  it('backlights cart recesses only from a close active carrier behind the wheel', () => {
    const cart = { ...tree, width: 2, scenery: 'cart' } as const
    const received = (y: number, kind = 'hero', on = true, mirrored = false) => {
      const bearer = { id: 2, x: 3, y, kind, facing: 'east' as const, lights: [{id:'torch-basic' as const,on}] }
      const actors = [cart, bearer]
      const field = illumination(7,7,actors,[], 'dark')
      const surface = surfaceField({...scene,actors,field,decorations:[]})
      return surfaceSamples(surface,{...cart,mirrored}).sample(mirrored ? .3 : .7,.73,true)
    }
    const warm = received(2)
    expect(warm[0]).toBeGreaterThan(warm[2])
    expect(received(2,'hero',true,true)).toEqual(warm)
    expect(received(4)).toEqual([0,0,0])
    expect(received(0)).toEqual([0,0,0])
    expect(received(2,'hero',false)).toEqual([0,0,0])
    expect(received(2,'object')).toEqual([0,0,0])
  })
  it('blends opposite lights by position, height and strength even outside tactical coverage', () => {
    const blue = { ...lamp, id: 3, x: 5.5, color: '#73adff' }
    const field = surfaceField({ ...scene, decorations: [lamp, blue] })
    const { sample } = surfaceSamples(field, tree)
    const left = sample(0.15, 0.7),
      right = sample(0.85, 0.7)
    expect(left[0]).toBeGreaterThan(right[0])
    expect(right[2]).toBeGreaterThan(left[2])
    expect(surfaceSamples(field, { ...tree, mirrored: true }).sample(0.85, 0.7)).toEqual(left)
    const table = { ...tree, scenery: 'table' } as const
    const light = surfaceSamples(surfaceField(scene), table).sample
    expect(light(0.23, 0.25)[0]).toBeGreaterThan(light(0.23, 0.96)[0])
    const high = surfaceField({ ...scene, decorations: [{ ...lamp, lift: 3 }] })
    expect(surfaceSamples(high, tree).sample(0.12, 0.06)[0]).toBeGreaterThan(
      surfaceSamples(surfaceField(scene), tree).sample(0.12, 0.06)[0],
    )
    const soft = surfaceField({ ...scene, lighting: { ...lighting, level: 'soft' } })
    expect(surfaceSamples(soft, table).sample(0.23, 0.25)[0]).toBeLessThan(light(0.23, 0.25)[0])
  })
  it('keeps the illuminated wall face, excludes objects behind it and preserves the exact field', () => {
    const wall = { ...tree, scenery: undefined, id: 4, x: 2, terrain: 'wall' } as const
    const actors = [tree, wall]
    const field = illumination(7, 7, [tree, wall], [], 'dark')
    const before = structuredClone(field.cells)
    const actual = surfaceField({ ...scene, actors, field })
    const unlit = surfaceField({ ...scene, field, decorations: [] })
    expect(surfaceSamples(actual, wall).sample(0.2, 0.6)[0]).toBeGreaterThan(
      surfaceSamples(unlit, wall).sample(0.2, 0.6)[0],
    )
    expect(surfaceSamples(actual, tree).sample(0.5, 0.8)).toEqual(surfaceSamples(unlit, tree).sample(0.5, 0.8))
    expect(field.cells).toEqual(before)
  })
})
