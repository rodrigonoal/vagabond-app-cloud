import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// The paired flight feathers are independent plates. Keep the entire
// trailing edge behind the collar, the raised hands and every armor weight.
function feather(r, g) {
  if (r < 58 && g < 52) return '0'
  return r < 100 ? 'w' : r < 144 ? 'x' : r < 192 ? 'y' : 'z'
}
export function garment(i, u, v, r, g, b) {
  if (r < 48 && g < 48 && b < 82) return '0'
  if (b > r * 1.6 && b > g * 1.37 && b > 68) return b < 119 ? 'c' : b < 194 ? 'd' : 'e'
  if (g > r * 1.21 && b > r * 1.14 && b < g * 1.25) return g < 109 ? 'o' : g < 122 ? 'p' : g < 142 ? 'q' : 'r'
  if (r > 142 && g > 80 && b < g * 0.57) return g < 141 ? 'D' : g < 180 ? 'E' : 'F'
  if (
    r > 194 &&
    g > 103 &&
    v > 0.3 &&
    v < 0.51 &&
    (u < 0.21 || (u > 0.52 && u < 0.86)) &&
    r > g * 1.27 &&
    g > b * 1.14 &&
    b < 167
  )
    return r > 245 && g > 186 ? 'v' : r > 210 ? 'u' : 't'
  if (g > 162 && r > 186 && b > 120 && r > b * 1.07) return g > 220 ? 'K' : g > 193 ? 'J' : 'I'
  if (r > 70 && r > g * 1.18 && r > b * 1.12) return r < 107 ? 'f' : r < 150 ? 'g' : 'h'
  if (b > 83 && b >= r && g > r * 0.86)
    return g < 112 ? 'L' : g < 153 ? 'M' : g < 200 ? 'N' : g < 231 ? 'O' : 'K'
  return '0'
}
export function pilot(src, result) {
  const png = src('-updraft.png')
  result.updraftSource = sha(png)
  result.updraftBrief = sha(src('-updraft.md').toString('utf8').replaceAll('\r', ''))
  const pieces = extract(png, {
    columns: 2,
    rows: 2,
    ratio: (i, w, h) => (i < 2 ? (i ? 89 : 91) / w : 48 / h),
    material: (i, u, v, r, g, b) => (i < 2 ? feather(r, g) : garment(i, u, v, r, g, b)),
    color: () => '0',
  })
  check(pieces)
  result.updraft = sha(serialize(pieces))
  return pieces
}

export function updraft(src, recipe, result, reviewedKeys, align) {
  const [, , scarf, skirt] = pilot(src, result)
  const png = src('-tailwind.png')
  result.mantleSource = sha(png)
  result.mantleBrief = sha(src('-tailwind.md').toString('utf8').replaceAll('\r', ''))
  const pieces = extract(png, {
    columns: 3,
    rows: 2,
    ratio: (i, w, h) => recipe.heights[i] / h,
    material: garment,
    color: () => '0',
  })
  const outfits = [scarf, ...pieces.slice(0, 3), skirt, ...pieces.slice(3)]
  const clothes = outfits.map((piece, i) => align(piece, recipe.centers[i]))
  for (const [slot, edits] of Object.entries(recipe.keys ?? {}))
    clothes[slot] = reviewedKeys(clothes[slot], edits, slot)
  // A lower, more horizontal bank leaves sky between the mane and the
  // primaries. Keep the two original airborne body anchors unchanged.
  const source = src('-crosswind.png')
  result.crosswindSource = sha(source)
  result.crosswindBrief = sha(src('-crosswind.md').toString('utf8').replaceAll('\r', ''))
  const wings = extract(source, {
    columns: 2, rows: 1,
    ratio: (i, w) => (i ? 87 : 91) / w,
    material: (i, u, v, r, g) => feather(r, g),
    color: () => '0',
  })
  const low = src('-lowbank.png')
  result.lowbankSource = sha(low)
  result.lowbankBrief = sha(src('-lowbank.md').toString('utf8').replaceAll('\r', ''))
  wings.push(...extract(low, {
    columns: 2, rows: 1,
    ratio: (i, w) => (i ? 89 : 91) / w,
    material: (i, u, v, r, g) => feather(r, g),
    color: () => '0',
  }))
  check(clothes)
  check(wings)
  result.civilian = sha(serialize(clothes))
  result.wings = sha(serialize(wings))
  return { clothes, wings }
}
