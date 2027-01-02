import { describe, expect, it } from 'vitest'
import { gmMoveTo } from '@vagabond/domain/gm-facing'
import { illumination } from '@vagabond/domain/gm-lights'
import { gmRecordManualMove } from '@vagabond/domain/gm-movement'
import { validSources } from '@vagabond/domain/light-items'
import { hasVerticalPoses, monsterPlate } from '../apps/web/src/art/monster-render'
import { leagueCombatHero } from '../apps/web/src/ruinous-league/combat-hero'
import { leagueDiorama, leagueScenery, leagueTactical, leagueLights, leagueMerchants } from '../apps/web/src/ruinous-league/league-diorama'
import { savedExploration } from './fixtures/league-exploration'

describe('Ruinous League diorama', () => {
  it('projects only revealed material, without changing the saved room or party', () => {
    const save = savedExploration()
    const board = save.exploration!.rooms[0]
    const hero = leagueCombatHero(save.heroes[0])
    board.tokens.push({ ...board.tokens[1], id: 8, x: 5, scenery: 'fire', publication: { visible: false } })
    const original = JSON.stringify(save)
    const scene = leagueDiorama(board, [hero], false, 'dark', {})
    expect(scene.tokens.map((t) => t.id)).toEqual([1, 2])
    expect(scene.tokens[1]).toMatchObject({ door: 'locked', doorway: 'arch', terrain: 'wall' })
    expect(scene.surface).toBe('stone')
    expect(scene.lighting).toMatchObject({ ambient: 'dark', profile: 'dungeon' })
    expect(leagueDiorama(board, [hero], true, 'lit', {}).surface).toBe('grass')
    expect(leagueDiorama(save.exploration!.rooms[1], [], false, 'dim', {}).tokens[1].surface).toBe('water')
    expect(JSON.stringify(save)).toBe(original)
  })

  it('shows anonymous storage barriers as crates without changing named, concealed or playable objects', () => {
    const chest = { ...savedExploration().exploration!.rooms[0].tokens[1], door: undefined, name: '',
      scenery: 'chest' as const, mapRole: 'barrier' as const }
    expect(leagueScenery(chest)).toEqual({ ...chest, scenery: 'crate' })
    expect(chest.scenery).toBe('chest')
    for (const token of [{ ...chest, name: 'Cache' }, { ...chest, publication: { visible: false } },
      { ...chest, terrain: undefined }, { ...chest, mapRole: undefined }]) expect(leagueScenery(token)).toBe(token)
  })

  it('joins wide basalt walls in tactical view without mutating the room or exposing hidden terrain', () => {
    const room = savedExploration().exploration!.rooms[0]
    const wall = { ...room.tokens[1], id: 8, scenery: 'basalt' as const, width: room.columns, x: 0, y: 0 }
    room.tokens.push({ ...wall, publication: { visible: false } })
    expect(leagueTactical(room)).toBe(room)
    room.tokens.push({ ...wall, id: 9, y: room.rows - 1 })
    expect(leagueTactical(room)).toEqual({ ...room, surface: 'stone' })
    expect(room.surface).toBeUndefined()
    room.surface = 'grass'
    expect(leagueTactical(room)).toBe(room)
  })

  it('keeps candle emission independent of the ambient light and the other hand', () => {
    const save = savedExploration()
    const board = save.exploration!.rooms[0]
    const hero = leagueCombatHero(save.heroes[0])
    hero.combat!.heldLights = [
      { id: 'candle-basic', slot: 'left' },
      { id: 'lamp', slot: 'right' },
      { id: 'bullseye-lantern', slot: 'gear' },
    ]
    const [candle, lamp, beam] = leagueLights(hero, {})
    expect([candle.selection, lamp.selection, beam.selection]).toEqual(['close', 'near', 'cone'])
    const all = leagueDiorama(board, [hero], false, 'dark', {})
    expect(illumination(all.columns, all.rows, all.tokens, undefined, 'dark').emitters).toHaveLength(3)
    const scene = leagueDiorama(board, [hero], false, 'dark', { [lamp.key]: 'off', [beam.key]: 'off' })
    const field = illumination(scene.columns, scene.rows, scene.tokens, undefined, 'dark')
    expect(field.emitters).toHaveLength(1)
    expect(field.at({ x: 1, y: 2 }).condition).toBe('lit')
    expect(field.at({ x: 1, y: 3 }).condition).toBe('dark')
    const pair = leagueDiorama(board, [hero], false, 'dark', {
      [candle.key]: 'off',
      [lamp.key]: 'near',
      [beam.key]: 'cone',
    })
    expect(validSources(pair.tokens[0].lights)).toBe(true)
    expect(illumination(pair.columns, pair.rows, pair.tokens, undefined, 'dark').emitters).toHaveLength(2)
    expect(board.tokens[0].lights).toBeUndefined()
    board.tokens[0].lights = []
    expect(leagueDiorama(board, [hero], false, 'dark', {}).tokens[0].lights).toEqual([])
  })

  it('keeps each revealed merchant recognizable across purchases and reloads', () => {
    const room = savedExploration().exploration!.rooms[0]
    const vendor = { room: room.id, token: 98, stock: [], portraitSeed: 127 }
    room.tokens.push({ ...room.tokens[0], id: 98, kind: 'npc', heroId: undefined })
    const first = leagueMerchants(room, [vendor]).get(98)
    expect(first?.appearance).toBeDefined()
    expect(leagueMerchants(room, [{ ...vendor, stock: [{ id: 'dagger', quantity: 1 }] }]).get(98)).toEqual(first)
    expect(leagueMerchants(room, [{ ...vendor, portraitSeed: 129 }]).get(98)).not.toEqual(first)
    room.tokens[room.tokens.length - 1].publication = { visible: false }
    expect(leagueMerchants(room, [vendor]).size).toBe(0)
  })

  it('turns on the last leg of a move, with a stable side for two-view actors and unchanged footprints', () => {
    const board = savedExploration().exploration!.rooms[0]
    const [hero, door] = board.tokens
    expect(gmRecordManualMove(board, hero, { x: 4, y: 1 }, [])).toBe(hero)
    const east = gmRecordManualMove(board, hero, { x: 4, y: 1 }, [], [{ x: 1, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 1 }])
    expect(east.facing).toBe('east')
    expect(gmMoveTo(east, { x: 4, y: 3 }).facing).toBe('east')
    expect(gmMoveTo(east, { x: 3, y: 1 }).facing).toBe('west')
    expect(gmMoveTo(east, east)).toBe(east)
    expect(gmMoveTo(door, { x: 0, y: 1 }).facing).toBeUndefined()
    const long = { ...east, width: 5, height: 1 }
    const step = gmMoveTo(long, { x: 1, y: 3 }, hasVerticalPoses('sea-serpent'), [{ x: 1, y: 1 }])
    expect(step).toMatchObject({ x: 1, y: 3, width: 5, height: 1, facing: 'south' })
    expect(monsterPlate('sea-serpent', step.facing)).toBe('facings/sea-serpent-south')
    expect(gmMoveTo(step, { x: 1, y: 2 }, true).facing).toBe('north')
    expect(hasVerticalPoses('goblin')).toBe(false)
  })
})
