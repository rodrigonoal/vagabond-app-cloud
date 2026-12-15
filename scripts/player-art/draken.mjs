import { extract } from './index-atlas.mjs'
import { check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'

// Two complete sets, reading order in each 3 × 3 sheet. The ninth is
// the traveler's open-eye ringlets. Identify source colors before voting.
export function drakenForms(src, spec, garments, result, reviewedKeys) {
  const heads = []
  for (const style of ['ram', 'fork']) {
    const source = src('-' + style + '.png')
    result[style + 'Source'] = sha(source)
    result[style + 'Brief'] = sha(src('-' + style + '.md').toString('utf8').replaceAll('\r', ''))
    const pieces = extract(source, {
      columns: 3,
      rows: 3,
      ratio: (i, w) => spec[style][i] / w,
      material(i, u, v, r, g, b) {
        if (u < 0.6 && v > 0.45 && g > 68 && g > r * 1.5 && g > b * 0.84) return 's'
        if (b > 99 && b > r * 1.4 && b > g * 1.13) return g > 137 ? '&' : g > 85 ? '^' : '%'
        if (r > 179 && g > 174 && b > 170 && b > r * 0.8) return 'K'
        if (r > 190 && g > 142 && b < g * 0.55 &&
            ((i === 4 && v > 0.6) || ((i === 1 || i === 6) && u > 0.4 && v < 0.44))) return 'F'
        if (v > 0.4 && r > 216 && g > 131 && b > 110 && g - b < 60) return g > 204 ? 'v' : 'u'
        if (v > 0.56 && u > 0.59 && r > 175 && g > 95 && r - g < 115 && b > 79) return 't'
        if (r > 58 && r > g * 1.1 && r > b * 1.04) return r < 100 ? 'w' : r < 145 ? 'x' : r < 202 ? 'y' : 'z'
        return '0'
      },
    })
    for (const [slot, edits] of Object.entries(spec.keys?.[style] ?? {}))
      pieces[slot] = reviewedKeys(pieces[slot], edits, slot)
    result[style] = sha(serialize(pieces))
    heads.push(...pieces)
  }
  // Individually traced contours of the fingers and garment where the
  // tail overlaps the silhouette. No color replacement or rescaling.
  const bodies = garments.map((tile, slot) => {
    const [top, clear, contact, ...seam] = spec.seams[slot]
    const rows = tile.split('\n').map((line, y) => {
      if (y < top || y >= contact + seam.length) return line
      const end = (y < contact ? clear : seam[y - contact]) + 1
      return line.slice(0, end).padEnd(line.length, '.')
    })
    for (const [x, y, last] of spec.gaps[slot] ?? [])
      rows[y] = rows[y].slice(0, x) + '.'.repeat(last - x + 1) + rows[y].slice(last + 1)
    return rows.join('\n')
  })
  if (bodies.some((tile) => /[!@#\[\]+]/.test(tile))) throw Error('Tail material beyond registered seam')
  check([...heads, ...bodies])
  result.tailless = sha(serialize(bodies))
  return { heads, bodies }
}
