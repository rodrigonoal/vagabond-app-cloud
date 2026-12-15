// Compare the previous color with the same mask on every head and skin.
// Archive f815b9b7 under test-results-art/final/before-mark before running.
import { writeFileSync } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'
const ancestry = process.argv[2]
process.env.ART_SOURCE = 'test-results-art/final/before-mark/apps/web/src/art'
const before = await import('../sprite-render.mjs?before-mark')
const rows = []
const samples = {}
const luminance = (value) =>
  [16, 8, 0].reduce((n, shift, i) => {
    const c = ((value >> shift) & 255) / 255
    return n + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  }, 0.05)
for (const gender of ['masculine', 'feminine']) {
  const p = { ancestry, gender }
  const { options, defaults } = api.catalog(p)
  for (const skin of options.skin) {
    const row = []
    const tone = (samples[skin] ??= { pixels: 0, changed: 0, original: 0, revised: 0 })
    for (const hair of options.hair) {
      const blank = { ...p, appearance: { ...defaults, skin, hair, detail: 'plain' } }
      const marked = { ...blank, appearance: { ...blank.appearance, detail: 'spots' } }
      const plain = render(blank),
        old = before.render(marked),
        fresh = render(marked)
      row.push(old, fresh)
      for (let n = 0; n < plain.length; n++) {
        if ((plain[n] === old[n]) !== (plain[n] === fresh[n]))
          throw Error('Shape changed ' + hair + ' ' + skin)
        if (plain[n] === old[n]) continue
        const base = luminance(plain[n])
        for (const [key, c] of [
          ['original', old[n]],
          ['revised', fresh[n]],
        ]) {
          const ratio = luminance(c) / base
          tone[key] += Math.max(ratio, 1 / ratio)
        }
        tone.pixels++
        if (old[n] !== fresh[n]) tone.changed++
      }
    }
    rows.push(row)
  }
}
for (const v of Object.values(samples))
  for (const key of ['original', 'revised']) v[key] = Number((v[key] / v.pixels).toFixed(2))
console.log(ancestry, samples)
sheet(ancestry + '/swatches', rows)
writeFileSync(
  out + '/' + ancestry + '/swatches.json',
  JSON.stringify({ baseline: 'f815b9b7', samples }, null, 2) + '\n',
)
