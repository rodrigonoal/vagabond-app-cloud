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

test('two axes widen every base without shifting the original foot registration', () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const base = { ancestry, gender }
      const span = ({ w, west }: ReturnType<typeof raster>) => {
        let left = w,
          right = 0
        west.forEach((v, i) => {
          if (v) {
            left = Math.min(left, i % w)
            right = Math.max(right, i % w)
          }
        })
        return right - left + 1
      }
      const rest = raster(base)
      const equipped = raster({ ...base, left: 'axe', right: 'axe' })
      expect(span(equipped), ancestry + ' ' + gender).toBeGreaterThan(span(rest))
      const feet = (frame: typeof rest) =>
        Array.from(frame.west.slice(-frame.w * 4)).filter((_, i) => Math.abs((i % frame.w) - frame.w / 2) < 20)
      expect(feet(equipped)).toEqual(feet(rest))
    }
  }
})

test('the female Orc grips a braced weapon with two hands and a single visible sleeve', () => {
  for (const right of ['hammer', 'axe', 'sword'] as const) {
    const pose = probe({ ancestry: 'orc', gender: 'feminine', right, both: true })
    expect(pose.gripCount, right).toBe(2)
    expect(pose.seams, right).toHaveLength(1)
    expect(pose.seams[0].overlap, right).toBeGreaterThan(0)
    expect(pose.outside, right).toBe(0)
  }
})
