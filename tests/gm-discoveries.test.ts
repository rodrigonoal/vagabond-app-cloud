import { expect, test } from 'vitest'
import { gmEnvironments, buildGmGeometry, gmLayoutDimensions } from '@vagabond/domain/gm-encounter-layout'
import { gmSeededRandom } from '@vagabond/domain/gm-generation-random'
import { itemById } from '@vagabond/domain/gear'
import {
  discoveryLevels,
  discoveryOdds,
  generateDiscoveries,
  normalDiscoveries,
  rollDiscoveryTreasure,
} from '@vagabond/domain/gm-discoveries'
import type { GmDiscovery } from '@vagabond/domain/gm-discovery-state'
import { validDiscovery, syncDiscoveryHosts, triggerDiscoveries, trapTable } from '@vagabond/domain/gm-discovery-state'
import { initialGmTable, readGmBackup, gmBackup, isGmEncounter } from '@vagabond/domain/gm-table'
import type { GmToken } from '@vagabond/domain/gm-table'
import { splitCloudDesk, restoreCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { projectGmScene, initialGmPresentationSettings } from '@vagabond/domain/gm-presentation'

const fresh = () => initialGmTable().sessions[0].encounters[0]
const high = { loot: 'high', traps: 'high' } as const
const trap: GmDiscovery = {
  id: 1,
  x: 4,
  y: 3,
  width: 2,
  height: 1,
  kind: 'trap',
  state: 'hidden',
  title: 'Private trap',
  notes: 'secret',
  rule: 1,
}
const pawn: GmToken = {
  id: 22,
  x: 1,
  y: 2,
  width: 2,
  height: 2,
  kind: 'enemy',
  symbol: 'paw',
  color: 'red',
  name: 'Mover',
}
test('only occupied cells on the committed route can trip an armed trap', () => {
  const board = { ...fresh(), discoveries: [trap] }
  const end = { x: 7, y: 2 }
  const hit = triggerDiscoveries(board, pawn, [], end)
  expect(hit.discoveries[0]).toMatchObject({ pending: true, state: 'triggered', triggeredBy: pawn.id })
  expect(triggerDiscoveries(hit, pawn, [], end)).toBe(hit)
  expect(
    triggerDiscoveries(
      board,
      pawn,
      [
        { x: 1, y: 0 },
        { x: 7, y: 0 },
      ],
      end,
    ),
  ).toBe(board)
  expect(triggerDiscoveries(board, pawn, [end], pawn).discoveries[0].pending).toBe(true)
  expect(triggerDiscoveries(board, { ...pawn, kind: 'object' }, [], end)).toBe(board)
  expect(triggerDiscoveries(board, { ...pawn, x: 4 }, [], end)).toBe(board)
  const off = { ...board, discoveries: [{ ...trap, state: 'disarmed' as const }] }
  expect(triggerDiscoveries(off, pawn, [], end)).toBe(off)
  const corner = {
    ...pawn,
    footprint: {
      archetype: 'custom' as const,
      count: 3,
      cells: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    },
  }
  expect(triggerDiscoveries(board, corner, [], { x: 3, y: 2 })).toBe(board)
  expect(triggerDiscoveries(board, corner, [], { x: 4, y: 2 }).discoveries[0].pending).toBe(true)
  expect(
    triggerDiscoveries(board, { ...pawn, width: 1, height: 1, kind: 'hero' }, [], { x: 6, y: 4 }).discoveries[0]
      .pending,
  ).toBe(true)
})
test('unrevealed state survives archives and sync, while the player protocol is an allowlist', () => {
  const table = initialGmTable(),
    board = table.sessions[0].encounters[0]
  const project = () => projectGmScene({ encounter: board, heroes: [] }, initialGmPresentationSettings, 'pt')
  const none = project()
  board.discoveries = [
    { ...trap, state: 'triggered', pending: true, triggeredBy: 22 },
    { ...trap, id: 2, title: 'Offering', kind: 'treasure', state: 'found', rule: undefined },
  ]
  expect(project()).toEqual(none)
  board.discoveries[1].revealed = true
  expect(project()).toEqual({
    ...none,
    discoveries: [{ x: 4, y: 3, width: 2, height: 1, title: 'Offering', kind: 'treasure' }],
  })
  for (const saved of [readGmBackup(gmBackup(table)), restoreCloudDesk(splitCloudDesk(table))])
    expect(saved?.sessions[0].encounters[0].discoveries).toEqual(board.discoveries)
  for (const change of [{ x: -1 }, { width: 0 }, { height: 500 }, { rule: 99 }, { id: 0 }, { state: 'collected' }])
    expect(isGmEncounter({ ...board, discoveries: [{ ...trap, ...change }] })).toBe(false)
  const host = { ...pawn, kind: 'object' as const }
  const attached = { ...board, tokens: [host], discoveries: [{ ...board.discoveries[1], host: host.id }] }
  expect(syncDiscoveryHosts(attached).discoveries?.[0].x).toBe(host.x)
  expect(syncDiscoveryHosts({ ...attached, tokens: [] }).discoveries?.[0].host).toBeUndefined()
})
test('site odds are once per environment, independent and bounded', () => {
  const board = fresh()
  const odds = discoveryLevels.map((level) => discoveryOdds('dungeon', { loot: level, traps: level }))
  expect(odds.map((o) => o.loot)).toEqual([0, 20, 50, 80])
  expect(odds.map((o) => o.traps)).toEqual([0, 5, 15, 35])
  expect(discoveryOdds('tavern', normalDiscoveries).traps).toBeLessThan(15)
  const risk = [0, 0]
  for (let seed = 0; seed < 1200; seed++) {
    const both = generateDiscoveries(board, 'dungeon', normalDiscoveries, seed, seed + 2000)
    if (both.some((d) => d.kind === 'trap')) risk[0]++
    if (both.some((d) => d.kind !== 'trap')) risk[1]++
  }
  expect(risk[0]).toBeGreaterThan(135)
  expect(risk[0]).toBeLessThan(225)
  expect(risk[1]).toBeGreaterThan(540)
  expect(risk[1]).toBeLessThan(660)
})
test('all sites use real catalog entries, valid rule rows and legal locations', () => {
  const sources = new Set()
  for (const environment of gmEnvironments) {
    const layout = { environment },
      size = gmLayoutDimensions(layout, 14, 9, 7, 32)
    const { tokens } = buildGmGeometry(size, size.shape, layout, 32, 49, 32, 2)
    const board = { ...fresh(), columns: size.columns, rows: size.rows, tokens }
    for (let i = 0; i < 80; i++) {
      const all = generateDiscoveries(board, environment, high, i, i + 300)
      if (all.length > 4) throw Error(environment)
      for (const d of all) {
        sources.add(d.source)
        if (!validDiscovery(d, size.columns, size.rows) || (d.itemId && !itemById.has(d.itemId)))
          throw Error(environment + JSON.stringify(d))
        if (d.kind === 'trap') {
          if (
            !trapTable.rows.some((t) => t.first === d.rule) ||
            tokens.some(
              (t) =>
                (t.terrain === 'wall' || t.terrain === 'water' || t.mapRole === 'start' || t.kind !== 'object') &&
                gmFootprintsOverlap(t, d),
            )
          )
            throw Error(environment)
        }
      }
    }
  }
  expect(sources).toEqual(new Set(['table', 'catalog', 'formula', 'relic', 'hazard']))
  const rolls = Array.from({ length: 300 }, (_, i) => rollDiscoveryTreasure(gmSeededRandom(i)))
  expect(rolls.some((d) => d.roll!.split('→').length >= 3)).toBe(true)
  expect(rolls.every((d) => validDiscovery({ ...trap, ...d, rule: undefined }, 12, 12))).toBe(true)
}, 30000)
test('changing either frequency leaves terrain, deployments and the other stream intact', () => {
  const request = {
    seed: 32,
    layout: { environment: 'alchemyLab' },
    heroes: gmRepresentativeHeroes(),
    size: 'medium',
    mode: 'full',
    distance: 'standard',
    manual: [{ profileId: 'bandit', copies: 3 }],
  } as const
  const gen = (discoveries: typeof normalDiscoveries) =>
    generateGmTacticalDraft({ ...request, discoveries }, gmAreaCoverage).board!
  const both = gen(high)
  expect(both).toBeDefined()
  const rest = { ...both, discoveries: undefined }
  expect(gen({ loot: 'none', traps: 'none' })).toEqual(rest)
  expect(gen(high)).toEqual(both)
  for (const key of ['loot', 'traps'] as const) {
    const single = gen({ ...high, [key]: 'none' })
    expect({ ...single, discoveries: undefined }).toEqual(rest)
    expect(single.discoveries ?? []).toEqual(
      (both.discoveries ?? []).filter((d) => (d.kind === 'trap') === (key === 'loot')),
    )
  }
  const source = { ...both, discoveries: [{ ...trap, state: 'disarmed' as const }] }
  expect(
    generateGmTacticalDraft({ ...request, source, regenerate: 'positions', revision: 2 }, gmAreaCoverage).board
      ?.discoveries,
  ).toEqual(source.discoveries)
})
