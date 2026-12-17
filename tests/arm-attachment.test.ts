import { expect, test } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import { catalog } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { probe, raster } from '../scripts/player-art/arm-contact'

test('torch and lantern sleeves touch the garment directly on both shoulders', { timeout: 60000 }, () => {
  const failures: string[] = []
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const base = { ancestry, gender }
      const { options, defaults } = catalog(base)
      for (const outfit of options.outfit) {
        for (const left of ['torch', 'lantern'] as const) {
          const right = left === 'torch' ? 'lantern' : 'torch'
          const p = { ...base, appearance: { ...defaults, outfit }, left, right }
          const { seams, outside, gripCount } = probe(p, left === 'torch' ? 'cold' : 'warm')
          if (outside || gripCount !== 2 || seams.length !== 2 || seams.some((s) => s.overlap + s.edge === 0))
            failures.push([ancestry, gender, outfit, left, right].join('/'))
        }
      }
    }
  }
  expect(failures).toEqual([])
})

test('caestus uses the natural resting hand, including next to a katar or shield', { timeout: 30000 }, () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const base = { ancestry, gender }
      const pairs: [Portrait, Portrait][] = [
        [base, { ...base, left: 'fist', right: 'fist' }],
        [
          { ...base, left: 'shield' },
          { ...base, left: 'shield', right: 'fist' },
        ],
        [
          { ...base, right: 'knife' },
          { ...base, left: 'fist', right: 'knife' },
        ],
      ]
      for (const [natural, equipped] of pairs) {
        // raster() also verifies that the complete east image mirrors the west.
        const first = raster(natural)
        const second = raster(equipped)
        expect(first.w).toBe(second.w)
        expect(
          first.west.every((rgb, i) => rgb === second.west[i]),
          JSON.stringify(equipped),
        ).toBe(true)
      }
    }
  }
})
