import { describe, expect, it } from 'vitest'
import { creatureVariants, gmCreatures } from '@vagabond/rulebook/gm-creatures'
import { gmCreatureActions, gmInGeometricRange } from '@vagabond/domain/gm-action-range'
import { gmTurnFacing, gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintFamilies, gmGenerateFootprint, gmParseFootprint, gmPrintFootprint, gmValidFootprint } from '@vagabond/domain/gm-footprint'
import { gmFootprintCells, gmFootprintDistance, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmFootprintMovementDistance, gmMovementOverlay } from '@vagabond/domain/gm-path'
import { gmCreatureFootprint, gmPlaceSizedParticipant, gmProfileSize } from '@vagabond/domain/gm-size'
import { gmBackup, gmLimits, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'

const enemy = (id: number, profileId: string): GmEnemy => ({
  id, profileId, name: profileId, hp: 30, maxHp: 30, morale: 8, armor: 1, attacks: '', conditions: [],
})
const marker = (id: number, x: number, y: number): GmToken => ({ id, x, y, kind: 'enemy', name: String(id), color: 'ink', symbol: 'skull' })

describe('ocupação das criaturas na grade quadrada', () => {
  it('vira monstros a oeste e aliados e invocações a leste sem girar marcadores anteriores', () => {
    const enemies: GmEnemy[] = [enemy(1, 'alligator-crocodile-giant'), { ...enemy(2, 'wolf'), kind: 'npc' }, enemy(3, 'grim-reaper'), enemy(4, 'rat')]
    let board = { ...initialGmTable().sessions[0].encounters[0], enemies, heroIds: [1] }
    board = gmPlaceSizedParticipant(board, { type: 'hero', id: 1 }, { x: 0, y: 0 })
    expect(board.tokens[0].facing).toBe('east')
    board.tokens[0].facing = 'north'
    for (const { id } of enemies) board = gmPlaceSizedParticipant(board, { type: 'creature', id }, { x: 3, y: id + 1 })
    expect(board.tokens.map(({ facing }) => facing)).toEqual(['north', 'west', 'east', 'east', 'west'])
  })

  it('posiciona e gira a base do centauro com dois quadrados enfileirados, sem ampliar no mapa hexagonal', () => {
    const board = { ...initialGmTable().sessions[0].encounters[0], columns: 8, rows: 8, heroIds: [1], tokens: [] }
    const link = { type: 'hero', id: 1 } as const
    for (const ancestry of ['Centauro', 'Centaura', 'Centaur']) {
      const placed = gmPlaceSizedParticipant(board, link, { x: 7, y: 7 }, { id: 1, ancestry })
      const token = placed.tokens[0]
      expect(token).toMatchObject({ width: 1, height: 2, facing: 'east' })
      expect(gmFootprintCells(token)).toEqual([{ x: 7, y: 6 }, { x: 7, y: 7 }])
      const turned = gmTurnToken(placed, { ...token, x: 3, y: 3 }, 1)
      expect(turned).toMatchObject({ width: 2, height: 1, facing: 'south' })
      expect(gmFootprintCells(turned)).toHaveLength(2)
    }
    const hex = gmPlaceSizedParticipant({ ...board, grid: { mode: 'hex', hexKm: 5 } }, link, { x: 2, y: 2 }, { id: 1, ancestry: 'Centaur' })
    expect(gmFootprintCells(hex.tokens[0], true)).toEqual([{ x: 2, y: 2 }])
    const human = gmPlaceSizedParticipant(board, link, { x: 2, y: 2 }, { id: 1, ancestry: 'Humano' })
    expect(gmFootprintCells(human.tokens[0])).toEqual([{ x: 2, y: 2 }])
  })

  it('preserva contagens explícitas e gera bases com o mesmo eixo de simetria', () => {
    for (const family of gmFootprintFamilies) {
      for (let count = 1; count <= 25; count++) {
        const layout = gmGenerateFootprint(family, count, gmLimits.maxGrid)!
        const { footprint, width, height } = layout
        expect(footprint.count).toBe(count)
        expect(gmValidFootprint(footprint, width, height, gmLimits.maxGrid)).toBe(true)
        for (const row of gmPrintFootprint(layout).split('\n')) expect(row).toBe([...row].reverse().join(''))
      }
    }
    expect(gmParseFootprint('###\n#.#\n###', 8, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('##.\n..#', 3, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('##\n##', 5, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('...\n.##\n..#', 3, gmLimits.maxGrid)).toMatchObject({ width: 2, height: 2 })
  })

  it('usa as formas da prancha com a contagem e a frente previstas', () => {
    const profiles = [
      ['alligator-crocodile-giant', 8, 'elongated', 'east', '####\n####'],
      ['slug-giant', 12, 'elongated', 'east', '######\n######'],
      ['stone-colossus', 21, 'compact', 'north'],
      ['tarrasque', 24, 'bulky', 'north'],
      ['hippopotamus-behemoth', 9, 'compact', 'north'],
      ['roc', 24, 'broad', 'north'],
      ['sea-serpent', 8, 'elongated', 'east', '########'],
      ['elephant', 6, 'bulky', 'east', '###\n###'],
      ['roper', 4, 'simple', 'north'],
      ['dragon-ancient', 16, 'elongated', 'north', '.##.\n####\n####\n####\n.##.'],
      ['dragon-elder', 8, 'elongated', 'north', '.#.\n###\n###\n.#.'],
      ['dragon-young', 4, 'simple', 'north', '##\n##'],
      ['zombie-dragon', 16, 'elongated', 'north', '.##.\n####\n####\n####\n.##.'],
    ] as const
    for (const [index, [id, count, archetype, facing, mask]] of profiles.entries()) {
      const layout = gmCreatureFootprint(enemy(index + 1, id))!
      expect(layout.footprint).toMatchObject({ archetype, count })
      expect(layout.facing).toBe(facing)
      if (mask) expect(gmPrintFootprint(layout)).toBe(mask)
    }
    expect(gmCreatureFootprint(enemy(1, 'goblin'))?.footprint).toBeUndefined()
  })

  it('mantém os portes, a simetria e a orientação do Bestiário inteiro', () => {
    const sizes = { small: [1, 1], medium: [1, 1], large: [1, 4], huge: [5, 9], giant: [10, 16], colossal: [17, Infinity] }
    for (const profile of gmCreatures) {
      for (let variant = 0; variant < creatureVariants(profile).length; variant++) {
        const creature = { ...enemy(1, profile.id), variant }
        const size = gmProfileSize(creature)
        if (!size) continue
        const original = gmCreatureFootprint(creature)!
        const [min, max] = sizes[size]
        const count = original.footprint?.count ?? 1
        expect(count, profile.id).toBeGreaterThanOrEqual(min)
        expect(count, profile.id).toBeLessThanOrEqual(max)
        if (!original.footprint) continue
        expect(gmValidFootprint(original.footprint, original.width, original.height, gmLimits.maxGrid), profile.id).toBe(true)
        const vertical = original.facing === 'north' || original.facing === 'south'
        const length = vertical ? original.height : original.width
        const width = vertical ? original.width : original.height
        if (original.footprint.archetype === 'elongated') expect(length, profile.id).toBeGreaterThan(width)
        if (original.footprint.archetype === 'broad') expect(width, profile.id).toBeGreaterThanOrEqual(length)
        const token = { ...marker(1, 10, 10), ...original }
        let rotated = token
        for (let i = 0; i < 4; i++) {
          const rows = gmPrintFootprint(rotated).split('\n')
          expect(rows, profile.id).toEqual([...rows].reverse())
          for (const row of rows) expect(row, profile.id).toBe([...row].reverse().join(''))
          const next = gmTurnToken({ columns: gmLimits.maxGrid, rows: gmLimits.maxGrid }, rotated, 1)
          expect(next.facing, profile.id).toBe(gmTurnFacing(rotated.facing!, 1))
          rotated = next
        }
        expect(rotated).toEqual(token)
      }
    }
  })

  it('preserva a silhueta e a âncora após quatro giros e valida o formato salvo', () => {
    const table = initialGmTable()
    const session = table.sessions[0]
    const encounter = session.encounters[0]
    encounter.enemies = [enemy(1, 'alligator-crocodile-giant')]
    const placed = gmPlaceSizedParticipant(encounter, { type: 'creature', id: 1 }, { x: 5, y: 4 })
    const before = placed.tokens[0]
    let rotated = before
    expect(before.facing).toBe('west')
    for (const facing of ['north', 'east', 'south', 'west']) {
      rotated = gmTurnToken(placed, rotated, 1)
      expect(rotated.facing).toBe(facing)
      expect(gmFootprintCells(rotated)).toHaveLength(8)
    }
    expect(rotated).toEqual(before)
    const sideways = gmTurnToken(placed, before, 1)
    session.encounters[0] = { ...placed, tokens: [sideways] }
    expect(readGmBackup(gmBackup(table))?.sessions[0].encounters[0].tokens).toEqual([sideways])
    sideways.footprint!.cells[0] = sideways.footprint!.cells[1]
    expect(readGmBackup(gmBackup(table))).toBeUndefined()
  })

  it('usa as células reais para passagem, terreno, alcance e elegibilidade', () => {
    const board = initialGmTable().sessions[0].encounters[0]
    const slug = enemy(1, 'slug-giant')
    const actor = { ...marker(1, 2, 2), enemyId: slug.id, speeds: { walk: 5 },
      ...gmParseFootprint('.##\n###', 5, gmLimits.maxGrid)! }
    const wall = { ...marker(2, 1, 2), kind: 'object', terrain: 'wall' } satisfies GmToken
    board.enemies = [slug]
    board.tokens = [actor, wall]
    const movement = gmParticipantMovement(actor, undefined, slug)
    expect(gmFootprintsOverlap({ ...actor, x: 1 }, wall)).toBe(false)
    expect(gmMovementCells(board, actor, movement)).toContainEqual({ x: 1, y: 2, cost: 5 })
    wall.y = 3
    expect(gmMovementCells(board, actor, movement)).not.toContainEqual({ x: 1, y: 2, cost: 5 })
    expect(gmMovementOverlay(actor, board.columns, board.rows, 5)).not.toContainEqual({ x: 1, y: 2 })
    expect(gmMovementOverlay(actor, board.columns, board.rows, 5)).toContainEqual({ x: 1, y: 3 })
    expect(gmFootprintMovementDistance(actor, { x: 1, y: 3 }, actor)).toBe(Math.SQRT2 * 5)

    const long = { ...actor, ...gmParseFootprint('..#.\n..#.\n####', 6, gmLimits.maxGrid)! }
    const gap = marker(3, 1, 2)
    const edge = { ...marker(4, 1, 3), height: 2 }
    board.tokens = [long, gap, edge]
    const bite = gmCreatureActions(slug)[1].range!
    expect(gmFootprintDistance(long, gap, false)).toBe(2)
    expect(gmInGeometricRange(long, gap, bite)).toBe(false)
    expect(gmInGeometricRange(long, edge, bite)).toBe(true)
    expect(gmActionField(board, long, bite).targets).toEqual([edge])
  })
})
