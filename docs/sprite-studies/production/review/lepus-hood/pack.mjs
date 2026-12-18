import { readFileSync, writeFileSync } from 'node:fs'
import { extract } from '../../../../../scripts/player-art/index-atlas.mjs'
import { check } from '../../../../../scripts/player-art/indices.mjs'

// Color-key the full-resolution material before reducing to the existing
// Lepus skull height. The inner ears and gold clasp are independent of fur.
const source = readFileSync(new URL('../../illustrated/lepus-ranger.png', import.meta.url))
const heads = extract(source, {
  columns: 2, rows: 1, ratio: (i, w, h) => (i ? 61 : 62) / h,
  material(i, u, v, r, g, b) {
    if (r < 40 && g < 51) return '0'
    if (g > r * 1.28 && b > r * 1.23 && g > 55)
      return g < 95 ? 'o' : g < 122 ? 'p' : g < 139 ? 'q' : 'r'
    if (r < 84) return v < .4 ? '2' : '0'
    if (g > r * .93 && g > b * 1.4) return g < 169 ? 't' : g < 209 ? 'u' : 'v'
    if (r > 140 && g > 108 && b < 85) return u < .65 ? 's' : g > 185 ? 'F' : 'E'
    if (v < .56 && r > 154 && r > g * 1.09) return g < 165 ? 'C' : '8'
    if (r > 180 && g > 165 && b > 110) return g > 233 ? 'K' : 'G'
    return '0'
  },
  color: () => '0',
})
// At native size the narrow diagonal smile lost its middle ink pixel
// (40% source coverage) to the pale muzzle during material voting.
const rows = heads[0].split('\n')
if (rows[57][20] !== 'G') throw Error('Review the masculine muzzle')
rows[57] = rows[57].slice(0,20) + '0' + rows[57].slice(21)
heads[0] = rows.join('\n')
check(heads)
if (process.argv.includes('--inspect')) {
  for (const [i, head] of heads.entries()) {
    console.log(i, head.indexOf('\n'), new Set(head))
    console.log(head.split('\n').map((r,y) => String(y).padStart(2) + ' ' + r).join('\n'))
  }
}
const anchors = [
  { base: 0, neck: [21, 61], eye: [24, 48], mouth: [19, 57], ear: [43, 21] },
  { base: 4, neck: [20, 60], eye: [22, 48], mouth: [18, 56], ear: [40, 20] },
]
// The first four heads and two garments retain their original indices.
const atlas = new URL('../../../../../apps/web/src/art/atlas/additions.json', import.meta.url)
const raw = readFileSync(atlas, 'utf8')
const line = raw.match(/^  "lepus": (.+),$/m)
if (!line) throw Error('Missing Lepus extension')
const previous = JSON.parse(line[1])
const slots = previous.plates.split('\n\n')
if (![6,8].includes(slots.length) || ![4,6].includes(previous.heads.length)) throw Error('Unexpected existing Lepus slots')
previous.heads = [...previous.heads.slice(0,4), ...anchors]
previous.plates = [...slots.slice(0,6), ...heads].join('\n\n')
const next = raw.replace(line[0], '  "lepus": ' + JSON.stringify(previous) + ',')
if (process.argv.includes('--write')) writeFileSync(atlas,next)
else if (next !== raw && !process.argv.includes('--inspect')) throw Error('Repack the reviewed Lepus heads with --write')
