// Extract the illustrated carry views at their delivery scale. Every view is
// indexed directly from the transparent master. Runtime changes are palette
// selection, attachment to a registered wrist, and whole-sprite facing.
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { root, serialize, sha } from './archive.mjs'

const sources = {
  'human-gestures': [20, 23, 24, 21, 21, 21, 21, 20, 28, 27, 24, 23, 19, 19, 22, 14],
  'traveler-carry': [70, 65, 65, 76, 70, 64, 59, 57, 57, 28, 47, 29],
  'traveler-ready': [28, 17, 34, 32, 27, 32, 35, 33],
  'dwarf-gestures': [21, 22, 25, 20, 21, 21, 21, 21, 26, 26, 22, 24, 19, 19, 23, 16],
  'golem-gestures': [24, 25, 30, 23, 24, 24, 24, 25, 31, 29, 25, 26, 22, 22, 26, 18],
}

// Amber wrist binding, warm skin and teal fabric are separate pigments
// at source resolution. Vote before reducing so the ink stays continuous.
function sleeve(_i, _u, _v, r, g, b) {
  if (r < 58 && g < 54 && b < 85) return '0'
  if (g > r * 1.18 && b > r && g > 41) return g > 133 ? 'r' : g > 95 ? 'q' : 'o'
  if (r > 140 && r > g && b < g * 0.63) return g > 166 ? 'F' : 'E'
  if (r > 100 && r > g * 1.16 && r > b * 1.12) return r < 190 ? 't' : g < 162 ? 'u' : 'v'
  return '0'
}
export function gestures() {
  const proofs = {}
  const atlas = []
  for (const [name, widths] of Object.entries(sources)) {
    const path = join(root, 'docs/sprite-studies/production/illustrated', name)
    const source = read(path + '.png')
    const gear = name.startsWith('traveler-')
    const tiles = extract(source, {
      columns: name === 'traveler-carry' ? 3 : 4,
      rows: name === 'traveler-ready' ? 2 : 4,
      ratio: (i, w) => widths[i] / w,
      material: gear ? undefined : sleeve,
      color: (_i, _x, _y, _w, _h, _r, _g, _b, key) => alphabet[key],
    })
    check(tiles)
    proofs[name] = {
      start: atlas.length,
      count: tiles.length,
      source: sha(source),
      brief: sha(read(path + '.md', 'utf8').replaceAll('\r', '')),
      atlas: sha(serialize(tiles)),
    }
    atlas.push(...tiles)
  }
  return { data: serialize(atlas), proofs }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { data, proofs } = gestures()
  const staging = join(root, 'test-results-art/poses')
  mkdirSync(staging, { recursive: true })
  write(join(staging, 'gestures.txt'), data)
  write(join(staging, 'gestures.json'), JSON.stringify(proofs, null, 2) + '\n')
  const target = join(root, 'apps/web/src/art/atlas/gestures.txt')
  if (process.argv.includes('--install')) write(target, data)
  if (process.argv.includes('--check') && read(target, 'utf8').replaceAll('\r', '') !== data)
    throw Error('The active gesture atlas differs from the original illustrations')
}
