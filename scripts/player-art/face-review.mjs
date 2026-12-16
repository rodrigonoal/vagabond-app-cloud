// Review the actual pixels sent to the canvas. Never infer visibility from
// the number of records in the picker or from an accessory's isolated area.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs'
import { ancestryIds, sha } from './archive.mjs'
import { api, renderFrame as render, sheet, out } from '../sprite-render.mjs'

const id = process.argv[2]
assert.ok(ancestryIds.includes(id))
const dir = out + '/' + id + '/'
mkdirSync(dir, { recursive: true })
const baseline = process.argv.includes('--before')
const verify = process.argv.includes('--verify')
const planted = process.argv.includes('--planted')
if (planted) assert.equal(id, 'harpy')
const tag = planted ? 'planted' : baseline ? 'before' : 'native'
const variants = [],
  native = [],
  rows = [],
  errors = {},
  worst = {}
let samples = 0
const width = api.nativeSize({ ancestry: id, ...(planted && { right: 'sword' }) })
const inset = (width - 96) / 2
const encode = (x, y) => (y + api.headroom) * width + x + inset
function observe(p) {
  const head = new Map(),
    eyes = [],
    marks = new Map(),
    top = []
  let layer, slot, f
  const grid = render(p, false, {
    pose(v) {
      f = v.face
    },
    layer(v) {
      layer = v
    },
    index(n) {
      slot = n
    },
    pixel(x, y) {
      const i = encode(x, y)
      if (layer === 'head') {
        head.set(i, slot)
        if (slot === 54) eyes.push(i)
      }
      if (layer === 'detail') marks.set(i, slot)
      top[i] = layer
    },
  })
  return { grid, head, eyes, marks, top, f }
}
const distance = (a, b) =>
  Math.round(Math.hypot((a >> 16) - (b >> 16), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255)))
function review(p, plain) {
  const {
    gender,
    appearance: { hair, detail, hornShape, skin, beard },
  } = p
  const r = observe(p),
    changed = [],
    painted = [],
    contact = []
  const issue = (k) => {
    const found = (errors[k] ??= { count: 0, examples: [] })
    if (++found.count <= 5) found.examples.push([gender, hair, hornShape, detail, skin, beard])
  }
  const flip = render(p, true)
  for (let i = 0; i < flip.length; i++) {
    if (flip[i] !== r.grid[i + width - 1 - 2 * (i % width)]) throw Error('mirror')
    if (r.grid[i] !== plain.grid[i]) changed.push(i)
  }
  if (detail === 'eyepatch') {
    const single = gender === 'masculine' && hair === 'crop'
    const first = Math.min(...plain.eyes.map((n) => n % width))
    for (const i of plain.eyes) {
      const near = single || i % width > first + 2
      if (near !== (r.top[i] === 'detail')) issue('wrong iris under cover')
    }
  } else if (plain.eyes.some((i) => r.grid[i] !== plain.grid[i])) issue('eye')
  for (const [n, key] of r.marks) {
    if (r.top[n] !== 'detail') continue
    if (plain.head.has(n)) contact.push(n)
    if (key !== 0 && r.grid[n] !== plain.grid[n]) painted.push(n)
  }
  const shade = painted.map((n) => distance(plain.grid[n], r.grid[n])).sort((a, b) => a - b)
  const contrast = shade[Math.floor(shade.length / 2)] ?? 0
  if (detail !== 'plain' && detail !== 'eyepatch') {
    if (!worst[detail] || worst[detail][0] > contrast) worst[detail] = [contrast, gender, hair, skin, beard]
    if (painted.length < 3) issue('lost pigment')
    if (contrast < 50) issue('weak contrast')
    if (!contact.length) issue('no attachment')
  }
  if (detail === 'weathered' && !baseline) {
    const { eyeX, eyeY } = plain.f
    const brow = painted.filter((i) => Math.floor(i / width) < eyeY + api.headroom)
    const cheek = painted.filter((i) => Math.floor(i / width) >= eyeY + api.headroom)
    if (brow.length < 4) issue('brow')
    if (cheek.filter((i) => Math.abs((i % width) - inset - eyeX) > 5).length < 5) issue('scar')
    if (cheek.filter((i) => Math.abs((i % width) - inset - eyeX) <= 5).length < 6) issue('freckles')
  }
  if (detail === 'rings') {
    // An open interior must still show the underlying portrait.
    const pixels = Array.from(r.marks.keys())
    const x = Math.min(...pixels.map((n) => n % width)),
      y = Math.min(...pixels.map((n) => Math.floor(n / width)))
    const clear = [3, 4].flatMap((j) => [3, 4].map((i) => width * (y + j) + x + i))
    if (!baseline && clear.some((n) => r.marks.has(n))) issue('closed ring')
    if (!baseline && (![20, 14, 15].every((k) => painted.some((n) => r.marks.get(n) === k)) || contact.length < 4))
      issue('metal')
  }
  samples++
  return { grid: r.grid, data: [painted.length, contact.length, contrast, changed.length] }
}
for (const gender of ['masculine', 'feminine']) {
  const b = { ancestry: id, gender, ...(planted && { right: 'sword' }) }
  const { defaults, options: o } = api.catalog(b)
  for (const hair of o.hair) {
    const dress = (detail, skin = defaults.skin, hornShape = defaults.hornShape, beard = 'none') => ({
      ...b,
      appearance: { ...defaults, beard, hair, detail, skin, hornShape },
    })
    native.push(o.detail.map((d) => render(dress(d)).map((v) => v || 0xdbe1e6)))
    for (const horn of o.hornShape ?? [undefined])
      for (const beard of o.beard) {
        const row = { gender, hair, ...(horn !== undefined && { horn }), beard, colors: {} }
        for (const [j, skin] of o.skin.entries()) {
          const plain = observe(dress('plain', skin, horn, beard))
          const results = o.detail.map((d) => review(dress(d, skin, horn, beard), plain))
          row.colors[skin] = results.map((t) => t.data)
          if (!j && (beard !== 'none' || horn !== defaults.hornShape))
            variants.push(results.map((v) => v.grid.map((n) => n || 0xbfcdd4)))
        }
        rows.push(row)
      }
  }
}
const plates = {}
function save(name, data) {
  sheet(id + '/' + name, data, 1, width)
  plates[name] = sha(read(dir + name + '.png'))
}
save(tag, native)
for (let i = 0; i < variants.length; i += 12) save(tag + '-' + (i / 12 + 1), variants.slice(i, i + 12))
const proof = { id, plates, samples, errors, worst, rows }
write(dir + tag + '.json', JSON.stringify(proof, null, 2) + '\n')
if (verify) {
  const expected = JSON.parse(
    read('docs/sprite-studies/production/' + (planted ? 'perch' : 'faces') + '/' + id + '/' + tag + '.json'),
  )
  assert.deepEqual(proof, expected)
  assert.deepEqual(errors, {})
}
console.log(id, tag, samples, JSON.stringify(worst), JSON.stringify(errors))
