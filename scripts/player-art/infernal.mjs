import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// Two further complete sets of illustrated heads. The artist marked the horn
// material in blue so the junction with the russet hair survives reduction.
export function infernal(src, widths, result) {
  const image = src('-horns.png')
  const plates = extract(image, {
    columns: 4,
    rows: 4,
    ratio: (i, width) => widths[i] / width,
    material(i, u, v, r, g, b) {
      if (g > 74 && g > r * 1.55 && g > b * 0.83) return 's'
      if (r > 180 && g > 176 && b > 170 && b > r * 0.83) return 'K'
      if (b > 100 && b > r * 1.45 && b > g * 1.18) return g > 135 ? '&' : g > 60 ? '^' : '%'
      if (r > 193 && g > 134 && b < g * 0.6 && i % 8 === 7 && v < 0.44) return 'F'
      if (v > 0.4 && r > 197 && g > 117 && b > 85 && g - b < 60) return g > 203 ? 'v' : g > 156 ? 'u' : 't'
      if (r > 56 && r > g * 1.12 && r > b * 1.04) return r < 112 ? 'w' : r < 153 ? 'x' : r < 204 ? 'y' : 'z'
      return '0'
    },
  })
  check(plates)
  result.hornsSource = sha(image)
  result.hornsBrief = sha(src('-horns.md').toString('utf8').replaceAll('\r', ''))
  result.horns = sha(serialize(plates))
  return plates
}
