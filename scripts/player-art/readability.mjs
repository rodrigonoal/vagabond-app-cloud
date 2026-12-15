// Compare identical saved identities with the untouched pre-refinement bundle.
// The tactical grid at reset zoom is ~53px. Grounded canvases use 1.06 cells.
import { mkdirSync, writeFileSync as write } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { PNG } from 'pngjs'
import { api, out, render } from '../sprite-render.mjs'
import { ancestryIds, sha } from './archive.mjs'

const id = process.argv[2]
if (!ancestryIds.includes(id)) throw Error('Expected one playable ancestry')
const dir = out + '/' + id + '/'
mkdirSync(dir, { recursive: true })
const revision = process.env.ART_BASELINE_REVISION ?? '4cb074a'
const baseline = process.env.ART_BASELINE ?? 'test-results-art/readability/baseline'
process.env.ART_SOURCE = baseline + '/apps/web/src/art'
process.env.ART_APPEARANCE = baseline + '/packages/domain/src/appearance.ts'
const prior = await import('../sprite-render.mjs?readability')
const W = 56, H = 70, columns = 6
const entries = []
const weak = []
const signals = {}
const tones = (items) => [...items].sort((a, b) => brightness(a) - brightness(b))
const brightness = (id) => {
  const c = parseInt(api.palette[id][1].slice(1), 16)
  return 3 * (c >> 16) + 6 * ((c >> 8) & 255) + (c & 255)
}
function sample(p, east) {
  const a = prior.render(p, east)
  const b = render(p, east)
  let changed = 0
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) changed++
    const tiedCrown = id === 'fiend' && p.gender === 'feminine' && p.appearance.hair === 'tied'
      && i < 96 * (api.headroom + 36)
    const newSnout = id === 'kobold' && p.gender === 'feminine' && i < 96 * (api.headroom + 63)
    if (!tiedCrown && !newSnout && id !== 'harpy' && id !== 'acid-kindled' && p.appearance.detail === 'plain' && p.appearance.beard === 'none' && !!a[i] !== !!b[i])
      throw Error('Silhouette change ' + JSON.stringify(p))
  }
  entries.push({ p, east, a, b, changed })
}

for (const gender of ['masculine', 'feminine']) {
  const identity = { ancestry: id, gender }
  const { defaults, options: o } = api.catalog(identity)
  for (const east of [false, true]) {
    const make = (appearance) => ({ ...identity, appearance: {
      ...defaults, detail: 'plain', beard: 'none',
      skin: tones(o.skin).at(east ? 0 : -1), dye: tones(o.dye).at(east ? -1 : 0),
      fabric: east ? 'coal' : 'pearl', trimColor: east ? 'ice' : 'crimson',
      ...appearance,
    } })
    for (const tailStyle of o.tailStyle ?? [undefined])
      for (const outfit of o.outfit) {
        sample(make({ outfit, tailStyle }), east)
        if (o.wingColor) sample(make({ outfit, wingColor: east ? 'azure' : 'ice' }), east)
      }
    for (const hornShape of o.hornShape ?? [undefined]) for (const hair of o.hair) {
      for (const beard of o.beard) {
        const base = make({ hair, beard, hornShape })
        sample(base, east)
        const plain = render(base, east)
        for (const detail of o.detail.slice(1)) {
          const p = make({ hair, beard, hornShape, detail })
          if (beard === 'none') sample(p, east)
          const b = render(p, east)
          let count = 0
          for (let i = 0; i < b.length; i++) if (b[i] !== plain[i]) count++
          signals[detail] = Math.min(signals[detail] ?? Infinity, count)
          if (count < 8) weak.push([gender, hornShape, hair, beard, detail, count])
        }
      }
    }
  }
}

const png = new PNG({ width: 2 * W * columns, height: Math.ceil(entries.length / columns) * H })
entries.forEach(({ a, b }, index) => {
  const left = index % columns * 2 * W, top = Math.floor(index / columns) * H
  const background = [0xdce5eb, 0x7d919e, 0x4c4959][Math.floor(index / columns) % 3]
  for (const [k, grid] of [a, b].entries()) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const color = grid[Math.floor((y + .5) * api.portraitHeight / H) * 96 + Math.floor((x + .5) * 96 / W)]
      const start = ((top + y) * png.width + left + x + k * W) * 4
      png.data.writeUIntBE(color || background, start, 3)
      png.data[start + 3] = 255
    }
  }
})
const image = PNG.sync.write(png)
write(dir + 'pairs.png', image)
write(dir + 'pairs.json.gz', gzipSync(JSON.stringify(entries.map(({ p, east, changed }) => ({ p, east, changed })))))
console.log(id, entries.length, 'pairs', signals, weak.slice(0, 10))
write(dir + 'readability.json', JSON.stringify({
  baseline: revision, pairs: entries.length, width: W, height: H, signals, weak, sha256: sha(image),
}, null, 2) + '\n')
