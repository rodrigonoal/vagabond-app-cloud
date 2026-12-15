import { execFileSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { PNG } from 'pngjs'
import { ancestryIds, manifest, original, root, sha, sources, style } from './archive.mjs'
import { dirname, join } from 'node:path'
import { check, inspect } from './indices.mjs'
import { tokens } from './tokens.mjs'
import { indexSheet } from './index-atlas.mjs'

// The art package also runs via npm --prefix. Resolve the renderer's
// workspace-relative inputs and its esbuild entry from the same directory.
process.chdir(root)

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

test('gesture plates and their briefs replay from the illustrated masters',async()=>{
  const {gestures} = await import('./gestures.mjs')
  const {data,proofs} = gestures()
  assert.equal(readFileSync(join(root,'apps/web/src/art/atlas/gestures.txt'),'utf8').replaceAll('\r',''),data)
  assert.deepEqual(proofs,ledger.delivery.gestures)
})

for (const ancestry of ['grimalkin', 'lepus'])
test('lifting a paw keeps the original tail rim on every garment • ' + ancestry, async () => {
  const { api, render } = await import('../sprite-render.mjs')
  for (const gender of ['masculine', 'feminine']) {
    const p = { ancestry, gender }
    const fur = ancestry === 'grimalkin'
      ? (v, n) => n % 96 > 62 && v >= 55 && v <= 57
      : (v, n) => n % 96 > 60 && n > 72 * 96 && v >= 16 && v <= 19
    const { defaults, options } = api.catalog(p)
    for (const outfit of options.outfit) {
      function exposed(gear) {
        let layer, pigment
        const grid = []
        render({ ...p, ...gear, appearance: { ...defaults, outfit } }, false, {
          layer(name) { layer = name },
          index(v) { pigment = v },
          pixel(x,y) { if (layer === 'body') grid[y * 96 + x] = pigment },
        })
        return grid.flatMap((v,n) =>
          fur(v, n) && [1,-1,96,-96].some(d => grid[n + d] === undefined)
            ? [n] : [])
      }
      const idle = new Set(exposed({}))
      for (const kit of [{right: 'bow', both: true}, {left: 'shield'}]) {
        assert.deepEqual(exposed(kit).filter(n => !idle.has(n)), [], gender + ' ' + outfit)
      }
    }
  }
})

test('accessory designs replay from the illustrated master', () => {
  const { data, ...hashes } = tokens()
  assert.equal(readFileSync(join(root, 'apps/web/src/art/atlas/tokens.txt'), 'utf8').replaceAll('\r', ''), data)
  assert.deepEqual(hashes, ledger.delivery.tokens)
})

test('production ledger has all playable ancestries', () => {
  assert.deepEqual(Object.keys(ledger.ancestries).sort(), [...ancestryIds].sort())
})

test('every player plate is inspected exactly once, including shared accessories', () => {
  const dir = join(root, 'apps/web/src/art/atlas')
  const expected = readdirSync(dir)
    .filter((name) => name.endsWith('.txt') && !/^(?:fauna\d+|newC)\.txt$/.test(name))
    .flatMap((name) => readFileSync(join(dir, name), 'utf8').trim().split(/\r?\n\r?\n/)
      .map((_, index) => name.slice(0, -4) + '/' + index))
  const counts = {}
  let combinations = 0
  const actual = Object.entries(ledger.ancestries).flatMap(([id, entry]) => {
    assert.equal(entry.precision, 'precision/' + id + '/inspection.json')
    const file = join(sources, '..', entry.precision)
    const inspection = JSON.parse(readFileSync(file))
    const images = new Set(readdirSync(dirname(file)))
    for (const page of ['all', 'contrast', 'compare', 'masculine-editor', 'feminine-editor', 'gm'])
      assert.ok(images.has(page + '.png'), id + ' ' + page)
    combinations += inspection.combinations
    return inspection.assets.map(({ source, index, page }) => {
      assert.ok(images.has(page + '-masks.png'), id + ' ' + page)
      counts[page] = (counts[page] ?? 0) + 1
      return source + '/' + index
    })
  })
  assert.deepEqual(actual.sort(), expected.sort())
  const { precision } = ledger.delivery
  assert.equal(precision.assets, expected.length)
  assert.deepEqual(precision.byPage, counts)
  assert.equal(precision.fabricTrimRenders, combinations)
})

for (const [id, entry] of Object.entries(ledger.ancestries)) {
  test('registered pieces replay from the illustrated master • ' + id, () => {
    assert.equal(entry.status, 'reviewed')
    execFileSync(process.execPath, [join(root, 'scripts/player-art/illustrated.mjs'), id, '--check'], { cwd: root })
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
        ...(inspection.shared ? ['--shared'] : [])], { cwd: root, env: { ...process.env, ART_REVIEW: output } })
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

test('every fabric and accent pixel belongs to a connected region', async () => {
  const { inspectMasks } = await import('./masks.mjs')
  for (const id of ancestryIds) {
    for (const { index, stray } of inspectMasks(id))
      assert.deepEqual(stray, [], id + ' garment ' + index + ': ' + JSON.stringify(stray))
  }
})

test('the revised halves of the map comparisons replay at gameplay scale', async () => {
  const { api, render } = await import('../sprite-render.mjs')
  const approved = ledger.delivery.readability
  let pairs = 0
  for (const [id, entry] of Object.entries(ledger.ancestries)) {
    const dir = dirname(entry.readability)
    const file = (name) => readFileSync(join(sources, '..', dir, name))
    const report = JSON.parse(file('readability.json'))
    assert.equal(report.baseline, entry.silhouetteBaseline ?? approved.baseline)
    assert.deepEqual(report.weak, [], id)
    assert.deepEqual(Object.keys(report.signals).sort(), api.catalog({ ancestry: id }).options.detail.slice(1).sort(), id)
    assert.ok(Object.values(report.signals).every((count) => count >= 8), id)
    const cases = loadCases(join(dir, 'pairs.json.gz'))
    assert.equal(cases.length, report.pairs)
    pairs += cases.length
    for (const gender of ['masculine', 'feminine']) for (const east of [false, true]) {
      const appearances = cases.filter(c => c.east === east && c.p.gender === gender).map(c => c.p.appearance)
      const { options } = api.catalog({ ancestry: id, gender })
      for (const field of ['hair', 'outfit', 'beard', 'detail'])
        assert.deepEqual(new Set(appearances.map(a => a[field])), new Set(options[field]), id + ' ' + field)
    }
    const bytes = file('pairs.png')
    assert.equal(sha(bytes), report.sha256)
    const png = PNG.sync.read(bytes)
    const { width, height } = report
    assert.deepEqual([width, height], [approved.width, approved.height])
    assert.deepEqual([png.width, png.height], [12 * width, Math.ceil(cases.length / 6) * height])
    for (const scene of ['tavern', 'field', 'cave']) assert.ok(PNG.sync.read(file(scene + '.png')).width > 0)
    for (const [i, { p, east }] of cases.entries()) {
      assert.equal(p.ancestry, id)
      const grid = render(p, east)
      const row = Math.floor(i / 6)
      const left = (2 * (i % 6) + 1) * width
      const background = [0xdce5eb, 0x7d919e, 0x4c4959][row % 3]
      for (let y = 0; y < height; y++) {
        const source = Math.floor((y + .5) * api.portraitHeight / height) * 96
        const target = (row * height + y) * png.width + left
        for (let x = 0; x < width; x++) {
          const pixel = grid[source + Math.floor((x + .5) * 96 / width)] || background
          if (png.data.readUIntBE(4 * (target + x), 3) !== pixel)
            assert.fail(id + ' pair ' + i + ' changed at ' + [x, y])
        }
      }
    }
  }
  assert.equal(pairs, approved.pairs)
})

test('short beards preserve the smile and moustaches cover the lip completely', async () => {
  const { api, render } = await import('../sprite-render.mjs')
  for (const ancestry of ['halfling', 'fiend', 'centaur', 'human']) {
    const person = { ancestry, gender: 'masculine' }
    const { defaults, options } = api.catalog(person)
    for (const hornShape of options.hornShape ?? [undefined])
      for (const hair of options.hair)
        for (const beard of options.beard.slice(1)) {
          const faceInk = new Set(), mouth = new Set(), cut = new Set()
          let layer, pigment, face
          render({ ...person, appearance: { ...defaults, hornShape, hair, beard, detail: 'plain' } }, false, {
            pose(p) { face = p.face },
            layer(name) { layer = name },
            index(n) { pigment = n },
            pixel(x, y) {
              const point = y * 96 + x
              if (layer === 'beard') cut.add(point)
              if (layer !== 'head') return
              if (pigment === 0) faceInk.add(point)
              if (ancestry === 'fiend' ? pigment === 20 :
                pigment === 0 && Math.abs(x - face.mouthX) <= 3 && Math.abs(y - face.mouthY) <= 2)
                mouth.add(point)
            },
          })
          // Each Infernal smile is a separate ink island attached to its white fang.
          if (ancestry === 'fiend') for (const point of mouth)
            for (const offset of [-97, -96, -95, -1, 1, 95, 96, 97])
              if (faceInk.has(point + offset)) mouth.add(point + offset)
          const label = [ancestry, hornShape, hair, beard].join(' ')
          assert(mouth.size >= (ancestry === 'human' ? 3 : 4), label)
          for (const point of mouth)
            assert.equal(cut.has(point), beard === 'full' || beard === 'moustache', label)
        }
  }
})

test('each fitted beard is distinct even without its mouth offsets', () => {
  const tiles = readFileSync(join(root, 'apps/web/src/art/atlas/beards.txt'), 'utf8')
    .trim().replaceAll('\r', '').split('\n\n')
  const seen = new Map()
  for (const id of ['halfling', 'human', 'changeling', 'fiend', 'centaur', 'harpy']) {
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
