import { describe, it, expect } from 'vitest'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'
import { gmHeroKit, gmGearView, gmEquipHero } from '@vagabond/domain/gm-equipment'
import { portableLights, validSources } from '@vagabond/domain/light-items'
import { activeLights, illumination } from '@vagabond/domain/gm-lights'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { initialDecisions, type Decisions } from '@vagabond/domain/choices'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmRecordManualMove, gmTrackTurns, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmBackup, initialGmTable, readGmBackup, type GmToken } from '@vagabond/domain/gm-table'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'

const actor: GmToken = {
  id: 1,
  kind: 'hero',
  x: 1,
  y: 2,
  heroId: 1,
  color: 'blue',
  name: 'Bran',
  symbol: 'initials',
  speeds: { walk: 15 },
}
const target: GmToken = {
  id: 2,
  kind: 'enemy',
  x: 5,
  y: 2,
  color: 'red',
  name: 'Guard',
  symbol: 'skull',
  speeds: { walk: 10 },
}
const wall: GmToken = {
  id: 3,
  kind: 'object',
  x: 3,
  y: 2,
  color: 'ink',
  name: 'Door',
  symbol: 'door',
  door: 'closed',
  terrain: 'wall',
}
const create = () => {
  const table = initialGmTable()
  table.heroes = gmRepresentativeHeroes()
  const board = table.sessions[0].encounters[0]
  board.tokens = [actor, target, wall]
  board.heroIds = [1]
  return { table, board }
}

