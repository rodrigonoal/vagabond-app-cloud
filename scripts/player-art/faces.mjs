// Map full-resolution source colors to material channels before downsampling.
// The artist's own iris, smile, and fringe define the face. No feature templates.
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'
export function portraits(id, spec, src, installed, result) {
  const { slots, widths, columns } = spec
  const master = src('-heads.png')
  const options = {
    columns,
    rows: 2,
    ratio: (i, w) => widths[i] / w,
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material(i, u, v, r, g, b) {
      if (r < 51 && g < 52 && b > r) return '0'
      const iris = g > 66 && g > r * 1.52 && b > r * 1.2 && g >= b * 0.84
      if (id === 'centaur') {
        if (iris) return 's'
        // Peach keys continue through the interiors of both horse ears.
        if (r > 193 && g > 120 && b > 91 && g - b < 52) return g > 196 ? 'v' : g > 148 ? 'u' : 't'
        if ((i === 1 || i === 5 || ((i === 2 || i === 6) && v > 0.72)) && u > 0.50 &&
          r > 210 && g > 150 && b < g * 0.65) return g > 181 ? 'F' : 'E'
        if (r > 57 && r > g * 1.12 && r > b * 1.09) return r < 111 ? 'w' : r < 149 ? 'x' : r < 212 ? 'y' : 'z'
        return '0'
      }
      if (id === 'fiend') {
        if (iris) return 's'
        // Slate and blue horn interiors. The brown seams between locks
        // remain hair when the user chooses pearl or a very dark dye.
        if (v < 0.665 && b > r * 0.93 && b > g * 1.04 && b > 63)
          return i === 2 ? (r > 119 ? '&' : r > 74 ? '^' : '%') : r > 93 ? '&' : r > 60 ? '^' : '%'
        if (r > 52 && r > g * 1.1 && r > b && r < 128) return 'w'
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
        // The streaks on the locks are amber, while the separate bolts
        // are lemon yellow. The ponytail tie is orange like the braid clasps.
        if (i === 9 && u > 0.54 && u < 0.64 && v > 0.38 && v < 0.51 && r > 190 && g < 180 && b < 60) return 'F'
        if (g > 123 && r > 190 && b < g * 0.47 && (v >= 0.62 || b < g * 0.34)) return v < 0.62 ? '~' : 'F'
        if (r > 222 && g > 126 && b > 115 && g - b < 54) return g > 201 ? 'v' : 'u'
        if (r > 55 && r > g * 1.14 && r > b * 1.08) return r < 111 ? 'w' : r < 151 ? 'x' : r < 207 ? 'y' : 'z'
        return null
      }
      if (id === 'draken') {
        if (iris) return 's'
        if (g > 122 && r > 170 && r > b + 21) {
          const tie =
            (i === 1 || i === 6) &&
            u > 0.38 &&
            u < 0.73 &&
            v < (i === 1 ? 0.36 : 0.32) &&
            b < g * 0.63 &&
            v < (i === 1 ? 0.323 : 0.28) + 0.4 * (u - 0.4)
          if ((i === 1 && u > 0.45 && u < 0.65 && v < 0.379) || tie || (i === 4 && v > 0.68 && b < g * 0.66))
            return 'F'
          if (
            v < (i === 1 || i === 6 ? 0.61 : 0.51) &&
            ((u < 0.44 && v < [0.261, 0.39, 0.37, 0.295, 0.225, 0.3, 0.344, 0.26][i]) ||
              u > (i === 1 || i === 6 ? 0.5 : 0.54)) &&
            b < g * 0.8 &&
            r - g < 92
          )
            return g > 222 ? '*' : g > 201 ? '&' : g > 168 ? '^' : '%'
        }
        if (v > 0.37 && r > 212 && g > 126 && b > 110 && g - b < 53)
          return g > 201 ? 'v' : g > 155 ? 'u' : 't'
        if (v > 0.525 && u > 0.55 && r > 172 && g > 87 && g - b < 44 && b > 68) return 't'
        if (r > 56 && r > g * 1.14 && r > b * 1.05) return r < 111 ? 'w' : r < 151 ? 'x' : r < 207 ? 'y' : 'z'
        return null
      }
      if (id === 'harpy' && i >= 10) {
        if (iris) return 's'
        const crown = i === 13 && v < 0.33 && u > 0.2 && u < 0.77 && (v < 0.29 || u > 0.65)
        const diadem = i === 15 && v > 0.24 && v < 0.45 && u > 0.23 && u < 0.695 && (v > 0.30 || u > 0.37)
        if (crown || diadem) {
          if (b > 97 && b > r * 1.25) return 'R'
          if (r > 181 && g > 93 && b < g * 0.78) return g > 176 ? 'F' : 'E'
        }
        if (i === 14 && u > 0.6 && u < 0.76 && v > 0.4 && v < 0.57 && r > 185 && g > 94 && b < g * 0.78)
          return g > 178 ? 'F' : 'E'
        const plume = (i === 14 && (u > 0.58 || v < 0.32) && v < 0.65) || (i === 15 && v < 0.56)
        if (plume && r > 177 && g > 164 && b > 130 && g - b < 64)
          return g > 210 ? 'K' : 'J'
        if (v > 0.40 && r > 211 && g > 132 && b > 100 && g - b < 55)
          return g > 205 ? 'v' : g > 151 ? 'u' : 't'
        if (u > 0.42 && u < 0.77 && v > 0.575 && v < 0.84 && r > 179 && g > 97 && b > 75 && g - b < 44)
          return 't'
        if (r > 56 && r > g * 1.11 && r > b * 1.07) return r < 112 ? 'w' : r < 150 ? 'x' : r < 201 ? 'y' : 'z'
        return '0'
      }
      if (id === 'harpy') {
        if (iris) return 's'
        if ((i === 3 || i === 5) && v < 0.59 && r > 170 && b > 132 && g > 150 && g - b < 48)
          return r < 220 ? 'J' : 'K'
        if (
          ((i === 2 && v < 0.38) || (i === 3 && u > 0.6) || (i === 4 && v > 0.68) || (i === 5 && v < 0.48)) &&
          r > 196 &&
          g > 123 &&
          b < g * 0.64
        )
          return g < 180 ? 'E' : 'F'
        if (v > (i === 8 ? 0.36 : 0.44) && r > 204 && g > 128 && b > 105 && g - b < 58)
          return g > 201 ? 'v' : g > 150 ? 'u' : 't'
        if (((i === 8 && u > 0.38 && u < 0.5 && v > 0.58) || (u > 0.54 && v > 0.47)) && r > 170 && g > 94 && g - b < 42 && b > 79) return 't'
        if (r > 55 && r > g * 1.14 && r > b * 1.06) return r < 111 ? 'w' : r < 147 ? 'x' : r < 203 ? 'y' : 'z'
        return null
      }
      if (id === 'human') {
        if (iris) return 's'
        if (r > 211 && g > 131 && b > 109 && g - b < 58) return g > 202 ? 'v' : 'u'
        if (u > 0.526 && v > 0.52 && v < 0.86 && r > 158 && g > 90 && b > 73 && g - b < 38 && b / r > 0.403)
          return 't'
        if (i === 2) return '0'
        if (i === 5 && v < 0.4 && u > 0.385 && u < 0.62 && r > 190 && g > 128 && b < g * 0.62) return 'F'
        if (v > 0.72 && u < 0.421 && u > 0.198 && i !== 4 && r < 211) return r > 135 ? 'B' : '0'
        if (i === 1 && u > 0.64 && v < 0.67 && r > 63 && r > b * 1.12) return 'x'
        if (r > 57 && r > g * 1.1 && r > b * 1.08) return r < 111 ? 'w' : r < 151 ? 'x' : r < 212 ? 'y' : 'z'
        return null
      }
      if (id === 'air-kindled') {
        if (iris) return 's'
        if (r > 213 && g > 199 && b > 159 && r - g < 41) return 'K'
        if ((i === 2 || i === 5) && v < 0.46 && r > 196 && g > 136 && b < g * 0.6) return 'F'
        if (u > 0.176 && u < 0.31 && v > 0.767 && r < 191) return i === 3 && r > 125 ? 'A' : '0'
        if (v > (i >= 8 ? 0.4 : 0.292) && u > 0.116 && u < (i >= 8 ? 0.61 : 0.56) && r > 204 && g > 131 && b > 110 && g - b < 58)
          return g > 202 ? 'v' : 'u'
        if (r > 55 && r > g * 1.14 && r > b * 1.05) return r < 111 ? 'w' : r < 147 ? 'x' : r < 192 ? 'y' : 'z'
        return i >= 8 ? (r > 54 && r > g * 1.08 ? 'w' : '0') : null
      }
      if (id === 'flame-kindled' && i >= 8) {
        if (iris) return 's'
        if (i === 9 && u < 0.39 && v > 0.85 && r > 115 && g < 104) return 'B'
        if (v > 0.57 && r > 188 && g > 120 && b > 90 && g - b < 60) return g > 201 ? 'v' : g > 156 ? 'u' : 't'
        if (r > 63 && r > g * 1.05) return g > 158 ? 'z' : g > 76 ? 'y' : r > 155 ? 'x' : 'w'
        return '0'
      }
      if (id === 'flame-kindled') {
        if (i === 5 && u > 0.302 && u < 0.38 && v > 0.717 && v < 0.834 && g > r * 1.35 && g > 62) return 's'
        if (i === 0 && v > 0.59 && u < 0.36 && g > r) return '0'
        if (i === 0 && v > 0.77 && u > 0.175 && u < 0.27 && g < 99) return r < 112 ? '0' : 'B'
        if (iris) return 's'
        if (i === 5 && v > 0.34 && v < 0.51 && ((u > 0.193 && u < 0.325) || (u > 0.53 && u < 0.64)))
          return g > 145 ? 'F' : r > 189 ? 'B' : 'A'
        if (i === 2 && v > 0.32 && v < 0.47 && u > 0.431 && u < 0.57 && g > 149) return 'F'
        if (v > 0.5 && r > 176 && g > 110 && b > 86 && g - b < 61) return g > 201 ? 'v' : g > 150 ? 'u' : 't'
        if (i === 5 && v > 0.82 && u > 0.25 && u < 0.35) return 'B'
        if (i === 2 && v > 0.51 && v < 0.725 && u > 0.337 && u < 0.54 && r > 114 && b > 64) return 'w'
        if (r > 61 && r > g * 1.14 && r > b * 0.78) return g > 161 ? 'z' : g > 89 ? 'y' : r > 172 ? 'x' : 'w'
        return null
      }
      if (id === 'frost-kindled') {
        if (i === 9 && v > 0.59 && v < 0.66 && u > 0.62 && u < 0.74 &&
          r > 165 && g > 88 && g < 153 && b > 65 && g - b < 55) return 't'
        if (i === 9 && v > 0.77 && r > 179 && g > 125 && b < g * 0.66) return g > 150 ? 'F' : 'E'
        if (v > 0.53 && g > 94 && g > r * 1.14 && b < g * 0.82) return 's'
        if (v < 0.448 && g > 85 && b > r * 1.1 && g > r * 1.08) return r > 153 ? 'K' : g > 178 ? 'S' : 'R'
        if (
          ((i === 3 && v > 0.765 && v < 0.917) || (i === 4 && v < 0.472 && u > 0.54 && u < 0.81)) &&
          r > 171 &&
          g > 111 &&
          b < g * 0.63
        )
          return g < 155 ? 'E' : 'F'
        // Peach shade inside the ear, below the hairline of each cut.
        if (
          u > 0.62 &&
          u < 0.787 &&
          v > (i === 3 ? 0.537 : 0.663) &&
          v < (i === 3 ? 0.65 : 0.84) &&
          r > 161 &&
          g > 89 &&
          b > 64 &&
          g - b < 48 &&
          b / r > 0.34
        )
          return g > 157 ? 'u' : 't'
        if (v > 0.396 && r > 187 && g > 116 && b > 104 && g - b < 58)
          return g > 204 ? 'v' : g > 155 ? 'u' : 't'
        if (i === 5 && u > 0.335 && u < 0.41 && v > 0.77 && v < 0.856 && r > 139) return 'B'
        if (r > 55 && r > g * 1.14 && r > b * 1.06) return r < 111 ? 'w' : r < 148 ? 'x' : r < 192 ? 'y' : 'z'
        return null
      }
      if (id === 'elf' && i >= 8) {
        if (iris) return 's'
        // The long copper locks below the pointed ear share its red hue.
        if (v > 0.34 && r > 199 && g > 120 && b > 98 && g - b < 50)
          return g > 203 ? 'v' : g > 161 ? 'u' : 't'
        if (r > 55 && r > g * 1.1 && r > b * 1.06) return r < 111 ? 'w' : r < 150 ? 'x' : r < 202 ? 'y' : 'z'
        return '0'
      }
      if (id === 'elf') {
        if (iris) return 's'
        if (
          ((i === 2 || i === 5) && v < 0.35 && r > 190 && g > 122 && b < g * 0.68) ||
          (i === 4 && v > 0.68 && g > 122 && r > 196 && b < g * 0.68)
        )
          return 'F'
        const crest =
          (i === 0 && u > 0.513 && u < 0.74 && v < 0.57) ||
          (i === 1 && u > 0.482 && v < 0.51) ||
          (i === 2 && u > 0.442 && v < 0.568) ||
          (i === 3 && u > 0.522 && u < 0.731 && v < 0.632) ||
          (i === 4 && ((u > 0.52 && u < 0.63 && v > 0.46) || v > 0.79)) ||
          (i === 5 && ((u < 0.266 && v < 0.543) || (u > 0.828 && v >= 0.471) || (u > 0.735 && v > 0.78)))
        if (crest && r > 52 && r > g * 1.1) return r < 111 ? 'w' : r < 148 ? 'x' : r < 210 ? 'y' : 'z'
        if (i === 4 && u > 0.69 && u < 0.862 && v > 0.415 && v < 0.5 && r > 190 && b > 89 && g < 173)
          return 't'
        if (i === 5 && u > 0.515 && u < 0.57 && v > 0.644 && v < 0.73 && r > 196 && b > 79) return 't'
        if (v > 0.36 && r > 210 && g > 140 && b > 111 && g - b < 52 && r - g < 111)
          return g > 201 ? 'v' : g > 159 ? 'u' : 't'
        if (v > 0.475 && u > 0.54 && r > 170 && g > 91 && b > 63 && g - b < 47 && r - g < 99) return 't'
        if (r > 58 && r > g * 1.1 && r > b * 1.13) return r < 111 ? 'w' : r < 148 ? 'x' : r < 206 ? 'y' : 'z'
        return null
      }
      if (id === 'halfling') {
        if (iris) return 's'
        if (i === 11 && v > 0.49 && v < 0.65 && u > 0.47 && u < 0.79 &&
          r > 163 && g > 78 && g < 145 && b > 62 && g - b < 48) return 't'
        if (i === 11 && v > 0.768 && r > 199 && g > 134 && b < g * 0.64) return g > 160 ? 'F' : 'E'
        if (i === 8 && u > 0.59 && u < 0.78 && v > 0.17 && v < 0.34 && r > 216 && g > 134 && b < g * 0.65) return 'F'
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
  for (const { slot, file, width, count = 1 } of spec.replacements || []) {
    const sheet = src('-' + file + '.png')
    const parts = extract(sheet, {
      ...options,
      columns: count,
      rows: 1,
      ratio: (i, w) => (width ?? widths[slot + i]) / w,
      material: (i, ...args) => options.material(slot + i, ...args),
    })
    plates.splice(slot, count, ...parts)
    result[file + 'Source'] = sha(sheet)
    result[file + 'Brief'] = sha(
      src('-' + file + '.md')
        .toString('utf8')
        .replaceAll('\r', '')
    )
  }
  const heads = installed.slice(0, 8)
  for (const [i, n] of slots.entries()) if (n !== null) heads[n] = plates[i]
  for (const { file, targets, widths, rows = 1, start = 8 } of spec.additions || []) {
    const sheet = src('-' + file + '.png')
    const pieces = extract(sheet, {
      ...options,
      columns: targets.length / rows,
      rows,
      ratio: (i, w) => widths[i] / w,
      material: (i, ...args) => options.material(start + i, ...args),
    })
    for (const [i, n] of targets.entries()) heads[n] = pieces[i]
    result[file + 'Source'] = sha(sheet)
    result[file + 'Brief'] = sha(
      src('-' + file + '.md')
        .toString('utf8')
        .replaceAll('\r', '')
    )
  }
  check(heads)
  result.headsSource = sha(master)
  result.headsBrief = sha(src('-heads.md').toString('utf8').replaceAll('\r', ''))
  result.heads = sha(serialize(heads))
  return heads
}
