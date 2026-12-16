// Repack the illustrated flying and planted poses. No in-game scaling,
// reflections, joint interpolation or procedural feather silhouettes.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs'
import { PNG } from 'pngjs'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha } from './archive.mjs'
import { raster } from './view.mjs'
const dir = 'test-results-art/perch/'
mkdirSync(dir, { recursive: true })
const source = 'docs/sprite-studies/production/illustrated/'
const recipe = JSON.parse(read(source + 'harpy-poses.json'))
const file = 'apps/web/src/art/atlas/harpy-poses.json'
const hashes = {}
const ink = (i, x, y, w, h, r, g, b, slot) => alphabet[slot]
function master(name) {
  const png = read(source + name + '.png')
  hashes[name] = [sha(png), sha(read(source + name + '.md', 'utf8').replaceAll('\r', ''))]
  return png
}
function pigment(mode, i, u, v, r, g, b) {
  if (r < 49 && g < 48 && b < 82) return '0'
  if (mode === 'upright' || mode === 'wind') {
    const violet = mode === 'wind'
    if (g > 62 && g > r * 1.52 && b > r * 1.2 && g >= b * 0.84) return 's'
    if (!violet && b > 106 && b > r * 1.35) return 'R'
    if (r > 165 && g > 111 && b < g * 0.58) return g > 169 ? 'F' : 'E'
    if (r > 183 && g > 187 && b > 158 && v < 0.63 && (violet || i === 5 || i === 7)) return g > 209 ? 'K' : 'J'
    const mx = (
      violet ? [0.26, 0.34, 0.3, 0.26, 0.34, 0.37, 0.355, 0.29] : [0.3, 0.365, 0.318, 0.355, 0.36, 0.38, 0.38, 0.38]
    )[i]
    if (Math.abs(u - mx) < 0.077 && v > (!violet && i === 6 ? 0.63 : 0.787)) return null
    if (v > 0.41 && r > 203 && g > b + 8 && g > 130 && b > 96 && g - b < 53) return g > 200 ? 'v' : g > 150 ? 'u' : 't'
    if (v > 0.44 && r > 166 && g > 91 && b > 72 && g - b < 40 && g > b + 10 && u > 0.25 && u < 0.86) return 't'
    if (violet) return r < 51 ? '0' : r < 89 ? 'w' : r < 131 ? 'x' : r < 185 ? 'y' : 'z'
    return r < 57 ? '0' : r < 105 ? 'w' : r < 143 ? 'x' : r < 210 ? 'y' : 'z'
  }
  if (mode === 'light') return null
  if (mode === 'fan') return r < 53 ? '0' : r < 102 ? 'x' : r < 177 ? 'y' : 'z'
  if (mode === 'heavy-armor' && (i > 1 || g > 0.79 * r) && b > 74 && b > r * 0.905 && r > g * 1.03 && r < 140)
    return 'L'
  if (
    mode.endsWith('-armor') &&
    mode !== 'medium-armor' &&
    v < 0.55 &&
    r > 194 &&
    g > r * 0.8 &&
    b > 108 &&
    b < g * 0.96
  ) {
    // Recolor the matching linen cuffs, leaving the palms free.
    if (i >= 2 || Math.abs(u - 0.5) < 0.225) return g > 211 ? '#' : '@'
  }
  if (mode.endsWith('-armor') && i >= 2 && b > r && b > 75 && g < r * 0.8) return 'L'
  if (r > 56 && b > 80 && b > 0.91 * r && b < 1.73 * r && b > g * 1.07 && r > g * 1.045)
    return r < 103 ? 'x' : r < 175 ? 'y' : 'z'
  if (
    (mode === 'arm' || (i < 2 && (u < 0.3 || u > 0.64))) &&
    r > 150 &&
    g > 92 &&
    b > 82 &&
    g < r * 0.87 &&
    b < g * 0.96
  )
    return g > 198 ? 'v' : g > 131 ? 'u' : 't'
  if (mode === 'arm') {
    if (g > 55 && b > 58 && r < g * 0.87) return g > 90 ? 'q' : 'o'
    if (r > 115 && g > 83 && b < g * 0.75) return g > 165 ? 'F' : 'E'
    if (r > 85 && g < r * 0.76 && b > g * 0.75) return 't'
    return '0'
  }
  if (mode.endsWith('-armor') && b >= r && b > g && b > 92 && b < r * 1.6 && g >= r * 0.92)
    return b < 137 ? 'L' : b < 180 ? 'M' : b < 207 ? 'N' : 'O'
  // Separate gold piping from the leg and belt by the source garment.
  if (r > 179 && g > 98 && b < 110 && g > r * 0.49) {
    const amber = g < 126 ? '!' : g < 180 ? '@' : '#'
    const metal = g < 126 ? 'D' : g < 180 ? 'E' : 'F'
    const center = 0.5
    const buckle =
      Math.abs(u - center) < (i < 2 ? 0.038 : 0.09) && (i < 2 ? v > 0.445 && v < 0.565 : v > 0.363 && v < 0.47)
    if (mode === 'vest' || mode === 'mantle' || mode === 'robe')
      return v > (i < 2 ? 0.685 : 0.72) || buckle ? metal : amber
    if (mode === 'heavy-armor')
      return g >= r * 0.681 || (v > 0.75 && (i >= 2 || u < 0.421 || u > 0.526)) ? metal : amber
    if (mode === 'light-armor') return g >= r * 0.667 || v > (i < 2 ? 0.677 : 0.749) ? metal : amber
    if (mode === 'sky')
      return i < 2 && v < 0.55 && (u > 0.672 || u < 0.32) && b > 57 ? 't' : g >= r * 0.65 ? metal : amber
    if (mode === 'scarf' || mode === 'medium-armor') return metal
  }
  if (r > 160 && g > 122 && b < 115 && (g >= r * 0.73 || v > 0.68)) return g > 175 ? 'F' : 'E'
  if (g > 44 && g > r * 1.14 && b > r * 1.1 && g > b * 0.72) return g < 75 ? 'o' : g < 115 ? 'p' : g < 150 ? 'q' : 'r'
  // ABC is secondary cloth, !@# is trim. Keep the talons gold.
  if (b > 122 && b > r * 1.5 && b > g * 1.25)
    return mode === 'laurewind' ? (b < 155 ? 'A' : b < 210 ? 'B' : 'C') : b < 155 ? '!' : b < 210 ? '@' : '#'
  if (r > 180 && g > 68 && g < r * 0.74 && b < 85 && b < g * 0.68) return g < 92 ? '!' : g < 140 ? '@' : '#'
  if (r > 165 && g > 124 && b > 98 && g > r * 0.67 && Math.abs(u - 0.5) < 0.2 && v > 0.32) return 'J'
  if (r > 136 && g > r * 0.8 && b > r * 0.62) return g > 212 ? 'K' : g > 167 ? 'J' : 'I'
  if (r > 74 && r > g * 1.2 && g > b * 0.9) return r < 111 ? '5' : r < 144 ? 'f' : r < 182 ? 'g' : 'h'
  if (r < 82 && b < 124) return r < 49 ? '0' : '2'
  return null
}
function pack(name, n, ratio, mode, rows = n) {
  const plates = extract(master(name), {
    columns: n,
    rows,
    ratio,
    material: (i, ...p) => pigment(typeof mode === 'string' ? mode : mode(i), i, ...p),
    color: mode === 'upright' || mode === 'wind' ? (i, x, y, w, h, r) => (r < 184 ? '0' : 'u') : ink,
  })
  for (const [i, x, y, from, to] of recipe.keys[name] ?? []) {
    const rows = plates[i].split('\n')
    assert.equal(from.length, to.length)
    assert.equal(rows[y].slice(x, x + from.length), from, name + ' ' + [i, x, y])
    rows[y] = rows[y].slice(0, x) + to + rows[y].slice(x + from.length)
    plates[i] = rows.join('\n')
  }
  check(plates)
  const cells = plates.map((v) => raster(v))
  const w = Math.max(...cells.map((p) => p.width)) + 4,
    h = Math.max(...cells.map((p) => p.height)) + 4
  const grid = new PNG({ width: n * w, height: rows * h })
  grid.data.fill(0)
  for (const [i, c] of cells.entries())
    PNG.bitblt(c, grid, 0, 0, c.width, c.height, (i % n) * w + 2, Math.floor(i / n) * h + 2)
  write(dir + name + '.png', PNG.sync.write(grid))
  return plates
}
const arms = pack('harpy-pinions', 4, (i, w) => recipe.width[i] / w, 'arm')
const [left, right, ...lights] = pack(
  'harpy-roost',
  2,
  (i, w, h) => [30, 30, 44, 28][i] / h,
  (i) => (i < 2 ? 'arm' : 'light'),
)
// The torch flame is a separate material above the wrapped head. Preserve
// the full canvas and handle coordinates when the GM puts it out. The
// lantern keeps its frame and crossed bars around the darkened glass.
const torch = lights[0].split('\n')
assert.equal(torch[17], '..0000044430000...')
const coldTorch = torch.map((row, i) => i < 17 ? '.'.repeat(row.length) : row).join('\n')
const glass = { '7': '1', '8': 'L', '9': 'M', D: '1', E: 'L', F: 'L', J: 'M' }
const coldLantern = lights[1].split('\n').map((row, i) =>
  i >= 15 && i <= 20 ? row.replace(/[789DEFJ]/g, c => glass[c]) : row
).join('\n')
lights.push(coldTorch, coldLantern)
const sockets = [...arms, left, right].map((cell, i) => {
  const rows = cell.split('\n'),
    pixels = rows.flatMap((row, y) => [...row].flatMap((key, x) => ('tuv'.includes(key) ? [[x, y]] : [])))
  const center = [0, 1].map((n) => Math.round(pixels.reduce((a, p) => a + p[n], 0) / pixels.length))
  assert.ok(pixels.length >= 12, i + ' hand')
  return center
})
const fans = pack('harpy-primaries', 4, (i, w, h) => [26, 26, 26, 26, 21, 21, 24, 24][i] / h, 'fan', 2)
// Heights are registered to the collar and extended talon on each master.
// Allow the wing tips to extend beyond the cell at the same reduction.
const bodies = {}
for (const [id, { name, height, socket, mode, soar }] of Object.entries(recipe.bodies)) {
  const scale = (i, w, h) => height[i] / h
  const cells = pack(name, 2, scale, mode ?? id)
  if (soar) cells.splice(0, 2, ...pack(soar, 1, scale, mode ?? id, 2))
  // Paint and anchors come from the same unscaled illustration. Locate
  // each outstretched fist relative to the neck and the hovering talons.
  const wrists = cells.slice(0, 2).map((cell, i) => {
    const rows = cell.split('\n')
    const hands = rows.flatMap((row, y) => [...row].flatMap((key, x) =>
      'tuv'.includes(key) ? [[x - socket[i], y - rows.length]] : []))
    return [-1, 1].map(side => {
      const points = hands.filter(([x]) => x * side > 0)
      assert.ok(points.length >= 12, id + ' flight hand')
      return [0, 1].map(n => Math.round(points.reduce((sum, p) => sum + p[n], 0) / points.length))
    })
  })
  bodies[id] = { socket, wrists, plates: cells.join('\n\n') }
  console.log(
    id,
    ...cells.map((c) =>
      [
        c.indexOf('\n'),
        ...['opqr', '!@#', 'ABC', 'tuv', 'wxyz', 'DEF'].map((group) => [...c].filter((k) => group.includes(k)).length),
      ].join('/'),
    ),
  )
}
const heads = ['harpy-resting', 'harpy-headwind'].flatMap((name, j) =>
  pack(name, 4, (i, w) => recipe.skulls[j][i] / w, j ? 'wind' : 'upright', 2),
)
const result = {
  heads: heads.join('\n\n'),
  fits: recipe.fits,
  fans: fans.join('\n\n'),
  bodies,
  sockets,
  arms: [...arms, left, right].join('\n\n'),
  lights: lights.join('\n\n'),
}
write(dir + 'masters.json', JSON.stringify(hashes, null, 2) + '\n')
write(dir + 'plates.json', JSON.stringify(result))
if (process.argv.includes('--install')) write(file, JSON.stringify(result) + '\n')
if (process.argv.includes('--check')) assert.deepEqual(JSON.parse(read(file)), result)
