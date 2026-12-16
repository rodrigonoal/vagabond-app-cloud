import { expect, test } from 'vitest'
import { recipeIds, recipeFor } from '@vagabond/domain/gm-environment-recipes'
import { gmLayoutDimensions, buildGmGeometry, judgeGmEnvironment } from '@vagabond/domain/gm-encounter-layout'
import { gmLimits } from '@vagabond/domain/gm-table'
import { parseTacticalDraftRequest } from '../packages/server/src/tactical-generation'

test('only the opt-in profile has Laurewind recipes and religious themes', () => {
  const themed = recipeIds.filter((id) => recipeFor(id)?.profile === 'Laurewind')
  expect(themed).toHaveLength(27)
  for (const sanctuary of ['temple', 'shrine']) {
    const names = themed
      .filter((id) => recipeFor(id)?.sanctuary === sanctuary)
      .map((id) => recipeFor(id)!.name[1].split(' · ')[1])
    expect(names).toEqual(['One', 'Hearth', 'Seer (proposal)', 'Stray', 'Lost', 'Public Five', 'Sevenfold ruins'])
  }
  expect(recipeFor('temple')?.profile).toBeUndefined()
  expect(recipeFor('frozenDocks')?.profile).toBeUndefined()
})

test('custom dimensions and furnishing preferences survive the shared generation request', () => {
  const layout = { environment: 'oneTemple', ambient:'dark', columns: 27, rows: 18, furnishing: 'dense' } as const
  const draft = { layout, heroes: [], seed: 7, size: 'medium', mode: 'geometry', distance: 'standard' }
  expect(parseTacticalDraftRequest(draft).layout).toEqual(layout)
  expect(gmLayoutDimensions(layout, 42, 9, 7, 10)).toMatchObject({ columns: 27, rows: 18 })
  for (const invalid of [{ columns: 31 }, { rows: -1 }, { furnishing: 'random' },{ambient:'automatic'}])
    expect(() => parseTacticalDraftRequest({ ...draft, layout: { ...layout, ...invalid } })).toThrow()
})

test('passages remain usable on both sides at tall, dense and minimum sizes', () => {
  for (const environment of recipeIds) {
    const recipe = recipeFor(environment)!
    for (let seed = 0; seed < 60; seed++) {
      const columns = seed % 3 === 2 ? 30 : recipe.min[0]
      const rows = seed % 3 === 0 ? recipe.min[1] : 30
      const layout = {
        environment,
        columns,
        rows,
        furnishing: seed % 3 === 2 ? ('dense' as const) : ('sparse' as const),
      }
      const { tiles, tokens } = buildGmGeometry(
        { columns, rows },
        'rectangle',
        layout,
        seed,
        seed + 7,
        seed,
        1 + (seed % 3),
      )
      const dry = tiles.map((t) => (t.terrain === 'water' ? { terrain: 'wall' as const } : t))
      const msg = environment + ' ' + seed
      expect(judgeGmEnvironment({ columns, rows }, dry, environment).connected, msg).toBe(true)
      expect(tokens.length, msg).toBeLessThan(gmLimits.tokens - 12)
      for (const id of recipe.required)
        expect(
          tokens.some((t) => t.scenery === id),
          msg + ' ' + id,
        ).toBe(true)
      for (const t of tokens.filter((t) => t.door === 'open')) {
        const side = (t.height ?? 1) > 1
        for (const dir of [-1, 1])
          for (let i = 0; i < Math.max(t.height ?? 1, t.width ?? 1); i++) {
            const x = t.x + (side ? dir : i),
              y = t.y + (side ? i : dir)
            if (x >= 0 && y >= 0 && x < columns && y < rows)
              expect(dry[y * columns + x].terrain, msg + ' ' + x + ',' + y).not.toBe('wall')
          }
      }
    }
  }
}, 60000)
