import { expect, test } from 'vitest'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { recipeFor } from '@vagabond/domain/gm-environment-recipes'
import { composeEnvironment } from '@vagabond/domain/gm-environment-builder'
import { judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { isGmEncounter } from '@vagabond/domain/gm-table'
import { parseTacticalDraftRequest } from '../packages/server/src/tactical-generation'
import { landscape, outline } from '../apps/web/src/sheet/GmLandscape'
import { masonryLayout } from '../apps/web/src/sheet/GmMasonry'
import { party } from './fixtures/gm-expedition'

for (const environment of ['woodlandCamp', 'iceCave', 'sailingShip', 'frozenDocks', 'snowStreet'] as const) {
  test(environment + ' varies the structure at constant dimensions, independent of furnishings', () => {
    const recipe = recipeFor(environment)!
    const [columns, rows] = recipe.min
    const plans = new Set<string>()
    for (const seed of [32, 7, 19, 49, 81, 106]) {
      const { tokens, tiles } = composeEnvironment(recipe, columns, rows, seed, 44, 3)
      const board = { columns, rows, surface: recipe.ground }
      const original = JSON.stringify(tokens)
      const art = landscape(masonryLayout(tokens), board)
      expect(art).toBeDefined()
      expect(JSON.stringify(tokens)).toBe(original)
      if (environment === 'sailingShip') expect(art?.rail).toBeDefined()
      if (environment === 'frozenDocks') {
        expect(tiles.slice(-columns).every((t) => t.terrain === 'water')).toBe(true)
        const sea = tiles.map((t) => (t.terrain === 'water' ? {} : { terrain: 'wall' as const }))
        expect(judgeGmEnvironment(board, sea, environment).connected).toBe(true)
      }
      const structural = tokens.filter((t) =>
        environment === 'iceCave'
          ? t.scenery === 'ledge' || t.y === 0
          : environment === 'woodlandCamp'
            ? t.scenery === 'tent' || t.surface === 'dirt'
            : environment === 'snowStreet'
              ? t.surface === 'cobblestone'
              : t.terrain === 'water',
      )
      plans.add(
        structural
          .flatMap((t) => gmFootprintCells(t))
          .map(({ x, y }) => y * columns + x)
          .sort()
          .join(','),
      )
    }
    expect(plans.size).toBeGreaterThanOrEqual(4)
  })
}

test('terrain outlines follow edits and preserve holes and diagonal contacts', () => {
  const path = outline(5, 5, (x, y) => x === 0 || x === 4 || y === 0 || y === 4 || (x === 2 && y === 2))
  expect(path.match(/Z/g)).toHaveLength(3)
  expect(outline(4, 4, (x, y) => x === y)).not.toContain('NaN')
  const recipe = recipeFor('sailingShip')!
  const { tokens } = composeEnvironment(recipe, 20, 14, 32, 7, 3)
  const board = { surface: recipe.ground, columns: 20, rows: 14 }
  expect(landscape(masonryLayout(tokens), board)?.rail).toBeDefined()
  expect(
    landscape(masonryLayout([...tokens, { id: 500, x: 10, y: 7, kind: 'object', surface: 'sea' }]), board)?.rail,
  ).toBeUndefined()
})

test('snowy camp and fishing boat use existing layouts through the server and editor', () => {
  for (const [environment, variant] of [
    ['woodlandCamp', 'snow'],
    ['sailingShip', 'fishing'],
  ] as const) {
    const request = {
      mode: 'full',
      size: 'medium',
      distance: 'standard',
      seed: 32,
      heroes: party(),
      manual: [{ profileId: 'bandit', copies: 3, variant: 0 }],
      layout: { environment, variant },
    }
    const parsed = parseTacticalDraftRequest(request)
    expect(parsed.layout).toEqual(request.layout)
    const result = generateGmTacticalDraft(parsed, gmAreaCoverage)
    expect(result.status).toBe('ready')
    const board = result.board!
    expect(isGmEncounter(board)).toBe(true)
    const recipe = recipeFor(environment, variant)!
    expect(board.surface).toBe(recipe.ground)
    for (const id of recipe.required) expect(board.tokens.some((t) => t.scenery === id)).toBe(true)
    expect(board.tokens.some((t) => t.scenery === 'mainmast' || t.scenery === 'oak')).toBe(false)
    expect(() => parseTacticalDraftRequest({ ...request, layout: { environment: 'tavern', variant } })).toThrow()
  }
}, 30000)
