import { extract } from './index-atlas.mjs'
import { sha, serialize } from './archive.mjs'
import { check } from './indices.mjs'

// A complete head per facial hair choice. Keep the artist's chin and
// beard intact. Align each column by its painted iris with transparent padding.
export function dwarves(src, widths, result) {
  const tiles = ['clans', 'guilds'].flatMap((key, sheet) => {
    const master = src('-' + key + '.png')
    result[key + 'Source'] = sha(master)
    result[key + 'Brief'] = sha(
      src('-' + key + '.md')
        .toString('utf8')
        .replaceAll('\r', '')
    )
    return extract(master, {
      columns: 4,
      rows: 4,
      ratio: (i, w) => widths[sheet * 4 + Math.floor(i / 4)][i % 4] / w,
      material(i, u, v, r, g, b) {
        if (g > 92 && b > 80 && g > r * 1.35 && b > r * 1.1) return 's'
        if (r > 222 && g > 151 && g - b < 54 && b > 121) return g > 199 ? 'v' : 'u'
        if (
          r > 146 &&
          g > 70 &&
          b > 59 &&
          g - b < 35 &&
          b / r > 0.37 &&
          u > 0.701 &&
          v > 0.28 &&
          v < 0.85 &&
          g / r > 0.46
        )
          return 't'
        if (
          r > 162 &&
          g > 77 &&
          b > 68 &&
          g - b < 39 &&
          r - b > 57 &&
          b / r > 0.441 &&
          g / r > 0.512 &&
          u > 0.616 &&
          v > 0.28
        )
          return 't'
        if (r > 227 && g > 169 && b < g * 0.59) return g > 202 ? 'F' : 'E'
        if (sheet === 1 && i >= 12 && u > 0.27 && u < 0.48 && v > 0.672) return '0'
        if (r > 54 && r > b * 1.07) return r < 116 ? 'w' : r < 151 ? 'x' : r < 213 ? 'y' : 'z'
        return '0'
      },
    })
  })
  // Copper and shadowed peach overlap. Keep only the shadow regions
  // connected to a cheek or ear inside the ink boundary.
  for (const [i, tile] of tiles.entries()) {
    const rows = tile.split('\n').map((l) => Array.from(l))
    const points = []
    for (const [y, row] of rows.entries())
      for (const [x, c] of row.entries()) if ('uv'.includes(c)) points.push([x, y])
    for (const [x, y] of points)
      for (const [a, b] of [
        [x, y - 1],
        [x, y + 1],
        [x - 1, y],
        [x + 1, y],
      ]) {
        if (rows[b]?.[a] === 't') {
          rows[b][a] = 'T'
          points.push([a, b])
        }
      }
    tiles[i] = rows.map((l) => l.join('').replaceAll('t', 'y').replaceAll('T', 't')).join('\n')
  }
  check(tiles)
  const men = tiles.slice(0, 28)
  for (let col = 0; col < 4; col++) {
    const styles = men
      .filter((_, i) => i % 4 === col)
      .map((tile, i) => {
        const rows = tile.split('\n'),
          w = rows[0].length,
          h = rows.length
        const eye = []
        for (const [y, row] of rows.entries())
          for (let x = 0; x < w; x++) if (row[x] === 's') eye.push([x, y])
        if (!eye.length) throw Error('Missing iris')
        const at = (k) => Math.round(eye.reduce((sum, p) => sum + p[k], 0) / eye.length)
        const ex = at(0),
          ey = at(1)
        // The outline of the nose and the cleft chin use a dark sienna
        // similar to the eyebrows. Keep that ink out of the hair swatch.
        const ink = rows.map((row, y) =>
          [...row]
            .map((c, x) => {
              if (!'wx'.includes(c)) return c
              const nose = x >= ex - 7 && x <= ex && y >= ey + 2 && y <= ey + 6
              const chin = !i && x < ex && y >= ey + 6 && x > ex - 17
              return nose || chin ? '0' : c
            })
            .join('')
        )
        return { x: ex, y: ey, rows: ink, w, h }
      })
    const max = (fn) => Math.max(...styles.map(fn))
    const left = max((s) => s.x),
      top = max((s) => s.y),
      width = left + max((s) => s.w - s.x),
      height = top + max((s) => s.h - s.y)
    for (const [i, s] of styles.entries()) {
      const x = left - s.x,
        y = top - s.y
      const pixels = Array(height).fill('.'.repeat(width))
      for (const [j, row] of s.rows.entries())
        pixels[j + y] = '.'.repeat(x) + row + '.'.repeat(width - x - s.w)
      men[i * 4 + col] = pixels.join('\n')
    }
  }
  const heads = [...men.slice(0, 4), ...tiles.slice(28)],
    beards = men.slice(4)
  check([...heads, ...beards])
  result.faces = sha(serialize(heads))
  result.facialHair = sha(serialize(beards))
  return { heads, beards }
}
