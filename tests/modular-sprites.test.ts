import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { bookBinding, bookWardrobe } from '../apps/web/src/art/modular/library'
import book from '../apps/web/src/art/modular/spellbooks.json'
import { examples } from '../apps/web/src/art/modular/benchmarks'
import { equipBook } from '../apps/web/src/art/modular/overlay'

const { plates, bindings } = book

test('the portable records retain every hand placement and the two concealed-hand exceptions', () => {
  expect(plates).toHaveLength(4)
  expect(new Set(bindings.map(b => b.name)).size).toBe(bindings.length)
  expect(bindings).toHaveLength(214)
  const marks = bindings.flatMap(b => b.placements)
  expect(marks).toHaveLength(1738)
  expect(marks.every(([cell]) => !!plates[cell])).toBe(true)
  expect(bookBinding('elf/casting')!.placements.filter(mark => mark.length === 4).map(mark => mark[3]))
    .toEqual([7, 4])
  for (const { base, name } of bindings) {
    expect(name.split('/')[0]).toBe(base.split('/')[0])
    expect(bookBinding(base)?.name).toBe(name)
  }
})

test('only the ancestry Shortsword is available for each reviewed fit', () => {
  for (const [ancestry, design] of [['human', 'wayfarer'], ['dwarf', 'forge'], ['orc', 'tusk']]) {
    expect(bookBinding(ancestry + '/sword')).toBeUndefined()
    expect(bookBinding(ancestry + '/' + design)).toBeDefined()
  }
  expect(examples.filter(e => e.archived).map(e => e.base.name)).toEqual(['human/sword'])
  expect(bookWardrobe()(examples[1].base)).toBeUndefined()
  expect(bookWardrobe()(examples[2].base)?.right).toBe('shortsword')
})

test.each(examples.map(e => [e.binding.name, e] as const))('%s preserves the complete original performance', (_, example) => {
  const { base, binding, digest } = example
  const before = structuredClone(base)
  const sheet = equipBook(base, binding, plates)
  const text = JSON.stringify(sheet, (_, value) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort()) : value)
  expect(createHash('sha256').update(text).digest('hex')).toBe(digest)
  expect(base).toEqual(before)
  const cast = sheet.motion === 'Cast' ? sheet : sheet.moves.Cast
  const release = cast.timeline.find(([at]) => at === cast.event[0])![1]
  const { x, y, offTip, rows } = sheet.frames[release]
  expect(rows[offTip![1] - y][offTip![0] - x]).toBe('K')
  expect(!!sheet.moves.Punch).toBe(!base.rightProp)
})

test('the active selection composes once and retires the previous equipment', () => {
  const wear = bookWardrobe()
  const base = examples[0].base
  const first = wear(base)
  expect(first).toBeDefined()
  expect(wear(base)).toBe(first)
  expect(wear({ ...base })).not.toBe(first)
  const other = wear(examples[2].base)
  expect(other).toBeDefined()
  expect(other).not.toBe(first)
  expect(bookBinding('human/unsupported')).toBeUndefined()
  expect(wear({ ...base, name: 'human/unsupported' })).toBeUndefined()
  expect(wear(examples[2].base)).not.toBe(other)
  expect(wear()).toBeUndefined()
})

test('unverified placements fail closed', () => {
  const { base, binding } = examples[0]
  const withMark = (mark: number[]) => equipBook(base, { ...binding, placements: binding.placements.with(0, mark) }, plates)
  expect(() => withMark([0, 0, 0])).toThrow('Detached')
  expect(() => equipBook(base, { ...binding, leather: undefined }, plates)).toThrow('grip')
  expect(() => equipBook({ ...base, both: true }, binding, plates)).toThrow('Unsupported')
  expect(() => equipBook({ ...base, left: 'shield' }, binding, plates)).toThrow('Unsupported')
  expect(() => withMark([0, 42, 52, 999])).toThrow('Invalid')
  expect(() => equipBook(examples[1].base, binding, plates)).toThrow('Wrong source')
  expect(() => equipBook(base, { ...binding, placements: binding.placements.slice(0, -1) }, plates)).toThrow('Incomplete')
  expect(() => equipBook(base, { ...binding, placements: binding.placements.with(3, binding.placements[0]) }, plates))
    .toThrow('open at release')
})
