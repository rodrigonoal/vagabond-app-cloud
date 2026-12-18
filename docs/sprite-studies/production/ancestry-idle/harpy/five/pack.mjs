import { readFileSync, writeFileSync } from 'node:fs'
import { extract } from '../../../../../../scripts/player-art/index-atlas.mjs'
import { check } from '../../../../../../scripts/player-art/indices.mjs'

// Masks are classified on the full-resolution RGBA masters before voting
// on each native sprite cell. No registration warps or rotated plates.
const master = name => readFileSync(new URL('../../../illustrated/harpy-' + name + '.png', import.meta.url))
function feather(i, u, v, r, g) {
  if (r < 58 && g < 52) return '0'
  if (i === 5) return g < 121 ? 'D' : g < 158 ? 'E' : 'F'
  return r < 100 ? 'w' : r < 144 ? 'x' : r < 206 ? 'y' : 'z'
}
const flight = extract(master('wingbeat'), {
  columns: 2, rows: 3,
  ratio: (i, w) => [93, 104, 114, 94, 76, 33][i] / w,
  material: feather,
  color: () => '0',
})
const recovery = extract(master('recovery'), {
  columns: 2, rows: 1, ratio: (i, w) => 96 / w, material: feather, color: () => '0',
})
check([...flight, ...recovery])
flight[4] = recovery[1]

function suits(gender) {
  return extract(master('hover-' + gender), {
    columns: 3, rows: 3, ratio: (i, w, h) => 34 / h,
    material(i, u, v, r, g, b) {
      if (r < 43 && g < 43 && b < 86) return '0'
      // The garment decoder promotes !@# and ABC into independent
      // trim and secondary cloth slots. The talons always keep D E F.
      if (r > 140 && g > 80 && b < g * .65) return g < 135 ? '!' : g < 182 ? '@' : '#'
      if (g > r * 1.24 && b > r * 1.12 && b < g * 1.33) return g < 82 ? 'o' : g < 111 ? 'p' : g < 143 ? 'q' : 'r'
      if (b > r * 1.55 && b > g * 1.38 && b > 72) return b < 108 ? 'A' : b < 173 ? 'B' : 'C'
      if (r > 166 && r > b * 1.04 && g > 141 && b > 107) return g > 217 ? 'K' : g > 183 ? 'J' : 'I'
      if (r > 70 && g < r * .52 && b > g) return r < 108 ? 'k' : 'l'
      if (r > 70 && r > g * 1.14 && r > b * 1.12) return r < 110 ? 'f' : r < 150 ? 'g' : 'h'
      if (b > 78 && b >= r && g > r * .84)
        return g < 112 ? 'L' : g < 155 ? 'M' : g < 196 ? 'N' : g < 228 ? 'O' : 'K'
      return '0'
    },
    color: () => '0',
  })
}

const clothes = [...suits('masculine'), ...suits('feminine')]
check([...flight, ...clothes])
const destination = new URL('../../../../../../apps/web/src/art/atlas/harpy-beats.json', import.meta.url)
writeFileSync(destination, JSON.stringify({ flight, clothes }, null, 2) + '\n')
