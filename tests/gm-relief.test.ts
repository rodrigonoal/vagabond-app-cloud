import { density, paintLightFilm } from '../apps/web/src/sheet/gm-light-film'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'
import { it, describe, expect } from 'vitest'
import {
  gmParticipantMovement,
  gmRecordManualMove,
  gmMovementCells,
  gmReliefMove,
  newGmMovement,
} from '@vagabond/domain/gm-movement'
import { initialGmTable, gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { reliefIndex, reliefNeighbours, validRelief } from '@vagabond/domain/gm-relief'
import type { GmReliefCell } from '@vagabond/domain/gm-relief'
import { validSources } from '@vagabond/domain/light-items'
import { activeLights, illumination } from '@vagabond/domain/gm-lights'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { deriveCharacter } from '@vagabond/domain/character'
import { party } from './fixtures/gm-expedition'
import { advancedPlayClass } from './fixtures/class-play'
import { gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { generateTerrain, connectedLevels } from '@vagabond/domain/gm-terrain-plan'
const point = (x: number, y = 3) => ({ x, y })
const block = (x = 4, y = 3): GmReliefCell => ({ x, y, level: 1, walkable: true, material: 'rock', rim: 'blocked' })
const pawn = (x = 3, y = 3): GmToken => ({
  id: 1,
  x,
  y,
  color: 'ink',
  symbol: 'initials',
  kind: 'hero',
  name: '',
  speeds: { walk: 30 },
})
const source = (x = 2, y = 3): GmToken => ({ ...pawn(x, y), lights: [{ id: 'torch-basic', on: true }] })
function scene() {
  const board = initialGmTable().sessions[0].encounters[0]
  board.surface = 'stone'
  board.columns = 16
  board.rows = 10
  const actor = pawn()
  actor.movement = newGmMovement(actor)
  board.tokens = [actor]
  return { board, actor }
}
describe('Terrain and movement', () => {
  it('charges only transitions, preserving walking distances on tops and stairways', () => {
    const { board, actor } = scene()
    const ledge = block()
    board.relief = [ledge, block(5)]
    const move = () => gmReliefMove(board, actor, point(4), [])
    expect(move().blocked).toBe(true)
    expect(gmRecordManualMove(board, actor, point(4), [])).toBe(actor)
    const steps = () => gmMovementCells(board, actor, gmParticipantMovement(actor), [])
    expect(steps().some((p) => p.x === 4 && p.y === 3)).toBe(false)
    ledge.edges = { west: 'climb' }
    expect(move()).toMatchObject({ blocked: false, climbing: true, cost: 15, distance: 10 })
    expect(gmReliefMove(board, actor, point(5), []).cost).toBe(20)
    actor.speeds!.climb = 30
    actor.movementMode = 'climb'
    expect(move()).toMatchObject({ climbing: false, cost: 10 })
    actor.speeds!.cling = 30
    actor.movementMode = 'cling'
    expect(move()).toMatchObject({ climbing: false, cost: 10 })
    actor.movementMode = 'walk'
    ledge.edges.west = 'stairs'
    expect(steps().some((p) => p.x === 4 && p.y === 3)).toBe(true)
    expect(gmRecordManualMove(board, actor, point(4), []).movement?.spent).toBeCloseTo(Math.hypot(5, 5))
    expect(gmReliefMove(board, { ...actor, x: 4 }, point(3), []).cost).toBeCloseTo(Math.hypot(5, 5))
    expect(gmReliefMove(board, actor, point(4, 4), []).blocked).toBe(true)
    ledge.walkable = false
    expect(move().blocked).toBe(true)
    actor.speeds!.fly = 25
    actor.movementMode = 'fly'
    expect(gmReliefMove(board, actor, point(6), [])).toMatchObject({ blocked: false, cost: 15 })
  })
  it('uses the entire footprint, with explicit jumps across real gaps and clear landings', () => {
    const { board, actor } = scene()
    board.relief = [{ ...block(), material: 'gap', level: -1, walkable: false }]
    const leap = (x: number) => gmReliefMove(board, actor, point(x), [], [], true)
    expect(gmReliefMove(board, actor, point(5), []).blocked).toBe(true)
    expect(leap(2).blocked).toBe(true)
    expect(leap(4).blocked).toBe(true)
    expect(leap(5)).toMatchObject({ cost: 15, distance: 10, blocked: false })
    expect(leap(7).blocked).toBe(true)
    actor.movement!.spent = 20
    expect(leap(5).blocked).toBe(true)
    actor.movement!.spent = 0
    board.tokens.push({ ...pawn(5), id: 2 })
    expect(leap(5).blocked).toBe(true)
    board.relief = [block(4, 4)]
    expect(gmReliefMove(board, { ...actor, height: 2 }, point(4), []).blocked).toBe(true)
  })
  it('preserves banks and restores water when a bridge is lifted', () => {
    const { board, actor } = scene()
    board.tokens.push({ ...pawn(5, 0), id: 2, kind: 'object', terrain: 'water', height: 10, width: 4 })
    generateTerrain(board, { environment: 'crossing' }, 35)
    const span = board.relief!
    expect(span).toHaveLength(4)
    actor.y = span[0].y
    actor.x = 4
    expect(gmReliefMove(board, actor, point(9, actor.y), [])).toMatchObject({ blocked: false, cost: 25 })
    board.relief = undefined
    expect(gmReliefMove(board, actor, point(9, actor.y), []).cost).toBe(45)
  })
  it('keeps dry approaches open in deterministic raised and sunken layouts', () => {
    const { board } = scene()
    for (const environment of ['tavern', 'woods', 'desert', 'cave', 'castleHall', 'railStation'] as const) {
      for (const seed of [1, 22, 44]) {
        generateTerrain(board, { environment }, seed)
        const cells = board.relief!
        expect(validRelief(cells, board.columns, board.rows)).toBe(true)
        expect(cells.length).toBeGreaterThan(3)
        expect(connectedLevels(board, cells, true)).toBe(true)
        const at = reliefIndex(cells)
        const edges = cells.flatMap((p) => reliefNeighbours(at, p, board.columns, board.rows))
        if (cells[0].level === 0) expect(edges.every((e) => e.via === 'flat')).toBe(true)
        else expect(edges.some((e) => e.via === 'ramp' || e.via === 'stairs')).toBe(true)
        if (environment === 'desert' && seed === 1) expect(cells.every((c) => c.level < 0)).toBe(true)
      }
    }
    generateTerrain(board, { environment: 'cave', terrainDensity: 'none' }, 45)
    expect(board.relief).toBeUndefined()
  })
})

describe('Light conditions', () => {
  it('uses the game range bands, including Close diagonals, without an invented penumbra', () => {
    const a = source()
    const check = () => illumination(16, 10, [a], undefined, 'dark', [point(9)])
    expect(check().at(point(8)).condition).toBe('lit')
    expect(check().at(point(9)).condition).toBe('dim')
    expect(check().at(point(10)).condition).toBe('dark')
    a.lights = [{ id: 'candle-basic', on: true }]
    expect(check().at(point(3, 4)).condition).toBe('lit')
    expect(check().at(point(4)).condition).toBe('dark')
    a.lights = [{ id: 'sunrod', on: true }]
    expect(check().at(point(3)).sun).toBe(true)
    expect(check().at(point(4))).toMatchObject({ sun: false, condition: 'lit' })
    a.lights = [{ id: 'hooded-lantern', on: true }]
    expect(check().at(point(8)).condition).toBe('lit')
    a.x = 3
    expect(check().at(point(9)).condition).toBe('lit')
    a.lights[0].on = false
    expect(check().at(point(9)).condition).toBe('dim')
  })
  it('stops at walls and closed doors in corridors, and updates after opening', () => {
    const a = source()
    const door: GmToken = { ...pawn(4), id: 2, kind: 'object', door: 'locked', symbol: 'door', terrain: 'wall' }
    const wall = { ...door, door: undefined, symbol: 'wall' as const, id: 3, y: 2, width: 8, x: 1 }
    const check = () => illumination(16, 10, [a, door, wall], undefined, 'dark')
    for (const state of ['locked', 'closed'] as const) {
      door.door = state
      expect(check().at(point(5)).condition).toBe('dark')
    }
    door.door = 'open'
    door.terrain = undefined
    expect(check().at(point(5)).condition).toBe('lit')
    expect(check().at(point(3, 1)).condition).toBe('dark')
  })
  it('clips each emitter independently in a furnished cavern and casts across equal levels', () => {
    const a = source()
    const b: GmToken = { ...source(6), id: 2, kind: 'object', scenery: 'crystal', lights: [{ id: 'moon', on: true }] }
    const field = (levels: GmReliefCell[]) => illumination(16, 10, [a, b], levels, 'dim')
    expect(field([]).at(point(3))).toMatchObject({ count: 2, moon: true })
    expect(field([block()]).at(point(3))).toMatchObject({ count: 1, moon: false })
    expect(field([block(), block(6)]).at(point(3))).toMatchObject({ count: 2, moon: true })
    b.x = 13
    expect(field([]).at(point(3)).count).toBe(1)
    a.lights = []
    expect(field([]).at(point(3)).condition).toBe('dim')
  })
  it('validates GM choices while enforcing carrier facing and torch range for a bullseye', () => {
    const beam = { id: 'bullseye-lantern', on: true, beam: 'line' } as const
    expect(validSources([beam])).toBe(true)
    expect(validSources([{ ...beam, direction: 'east' }])).toBe(false)
    expect(validSources([{ ...beam, band: 'close' }])).toBe(false)
    expect(validSources([{ id: 'lamp', on: true }])).toBe(false)
    expect(validSources([{ id: 'lamp', on: true, band: 'close', direction: 'west', beam: 'cone' }])).toBe(true)
    const a = { ...source(7), lights: [beam], facing: 'east' as const }
    const field = illumination(16, 10, [a], undefined, 'dark')
    expect(field.at(point(13)).condition).toBe('lit')
    expect(field.at(point(14)).condition).toBe('dark')
    expect(field.at(point(6)).condition).toBe('dark')
  })
  it('survives backup and projects only the equipped light and public geometry', () => {
    const state = {
      ...advancedPlayClass('wizard', 5),
      purchases: [{ id: 'torch-basic', quantity: 1 }],
      weapons: [],
      stored: {},
    }
    const key = deriveCharacter(state).gear.lightOptions.find((l) => l.item.id === 'torch-basic')!.key
    const gear = gmHeroCombat(deriveCharacter({ ...state, heldLights: { left: key } }))
    expect(gear.heldLights).toContainEqual({ slot: 'left', id: 'torch-basic' })
    const table = initialGmTable()
    const heroes = (table.heroes = party())
    heroes[0].combat!.heldLights = gear.heldLights
    const encounter = gmPlaceSizedParticipant(
      { ...table.sessions[0].encounters[0], surface: 'stone', heroIds: [1] },
      { type: 'hero', id: 1 },
      point(2),
    )
    table.sessions[0].encounters[0] = encounter
    const hero = encounter.tokens[0]
    hero.lights = [{ id: 'torch-basic', on: true, slot: 'left' }]
    encounter.tokens.push({
      id: 93,
      kind: 'object',
      symbol: 'box',
      name: 'secret',
      x: 3,
      y: 3,
      scenery: 'crystal',
      color: 'ink',
      publication: { visible: false },
      lights: [{ on: true, id: 'sunrod' }],
    })
    encounter.lighting = { profile: 'cavern', level: 'off', ambient: 'dark', dim: [point(5)] }
    encounter.relief = [block()]
    const scene = () =>
      projectGmScene(
        { encounter, heroes, view: { diorama: true, east: new Set() } },
        initialGmPresentationSettings,
        'en',
      )
    const saved = readGmBackup(gmBackup(table))!.sessions[0].encounters[0]
    expect(saved.relief).toEqual(encounter.relief)
    expect(scene().lighting).toEqual(encounter.lighting)
    expect(scene().tokens.flatMap((t) => t.lights ?? [])).toEqual([{ id: 'torch-basic', on: true }])
    expect(activeLights(hero.lights, gear.heldLights)).toHaveLength(1)
    heroes[0].combat!.heldLights = gmHeroCombat(deriveCharacter(state)).heldLights
    expect(scene().tokens.flatMap((t) => t.lights ?? [])).toEqual([])
    expect(hero.lights[0].on).toBe(true)
    encounter.relief.push(block())
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
  })
})

describe('whole-square elevation', () => {
  it('keeps decorative stages at grade and converts older saved surfaces on load', () => {
    const table = initialGmTable()
    const board = table.sessions[0].encounters[0]
    board.relief = [{ ...block(), level: 0, trim: 'rise' }, block(5)]
    expect(validRelief([{ ...block(), level: 0.5 }], 16, 10)).toBe(false)
    expect(validRelief([{ ...block(), level: 3 }], 16, 10)).toBe(true)
    const legacy = JSON.parse(gmBackup(table))
    legacy.table.sessions[0].encounters[0].relief = board.relief.map(({ level, trim, ...c }) => ({
      ...c,
      metres: level ? 2 : 0.5,
    }))
    expect(readGmBackup(JSON.stringify(legacy))?.sessions[0].encounters[0].relief).toEqual(board.relief)
    expect(gmReliefMove(board, pawn(), point(4), [])).toMatchObject({ levelChange: 0, cost: 5, blocked: false })
    generateTerrain(board, { environment: 'tavern' }, 32)
    expect(board.relief!.every((c) => c.level === 0 && c.trim === 'rise')).toBe(true)
  })
  it('charges only the vertical part of a ladder twice and preserves full-speed flight', () => {
    const { board, actor } = scene()
    board.relief = [{ ...block(), level: 2, rim: 'ladder' }]
    const move = () => gmReliefMove(board, actor, point(4), [])
    expect(move()).toMatchObject({ distance: 15, cost: 25, levelChange: 2 })
    actor.speeds!.climb = 30
    actor.movementMode = 'climb'
    expect(move().cost).toBe(15)
    actor.speeds!.fly = 30
    actor.movementMode = 'fly'
    expect(move().cost).toBeCloseTo(Math.hypot(5, 10))
    actor.movementMode = 'walk'
    board.relief[0].rim = 'ramp'
    expect(move().cost).toBeCloseTo(Math.hypot(5, 10))
    board.relief = [
      { ...block(), level: -1, material: 'gap', walkable: false },
      { ...block(5), level: 2 },
    ]
    expect(gmReliefMove(board, actor, point(5), [], [], true)).toMatchObject({ levelChange: 2, distance: 10, cost: 15 })
  })
  it('measures reach and lamp radius between supports with the same Close diagonals', () => {
    const { board, actor } = scene()
    const target = { ...pawn(4), id: 2 }
    board.tokens.push(target)
    actor.lights = [{ id: 'torch-basic', on: true }]
    const check = () => illumination(board.columns, board.rows, board.tokens, board.relief, 'dark')
    board.relief = [{ ...block(3), level: 2 }]
    expect(gmActionDistance(actor, target, reliefIndex(board.relief))).toBeCloseTo(Math.hypot(5, 10))
    expect(gmActionField(board, actor, { feet: 5 }).targets).not.toContain(target)
    expect(check().at(point(9)).condition).toBe('dark')
    expect(check().at(point(8)).condition).toBe('lit')
    board.relief[0].level = 1
    expect(gmActionField(board, actor, { feet: 5 }).targets).toContain(target)
    board.relief.push(block(9))
    expect(check().at(point(9)).condition).toBe('lit')
    expect(actor.x).toBe(3)
  })
})

describe('continuous atmospheric field', () => {
  function film(tokens: GmToken[], dim: { x: number; y: number }[] = [], offsets?: Map<number, {x: number; y: number}>) {
    const columns = 16,
      rows = 14
    const field = illumination(columns, rows, tokens, undefined, 'dark', dim)
    const pixels = new Uint8ClampedArray(columns * rows * density * density * 4)
    paintLightFilm(
      {
        actors: tokens,
        offsets,
        columns,
        rows,
        ground: { at: reliefIndex(), shift: () => 0, inverse: (p) => p, base: () => 0, pitch: 0.6, relief: undefined },
        field,
        lighting: { ambient: 'dark', level: 'soft', profile: 'dungeon', dim },
        cold: new Set(),
        decorations: [],
      },
      pixels,
    )
    return (x: number, y: number) =>
      pixels[4 * (Math.floor(y * density) * columns * density + Math.floor(x * density)) + 3]
  }
  it('moves the visual beam to the painted glass while preserving the ground source', () => {
    const actor: GmToken = { ...source(6), y: 6, facing: 'east',
      lights: [{id: 'bullseye-lantern', beam: 'line', on: true}] }
    const before = illumination(16, 14, [actor], undefined, 'dark')
    const high = film([actor], [], new Map([[0, point(6.7, 6.05)]]))
    const low = film([actor], [], new Map([[0, point(6.7, 6.95)]]))
    expect(high(8, 6.1)).toBeLessThan(low(8, 6.1))
    expect(high(8, 6.9)).toBeGreaterThan(low(8, 6.9))
    expect(illumination(16, 14, [actor], undefined, 'dark').emitters).toEqual(before.emitters)
  })
  it('uses a continuous radial contour and preserves the interior of a marked dim zone', () => {
    // A carried torch is offset toward its holder's hand. Use a centred fixture for radial symmetry.
    const lamp: GmToken = { ...pawn(6, 6),kind:'object',lights:[{id:'fixture',on:true,band:'near'}] }
    const alpha = film([lamp])
    // Transpose samples about the source centre, including in the last square.
    expect(alpha(12.13, 7.15)).toBe(alpha(7.15, 12.13))
    const falloff = Array.from({ length: 12 }, (_, i) => alpha(12 + i / 12, 6.5))
    expect(new Set(falloff).size).toBeGreaterThan(9)
    expect(falloff[0]).toBeLessThan(falloff[11])
    const patch = film(
      [],
      Array.from({ length: 16 }, (_, i) => point(3 + (i % 4), 3 + Math.floor(i / 4))),
    )
    for (const x of [3.5, 4, 4.5, 5, 5.25]) for (const y of [4, 4.25, 4.5]) expect(patch(x, y)).toBe(52)
  })
  it('keeps the far side of a closed wall dark, even where another lamp overlaps on the near side', () => {
    const lamps = [source(2), { ...source(3), id: 2, y: 4 }]
    const wall: GmToken = { ...pawn(5, 0), id: 3, kind: 'object', terrain: 'wall', height: 14 }
    const alpha = film([...lamps, wall])
    expect(alpha(4.5, 3.5)).toBeLessThan(110)
    for (const x of [6.05, 6.5, 7.25]) for (const y of [2.4, 3.5, 4.8]) expect(alpha(x, y)).toBe(150)
    expect(film(lamps)(7.25, 3.5)).toBeLessThan(125)
  })
})
