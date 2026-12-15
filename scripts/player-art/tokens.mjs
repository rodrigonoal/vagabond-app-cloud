// The accessory master uses one material for the paint silhouettes.
// Preserve the illustrated jewelry, including the open center of the hoop.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { join } from 'node:path'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { root, serialize, sha } from './archive.mjs'

const master = join(root, 'docs/sprite-studies/production/illustrated/hill-tokens')
export function tokens() {
  const png = read(master + '.png')
  const widths = [9, 10, 9, 7, 9, 10, 9, 8, 8, 8, 9, 11, 10, 9, 9, 9]
  const tiles = extract(png, {
    columns: 4, rows: 4,
    ratio: (i, w) => widths[i] / w,
    material: (i, u, v, r, g, b) => {
      if (i >= 4 && i < 12) return i < 8 ? 'A' : '5'
      if (r < 60 && g < 75 && b < 90) return '0'
      if (g > 220 && r > 210 && b > 185) return 'K'
      if (r > 175) return g > 120 ? 'F' : 'B'
      return b > 150 ? 'e' : 'n'
    },
    color: (i, x, y, w, h, r, g, b, slot) => alphabet[slot],
  })
  check(tiles)
  // The final crescent and heart are studies with no active fitting.
  // Leave them on the master and keep the shipped indices stable.
  const data = serialize(tiles.slice(0, 14))
  return { data, source: sha(png), brief: sha(read(master + '.md', 'utf8').replaceAll('\r', '')), atlas: sha(data) }
}
if (process.argv.includes('--install')) write(join(root, 'apps/web/src/art/atlas/tokens.txt'), tokens().data)
