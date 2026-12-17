import { expect, test } from 'vitest'
import {
  buildGmGeometry,
  gmEnvironments,
  gmLayoutDimensions,
  judgeGmEnvironment,
} from '@vagabond/domain/gm-encounter-layout'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { party } from './fixtures/gm-expedition'
import { gmLimits, isGmEncounter, newEncounter } from '@vagabond/domain/gm-table'
import { generateTerrain } from '@vagabond/domain/gm-terrain-plan'
import { gmSiteHistory } from '@vagabond/domain/gm-site-history'
import { masonryLayout } from '../apps/web/src/sheet/GmMasonry'
import { landscape } from '../apps/web/src/sheet/GmLandscape'

test('visible markers convey wear without depending on the order of private objects', () => {
  const surviving = { scenery: 'ivyArch', x: 2, y: 1 } as const
  const breach = { scenery: 'breachWall', x: 4, y: 1 } as const
  const colonized = { scenery: 'windfall', x: 3, y: 2 } as const
  expect(gmSiteHistory([surviving])).toBe('weathered')
  expect(gmSiteHistory([surviving, breach])).toBe('collapsed')
  expect(gmSiteHistory([colonized, surviving, breach])).toBe('overgrown')
  expect(gmSiteHistory([breach, surviving, colonized])).toBe('overgrown')
  expect(gmSiteHistory([])).toBe('maintained')
})

test('generated stair landings support their own monuments and leave the approach accessible', () => {
  for (const [environment, anchor] of [
    ['ruinedKeep', 'ivyArch'],
    ['seerShrine', 'starOwl'],
    ['sevenShrine', 'sevenRing'],
    ['sailingShip', 'stern'],
  ] as const) {
    const histories = new Set<string>()
    for (let seed = 0; seed < 64; seed++) {
      const layout = { environment, furnishing: seed % 2 ? ('dense' as const) : ('sparse' as const) }
      const size = gmLayoutDimensions(layout, 8 + (seed % 25), 8, 7, seed)
      const { tokens } = buildGmGeometry(size, size.shape, layout, seed, seed + 7, seed, 1 + (seed % 3))
      const board = { ...newEncounter(1), columns: size.columns, rows: size.rows, tokens }
      generateTerrain(board, layout, seed)
      const monument = tokens.find((t) => t.scenery === anchor)!
      const msg = environment + ' ' + seed
      expect(
        gmFootprintCells(monument).every((p) => board.relief?.some((c) => p.x === c.x && p.y === c.y)),
        msg,
      ).toBe(true)
      expect(
        board.relief?.some((c) => c.edges?.south === 'stairs'),
        msg,
      ).toBe(true)
      expect(isGmEncounter(board), msg).toBe(true)
      histories.add(gmSiteHistory(tokens))
    }
    if (environment === 'ruinedKeep' || environment === 'sevenShrine') expect(histories.size).toBeGreaterThan(1)
  }
})

test('ordinary geometry keeps connected entrances, accepted saves and a roster budget across sizes', () => {
  for (const environment of gmEnvironments.slice(0, gmEnvironments.indexOf('tavern'))) {
    for (let seed = 0; seed < 150; seed++) {
      const layout = { environment }
      const size = gmLayoutDimensions(layout, 8 + (seed % 25), 8, 7, seed)
      const { tokens, tiles } = buildGmGeometry(size, size.shape, layout, seed, seed + 7, seed, 1 + (seed % 3))
      const msg = environment + ' ' + seed
      expect(judgeGmEnvironment(size, tiles, environment).connected, msg).toBe(true)
      expect(tokens.length, msg).toBeLessThan(gmLimits.tokens - 12)
      expect(isGmEncounter({ ...newEncounter(1), columns: size.columns, rows: size.rows, tokens }), msg).toBe(true)
      for (const t of tokens) {
        if (t.scenery === 'reeds') {
          expect(
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(
              ([dx, dy]) =>
                t.x + dx >= 0 &&
                t.x + dx < size.columns &&
                tiles[(t.y + dy) * size.columns + t.x + dx]?.terrain === 'water',
            ),
            msg,
          ).toBe(true)
        }
        if (environment === 'flooded') expect(t.terrain, msg).toBe('water')
      }
    }
  }
}, 30000)

