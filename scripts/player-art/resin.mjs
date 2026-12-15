import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// Classify the original gel, including hair, under the same skin ramp.
// Reflected cream is the only fixed highlight. Gold irises stay independent.
export function gel(face, u, v, r, g, b, slot) {
  if (g < 58 && r < 53 && b < 90) return '0'
  if (g > 225 && r > 216 && b > 140) return 'K'
  if (!face && v < 0.28 && r > 109 && g > 65 && b < g * 0.46) return g > 198 ? 'F' : g > 144 ? 'E' : 'D'
  if (r > g * 1.04 && r > 169 && g > 90 && b < g * 0.8) {
    if (face && v > 0.44 && u < 0.63) return 's'
    if (!face && u > 0.395 && u < 0.605) {
      // Only the small central belt hardware is fixed. Keep the tabard
      // stripe, hip sash and gilded plates on the selectable trim ramp.
      const [top, bottom] = [
        [0.425, 0.535],
        [0.44, 0.55],
        [0.424, 0.519],
        [0.459, 0.555],
        [0.35, 0.414],
        [0.355, 0.432],
        [0.353, 0.418],
        [0.36, 0.431],
        [0.417, 0.51],
        [0.415, 0.511],
        [0.44, 0.511],
        [0.36, 0.435],
        [0.36, 0.435],
        [0, 0],
      ][slot]
      if (v >= top && v < bottom) return g > 185 ? '9' : '8'
    }
    return g > 194 ? 'F' : g > 141 ? 'E' : 'D'
  }
  if (g > 56 && g > r * 0.98 && g > b * 1.22) {
    if (face && g > 68 && g > b * 1.24 && g < 118 && v > 0.52) return 't'
    if (r < 42 && g < 118) return '0'
    return g < 189 ? 't' : (r > 224 && g > 234) || b > 108 ? 'v' : 'u'
  }
  if (!face && g > r * 1.19 && b > r * 1.13 && b < g * 1.28)
    return g < 92 ? 'o' : g < 119 ? 'p' : g < 148 ? 'q' : 'r'
  if (r > 64 && r > g * 1.2 && r > b * 1.15) return r < 110 ? 'f' : r < 150 ? 'g' : 'h'
  if (b > 76 && b >= r && g > r * 0.84)
    return g < 107 ? 'L' : g < 147 ? 'M' : g < 191 ? 'N' : g < 221 ? 'O' : 'K'
  return '0'
}

function source(src, result, name) {
  const png = src('-' + name + '.png')
  result[name + 'Source'] = sha(png)
  result[name + 'Brief'] = sha(
    src('-' + name + '.md')
      .toString('utf8')
      .replaceAll('\r', ''),
  )
  return png
}

export function concept(src, result) {
  const tiles = extract(source(src, result, 'resin'), {
    columns: 2,
    rows: 2,
    ratio: (i, w, h) => (i < 2 ? [62, 69][i] / w : [50, 50][i - 2] / h),
    material: (i, ...rest) => gel(i < 2, ...rest, i === 2 ? 0 : 4),
    color: () => '0',
  })
  check(tiles)
  return tiles
}

export function resin(src, recipe, result, reviewedKeys, align) {
  const [swept, tied, robe, dress] = concept(src, result)
  const heads = extract(source(src, result, 'facets'), {
    columns: 3,
    rows: 2,
    ratio: (i, w) => recipe.widths[i] / w,
    material: (i, ...rest) => gel(true, ...rest),
    color: () => '0',
  })
  const clothes = extract(source(src, result, 'alchemists'), {
    columns: 3,
    rows: 2,
    ratio: (i, w, h) => recipe.heights[i] / h,
    material: (i, ...rest) => gel(false, ...rest, i < 3 ? i + 1 : i + 2),
    color: () => '0',
  })
  const pieces = [
    swept,
    ...heads.slice(0, 3),
    tied,
    ...heads.slice(3),
    ...[robe, ...clothes.slice(0, 3), dress, ...clothes.slice(3)].map((t, i) => align(t, recipe.centers[i])),
  ]
  for (const [slot, edits] of Object.entries(recipe.keys ?? {})) {
    pieces[slot] = reviewedKeys(pieces[slot], edits, slot)
  }
  check(pieces)
  result.heads = sha(serialize(pieces.slice(0, 8)))
  result.civilian = sha(serialize(pieces.slice(8)))
  return pieces
}
