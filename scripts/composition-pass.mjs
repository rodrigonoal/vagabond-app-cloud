// Cross-ancestry random review, in addition to the frozen registration matrix.
import { api, render, sheet, out } from './sprite-render.mjs'
import { audit } from './pose-audit.mjs'
import { strict as assert } from 'node:assert'
import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
const seed = Number(process.argv[2] || 1983)
const rows = [],
  gallery = []
for (const ancestry of Object.keys(api.collections)) {
  const cases = JSON.parse(gunzipSync(readFileSync('docs/registration/cases/' + ancestry + '.json.gz')))
  const row = [],
    samples = []
  for (const gender of ['masculine', 'feminine']) {
    const gear = cases[gender + '-grips']
    const identity = { ancestry, gender }
    for (let n = 0; n < 128; n++) {
      const sample = seed + gallery.length * 256 + n + (gender === 'feminine' ? 128 : 0)
      const p = {
        ...gear[(sample * 17) % gear.length],
        armor: [undefined, 'light', 'medium', 'heavy'][Math.floor(n / 3) % 4],
        appearance: api.randomAppearance(identity, sample),
      }
      const check = audit(p),
        west = render(p, false, check.observer),
        east = render(p, true)
      const errors = [...check.finish()]
      assert(!errors.length, JSON.stringify({ p, errors, sample }))
      for (let i = 0; i < west.length; i++)
        if (west[i] !== east[i + 95 - 2 * (i % 96)]) throw Error('mirror ' + sample)
      if (n % 32 === 0) {
        row.push(n % 64 ? east : west)
        samples.push(p)
      }
    }
  }
  rows.push(row)
  gallery.push(samples)
  console.log(ancestry, 256)
}
sheet('random-' + seed, rows)
sheet('preview-' + seed, rows, 2)
writeFileSync(out + '/random-' + seed + '.json', JSON.stringify(gallery))
