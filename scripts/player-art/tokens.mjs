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
    columns: 4,
    rows: 4,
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

// Reduce the open hoop directly from the RGBA master. Preserve the white
// glint and keep the far rim a step darker than the near one.
export function jewelry() {
  const [, hoop] = extract(read(master + '.png'), {
    columns: 4,
    rows: 4,
    ratio: (_, w) => 8 / w,
    color: (_, x, y, w, h, r, g, b) => {
      if (r < 110) return '0'
      if (b > 140 && g > 202) return 'K'
      return x >= w / 2 && y >= 2 ? 'E' : 'F'
    },
  })
  check([hoop])
  return { hoop }
}
if (process.argv.includes('--jewelry'))
  write(join(root, 'apps/web/src/art/atlas/jewelry.json'), JSON.stringify(jewelry()) + '\n')
