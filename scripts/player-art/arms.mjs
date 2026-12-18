// Run with --install to pack the illustrated arm masters. The first
// two columns have raised fists, the last two have lowered hands.
import { readFileSync, writeFileSync } from 'node:fs'
import { deepStrictEqual, ok } from 'node:assert'
import { createHash } from 'node:crypto'
import { extract } from './index-atlas.mjs'

const masters = [
  { orc: 24, goblin: 18, elf: 20, human: 21, dwarf: 22, harpy: 26, centaur: 22 },
  { halfling: 18, lepus: 19, grimalkin: 18, fiend: 21, draken: 23, kobold: 18, 'air-kindled': 20 },
  {
    'acid-kindled': 20, 'spark-kindled': 20, 'frost-kindled': 21, 'flame-kindled': 20,
    'water-kindled': 21, changeling: 20, golem: 24,
  },
]

// Separate the clutched hand from the biceps by the painted cuff. The
// biceps and hands share the same skin colors after the plate is decoded.
const tones = [[136, 177], [178, 204], [180, 218]]
function material(sheet, i, u, _v, r, g, b) {
  if (g > 53 && g > b * 1.37 && r < g * 1.17) {
    const thumbSide = i % 2 ? u > .52 : u < .48
    const [shadow, light] = tones[sheet]
    return (thumbSide ? 'tuv' : 'xyz')[g < shadow ? 0 : g < light ? 1 : 2]
  }
  if (g > 45 && g > r * 1.18 && b > r * 1.1 && g > b * .65)
    return g < 81 ? 'o' : g < 116 ? 'q' : 'r'
  if (r > 177 && g > 110 && r > b * 1.28) return g > 180 ? 'F' : 'E'
  if (r > 175 && b > 130) return g > 215 ? 'G' : 'J'
  if (r > 215 && g < 105) return 'C'
  if (r > 60 && r > g * 1.25 && r > b * 1.15) return r < 110 ? '5' : r < 150 ? 'g' : 'h'
  if (r > 66 && g > 66 && b > 75) return r > 154 ? 'O' : 'M'
  return '0'
}

function pack(tile, id) {
  const rows = tile.split('\n')
  const grip = []
  rows.forEach((row, y) => {
    ok(row.length === rows[0].length && /^[.0tuvxyzoqrFEGJC5ghOM]+$/.test(row))
    for (let x = 0; x < row.length; x++) if ('tuv'.includes(row[x])) grip.push([x, y])
  })
  ok(grip.length >= 14, 'Unrecognizable hand')
  const socket = [0, 1].map(axis => Math.round(grip.reduce((sum, p) => sum + p[axis], 0) / grip.length))
  ok('0tuv'.includes(rows[socket[1]][socket[0]]), id + ' socket is outside the fingers')
  // Harpies have flight feathers extending all the way to the bracelet.
  const arm = id === 'harpy' ? 'xyz' : 'tuv'
  const plate = tile.replaceAll('x', arm[0]).replaceAll('y', arm[1]).replaceAll('z', arm[2])
  return { plate, socket }
}

const atlas = {}
const folder = 'docs/sprite-studies/production/'
const { weaponArms, ancestries, extensions } = JSON.parse(readFileSync(folder + 'manifest.json'))
for (const [sheet, sizes] of masters.entries()) {
  const entries = Object.entries(sizes)
  const file = `illustrated/arms-${sheet + 1}.png`
  const bytes = readFileSync(folder + file)
  deepStrictEqual(createHash('sha256').update(bytes).digest('hex'), weaponArms.masters[file])
  const cells = extract(bytes, { columns: 4, rows: entries.length, material: material.bind(null, sheet),
    ratio: (i, w) => entries[Math.floor(i / 4)][1] / w,
  })
  entries.forEach(([id], row) => {
    const poses = cells.slice(row * 4, row * 4 + 4).map(tile => pack(tile, id))
    atlas[id] = { plates: poses.map(p => p.plate).join('\n\n'), sockets: poses.map(p => p.socket) }
  })
}
// The wharf master keeps the same grip order across two shorter rows.
const ratman = readFileSync(folder + 'illustrated/ratman-arms.png')
deepStrictEqual(createHash('sha256').update(ratman).digest('hex'), weaponArms.masters['illustrated/ratman-arms.png'])
const grips = extract(ratman, {
  columns: 2, rows: 2, material: material.bind(null, 2), ratio: (_, w) => 19 / w,
}).map(tile => pack(tile, 'ratman'))
atlas.ratman = { plates: grips.map(p => p.plate).join('\n\n'), sockets: grips.map(p => p.socket) }
const file = 'apps/web/src/art/atlas/arms.json'
deepStrictEqual(Object.keys(atlas).sort(), Object.keys({ ...ancestries, ...extensions }).sort())
if (process.argv.includes('--install')) writeFileSync(file, JSON.stringify(atlas, null, 2) + '\n')
deepStrictEqual(JSON.parse(readFileSync(file)), atlas)
console.log('Verified', Object.keys(atlas).length * 4, 'arm plates and grip sockets')
