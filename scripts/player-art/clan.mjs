// Keep the rustic shirt from the earlier orc traveler. All other revised
// pieces come from the illustrated clan, forge and mane sheets.
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { sha, serialize } from './archive.mjs'
export function clan(src, cells, recipe) {
  const result = {}
  const read = (name, options) => {
    const master = src('-' + name + '.png')
    result[name + 'Source'] = sha(master)
    result[name + 'Brief'] = sha(
      src('-' + name + '.md')
        .toString('utf8')
        .replaceAll('\r', '')
    )
    const sheet = extract(master, { ...options, color: (_, x, y, W, H, r, g, b, n) => alphabet[n] })
    check(sheet)
    return sheet
  }
  function material(head, i, u, v, r, g, b) {
    if (r < 51 && g < 52 && b > r) return '0'
    if (g > 62 && g > b * 1.52 && g > r * 0.92) return g > 201 ? 'v' : g > 149 ? 'u' : 't'
    if (head) {
      if (r > 204 && g > 154 && b < g * 0.49) return i === 7 && v < 0.4 ? 'F' : 's'
      if (r > 185 && g > 140 && b > 99) return g > 224 ? 'K' : g > 192 ? 'J' : 'I'
      if (r > 55 && r > g * 1.15 && r > b * 1.05) return r < 95 ? 'w' : r < 127 ? 'x' : r < 177 ? 'y' : 'z'
    } else {
      if (g > 42 && g > r * 1.16 && b > r * 1.1 && g > b * 0.78) return g < 110 ? 'o' : g < 122 ? 'q' : 'r'
      if (r > 199 && g > 124 && b < g * 0.6) return 'F'
    }
    return null
  }
  const { widths, manes } = recipe.clan
  const style = read('clan', {
    columns: 4,
    rows: 4,
    span: [...Array(8).fill(null), ...Array(4).fill(78), ...Array(4).fill(69)],
    ratio: (i, w, h) => (i < 8 ? widths[i] / w : (i < 12 ? 45 : 47) / h),
    material: (i, ...args) => material(i < 8, i, ...args),
  })
  if (recipe.clan.huntresses) {
    // All four feminine portraits share the existing clan material keys.
    // Keep the original men, both extra manes and every outfit intact.
    const women = read('huntresses', {
      columns: 2,
      rows: 2,
      ratio: (i, w) => recipe.clan.huntresses[i] / w,
      material(i, u, v, r, g, b) {
        // Separate the two olive planes on the cheek and pointed ear.
        if (g > 62 && g > b * 1.52 && g > r * 0.92) return g > 170 ? 'u' : 't'
        return material(true, 4 + i, u, v, r, g, b)
      },
    })
    style.splice(4, 4, ...women)
  }
  const forge = read('forge', {
    columns: 3,
    rows: 2,
    span: recipe.span,
    ratio: (i, w, h) => recipe.heights[i] / h,
    material: (i, ...args) => material(false, i, ...args),
  })
  const hair = read('manes', {
    columns: 2,
    rows: 1,
    ratio: (i, w) => manes[i] / w,
    material: (i, ...args) => material(true, i, ...args),
  })
  cells.splice(0, 8, ...forge, ...hair)
  result.heads = sha(serialize(style.slice(0, 8)))
  result.braid = sha(hair[1])
  result.civilian = sha(serialize(style.slice(8)))
  return { style, result }
}
