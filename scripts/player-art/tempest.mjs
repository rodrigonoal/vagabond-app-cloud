import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// Storm couriers. Eight civilian bodies, six suits and the two versions
// of the traveler's face, all painted on a single sheet.
export function tempest(src, spec, result) {
  const image = src('-tempest.png')
  const pieces = extract(image, {
    columns: 4,
    rows: 4,
    ratio: (i, w, h) => (i >= 14 ? spec.width / w : spec.heights[i] / h),
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material(i, u, v, r, g, b) {
      if (r < 53 && g < 47 && b > r) return '0'
      if (i >= 14) {
        if (g > 74 && g > r * 1.53 && g > b * 0.84) return 's'
        if (v < 0.49 && r > 167 && g > 120 && b < g * 0.5) return '~'
        if (r > 165 && u < 0.49 && g > 150 && b > 130 && r - g < 46) return r > 217 ? 'K' : 'T'
        if (r > 202 && g > 118 && b > 100 && v > 0.48 && g - b < 58)
          return g > 200 ? 'v' : g > 155 ? 'u' : 't'
        if (r > 56 && r > g * 1.14 && r > b * 1.06) return r < 103 ? 'w' : r < 145 ? 'x' : r < 197 ? 'y' : 'z'
        return '0'
      }
      if (g > 44 && g > r * 1.2 && b > r * 1.11 && g > b * 0.76) return g < 99 ? 'o' : g < 141 ? 'q' : 'r'
      if (r > 192 && g > 134 && b < g * 0.54) return g > 187 ? 'F' : 'E'
      if ((u < 0.29 || u > 0.68) && v > 0.29 && v < 0.66 && r > 192 && r > g * 1.23 && b > 93 && g - b < 57)
        return g > 195 ? 'v' : g > 147 ? 'u' : 't'
      // Silver mail, warm linen and leather are deliberately distinct even
      // along boundaries. The lower panels of the open mail coat are cloth.
      if (i === 12 && v > 0.38 && v < 0.665 && u > 0.24 && u < 0.78 && r > 52 && r > g * 1.14 && b < g * 1.15)
        return r < 95 ? 'o' : r < 148 ? 'q' : 'r'
      if (r > 169 && g > 139 && b < g * 0.93 && r > g * 1.06) return r > 222 ? 'G' : '9'
      if (r > 60 && r > g * 1.1 && r > b * 1.06) return r < 102 ? 'f' : r < 145 ? 'g' : 'h'
      if (b > 105 && g > 96 && r > 95) return g < 127 ? 'M' : g < 166 ? 'N' : g < 207 ? 'O' : 'K'
      if (b > g && b > 59) return b < 77 ? '2' : b < 100 ? '3' : 'L'
      return '0'
    },
  })
  check(pieces)
  result.tempestSource = sha(image)
  result.tempestBrief = sha(src('-tempest.md').toString('utf8').replaceAll('\r', ''))
  result.civilian = sha(serialize(pieces.slice(0, 8)))
  return pieces
}
