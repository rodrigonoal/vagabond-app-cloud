// Compare the raw indices with the same diagnostic palette, before rendering.
// Each row in the upper half has original parts above their current counterparts.
// The bottom row shows new armor and, where available, a new head and outfit.
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { root, original } from './archive.mjs'
import { raster } from './view.mjs'
import { check } from './indices.mjs'
const [id] = process.argv.slice(2)
const base = original(id)
const out = join(process.env.ART_REVIEW || 'test-results-art/production/accepted', id)
mkdirSync(out, { recursive: true })
const load = (key) =>
  read(join(root, 'apps/web/src/art/atlas', key + '.txt'), 'utf8')
    .trim()
    .replaceAll('\r', '')
    .split('\n\n')
const current = load(id)
check(current)
const recipe = JSON.parse(read(join(root, 'docs/sprite-studies/production/illustrated', id + '.json')))
const last = load('armored').slice(recipe.row, recipe.row + 6)
if (recipe.extension !== undefined) {
  last.push(load('journey-heads')[recipe.extension], load('journey-bodies')[recipe.extension])
}
check(last)
const regular = [base.slice(0, 8), current.slice(0, 8), base.slice(8, 16), current.slice(8, 16), last]
for (let i = 16; i < current.length; i += 8) regular.push(current.slice(i, i + 8))
function grid(name, rows, scale = 2) {
  const img = new PNG({ width: 8 * 96 * scale, height: rows.length * 86 * scale })
  for (const [j, row] of rows.entries()) {
    for (let i = 0; i < 8; i++) {
      const tile = row[i] ? raster(row[i]) : null
      const bg = (i + j) % 2 ? [74, 93, 105, 255] : [105, 125, 133, 255]
      for (let y = 0; y < 86; y++)
        for (let x = 0; x < 96; x++) {
          const a = tile ? x - Math.floor((96 - tile.width) / 2) : -1
          const b = tile ? y - Math.floor((86 - tile.height) / 2) : -1
          const pos = tile ? 4 * (b * tile.width + a) : 0
          const color =
            tile && a >= 0 && b >= 0 && a < tile.width && b < tile.height && tile.data[pos + 3]
              ? tile.data.subarray(pos, pos + 4)
              : bg
          for (let u = 0; u < scale; u++)
            for (let v = 0; v < scale; v++)
              img.data.set(color, 4 * (((86 * j + y) * scale + v) * img.width + (96 * i + x) * scale + u))
        }
    }
  }
  write(join(out, name + '.png'), PNG.sync.write(img))
}
grid('plates', regular, 1)
grid('enlarged', [last], 3)
