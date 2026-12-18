// Run from the repository root with ART_REVIEW set to a scratch directory.
// These are inspection aids. Nothing in this script paints or repairs a plate.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { ancestryIds, sha } from './archive.mjs'
import { alphabet, check } from './indices.mjs'
import { raster } from './view.mjs'

const id = process.argv[2]
const ledger = JSON.parse(read('docs/sprite-studies/production/manifest.json'))
assert(ancestryIds.includes(id) || Object.hasOwn(ledger.extensions, id), 'Choose one playable ancestry')
const recipe = JSON.parse(read('docs/sprite-studies/production/illustrated/' + id + '.json'))
const dir = out + '/' + id
mkdirSync(dir, { recursive: true })
const cache = {}
function tiles(name) {
  if (!cache[name]) {
    const data = read('apps/web/src/art/atlas/' + name + '.txt', 'utf8')
      .trim()
      .replaceAll('\r', '')
      .split('\n\n')
    check(data)
    cache[name] = data
  }
  return cache[name]
}

// Every cell appears twice at integer magnification. On the right, fixed
// features stay muted so the exact boundary of each live channel is visible.
const legend = {
  outline: 0x10152f,
  fixed: 0x777e8a,
  fabric: 0x12d6f4,
  trim: 0xff32b6,
  skin: 0xffb259,
  hair: 0x91ea53,
  eye: 0xff4040,
  tail: 0x00bc8d,
  horn: 0xa487ff,
  spine: 0x3887fc,
  lightning: 0xffff22,
  sparkle: 0xfffbe7,
}
function channel(v) {
  if (v === 255) return 'clear'
  if (v <= 1) return 'outline'
  if (v < 50) return 'fixed'
  if (v < 54) return 'fabric'
  if (v === 54) return 'eye'
  if (v < 58) return 'skin'
  if (v === 61 && id === 'flame-kindled') return 'sparkle'
  if (v < 62) return 'hair'
  if (v < 65) return id === 'fiend' || id === 'kobold' ? 'skin' : 'tail'
  if (v < 68) return 'horn'
  if (v === 68) return 'sparkle'
  if (v === 69) return 'lightning'
  if (v < 73) return 'spine'
  return 'trim'
}

// Report disconnected marks and enclosed gaps for inspection. Intentional
// negative space, a spark and a broken outline need different decisions.
function islands(tile, transparent) {
  const H = tile.length,
    W = tile[0].length,
    seen = new Set(),
    groups = []
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  if (!transparent) directions.push([-1, -1], [-1, 1], [1, -1], [1, 1])
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const cells = []
      function visit(i, j) {
        if (i < 0 || i >= W || j < 0 || j >= H || seen.has(j * W + i) || (tile[j][i] === 255) !== transparent)
          return
        cells.push([i, j])
        seen.add(j * W + i)
      }
      visit(x, y)
      if (!cells.length) continue
      for (const [i, j] of cells) for (const [a, b] of directions) visit(i + a, j + b)
      if (transparent && cells.some(([i, j]) => i === 0 || j === 0 || i === W - 1 || j === H - 1)) continue
      groups.push([x, y, cells.length])
    }
  return groups.sort((a, b) => b[2] - a[2]).slice(transparent ? 0 : 1)
}

const assets = [],
  pages = {}
function add(page, source, index, garment) {
  const text = tiles(source)[index]
  const tile = api.plate(text)[0]
  if (garment !== undefined) api.registerAccent(tile, id, garment, alphabet)
  const mask = api.accented(tile)
  const counts = {},
    W = tile[0].length,
    H = tile.length
  assert(W <= 96 && H <= 96, source + ' ' + index)
  const original = raster(text)
  const ink = new Uint32Array(96 * 96),
    semantic = ink.slice()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = channel(mask[y][x])
      if (c === 'clear') continue
      const n = (y + Math.floor((96 - H) / 2)) * 96 + x + Math.floor((96 - W) / 2)
      counts[c] = (counts[c] ?? 0) + 1
      ink[n] = original.data.readUIntBE(4 * (y * W + x), 3)
      semantic[n] = legend[c]
    }
  const group = (pages[page] ??= [])
  const item = {
    source,
    index,
    page,
    cell: group.length,
    size: [W, H],
    plate: sha(text),
    mask: sha(semantic),
    counts,
    detached: islands(tile, false),
    holes: islands(tile, true),
  }
  assets.push(item)
  group.push([ink, semantic])
}
for (let n = 0; n < 8; n++) add('heads', id, n)
for (let n = 0; n < 8; n++) add('garments', id, 8 + n, n)
for (let n = 0; n < 6; n++) add('garments', 'armored', recipe.row + n, 8 + n)
if (recipe.extension !== undefined) {
  add('heads', 'journey-heads', recipe.extension)
  add('garments', 'journey-bodies', recipe.extension, 14)
}
for (let n = 16; n < tiles(id).length; n++) {
  if (id === 'draken') {
    if (n < 34) add('heads', id, n)
    else add('garments', id, n, n - 34)
    continue
  }
  const lining = Object.entries(api.farCuff[id] ?? {}).find(([, e]) => e.lining?.[0] === n)
  add(
    ['orc', 'dwarf', 'fiend'].includes(id) ? 'heads' : 'accessories',
    id,
    n,
    lining ? Number(lining[0]) : undefined
  )
}
if (id === 'halfling') for (let n = 0; n < tiles('tokens').length; n++) add('accessories', 'tokens', n)
if (recipe.beards) for (let n = 0; n < 16; n++) add('beards', 'beards', recipe.beards.start + n)
if (id === 'spark-kindled')
  for (let n = 0; n < tiles('eyepatch').length; n++) add('accessories', 'eyepatch', n)
