// Standalone registration and indexing of supplemental illustrated masters.
// Every opaque pixel comes from the source PNG. Never synthesize a silhouette.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { extract } from './index-atlas.mjs'
import { check, alphabet } from './indices.mjs'
import { ancestryIds, serialize, root, sha, original } from './archive.mjs'
const [id, mode] = process.argv.slice(2)
if (!ancestryIds.includes(id)) throw Error('Provide an ancestry id')
original(id)
const dir = join(root, 'docs/sprite-studies/production/illustrated')
const src = (ext) => read(join(dir, id + ext))
const recipe = JSON.parse(src('.json'))
const master = src('.png')
const brief = src('.md').toString('utf8').replaceAll('\r', '')
const staging = join(root, 'test-results-art/candidates', id)
mkdirSync(staging, { recursive: true })
const atlas = join(root, 'apps/web/src/art/atlas')
const file = (key) => join(atlas, key + '.txt')
const readTiles = (key) =>
  existsSync(file(key)) ? read(file(key), 'utf8').trim().replaceAll('\r', '').split('\n\n') : []
const { row, extension, heights, centers, headWidth } = recipe
const cells = extract(master, {
  columns: 3,
  span: recipe.span,
  rows: extension === undefined ? 2 : 3,
  ratio: (i, w, h) => (i === 6 || i === 7 ? headWidth / w : heights[i === 8 ? 6 : i] / h),
  color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
  material(i, u, v, r, g, b) {
    const head = i === 6 || i === 7
    if (b >= r && b > g && g < 48 && r < 50) return '0'
    const peach = r > 192 && g > 122 && r > b + 56 && g > b + 17 && b > 99 && g < 210 && b > g * 0.7
    const cloth = g > 43 && g > r * 1.22 && b > r * 1.12 && g > b * 0.75
    if (head) {
      if (id === 'spark-kindled' && r > 170 && g > 156 && b > 134 && u < 0.48 && v < 0.74 && r - g < 39)
        return r > 225 ? 'K' : 'T'
      if (peach && v > 0.44) return r > 244 && g > 190 ? 'v' : r > 211 ? 'u' : 't'
      if (r > 54 && r > g * 1.18 && r > b * 1.06) return r < 95 ? 'w' : r < 122 ? 'x' : r < 180 ? 'y' : 'z'
      return null
    }
    if (cloth) return g < 125 ? 'o' : g < 142 ? 'q' : 'r'
    if (peach && (i !== 8 || (v > 0.47 && v < 0.62 && (u < 0.16 || (u > 0.58 && u < 0.74)))))
      return r > 244 && g > 190 ? 'v' : r > 211 ? 'u' : 't'
    if (i === 8 && g > 68 && b > r * 1.25 && g > r * 1.12 && u > 0.57 && v < 0.83) return 'o'
    if (r > 180 && g > 130 && b < g * 0.65) return r > 236 ? 'F' : 'E'
    return null
  },
})
check(cells)
function align(tile, center) {
  const rows = tile.split('\n'),
    w = rows[0].length,
    h = rows.length
  const l = Math.round(center - w / 2),
    r = 96 - w - l
  if (l < 1 || r < 1 || h > 61) throw Error('Overflow ' + [w, h, center])
  // Row 91 belongs to the compositor's existing one-pixel exterior outline.
  return [
    ...Array(61 - h).fill('.'.repeat(96)),
    ...rows.map((line) => '.'.repeat(l) + line + '.'.repeat(r)),
    '.'.repeat(96),
  ].join('\n')
}
const bodies = cells.slice(0, 6)
if (extension !== undefined) bodies.push(cells[8])
const fitted = bodies.map((tile, i) => align(tile, centers[i]))
const result = { source: sha(master), brief: sha(brief), armor: sha(serialize(fitted.slice(0, 6))) }
if (extension !== undefined) {
  result.head = sha(cells[6])
  result.clothes = sha(fitted[6])
}
check(fitted)
write(join(staging, 'bodies.txt'), serialize(fitted))
write(join(staging, 'extracted.txt'), serialize(cells))
write(join(staging, 'hashes.json'), JSON.stringify(result, null, 2) + '\n')
console.log(id, cells.map((t) => [t.indexOf('\n'), t.split('\n').length].join('x')).join(' '))
for (const [i, tile] of fitted.entries()) {
  const clusters = []
  const rows = tile.split('\n').map((l) => Array.from(l))
  for (let y = 0; y < 62; y++)
    for (let x = 0; x < 96; x++) {
      if (!'tuv'.includes(rows[y][x])) continue
      const points = [[x, y]]
      rows[y][x] = '.'
      for (const [a, b] of points)
        for (const [j, k] of [
          [a - 1, b],
          [a + 1, b],
          [a, b + 1],
          [a, b - 1],
        ]) {
          if (!'tuv'.includes(rows[k]?.[j])) continue
          points.push([j, k])
          rows[k][j] = '.'
        }
      const mid = (d) => Math.round(points.reduce((sum, p) => sum + p[d], 0) / points.length)
      if (points.length >= 4) clusters.push([mid(0), mid(1) + 30, points.length])
    }
  console.log(
    i,
    clusters.map((c) => c.join(',')).join('   '),
    [...new Set(tile.match(/[opqrtuv!@#]/g))].sort().join('')
  )
}
function put(key, start, tiles) {
  const slots = readTiles(key)
  if (start > slots.length) throw Error('Gap in ' + key)
  if (mode === '--install') {
    slots.splice(start, tiles.length, ...tiles)
    write(file(key), serialize(slots))
  } else if (mode === '--check' && serialize(slots.slice(start, start + tiles.length)) !== serialize(tiles))
    throw Error('Source drift in ' + key)
}
put('armored', row, fitted.slice(0, 6))
if (id === 'spark-kindled') {
  // Trim only the patch and strap from the illustrated second head.
  const patch = cells[7]
    .split('\n')
    .slice(30, 41)
    .map((s, y) =>
      [...s.slice(20, 44)]
        .map((c, x) => {
          if (!'01'.includes(c) || (y < 3 && x < 14) || (x > 14 && y > 5) || (x > 21 && y > 2)) return '.'
          return c
        })
        .join('')
    )
    .join('\n')
  check([patch])
  put('eyepatch', 0, [patch])
}
if (extension !== undefined) {
  put('journey-heads', extension, [cells[6]])
  put('journey-bodies', extension, [fitted[6]])
}