test('a bare cave joins its edited mass and keeps two mouths without freestanding props', () => {
  const size = { columns: 20, rows: 15 }
  const masks = new Set<string>()
  for (const seed of [7, 19, 32, 49, 81, 106, 223]) {
    const control = { environment: 'cave', obstacles: 'none', terrainDensity: 'none' } as const
    const { tokens } = buildGmGeometry(size, 'irregular', control, seed, 32, 33, 2)
    const plan = masonryLayout(tokens)
    const walls = tokens.filter((t) => t.terrain === 'wall')
    expect(walls.every((t) => t.scenery === 'basalt')).toBe(true)
    expect(plan.karst.size).toBe(walls.flatMap((t) => gmFootprintCells(t)).length)
    expect(tokens.filter((t) => t.mapRole === 'opening')).toHaveLength(2)
    expect(landscape(plan, { ...size, surface: 'stone' })?.layers).toContain('stone')
    const removed = walls[0]
    expect(masonryLayout(tokens.filter((t) => t !== removed)).karst.has(removed.x + ',' + removed.y)).toBe(false)
    masks.add([...plan.karst].join('/'))
  }
  expect(masks.size).toBeGreaterThanOrEqual(5)
})

test('a meander cannot attract a bridge parallel to the channel', () => {
  for (const rotate of [true, false]) {
    const board = { ...newEncounter(1), columns: 14, rows: 14 }
    for (let i = 0; i < 14; i++) {
      const start = i > 4 && i < 9 ? 3 : 5
      board.tokens.push({
        kind: 'object',
        name: '',
        symbol: 'waves',
        color: 'blue',
        terrain: 'water',
        id: i + 1,
        x: rotate ? i : start,
        y: rotate ? start : i,
        width: rotate ? 1 : 6,
        height: rotate ? 6 : 1,
      })
    }
    for (let seed = 0; seed < 20; seed++) {
      generateTerrain(board, { environment: 'crossing' }, seed)
      expect(board.relief).toHaveLength(6)
      expect(new Set(board.relief!.map((c) => (rotate ? c.x : c.y))).size).toBe(1)
    }
  }
})

test('ship and fishing decks keep the figurehead at the rail and paperwork off deck', () => {
  for (const variant of [undefined, 'fishing'] as const)
    for (let seed = 0; seed < 50; seed++) {
      const size = { columns: 22, rows: 16 }
      const { tokens } = buildGmGeometry(
        size,
        'rectangle',
        { environment: 'sailingShip', variant },
        seed,
        seed + 7,
        seed,
        2,
      )
      const rail = landscape(masonryLayout(tokens), { ...size, surface: 'wood' })!.rail!
      const bow = tokens.find((t) => t.scenery === 'prow')!
      expect(bow.x + bow.width!).toBe(rail.start + rail.ends.length - 1)
      const tip = rail.ends.at(-1)!
      expect((tip[0] + tip[1]) / 2).toBe(bow.y + 0.5)
      expect(tokens.some((t) => t.scenery === 'ledger' || t.scenery === 'cabinet')).toBe(false)
    }
})

test('long party members start a dry square inside the near rail on both vessel types', () => {
  for (const variant of [undefined, 'fishing'] as const) {
    for (const seed of [32, 49, 106]) {
      const { board } = generateGmTacticalDraft(
        {
          layout: { environment: 'sailingShip', variant },
          seed,
          heroes: party(),
          mode: 'full',
          size: seed === 49 ? 'large' : 'medium',
          distance: 'standard',
          manual: ['bandit', 'archer', seed === 106 ? 'dragon-young' : 'thug'].map((profileId) => ({
            profileId,
            copies: 1,
          })),
        },
        gmAreaCoverage,
      )
      const rider = board!.tokens.find((t) => t.kind === 'hero' && t.height === 2)!
      const nextRow = { x: rider.x, y: rider.y + 2, width: rider.width, height: 1 }
      expect(nextRow.y).toBeLessThan(board!.rows)
      expect(board!.tokens.some((t) => t.terrain === 'water' && gmFootprintsOverlap(t, nextRow))).toBe(false)
    }
  }
})
