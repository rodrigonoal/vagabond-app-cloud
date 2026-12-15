import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// Two further complete sets of illustrated heads. The artist marked the horn
// material in blue so the junction with the russet hair survives reduction.
export function infernal(src, recipe, result, reviewedKeys) {
  const image = src('-horns.png')
  const plates = extract(image, {
    columns: 4,
    rows: 4,
    ratio: (i, width) => recipe.hornWidths[i] / width,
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
  // Four complete replacement portraits. The other ram portraits in faces.mjs and
  // the other thirteen heads on the four-column sheet retain their own art.
  const source = src('-crowns.png')
  const crowns = extract(source, {
    columns: 3,
    rows: 2,
    ratio: (i, width) => recipe.crowns.widths[i] / width,
    material(i, u, v, r, g, b) {
      if (g > 74 && g > r * 1.55 && g > b * 0.83) return 's'
      if (r > 180 && g > 176 && b > 170 && b > r * 0.83) return 'K'
      if (b > 100 && b > r * 1.45 && b > g * 1.18) return g > 135 ? '&' : g > 95 ? '^' : '%'
      if (i >= 3 && r > 165 && g > 115 && b < g * 0.55) return 'F'
      if (v > 0.48 && r > 197 && g > 117 && b > 85 && g - b < 60) return g > 203 ? 'v' : g > 156 ? 'u' : 't'
      if (r > 56 && r > g * 1.12 && r > b * 1.04) return r < 135 ? 'w' : r < 169 ? 'x' : r < 206 ? 'y' : 'z'
      return '0'
    },
  })
  result.crownsSource = sha(source)
  result.crownsBrief = sha(src('-crowns.md').toString('utf8').replaceAll('\r', ''))
  plates[10] = crowns[2]
  plates[7] = crowns[4]
  plates[15] = crowns[5]
  for (const [slot, edits] of Object.entries(recipe.hornKeys ?? {}))
    plates[slot] = reviewedKeys(plates[slot], edits, slot)
  check(plates)
  result.hornsSource = sha(image)
  result.hornsBrief = sha(src('-horns.md').toString('utf8').replaceAll('\r', ''))
  result.horns = sha(serialize(plates))
  return { horns: plates, tied: crowns[3] }
}
