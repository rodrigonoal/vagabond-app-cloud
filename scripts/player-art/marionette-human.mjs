// The vest and optional ungloved hands have separate, row-major masters.
// Each side has its own illustration. --hands leaves the vest untouched.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { root, sha } from './archive.mjs'
import { extract, palette } from './index-atlas.mjs'
import { alphabet } from './indices.mjs'

const args = process.argv.slice(2)
assert(args.every(a => ['--write','--hands'].includes(a)) && new Set(args).size === args.length,
  'Expected [--hands] [--write]')
const write = args.includes('--write')
const hands = args.includes('--hands')
const side = hands ? 3 : 4
const stem = hands ? 'hands' : 'vest'
const dir = join(root, 'docs/sprite-studies/production/illustrated/marionette/human')
const atlas = join(root, 'apps/web/src/art/atlas', hands ? 'marionette-hands.json' : 'marionette-human.json')
const bytes = readFileSync(join(dir, stem+'-v1.png'))
assert.equal(sha(bytes), hands
  ? '2c29acd87787ec140e46a060a9355dfa1c2784484064ba4308c0fb2a4dad9f13'
  : '43637e6578d51d67d7d36c5e58adb28a7354b9a3c549df4a99b1b431c7b636bc')
const names = hands ? [
  'rightFist', 'leftFist', 'punch',
  'rightGrip', 'leftGrip', 'pinch',
  'rightOpen', 'leftOpen', 'reach',
] : [
  'torso', 'belt', 'rightSleeve', 'leftSleeve',
  'rightForearm', 'leftForearm', 'rightFist', 'leftFist',
  'rightThigh', 'leftThigh', 'rightBoot', 'leftBoot',
  'rightGrip', 'leftGrip', 'rightOpen', 'leftOpen',
]
const sizes = hands ? [
  [12,10], [12,10], [13,11],
  [13,13], [13,13], [12,11],
  [16,16], [16,16], [14,13],
] : [
  [34,30], [35,21], [15,16], [15,16],
  [12,12], [12,12], [12,10], [12,10],
  [15,17], [15,17], [16,13], [16,13],
  [13,13], [13,13], [16,16], [16,16],
]

// The vest uses keys 73 and 74 after garment-accents.ts applies the slot 1
// hide mask. These are numeric JSON keys, outside the legacy text alphabet.
const keys = alphabet + '{}'
const ink = 0, blank = 255
function pigment(i, r, g, b) {
  if (hands) return r < 110 ? ink : g < 151 ? 55 : 56
  if (r < 38 && g < 37 && b < 62) return ink
  if (i === 4 || i === 5) return r < 100 ? ink : r < 230 ? 55 : 56
  if (i >= 8 && i < 12) return r < 63 ? 2 : 3
  if (i === 1 && r > 194 && g > 124 && b < g * .8) return g > 169 ? 15 : 14
  if (i < 4 && b > r && b > g) {
    // The rolled cuffs are indigo. Their red and green values tie in
    // much of the source. Keep their ink distinct from the outline.
    if (g < 56) return 1
    // Both 51 and 52 display the midtone. The sleeve's darker fold
    // needs 50 to stay visible when the cloth color changes.
    return g < (i >= 2 ? 104 : 86) ? 50 : 52
  }
  if (r < 63) return ink
  if (i < 4) return r < 135 ? 73 : 74
  return r < 100 ? 41 : r < 135 ? 5 : 6
}

