import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { root, serialize, sha } from './archive.mjs'
import { alphabet, check } from './indices.mjs'
import { extract } from './index-atlas.mjs'

// Two opposing leather gloves, then two opposing steel gauntlets.
// Only exposed skin and the rolled sleeve follow the portrait palette.
const illustrated = join(root, 'docs/sprite-studies/production/illustrated')
const master = readFileSync(join(illustrated, 'overhead.png'))
const cells = extract(master, {
  columns: 4, rows: 1, ratio: (_, w, h) => 56 / h,
  color: (_, x, y, w, h, r, g, b, index) => alphabet[index],
  material(i, u, v, r, g, b) {
    if (r < 40 && g < 43 && b < 80) return '0'
    if (i < 2) {
      if (g > r && b > r) return g > 118 ? 'q' : 'o'
      if (r > 186 && g > 104) return r > 241 ? 'v' : 't'
      return r > 135 ? '6' : '5'
    }
    if (r > b + 40) return r > 251 && g > 220 ? 'G' : 'F'
    return r > 222 ? 'K' : r > 164 ? 'O' : r > 126 ? 'N' : r > 92 ? 'M' : 'L'
  },
})
check(cells)
const compiled = serialize(cells)
const destination = join(root, 'apps/web/src/art/atlas/overhead.txt')
const mode = process.argv[2]
if (mode === '--check') {
  if (readFileSync(destination, 'utf8').replaceAll('\r', '') !== compiled) throw Error('Raised arm plates differ from master')
} else if (mode === '--install') writeFileSync(destination, compiled)
else {
  const stage = join(root, 'test-results-art/candidates/overhead')
  mkdirSync(stage, { recursive: true })
  writeFileSync(join(stage, 'overhead.txt'), compiled)
}
console.log({ source: sha(master), indexed: sha(compiled) })
