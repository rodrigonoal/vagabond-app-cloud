import { describe, it, expect } from 'vitest'
import { gmScenery, type GmSceneryId } from '@vagabond/domain/gm-scenery'
import { furnishing } from '../apps/web/src/sheet/gm-furnishing'
import { scenePitch } from '../apps/web/src/sheet/GmSceneArt'
import { masonryLayout } from '../apps/web/src/sheet/GmMasonry'
import type { GmToken } from '@vagabond/domain/gm-table'
import { projectGround } from '../apps/web/src/sheet/GmRelief'
import { reliefPlates } from '../apps/web/src/battlefield/terrain'
import { stairMesh } from '../apps/web/src/battlefield3d/stairs3d'
import type { BattlefieldScene } from '../apps/web/src/battlefield/scene'
import type { Plate } from '../apps/web/src/battlefield/plates'

it('joins contiguous stair treads at the crest and fits side flights to the rise', () => {
  const ground = projectGround([
    ...[1, 2, 4].map(x => ({
      x, y: 1, level: 1 as const, walkable: true, material: 'stone' as const, rim: 'climb' as const,
      edges: { south: 'stairs' as const },
    })),
    { x: 7, y: 3, level: 3, walkable: true, material: 'stone', rim: 'climb', edges: { east: 'stairs', south: 'ladder' } },
  ], .58)
  const plates: Plate[] = []
  const flights = reliefPlates({ pitch: .58, surface: 'stone', light: { ground } } as BattlefieldScene, plates)
  expect(flights).toHaveLength(4)
  expect(flights[0].x).toBe(2)
  expect(flights[0].width).toBeCloseTo(1.94)
  expect(flights[0].top).toBeCloseTo(.4)
  expect(flights[1].x).toBe(4.5)
  expect(flights.find(flight => flight.dx === 1)?.top).toBeCloseTo(1.2)
  expect(flights.filter(flight => flight.ladder)).toHaveLength(1)
  expect(plates.some(plate => plate.key.startsWith('access'))).toBe(false)
})

it.each([scenePitch(false), scenePitch(true)])('builds descending steps into a pit at pitch %s', pitch => {
  const ground = projectGround([
    { x: 2, y: 3, level: -1, walkable: true, material: 'stone', rim: 'climb', edges: { north: 'stairs' } },
  ], pitch)
  const plates: Plate[] = []
  const flights = reliefPlates({ pitch, surface: 'stone', light: { ground } } as BattlefieldScene, plates)
  expect(flights).toHaveLength(1)
  expect(flights[0]).toMatchObject({ top: 0, dy: 1, wood: false })
  expect(flights[0].bottom).toBeCloseTo(-.42 * scenePitch(true))
  const mesh = stairMesh(flights, pitch)
  mesh.computeBoundingBox()
  expect(mesh.boundingBox!.min.y).toBeCloseTo(flights[0].bottom / (pitch === 1 ? 1 : Math.sqrt(1 - pitch * pitch)))
  expect(mesh.boundingBox!.max.y).toBeGreaterThanOrEqual(0)
  expect(mesh.castShadow && mesh.receiveShadow).toBe(true)
  mesh.dispose()
  mesh.geometry.dispose()
  mesh.material.dispose()
})

