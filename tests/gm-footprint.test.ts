import { describe, expect, it } from 'vitest'
import { gmCreatureActions, gmInGeometricRange } from '@vagabond/domain/gm-action-range'
import { gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmFootprintArchetypes, gmGenerateFootprint, gmParseFootprint, gmPrintFootprint, gmValidFootprint } from '@vagabond/domain/gm-footprint'
import { gmFootprintCells, gmFootprintDistance, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmMovementCells, gmParticipantMovement } from '@vagabond/domain/gm-movement'
import { gmFootprintMovementDistance, gmMovementOverlay } from '@vagabond/domain/gm-path'
import { gmCreatureFootprint, gmPlaceSizedParticipant } from '@vagabond/domain/gm-size'
import { gmBackup, gmLimits, initialGmTable, readGmBackup } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { gmActionField } from '../apps/web/src/sheet/gm-map-geometry'

const enemy = (id: number, profileId: string): GmEnemy => ({
  id, profileId, name: profileId, hp: 30, maxHp: 30, morale: 8, armor: 1, attacks: '', conditions: [],
})
const marker = (id: number, x: number, y: number): GmToken => ({ id, x, y, kind: 'enemy', name: String(id), color: 'ink', symbol: 'skull' })

describe('ocupação das criaturas na grade quadrada', () => {
  it('mantém contagem, conexão e bordas válidas para os arquétipos e os portes suportados', () => {
    for (const archetype of gmFootprintArchetypes) {
      if (archetype === 'custom') continue
      for (let count = 1; count <= 25; count++) {
        const { footprint, width, height } = gmGenerateFootprint(archetype, count, gmLimits.maxGrid)
        expect(footprint.count).toBe(count)
        expect(gmValidFootprint(footprint, width, height, gmLimits.maxGrid)).toBe(true)
      }
    }
    expect(gmParseFootprint('###\n#.#\n###', 8, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('##.\n..#', 3, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('##\n##', 5, gmLimits.maxGrid)).toBeUndefined()
    expect(gmParseFootprint('...\n.##\n..#', 3, gmLimits.maxGrid)).toMatchObject({ width: 2, height: 2 })
  })

  it('usa silhuetas específicas sem alterar a ocupação anterior dos perfis', () => {
    const profiles = [
      ['alligator-crocodile-giant', 8], ['slug-giant', 15], ['stone-colossus', 25],
      ['tarrasque', 25], ['hippopotamus-behemoth', 9], ['roc', 25], ['sea-serpent', 8], ['elephant', 9], ['roper', 4],
    ] as const
    const shapes = new Set<string>()
    for (const [index, [id, count]] of profiles.entries()) {
      const { footprint, width, height } = gmCreatureFootprint(enemy(index + 1, id))!
      expect(footprint?.count).toBe(count)
      expect(gmValidFootprint(footprint, width, height, gmLimits.maxGrid)).toBe(true)
      expect(width * height).toBeGreaterThan(count)
      shapes.add(gmPrintFootprint({ width, height, footprint }))
    }
    expect(shapes.size).toBe(profiles.length)
    expect(gmCreatureFootprint(enemy(1, 'goblin'))?.footprint).toBeUndefined()
  })

  it('preserva a silhueta e a âncora após quatro giros e valida o formato salvo', () => {
    const table = initialGmTable()
    const session = table.sessions[0]
    const encounter = session.encounters[0]
    encounter.enemies = [enemy(1, 'alligator-crocodile-giant')]
    const placed = gmPlaceSizedParticipant(encounter, { type: 'creature', id: 1 }, { x: 5, y: 4 })
    const before = placed.tokens[0]
    let rotated = before
    for (const facing of ['south', 'west', 'north', 'east']) {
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
