// Ratman is a supplementary collection, independent of the historical 21
// sheets. Use the same alpha segmentation and per-material reduction throughout.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { root, serialize, sha } from './archive.mjs'

const production = join(root, 'docs/sprite-studies/production')
const atlas = join(root, 'apps/web/src/art/atlas')
const recipe = JSON.parse(read(join(production, 'illustrated/ratman.json')))
function load(name) {
  let bytes = read(join(production, name))
  if (name.endsWith('.md')) bytes = Buffer.from(bytes.toString('utf8').replaceAll('\r',''))
  assert.equal(sha(bytes), recipe.sources[name], name)
  return bytes
}

function head(i, x, y, r, g, b) {
  // Keep the glint, teeth and whiskers separate from the material keys.
  if (r < 58 && g < 64) return '0'
  if ((i === 7 || i === 15) && g > r * 1.18 && b > r * 1.08)
    return g < 122 ? 'o' : g < 166 ? 'p' : 'r'
  if (r > 215 && g > 141 && b < 106 && r > g * 1.13) {
    // At the merchant's eye, the lens takes eye color. Keep its rim
    // and chain brass. The other amber details are hair ties.
    if (i === 6 || i === 13) {
      const lens = i === 6 ? [.54,.61] : [.48,.63]
      return Math.hypot(x-lens[0], y-lens[1]) < .066 ? 's' : 'F'
    }
    return y > .35 && (i !== 11 || y < .67) ? 's' : 'F'
  }
  if (g > 183 && r > 222) return b > 204 ? 'K' : 'G'
  if (g > b * 1.34 && g > r * .84) return g > 226 ? 'v' : g > 157 ? 'u' : 't'
  if ((i === 1 || i === 12) && y > .29 && r > 100 && g < 83 && b > g) return 'A'
  if ((i === 5 || i === 9) && y > .69 && x < .6) return 'B'
  if ((i === 7 || i === 15) && x > .54 && r > 126) return '8'
  if (r > g * 1.45 && r > b * 1.08) return r < 104 ? 'w' : r < 145 ? 'x' : r < 198 ? 'y' : 'z'
  return '0'
}
function ear(i, x, y, r, g, b) {
  if (r < 65 && g < 65) return '0'
  if (g > b * 1.34 && g > r * .84) return g > 157 ? 'u' : 't'
  if (g > 212 && b > 195) return 'K'
  if (g > 135 && b < 92 && r > 200) return 'F'
  if (r > 210 && g > 178) return '9'
  return r > 205 ? 'C' : r > 131 ? 'B' : 'A'
}

function suit(i, x, y, r, g, b) {
  if (r < 47 && g < 53) return '0'
  if (r < g * .88 && b > r && g > b * .75)
    return g < 103 ? 'o' : g < 139 ? 'p' : 'r'
  if (r > 205 && b < 109 && g > 125) return g < 171 ? 'E' : 'F'
  if (r > 190 && b > 97 && x > .63 && y < .64 && g < r * .74) return 'C'
  if (r > 206 && g > 165 && b > 124) {
    if (b > r * .95) return 'K'
    if (g > 210 && x > .31 && x < .61) return 'G'
    return 'u'
  }
  if (b > 106 && r < b * 1.08) return b < 144 ? 'M' : b < 185 ? 'N' : 'O'
  if (r > 126 && g < r * .48) return r < 166 ? 'A' : 'B'
  if (r > 115 && r > b * 1.46) return r < 143 ? '5' : '6'
  return r < 69 ? '0' : '3'
}

function pack(file, columns, heads, heights) {
  const plates = extract(load(file), {
    columns, rows: columns, square: true,
    ratio: (i, w, h) => i < heads.length ? heads[i] / w : heights[i - heads.length] / h,
    material: (i, ...args) => (i < heads.length ? head : suit)(i, ...args),
  })
  check(plates)
  return plates
}

for (const name of Object.keys(recipe.sources)) if (name.endsWith('.md')) load(name)
const base = pack('source/ratman.png', 4, recipe.crown, [40,40,40,40,43,43,43,43])
const parts = pack('illustrated/ratman.png', 4, recipe.cuts, [40,40,40,40,43,43,43,43,40,43,40,43])
const wharf = pack('illustrated/ratman-wharf.png', 2, [], [40,40,43,43])
function portraits(name, widths, material) {
  const tiles = extract(load('illustrated/ratman-' + name + '.png'), {
    columns: 4, rows: 4, square: true, material, ratio: (i, w) => widths[i] / w,
  })
  check(tiles)
  return tiles
}
const faces = portraits('faces', recipe.faces, head)
const ears = portraits('ears', recipe.ears, ear)
// The first four cuts per body live on the base sheet, the next pair
// in additions 0–3. New face styles follow the wharf outfits in 6–9.
const heads = [0,1,2,3,8,9,10,11,4,5,12,13,6,7,14,15].map(i => faces[i])
// The purse obscures a hand on both original ponchos. The wharf master
// places the pouch between the two cuffs so that they can move independently.
// The partial tails end at a closed fist. Separate the pink key and its
// surrounding dark ink from the coat during packing. Keep seams adjacent
// to sleeves. The four complete painted tails sit underneath all gestures.
const tails = extract(load('illustrated/ratman-tails.png'), {
  columns: 2, rows: 2, material: (i,x,y,r,g) => r < 100 ? '0' : g < 121 ? 'B' : 'C',
  ratio: (i, w) => [28,25,29,30][i] / w,
})
function separateTail(tile) {
  const rows = tile.split('\n')
  return rows.map((row,y) => [...row].map((key,x) => {
    if (key === 'C') return '.'
    if (key !== '0') return key
    const region = rows.slice(Math.max(0,y-2), y+3).map(s => s.slice(Math.max(0,x-2), x+3)).join('')
    return region.includes('C') && !/[^.0C]/.test(region) ? '.' : key
  }).join('')).join('\n')
}
const suits = [
  ...base.slice(8,11), parts[12], ...base.slice(12,15), parts[13],
  ...parts.slice(4,7), ...parts.slice(8,11), wharf[0], wharf[2], parts[14], parts[15],
].map(separateTail)

