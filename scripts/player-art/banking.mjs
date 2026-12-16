// Both sweeps use the ordinary map renderer, including the weapon-specific hands.
// Run the full matrix with node scripts/player-art/banking.mjs [gender].
import { audit } from '../pose-audit.mjs'
import { api, renderFrame, sheet, out } from '../sprite-render.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const dir = out + '/harpy/'
mkdirSync(dir, { recursive: true })
const one =
  'sword knife axe hammer club spear staff shield gun crossbow fist whip sling instrument focus bottle bow torch lantern'.split(
    ' ',
  )
const two = 'sword hammer club axe spear staff bow crossbow gun shield instrument focus sling'.split(' ')
const hands = [undefined, ...one]
const kits = [
  ...hands.flatMap((right) => hands.map((left) => ({ right, left }))),
  ...two.map((right) => ({ right, both: true })),
]
assert.equal(kits.length, 413)
for (const gender of process.argv[2] ? [process.argv[2]] : ['masculine', 'feminine']) {
  const b = { ancestry: 'harpy', gender }
  const { defaults, options: o } = api.catalog(b)
  const hash = createHash('sha256')
  const rows = [],
    count = { kits: kits.length, heads: o.hair.length, outfits: o.outfit.length, perFacing: 0 }
  const colors = [...o.dye.map((dye) => [dye, dye]), ['coal', 'ice']].slice(0, process.argv.includes('--quick') ? 1 : 6)
  const errors = {}
  let min = [Infinity, Infinity],
    claws = Infinity
  const samples = [
    {},
    ...one.map((right) => ({ right })),
    ...two.map((right) => ({ right, both: true })),
    { right: 'sword', left: 'shield' },
  ]
  for (const [j, [dye, wingColor]] of colors.entries()) {
    const color = {
      dye,
      wingColor,
      skin: o.skin[j % o.skin.length],
      fabric: ['teal', 'coal', 'pearl', 'rust', 'moss', 'crimson'][j],
      trimColor: j % 2 ? 'ice' : 'gold',
    }
    for (const [h, hair] of o.hair.entries())
      for (const [i, outfit] of o.outfit.entries()) {
        const appearance = { ...defaults, ...color, hair, outfit }
        const p = { ...b, appearance }
        if (j === 0)
          rows.push(
            samples.map((kit, k) =>
              renderFrame(
                {
                  ...p,
                  ...kit,
                  appearance: {
                    ...appearance,
                    dye: o.dye[(k + i) % o.dye.length],
                    wingColor: o.dye[(k + i) % o.dye.length],
                  },
                },
                !!(h % 2), undefined, api.flightWidth,
              ),
            ),
          )
        for (const kit of kits) {
          const sample = { ...p, ...kit },
            check = audit(sample)
          const width = api.nativeSize(sample)
          const top = new Uint8Array(width * api.portraitHeight),
            visible = [0, 0, 0]
          let layer, key
          const west = renderFrame(sample, false, {
            ...check.observer,
            layer(v) {
              layer = v
              check.observer.layer(v)
            },
            index(v) {
              key = v
              check.observer.index(v)
            },
            pixel(x, y, c) {
              check.observer.pixel(x, y, c)
              const t = (y + api.headroom) * width + x + (width - 96) / 2
              if (top[t]) visible[top[t] - 1]--
              const mark =
                (layer === 'body' || layer === 'sleeve') && key >= 58 && key <= 61
                  ? x < 48
                    ? 1
                    : 2
                  : layer === 'body' && y >= 72 && key >= 13 && key <= 15
                    ? 3
                    : 0
              if (mark) visible[mark - 1]++
              top[t] = mark
            },
          })
          min = [Math.min(min[0], visible[0]), Math.min(min[1], visible[1])]
          claws = Math.min(claws, visible[2])
          const east = renderFrame(sample, true)
          for (let n = 0; n < west.length; n++)
            if (west[n] !== east[n + width - 1 - 2 * (n % width)]) throw Error('Facing ' + JSON.stringify(sample))
          hash.update(west).update(east)
          const findings = check.finish()
          if (visible[0] < 30 || visible[1] < 30) findings.add('missing wing')
          if (visible[2] < 20) findings.add('missing foot')
          for (const msg of findings) {
            const record = (errors[msg] ??= { count: 0, samples: [] })
            if (++record.count <= 4) record.samples.push(sample)
          }
          count.perFacing++
        }
      }
  }
  for (let n = 0; n < samples.length; n += 8) {
    const select = rows.filter((_, k) => Math.floor(k / o.outfit.length) === (n / 8) % o.hair.length)
    sheet(
      'harpy/bank-' + gender + '-' + n,
      select.map((r) => r.slice(n, n + 8)), 1, api.flightWidth,
    )
  }
  const auditResult = { gender, colors, ...count, minWing: min, minClaw: claws, errors, sha256: hash.digest('hex') }
  writeFileSync(dir + 'bank-' + gender + '.json', JSON.stringify(auditResult, null, 2) + '\n')
  console.log(auditResult)
  assert.deepEqual(errors, {})
}
