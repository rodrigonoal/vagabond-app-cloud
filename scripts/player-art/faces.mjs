// Map full-resolution source colors to material channels before downsampling.
// The artist's own iris, smile, and fringe define the face. No feature templates.
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha, serialize, original } from './archive.mjs'
export function portraits(id, spec, src, installed, result) {
  const { slots, widths, columns, smiles } = spec
  const master = src('-heads.png')
  const options = {
    columns,
    rows: 2,
    ratio: (i, w) => widths[i] / w,
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material(i, u, v, r, g, b) {
      if (r < 51 && g < 52 && b > r) return '0'
      const iris = g > 66 && g > r * 1.52 && b > r * 1.2 && g >= b * 0.84
      if (id === 'fiend') {
        if (iris) return 's'
        if (r > 204 && g > 194 && b > 184 && b > r * 0.84) return 'K'
        if (
          v > (i === 3 ? 0.526 : i === 7 ? 0.542 : 0.35) &&
          r > 194 &&
          g > 109 &&
          b > 87 &&
          g - b < 52 &&
          r > g * 1.1
        )
          return g < 157 ? 't' : g < 206 ? 'u' : 'v'
        if (i === 7 && v < 0.35 && r > 210 && g > 138 && b < g * 0.59) return 'F'
        if (r > 56 && r > b * 1.13 && r > g * 1.18) return r < 111 ? 'w' : r < 147 ? 'x' : r < 184 ? 'y' : 'z'
        return null
      }
      if (id === 'changeling') {
        if (iris) return 's'
        if (r > 216 && g > 141 && r - g > 47 && b > 115 && g - b < 51) return g > 201 ? 'v' : 'u'
        if (i === 3 && u > 0.41 && u < 0.65 && v < 0.35 && r > 220 && g > 157) return 'F'
        if (r > 57 && r > g * 1.14 && r > b * 1.15) return r < 111 ? 'w' : r < 148 ? 'x' : r < 199 ? 'y' : 'z'
        return null
      }
      if (id === 'spark-kindled') {
        if (iris) return 's'
        if (g > 123 && r > 190 && b < g * 0.47) return 'F'
        if (r > 222 && g > 126 && b > 115 && g - b < 54) return g > 201 ? 'v' : 'u'
        if (r > 55 && r > g * 1.14 && r > b * 1.08) return r < 111 ? 'w' : r < 151 ? 'x' : r < 207 ? 'y' : 'z'
        return null
      }
      if (id === 'halfling') {
        if (iris) return 's'
        if (i === 3 && v > 0.34 && v < 0.56 && r > 204 && g > 128 && b < g * 0.63) return 'F'
        if (v > (i < 2 ? 0.37 : 0.32) && r > 226 && g > 146 && b > 119 && g - b < 56)
          return g > 201 ? 'v' : 'u'
        if (v > 0.59 && r > 179 && g > 85 && g < 145 && b > 62 && g - b < 44) return 't'
        if (r > 60 && r > g * 1.12) return g > 148 ? 'z' : r > 143 ? 'y' : r > 114 ? 'x' : 'w'
        return null
      }
      throw Error('No approved face keys for ' + id)
    },
  }
  const plates = extract(master, options)
  for (const { slot, file, width } of spec.replacements || []) {
    const sheet = src('-' + file + '.png')
    const [part] = extract(sheet, {
      ...options,
      columns: 1,
      rows: 1,
      ratio: (_, w) => width / w,
      material: (_, ...args) => options.material(slot, ...args),
    })
    plates[slot] = part
    result[file + 'Source'] = sha(sheet)
    result[file + 'Brief'] = sha(
      src('-' + file + '.md')
        .toString('utf8')
        .replaceAll('\r', '')
    )
  }
  const heads = installed.slice(0, 8)
  for (const [i, n] of slots.entries()) if (n !== null) heads[n] = plates[i]
  if (smiles) {
    const canonical = original(id)
    for (const [index, box] of Object.entries(smiles)) {
      const [x0, y0, x1, y1] = box
      const old = canonical[index].split('\n')
      heads[index] = heads[index]
        .split('\n')
        .map((line, y) =>
          [...line]
            .map((c, x) =>
              y >= y0 && y <= y1 && x >= x0 && x <= x1 && 'tuv'.includes(c) && '012j'.includes(old[y][x])
                ? old[y][x]
                : c
            )
            .join('')
        )
        .join('\n')
    }
  }
  check(heads)
  result.headsSource = sha(master)
  result.headsBrief = sha(src('-heads.md').toString('utf8').replaceAll('\r', ''))
  result.heads = sha(serialize(heads))
  return heads
}