function point(tile, keys, accept = () => true) {
  const xs = [], ys = []
  tile.split('\n').forEach((row, y) => [...row].forEach((ink, x) => {
    if (keys.includes(ink) && accept(x, y)) { xs.push(x); ys.push(y) }
  }))
  if (!xs.length) throw Error('Missing ' + keys)
  return [xs, ys].map(values => Math.round(values.reduce((a,b) => a+b, 0) / values.length))
}
function dimensions(tile) {
  const rows = tile.split('\n')
  return [rows[0].length, rows.length]
}
function grips(tile) {
  const [w, h] = dimensions(tile)
  return [point(tile, 'u', (x,y) => x < w * .3 && y < h * .71 && y > h * .35),
    point(tile, 'u', (x,y) => x > w * .58 && y < h * .71 && y > h * .35)]
}
if (process.argv[2] === '--inspect') {
  heads.forEach((s,i) => console.log('head',i,dimensions(s),point(s,'s'),[...new Set(s)].join('').replace('\n','')))
  suits.forEach((s,i) => console.log('suit',i,dimensions(s),grips(s),[...new Set(s)].join('').replace('\n','')))
  for (const index of process.argv.slice(3)) console.log([...heads,...suits][Number(index)])
}

const leftEdges = [28,29,28,31,32,31,31,31,27,27,27,31,31,30,28,31,30,30]
function garment(slot, base, [l, ly, r, ry]) {
  const x = leftEdges[slot], h = dimensions(suits[slot])[1]
  const wrists = [x+l, 91-h+ly, x+r, 91-h+ry]
  // Both cuff seams in local pixels on the two wharf and two caravan coats.
  const inside = [2,3,4,4,4,4,4,4,4,3,2]
  return {base, x, wrists, left:[ly-5,...inside.map(d=>l+d)], right:[ry-5,...inside.map(d=>r-d)]}
}
function align(slot, armor = false) {
  const width = armor ? 96 : 56
  const x = leftEdges[slot] - (armor ? 0 : 24)
  const rows = suits[slot].split('\n').map(row => ('.'.repeat(x)+row).padEnd(width,'.'))
  if (armor) {
    while (rows.length < 61) rows.unshift('.'.repeat(width))
    rows.push('.'.repeat(width))
  }
  return rows.join('\n')
}

const ordinary = [...heads.slice(0,8), ...Array.from({length:8},(_,i)=>align(i)), ...tails]
const armor = Array.from({length:6},(_,i)=>align(8+i,true))
const additions = {
  heads: recipe.sockets,
  suits: [garment(14, 1, [4,24,35,24]), garment(15, 1, [4,21,26,21])],
  plates: serialize([...heads.slice(8,12), suits[14], suits[15], ...heads.slice(12)]).trimEnd(),
}
const laurewind = {
  suits: [garment(16, 3, [5,20,30,20]), garment(17, 3, [4,21,29,22])],
  plates: serialize(suits.slice(16)).trimEnd(),
}
const text = name => read(join(atlas,name),'utf8').replaceAll('\r','')
function update(name, contents) {
  if (process.argv[2] === '--write') write(join(atlas,name), contents)
  else assert.equal(sha(text(name)), sha(contents), name)
}
function updateLibrary(file, record) {
  check(record.plates.trim().split('\n\n'))
  const raw = text(file)
  const library = JSON.parse(raw)
  if (process.argv[2] !== '--write') return assert.deepEqual(library.ratman, record)
  library.ratman = record
  update(file, '{\n'+Object.entries(library).map(([id, entry])=>'  "'+id+'": '+JSON.stringify(entry)).join(',\n')+'\n}\n')
}
if (process.argv[2] !== '--inspect') {
  check(ordinary)
  check(armor)
  update('ratman.txt',serialize(ordinary))
  update('ratman-ears.json', JSON.stringify({ plates: serialize(ears).trimEnd() }) + '\n')
  const existing = text('armored.txt').trim().split('\n\n')
  assert.ok(existing.length >= recipe.row)
  existing.splice(recipe.row, armor.length, ...armor)
  update('armored.txt', serialize(existing))
  updateLibrary('additions.json', additions)
  updateLibrary('laurewind.json', laurewind)
}

