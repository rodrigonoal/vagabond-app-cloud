// Run from the repository root with Node 24 and --import tsx.
// The old checkout is a read-only input. Never walk or copy its asset tree.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { extract } from './index-atlas.mjs'
import { equipBook } from '../../apps/web/src/art/modular/overlay.ts'

const root = process.argv[2]
assert(root, 'Supply a path to the local Spritomania reference checkout')
const read = file => readFileSync(join(root, file))
const json = file => JSON.parse(read(file))
const art = 'apps/web/src/art/atlas/'
const dir = 'docs/sprite-studies/production/spritomania/'
const entries = json(art + 'equipped.json')
const { drawings } = json(dir + 'coverage.json')
const { spellbooks } = json(dir + 'families.json')
const names = [
  'human/shared-book-coat-feminine', 'human/shared-book-sword', 'human/shared-book-wayfarer',
  'elf/shared-book-mantle-masculine', 'orc/shared-book-tusk', 'dwarf/shared-book-forge',
  'harpy/shared-book-light-sword-feminine', 'centaur/shared-book-coat-feminine',
]
const tips = [[7,6], [4,3], [5,4], [9,3]]
const plates = extract(read(dir + 'review/spellbook/spellbook.png'), {
  columns: 2, rows: 2, ratio: () => .04,
  material(i, x, y, r, g, b) {
    if (r < 55) return '0'
    if (b > g && b > r * .84) return r < 112 ? 'Y' : r < 151 ? 'Z' : 'a'
    if (b < g * .65) return g < 145 ? 'D' : g < 182 ? 'E' : 'F'
    return r < 220 ? 'J' : g < 230 ? 'G' : 'K'
  },
}).map((tile, i) => ({ rows: tile.split('\n'), tip: tips[i] }))

// Resolve pre-existing aliases independently on the two sides. A remap
// belongs to the source costume and must never recolor an added page.
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#%^&*~[]+'
function unpack({ source, sourcePalette, sourceTrim, ...entry }) {
  const frames = json(art + 'actions/' + (source ?? entry.name) + '.frames')
  for (const frame of frames) {
    if (sourceTrim) frame.originalTrim = sourceTrim
    if (sourcePalette) frame.rows = frame.rows.map(row =>
      [...row].map(c => alphabet[sourcePalette[alphabet.indexOf(c)]] ?? c).join(''))
  }
  return { ...entry, frames }
}

const cases = new Map()
const files = new Set()
const bodies = new Set()
const bindings = []
let poses = 0, exceptions = 0
for (const entry of entries.filter(d => d.left === 'spellbook')) {
  const { name } = entry
  const bases = entries.filter(d => !d.left && ['ancestry','gender','outfit','style','right','both']
    .every(key => entry[key] === d[key]))
  assert.equal(bases.length, 1, name)
  const base = unpack(bases[0])
  const { performance, bookPoses } = drawings.find(d => d.name === name)
  const { replace = {} } = spellbooks[performance]
  const placements = bookPoses.map((mark, i) => {
    if (!replace[i]) return mark
    const [donor, pose] = replace[i]
    assert.equal(donor, base.name)
    exceptions++
    return [...mark, pose]
  })
  const binding = { base: base.name, name, placements }
  // The Human coat and its Kindled transfers wear dark leather gloves.
  if (['human/casting', 'human/sword', 'human/wayfarer'].includes(performance)) binding.leather = true
  const expected = unpack(entry)
  const result = equipBook(base, binding, plates)
  assert.deepStrictEqual(result, expected, 'Reconstruction differs for ' + name)
  files.add(entry.source ?? name)
  bodies.add(bases[0].source ?? base.name)
  bindings.push(binding)
  poses += placements.length
  if (names.includes(name)) {
    const digest = createHash('sha256').update(JSON.stringify(expected, (_, v) =>
      v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)).digest('hex')
    cases.set(name, { base, digest })
  }
}
assert.equal(cases.size, names.length)
function sizes(list) {
  let bytes = 0, gzip = 0
  for (const block of list) {
    bytes += block.length
    gzip += gzipSync(block).length
  }
  return { bytes, gzip }
}
const measure = set => sizes([...set].map(name => read(art + 'actions/' + name + '.frames')))
const encode = data => Buffer.from(JSON.stringify(data))
const original = measure(files)
const reused = measure(bodies)
const payload = encode({ plates, bindings })
const compact = sizes([payload])
console.log({ sequences: bindings.length, poses, exceptions, files: files.size, original,
  bases: bodies.size, reused, compact, saved: original.bytes - compact.bytes })

// Only small, fixed examples enter the development gallery.
const { heads, fits } = json(art + 'skyfolk.json')
const harpy = fits.map((fit, i) => ({ fit, head: heads.split('\n\n')[i] }))
const suite = { harpy, examples: names.map(name => cases.get(name)) }
for (const [file, contents] of [['benchmarks', suite], ['spellbooks', { plates, bindings }]]) {
  const path = 'apps/web/src/art/modular/' + file + '.json'
  if (process.argv.includes('--write')) writeFileSync(path, JSON.stringify(contents) + '\n')
  else assert.deepStrictEqual(contents, JSON.parse(readFileSync(path)), file + ' inputs changed')
}