const piece = (scenery: GmSceneryId, x = 4, y = 4): GmToken => {
  const [width, height] = gmScenery[scenery].footprint
  return { scenery, x, y, width, height, kind: 'object', id: 1, symbol: 'box', name: '', color: 'ink' }
}
describe('furnishing on the projected grid', () => {
  it('uses the occupied side of a table, including an end seat and either half of the long side', () => {
    const table = piece('table')
    for (const [x, y, name, mirror] of [
      [3, 4, 'seat-side', false],
      [6, 4, 'seat-side', true],
      [4, 3, 'chair', false],
      [5, 5, 'seat-back', false],
    ] as const) {
      const chair = { ...piece('chair', x, y), facing: 'west' as const }
      const original = JSON.stringify(chair)
      const view = furnishing(chair, [chair, table, piece('circusRing', 6, 3)])
      expect(view).toMatchObject({ name, mirrored: mirror })
      expect(JSON.stringify(chair)).toBe(original)
    }
    const chair = piece('chair', 4, 5)
    expect(furnishing(chair, [piece('counter'), piece('counter', 5, 5)])?.name).toBe('seat-back')
    expect(furnishing(chair, [piece('ledger', 2, 5)])).toMatchObject({ name: 'seat-side', mirrored: true })
    expect(furnishing(chair, [piece('toolBench', 5, 4)])?.name).toBe('chair')
  })
  it('keeps the staggered end seats at their own tables in tavern seed 49', () => {
    const seats = [piece('chair', 11, 9), piece('chair', 14, 9), piece('chair', 13, 10), piece('chair', 16, 10)]
    const room = [piece('table', 12, 9), piece('table', 14, 10), ...seats]
    for (const [i, seat] of seats.entries())
      expect(furnishing(seat, room)).toMatchObject({ name: 'seat-side', mirrored: i % 2 === 1 })
  })
  it('resolves wall faces from this view, follows edits and keeps openings clear', () => {
    const shelf = piece('bookshelf')
    const wall: GmToken = { ...piece('crate'), scenery: undefined, id: 4, symbol: 'wall', terrain: 'wall', x: 3, y: 4 }
    const view = (x: number, y: number) =>
      furnishing(shelf, [shelf], masonryLayout([wall], new Map([[4, { x, y }]])).occupied)
    expect(view(3, 4)).toMatchObject({ name: 'bookshelf-side', mirrored: false })
    expect(view(6, 4)).toMatchObject({ name: 'bookshelf-side', mirrored: true })
    expect(view(5, 5)?.name).toBe('bookshelf-back')
    expect(view(4, 3)).toBeUndefined()
    expect(
      furnishing(shelf, [shelf], masonryLayout([{ ...wall, symbol: 'door', doorway: 'timber' }]).occupied),
    ).toBeUndefined()
    expect(furnishing(piece('counter'), [], new Set(['4,5']))?.name).toBe('counter-back')
  })
  it('retains upright height when turning freestanding storage and upholstered seats', () => {
    for (const id of ['bookshelf', 'cabinet', 'plushSeat'] as const) {
      for (const facing of ['east', 'west', 'north'] as const) {
        const view = furnishing({ ...piece(id), facing }, [])!
        expect(view.height).toBeCloseTo(gmScenery[id].height)
        expect(view.name).toBe(id + (facing === 'north' ? '-back' : '-side'))
      }
    }
  })
  it('faces the nearby campfire and respects deliberately placed tent openings', () => {
    const tent = piece('tent')
    expect(furnishing(tent, [piece('fire', 1, 4)])).toMatchObject({ name: 'tent-side', mirrored: true })
    expect(furnishing(tent, [piece('fire', 8, 4)])).toMatchObject({ name: 'tent-side', mirrored: false })
    expect(furnishing(tent, [piece('fire', 4, 2)])?.name).toBe('tent-back')
    expect(furnishing({ ...tent, facing: 'south' }, [piece('fire', 4, 2)])).toBeUndefined()
  })
  it('registers mattress dimensions on both axes with the same camera pitch', () => {
    const pitch = scenePitch(true)
    const bed = piece('bed')
    const side = furnishing(bed, [])!,
      end = furnishing({ ...bed, width: 1, height: 2 }, [])!
    // Mattress boundaries in the approved native PNGs, excluding corner posts.
    const u = side.width / 76,
      v = end.width / 42
    expect(Math.abs(60 * u - (35 * v) / pitch)).toBeLessThan(0.03)
    expect(Math.abs((20 * u) / pitch - 34 * v)).toBeLessThan(0.03)
    expect(end.name).toBe('bed-end')
  })
  it('uses dedicated profiles for receding furniture and east/west steps', () => {
    for (const [id, name] of [
      ['counter', 'bar-end'],
      ['bench', 'bench-end'],
      ['bed', 'bed-end'],
    ] as const) {
      const token = { ...piece(id), width: 1, height: 2 }
      expect(furnishing(token, [])?.name).toBe(name)
    }
    for (const id of ['stairs', 'stoneSteps'] as const) {
      expect(furnishing({ ...piece(id), facing: 'west' }, [])).toMatchObject({ name: id + '-side', mirrored: true })
    }
  })
})