if (id === 'dwarf') for (let n = 36; n < 52; n++) add('gestures', 'gestures', n)
if (id === 'golem') for (let n = 52; n < 68; n++) add('gestures', 'gestures', n)
if (id === 'kobold') for (const n of [0,1]) add('lights', 'angled-torch', n)
// The two shared magic implements arrived after the original atlas review.
if (process.argv.includes('--cards'))
  for (const n of tiles('cards').keys()) add('shared', 'cards', n)
if (process.argv.includes('--shared'))
  for (const name of ['props', 'extras', 'gestures']) for (let n = 0; n < (name === 'gestures' ? 36 : tiles(name).length); n++) add('shared', name, n)

if (process.argv.includes('--expanded')) {
  const sheets = JSON.parse(read('apps/web/src/art/atlas/additions.json'))
  const name = id + '-horizon'
  cache[name] = sheets[id].plates.split('\n\n')
  check(cache[name])
  for (const n of cache[name].keys()) add('additions', name, n,
    n === 4 || n === 5 ? n + 11 : undefined)
  if (id === 'ratman') {
    const ears = 'ratman-ears'
    cache[ears] = JSON.parse(read('apps/web/src/art/atlas/ratman-ears.json')).plates.split('\n\n')
    check(cache[ears])
    for (const n of cache[ears].keys()) add('ears', ears, n)
  }
}

const blank = new Uint32Array(96 * 96)
for (const [page, list] of Object.entries(pages)) {
  const rows = []
  for (let i = 0; i < list.length; i += 4) {
    const row = list.slice(i, i + 4)
    while (row.length < 4) row.push([blank, blank])
    rows.push([...row.map((p) => p[0]), ...row.map((p) => p[1])])
  }
  sheet(id + '/' + page + '-masks', rows, 2)
}
write(dir + '/plates.json', JSON.stringify({ id, legend, assets }, null, 2) + '\n')
console.log(
  id,
  assets.length,
  'plates',
  assets
    .filter((p) => p.detached.length || p.holes.length)
    .map((p) => p.source + '/' + p.index + ':' + p.detached.length + '+' + p.holes.length)
    .join(' ')
)
if (process.argv.includes('--plates')) process.exit(0)

// The predicted image uses separate single-control renders and the set of
// visible pixels owned by the accent. Every other pixel must match Original
// at the chosen fabric. A shared RGB value never identifies a material.
let combinations = 0
const examples = []
for (const gender of ['masculine', 'feminine']) {
  const identity = { ancestry: id, gender }
  const { options, defaults } = api.catalog(identity)
  for (const tailStyle of options.tailStyle ?? [undefined])
  for (const [index, outfit] of options.outfit.entries()) {
    const make = (fabric, trimColor, gear = {}, east = false, observer) =>
      render(
        {
          ...identity,
          ...gear,
          appearance: {
            ...defaults,
            beard: 'none',
            hair: options.hair[index % options.hair.length],
            outfit,
            fabric,
            tailStyle,
            trimColor,
          },
        },
        east,
        observer
      )
    const row = []
    for (const gear of [{}, { right: 'axe', both: true }]) {
      let pigment
      const owner = new Uint8Array(96 * api.portraitHeight)
      const marked = make('coal', 'lime', gear, false, {
        layer() {
          pigment = 0
        },
        index(v) {
          pigment = v
        },
        pixel(x, y) {
          owner[x + 96 * (y + api.headroom)] = pigment
        },
      })
      const trim = [undefined, ...options.trimColor]
      const swatches = trim.map((c) => make('coal', c, gear))
      const indices = []
      for (let n = 0; n < owner.length; n++) if (owner[n] >= 73 && owner[n] <= 77) indices.push(n)
      if (!gear.both) assert(indices.length, id + ' ' + gender + ' ' + outfit + ' missing secondary material')
      const cloth = options.fabric.map((c) => make(c, undefined, gear))
      for (const [f, fabric] of options.fabric.entries()) {
        const expected = cloth[f].slice()
        for (const [t, trimColor] of trim.entries()) {
          const actual = make(fabric, trimColor, gear)
          if (trimColor) for (const n of indices) expected[n] = swatches[t][n]
          for (let n = 0; n < actual.length; n++)
            if (actual[n] !== expected[n])
              throw Error(
                JSON.stringify({
                  id,
                  gender,
                  outfit,
                  gear,
                  fabric,
                  trimColor,
                  x: n % 96,
                  y: Math.floor(n / 96) - api.headroom,
                  slot: owner[n],
                })
              )
          combinations++
        }
      }
      row.push(swatches[0], marked, make('crimson', 'ice', gear), make('pearl', 'crimson', gear, true))
    }
    examples.push(row)
  }
}
sheet(id + '/contrast', examples)
write(dir + '/interaction.json', JSON.stringify({ combinations }) + '\n')
console.log(id, combinations, 'fabric × trim renders')