const measurements = {}
// Check the accepted material set before any byte conversion. A garment
// key on a finger, for example, could pass a default-color visual check.
const materials = {
  torso: [50,52,73,74],
  belt: [1,15,73,74],
  Sleeve: [1,50,52,73,74],
  Forearm: [55,56],
  Fist: [5,6,41],
  Thigh: [2,3],
  Boot: [2,3],
  Grip: [5,6,41],
  Open: [5,6],
}
const cells = extract(bytes, {
  rows: side, columns: side, square: true, preserveOpaque: true,
  span: sizes.map(([width]) => width),
  ratio(i, w, h) {
    measurements[names[i]] = { source: [w,h], size: sizes[i] }
    return sizes[i][1] / h
  },
  material: (i, _u, _v, r, g, b) => keys[pigment(i, r, g, b)],
  // Thin lines separating curled digits can occupy slightly under half
  // a bin. Retain the source ink and shade partial thumb folds as skin.
  shade: hands ? (_i, key, r) => r < 143 ? keys[ink] : r < 194 ? keys[55] : key : undefined,
})
function decode(cell, i) {
  const name = names[i]
  const [w,h] = sizes[i]
  const bins = {}
  const pixels = cell.split('\n').map(row => {
    assert.equal(row.length, w, name)
    return Array.from(row, key => {
      const value = key === '.' ? blank : keys.indexOf(key)
      assert(value >= 0, 'Unknown atlas key in ' + name)
      bins[value] = (bins[value] ?? 0) + 1
      return value
    })
  })
  assert.equal(pixels.length, h, name)
  const expected = hands ? [55,56] : materials[name.replace(/^(left|right)/, '')]
  assert.deepEqual(Object.keys(bins).map(Number), [ink, ...expected, blank], name)
  measurements[name].histogram = bins
  return [name, { pixels }]
}
const parts = Object.fromEntries(cells.map(decode))
const serialized = JSON.stringify({ version: 1, parts }) + '\n'

// Exercise the application's painter before publishing the plate. Compare
// all pigment keys in both directions, including transparent pixels.
process.env.ART_REVIEW = dir
const { api } = await import('../sprite-render.mjs')
const hex = rgb => '#' + Buffer.from(rgb).toString('hex')
assert.deepEqual(palette.map(hex), api.fixed)
function colors(fabric, skin, trim) {
  const [shadow, mid, light] = api.palette[fabric]
  const [a,b,c] = trim ? api.palette[trim] : [api.fixed[5], api.fixed[6], api.fixed[7]]
  return { ...api.fixed, 50: shadow, 51: mid, 52: mid, 53: light,
    55: api.palette[skin][0], 56: api.palette[skin][1], 57: api.palette[skin][2],
    73: a, 74: b, 75: c }
}
const variants = hands ? [colors('teal','sand'), colors('teal','ebony')]
  : [colors('teal','sand'), colors('teal','sand','jade'), colors('pearl','ebony','crimson')]
const tile = hands ? 22 : 40
const native = new PNG({ width: side*tile, height: side*tile*variants.length })
for (const [k,pigments] of variants.entries()) {
  for (const [i,name] of names.entries()) {
    const { pixels } = parts[name]
    const [w,h] = sizes[i]
    for (const flip of [false,true]) {
      const grid = Array.from({length: h}, () => Array(w).fill(blank))
      let key
      api.painter({
        index(value) { key = value },
        box(x,y,_w,_h,color) {
          grid[y][x] = key
          if (!flip) native.data.writeUInt32BE(parseInt(color.slice(1)+'ff',16),
            4 * (i%side*tile + Math.floor((tile-w)/2) + x +
              (k*side*tile + Math.floor(i/side)*tile + Math.floor((tile-h)/2) + y)*native.width))
        },
      }, pigments)(pixels,0,0,w,h,0,0,0,flip)
      assert.deepEqual(grid, pixels.map(row => flip ? row.toReversed() : row), name)
    }
  }
}

function scale(png, factor) {
  const image = new PNG({ width: png.width*factor, height: png.height*factor })
  for (let y=0;y<image.height;y++) for (let x=0;x<image.width;x++) {
    const off = (Math.floor(y/factor)*png.width + Math.floor(x/factor))*4
    image.data.writeUInt32BE(png.data.readUInt32BE(off), 4*(y*image.width+x))
  }
  return image
}
const data = {
  source: sha(bytes),
  prompt: sha(readFileSync(join(dir,stem+'-v1.txt'),'utf8').replaceAll('\r','')),
  atlas: sha(serialized),
  measurements,
}
const outputs = [
  [atlas, serialized],
  [join(dir,stem+'-native.png'), PNG.sync.write(native)],
  [join(dir,stem+'-enlarged.png'), PNG.sync.write(scale(native, hands ? 8 : 5))],
  [join(dir,stem+'-index.json'), JSON.stringify(data,null,2)+'\n'],
]
for (const [path, content] of outputs) {
  if (write) writeFileSync(path,content)
  else assert(readFileSync(path).equals(Buffer.from(content)), 'Stale artifact ' + path)
}
console.log(write ? 'Wrote' : 'Verified', names.length, 'indexed pieces in both directions', data.atlas)
