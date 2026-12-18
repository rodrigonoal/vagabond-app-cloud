// Four complete, fixed-costume portraits. Use the same alpha segmentation
// and full-resolution pigment vote as the supplemental player illustrations.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { manifest, root, sha, sources, style } from './archive.mjs'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'

const dir = join(sources, '../harbor')
const atlas = join(root, 'apps/web/src/art/atlas/harbor.json')
const master = readFileSync(join(dir, 'master.png'))
const recipe = JSON.parse(readFileSync(join(dir, 'manifest.json')))
assert.equal(sha(master), recipe.source)
assert.equal(sha(readFileSync(join(dir, recipe.prompt), 'utf8').replaceAll('\r', '')), recipe.brief)
assert.equal(join(dir, recipe.style), style)
assert.equal(sha(readFileSync(style)), manifest.style)
for (const id of recipe.references) {
  assert.equal(sha(readFileSync(join(sources, id + '.png'))), manifest.sheets[id].source)
}

const palette = recipe.palette.map(hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)))
const colors = Object.fromEntries(recipe.palette.map((hex, i) => [alphabet[i], '#' + hex]))
for (const [key, hex] of Object.entries(recipe.finish)) colors[key] = '#' + hex
const tiles = extract(master, {
  columns: 2,
  rows: 2,
  ratio: (i, _width, height) => recipe.poses[i].height / height,
  material(i, _u, _v, r, g, b) {
    let best = Infinity, key
    palette.forEach(([R, G, B], j) => {
      const distance = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2
      if (distance < best) {
        best = distance
        key = alphabet[j]
      }
    })
    // Give the silver robes and charcoal fur their cool in-game pigments.
    return recipe.poses[i].pigments?.[key] ?? key
  },
})
check(tiles)
const poses = Object.fromEntries(tiles.map((tile, i) => {
  const { key, left, height } = recipe.poses[i]
  const rows = tile.split('\n')
  assert.equal(rows.length, height)
  assert(left > 1 && left + rows[0].length < 95 && height < 114)
  for (const row of rows) for (const pixel of row) assert(pixel === '.' || pixel in colors)
  return [key, { left, rows }]
}))
const payload = JSON.stringify({ colors, poses }) + '\n'
console.log('Harbor atlas', sha(payload))
assert.equal(sha(payload), recipe.indexed)
if (process.argv.includes('--write')) writeFileSync(atlas, payload)
else assert.equal(sha(readFileSync(atlas, 'utf8').replaceAll('\r', '')), recipe.indexed)
