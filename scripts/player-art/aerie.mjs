import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// The wrist covers the inner wing at rest. The two shorter groups of
// coverts are separately illustrated for poses with a raised hand.
export function aerie(src, recipe, result, reviewedKeys) {
  function sheet(name, options) {
    const png = src('-' + name + '.png')
    result[name + 'Source'] = sha(png)
    result[name + 'Brief'] = sha(src('-' + name + '.md').toString('utf8').replaceAll('\r', ''))
    const pieces = extract(png, { ...options, color: () => '0' })
    check(pieces)
    return pieces
  }
  const feather = (r) => r < 100 ? 'w' : r < 143 ? 'x' : r < 191 ? 'y' : 'z'
  const clothes = sheet('aerie', {
    columns: 4,
    rows: 2,
    span: recipe.widths,
    ratio: (i, w, h) => recipe.heights[i] / h,
    material(i, u, v, r, g, b) {
      if (r < 49 && g < 52) return '0'
      const side = Math.min(u, 1 - u)
      if (i % 4 === 0 && b > r * 1.28 && b > g * 1.32 && b > 69) return b < 90 ? 'c' : b < 144 ? 'd' : 'e'
      if (g > r * 1.22 && b > r * 1.15) return g < 77 ? 'o' : g < 105 ? 'p' : g < 129 ? 'q' : 'r'
      if (r > 147 && g > 88 && b < g * 0.54) return g < 141 ? 'D' : g < 180 ? 'E' : 'F'
      if (g > 181 && r > 188 && b > 133) return g > 220 ? 'K' : g > 199 ? 'J' : 'I'
      const fist = ((side - (i < 4 ? 0.294 : 0.329)) / (i < 4 ? 0.051 : 0.046)) ** 2 +
        ((v - (i < 4 ? 0.53 : 0.503)) / (i < 4 ? 0.076 : 0.066)) ** 2 <= 1
      if (fist && r > 98 && r > g * 1.21)
        return r > 210 ? 'u' : 't'
      if (r > 168 && g > 134 && b > 98 && g - b < 53) return 'I'
      if (side < 0.37 && r > g * 1.22 && v < 0.79) return feather(r)
      return r > 94 && v > 0.72 ? 'D' : r > 83 ? '6' : '5'
    },
  })
  // Local corrections in each civilian tile keep warm wrist guards,
  // pearl cuffs and skin highlights independent of the wing dye.
  for (const [slot, edits] of Object.entries(recipe.wrists))
    clothes[slot] = reviewedKeys(clothes[slot], edits, slot)
  const lining = sheet('coverts', {
    columns: 2,
    rows: 1,
    ratio: (i, w) => recipe.coverts[i] / w,
    material: (i, u, v, r) => r < 60 ? '0' : feather(r),
  })
  result.civilian = sha(serialize(clothes))
  result.coverts = sha(serialize(lining))
  return { clothes, lining }
}
