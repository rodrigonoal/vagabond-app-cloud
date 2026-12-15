import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { ancestryIds, manifest, original, sha, sources, style } from './archive.mjs'
import { join } from 'node:path'
import { check, inspect } from './indices.mjs'
import { indexSheet } from './index-atlas.mjs'

test('the approved C reference and source inventory are locked', () => {
  assert.equal(sha(readFileSync(style)), manifest.style)
  assert.equal(ancestryIds.length, 21)
  assert.equal(Object.keys(manifest.sheets).length, 24)
})
for (const id of Object.keys(manifest.sheets)) {
  test('source and original indexed pixels • ' + id, () => {
    const cells = original(id)
    assert.equal(cells.length, 16)
    check(cells)
    for (const cell of cells) {
      const rows = cell.split('\n')
      assert.equal(Math.max(rows[0].length, rows.length), id === 'props' ? 76 : id === 'newC' ? 90 : 64)
      assert.ok(rows.every((row) => row.length === rows[0].length))
    }
  })
}
test('rejects a missing component rather than shifting slot numbers', () => {
  const image = PNG.sync.read(readFileSync(join(sources, 'elf.png')))
  image.data.fill(0, 0, image.width * Math.floor(image.height / 4) * 4)
  assert.throws(() => indexSheet('elf', PNG.sync.write(image)), /Missing component at row 1/)
})

test('unconverted armor pigments must fail before decoding', () => {
  assert.deepEqual(inspect(['..00', '0-=.\n00=.']), [{ slot: 1, invalid: { '-': 1, '=': 2 } }])
  assert.throws(() => check(['00-=']), /Invalid source indices/)
  assert.throws(() => check(['00\n0']), /ragged plate/)
  check(['0.!@#%^&*'])
})