describe('GM turn tools', () => {
  it.each(portableLights)('lights %s on equip and respects the switch on the map', (id) => {
    const { table, board } = create()
    const state = { ...initialDecisions, ancestry: 'dwarf', purchases: [{ id, quantity: 1 }] }
    const hero = { ...table.heroes[0], ...gmSharedSheetContext(deriveCharacter(state), undefined, state) }
    const kit = gmHeroKit(hero)
    kit.slots.left = 'light:' + id
    const equipped = gmEquipHero(hero, kit)
    table.heroes[0] = equipped
    const held = equipped.combat?.heldLights
    expect(held).toContainEqual({ id, slot: 'left' })
    const lights = activeLights(undefined, held)
    expect(validSources(lights)).toBe(true)
    const scene = projectGmScene({ encounter: board, heroes: table.heroes }, initialGmPresentationSettings, 'pt')
    const visible = scene.tokens.find((t) => t.id === actor.id)!.lights
    for (const sources of [lights, visible]) {
      const field = illumination(12, 12, [{ ...actor, lights: sources }], undefined, 'dark')
      expect(field.emitters).toHaveLength(1)
      expect(field.at(actor).condition).toBe('lit')
    }
    expect(activeLights([{ ...lights[0], on: false }], held)).toEqual([])
    kit.slots.left = undefined
    expect(activeLights(lights, gmEquipHero(equipped, kit).combat?.heldLights)).toEqual([])
  })

  it('counts each leg, leaves forced movement free, and resets both sides only in a fresh round', () => {
    const { board } = create()
    const tracked = gmTrackTurns(board, true)
    const [a, b, door] = tracked.tokens
    const moved = gmRecordManualMove(tracked, a, { x: 2, y: 2 }, [])
    expect(moved.movement?.spent).toBe(5)
    expect(gmParticipantMovement(b).remaining).toBe(10)
    expect(door).toBe(wall)
    const forced = gmRecordManualMove(
      tracked,
      { ...moved, movement: { ...moved.movement!, displacement: 'forced' } },
      { x: 0, y: 2 },
      [],
    )
    expect(forced.movement?.spent).toBe(5)
    const paused = gmTrackTurns({ ...tracked, tokens: [moved, b, door] }, false)
    const resumed = gmTrackTurns(paused, true)
    expect(gmParticipantMovement(resumed.tokens[0]).remaining).toBe(10)
    expect(gmRecordManualMove(resumed, moved, { x: 2, y: 5 }, [])).toBe(moved)
    const retreat = gmRecordManualMove(resumed, moved, actor, [])
    expect(gmParticipantMovement(retreat).remaining).toBe(5)
    const next = gmTrackTurns(
      { ...resumed, tokens: [retreat, b, door], acted: { heroIds: [1], enemyIds: [2] } },
      true,
      true,
    )
    expect(next.acted).toBeUndefined()
    expect(gmParticipantMovement(next.tokens[0]).remaining).toBe(15)
    expect(next.tokens[0].movement?.origin).toEqual({ x: 1, y: 2 })
  })

  it('stops sight behind closed doors, covers part of a large target and respects a chosen center', () => {
    const { board } = create()
    const shot = gmActionField(board, actor, { feet: null })
    expect(shot.blockedTargets).toEqual([target])
    expect(shot.targets).toHaveLength(0)
    expect(shot.cells).toContainEqual({ x: 2, y: 2 })
    expect(
      gmActionField(board, actor, { feet: null, area: 'sphere', size: 10, centered: 'chosen' }, target).aimBlocked,
    ).toBe(true)
    const open = { ...wall, door: 'open' as const, terrain: undefined }
    expect(gmActionField({ ...board, tokens: [actor, target, open] }, actor, { feet: null }).targets).toContain(target)
    expect(gmActionField({ ...board, tokens: [actor, target, open] }, actor, { feet: 10 }).targets).not.toContain(
      target,
    )
    const large = { ...target, height: 4 }
    expect(gmActionField({ ...board, tokens: [actor, large, wall] }, actor, { feet: null }).coverTargets.has(2)).toBe(
      true,
    )
    const bench = { ...wall, door: undefined, terrain: undefined, symbol: 'box' as const, mapRole: 'obstacle' as const }
    const low = gmActionField({ ...board, tokens: [actor, target, bench] }, actor, { feet: null })
    expect(low.coverTargets.has(2)).toBe(true)
    expect(low.targets).toContain(target)
  })

  it('keeps equipped items and turn logs private, honors carried copies and honors saved lighting', () => {
    const { table, board } = create()
    const state: Decisions = {
      ...initialDecisions,
      ancestry: 'dwarf',
      heroClass: 'wizard',
      notes: 'private note',
      purchases: [
        { id: 'torch-basic', quantity: 1 },
        { id: 'dagger', quantity: 1 },
        { id: 'candle-basic', quantity: 2 },
      ],
      stored: { 'torch-basic': 1 },
      heldLights: { right: 'candle-basic' },
      weapons: [{ item: 'dagger', copy: 1, grip: '1h', hand: 'left' }],
    }
    const { combat } = gmSharedSheetContext(deriveCharacter(state), undefined, state)
    const hero = { ...table.heroes[0], combat }
    const kit = gmHeroKit(hero)
    expect(kit.slots).toMatchObject({ left: 'weapon:dagger|1|1h', right: 'light:candle-basic' })
    expect(gmGearView(hero, kit).gear.lightOptions.map((l) => l.item.id)).toEqual(['candle-basic'])
    expect(gmEquipHero(hero, kit)).toBe(hero)
    kit.slots.left = 'light:candle-basic'
    table.heroes[0] = gmEquipHero(hero, kit)
    expect(table.heroes[0].combat?.heldLights).toHaveLength(2)
    expect(combat.heldLights).toHaveLength(1)
    Object.assign(board, gmTrackTurns(board, true))
    const backup = gmBackup(table)
    expect(backup).not.toContain('private note')
    expect(readGmBackup(backup)!.heroes[0].combat?.loadout?.left).toBe('light:candle-basic')
    const publish = () =>
      projectGmScene({ encounter: board, heroes: table.heroes }, initialGmPresentationSettings, 'pt')
    expect(publish().lighting?.level).toBe('atmospheric')
    expect(JSON.stringify(publish())).not.toMatch(/trackTurns|loadout|torch-basic|spent/)
    board.lighting = { profile: 'dungeon', level: 'off' }
    expect(publish().lighting?.level).toBe('off')
  })
})
