import { execFileSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { PNG } from 'pngjs'
import { ancestryIds, manifest, original, root, sha, sources, style } from './archive.mjs'
import { dirname, join } from 'node:path'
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

const ledger = JSON.parse(readFileSync(join(sources, '../manifest.json'), 'utf8'))
function loadCases(file) {
  return JSON.parse(gunzipSync(readFileSync(join(sources, '..', file))))
}

test('production ledger has all playable ancestries', () => {
  assert.deepEqual(Object.keys(ledger.ancestries).sort(), [...ancestryIds].sort())
})
for (const [id, entry] of Object.entries(ledger.ancestries)) {
  test('registered pieces replay from the illustrated master • ' + id, () => {
    assert.equal(entry.status, 'reviewed')
    execFileSync(process.execPath, [join(root, 'scripts/player-art/illustrated.mjs'), id, '--check'])
    const actual = JSON.parse(
      readFileSync(join(root, 'test-results-art/candidates', id, 'hashes.json'), 'utf8')
    )
    assert.deepEqual(actual, entry.sha256)
    assert.ok(entry.seedsPerGender >= 256)
    const cases = loadCases(entry.config)
    for (const gender of ['masculine', 'feminine']) {
      const seeded = cases[gender + '-seeded']
      assert.equal(seeded.length, entry.seedsPerGender)
      assert.ok(seeded.every((p) => p.ancestry === id && p.gender === gender))
    }
    assert.equal(Object.values(cases).flat().length, entry.appearancesEachFacing)
    assert.equal(entry.browser, 'passed')
    if (entry.precision) {
      // Only a human-reviewed inventory is a baseline. Replay the source
      // and the live garment masks without fitting any character.
      const inspection = JSON.parse(readFileSync(join(sources, '..', entry.precision)))
      const output = join(root, 'test-results-art', 'verify-precision')
      execFileSync(process.execPath, [join(root, 'scripts/player-art/precision.mjs'), id, '--plates',
        ...(inspection.shared ? ['--shared'] : [])], { env: { ...process.env, ART_REVIEW: output } })
      const current = JSON.parse(readFileSync(join(output, id, 'plates.json')))
      assert.equal(inspection.id, id)
      assert.deepEqual(inspection.assets.map(({ status, ...asset }) => {
        assert.equal(status, 'reviewed')
        return asset
      }), current.assets)
      assert.deepEqual(inspection.legend, current.legend)
      assert.ok(inspection.notes.length && inspection.combinations > 0)
    }
    const review = entry.refinement ?? entry.regression
    if (review) {
      const hashes = loadCases(review.hashes)
      assert.deepEqual(Object.keys(hashes), Object.keys(cases))
      for (const [name, group] of Object.entries(cases)) {
        assert.equal(hashes[name].length, group.length, name)
        assert.ok(hashes[name].every((digest) => /^[\da-f]{20}$/.test(digest)))
      }
    }
    if (entry.refinement) {
      const size = (file) => {
        const { width, height } = PNG.sync.read(readFileSync(join(sources, '..', entry.evidence, file)))
        return [width, height]
      }
      assert.deepEqual(size('before.png'), size(entry.refinement.comparison))
    }
    for (const evidence of [
      'review',
      'all',
      'plates',
      'outfits',
      'gm',
      'masculine-editor',
      'feminine-editor',
    ]) {
      const screenshot = readFileSync(join(sources, '..', entry.evidence, evidence + '.png'))
      assert.ok(PNG.sync.read(screenshot).width > 0)
    }
  })
}

test('each fitted beard is distinct even without its mouth offsets', () => {
  const tiles = readFileSync(join(root, 'apps/web/src/art/atlas/beards.txt'), 'utf8')
    .trim().replaceAll('\r', '').split('\n\n')
  const seen = new Map()
  for (const id of ['human', 'changeling', 'fiend', 'centaur']) {
    const { beards } = JSON.parse(readFileSync(join(sources, '../illustrated', id + '.json')))
    assert.equal(beards.fits.length, 4)
    for (const [head, fits] of beards.fits.entries()) {
      assert.equal(fits.length, 4)
      for (const cut of fits.keys()) {
        const label = [id, head, cut].join(' ')
        const rows = tiles[beards.start + head * 4 + cut].split('\n').filter((s) => /[^.]/.test(s))
        assert.ok(rows.length, label)
        const left = Math.min(...rows.map((s) => s.search(/[^.]/)))
        const ink = rows.map((s) => s.slice(left).replace(/\.+$/, '')).join('\n')
        assert.ok(!seen.has(ink), label + ' reuses the drawing for ' + seen.get(ink))
        seen.set(ink, label)
      }
    }
  }
})

test('catalog inputs and images match both reviews and the historical comparison', () => {
  const { reviewPasses, delivery } = ledger
  assert.deepEqual(
    reviewPasses.map((pass) => pass.facing),
    ['west', 'east']
  )
  const total = Object.values(ledger.ancestries).reduce((n, item) => n + item.appearancesEachFacing, 0)
  assert.equal(total, delivery.appearancesEachFacing)
  for (const pass of [
    ...reviewPasses,
    {
      facing: 'compare',
      report: delivery.beforeAfter,
      config: delivery.beforeAfterConfig,
    },
  ]) {
    const { order, mode, layout } = JSON.parse(readFileSync(join(sources, '..', pass.report), 'utf8'))
    assert.equal(mode, pass.facing)
    assert.deepEqual([...order].sort(), [...ancestryIds].sort())
    const pages = loadCases(pass.config)
    assert.deepEqual(Object.keys(pages).sort(), Object.keys(layout).sort())
    if (mode !== 'compare') {
      assert.equal(pass.newDefects, 0)
      assert.deepEqual(
        pages.heads.map((row) => row.cells[0].ancestry),
        order
      )
      assert.equal(
        Object.values(pages)
          .flat()
          .reduce((n, r) => n + r.cells.length, 0),
        pass.cells
      )
    }
    for (const [part, { rows, columns, sha256 }] of Object.entries(layout)) {
      const name = mode + '-' + part + '.png'
      assert.equal(pages[part].length, rows, name)
      assert.equal(Math.max(...pages[part].map((r) => r.cells.length)), columns, name)
      assert.equal(sha(readFileSync(join(sources, '..', dirname(pass.report), name))), sha256, name)
    }
  }
})
