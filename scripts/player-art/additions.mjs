// Offline extension of the illustrated-sheet packer. All shapes come from
// registered RGBA components. Only material classification and fitting occur here.
import assert from 'node:assert/strict'
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { PNG } from 'pngjs'
import { ancestryIds, sha } from './archive.mjs'
import { extract } from './index-atlas.mjs'
import { alphabet, check } from './indices.mjs'
import { raster } from './view.mjs'

const [id, mode] = process.argv.slice(2)
assert.ok(ancestryIds.includes(id), 'Choose one ancestry')
const source = 'docs/sprite-studies/production/illustrated/'
const recipe = JSON.parse(read(source + id + '-horizon.json'))
const dir = 'test-results-art/additions/' + id + '/'
mkdirSync(dir, { recursive: true })
const index = 'apps/web/src/art/atlas/additions.json'
const bank = JSON.parse(read(index))
const hashes = {}
const files = []
const sizes = recipe.sizes

function pigment(i, u, v, r, g, b) {
  const head = ![4,5].includes(i)
  const ink = r < 53 && g < 51 && b < 81
  if (ink) return '0'
  const luminance = (r + 2 * g + b) / 4
  const skin = r > 165 && g >= 104 && r > g * 1.13 && g > b * 1.10 && b > 80 && g < 220 && b > g * 0.63
  const teal = g > 38 && g > r * 1.2 && b > r * 1.12 && g > b * 0.69
  const gold = r > 157 && g > 98 && r > b * 1.56 && g > b * 1.47 && g > r * 0.54
  if (id === 'dwarf') {
    if (head) {
      if (g > 82 && g > r * 1.4 && g > b * .8) return 's'
      if (r > 221 && g > 154 && g - b < 55 && b > 110) return g > 199 ? 'v' : 'u'
      if (g > 163 && b < g * .59 && r > 216) return g > 202 ? 'F' : 'E'
      if (r > 160 && g > 82 && b > 67 && g - b < 42 && u > .61 && v > .3 && g/r > .51) return 't'
      if (r > 54 && r > b * 1.07) return r < 116 ? 'w' : r < 151 ? 'x' : r < 213 ? 'y' : 'z'
      return '0'
    }
    if ((u < .25 || u > .75 || (i === 5 && v < .28 && u > .38 && u < .53))
        && r > 133 && g > 65 && b > 52 && r > g * 1.18 && b > g * .65)
      return g >= 200 ? 'v' : g > 145 ? 'u' : 't'
    if (r > 123 && g > 66 && b > 51 && g < 143 && r > g * 1.4 && b > g * .56) return 'g'
    if (r > 116 && g > 41 && g < 85 && b < 74) return 'D'
    if (gold && g > r * .64) return g > 195 ? '9' : '8'
    if (r > 148 && r > g * 1.22 && g > 68 && b < 100) return g > 169 ? 'F' : g > 104 ? 'E' : 'D'
  }
  if (id === 'draken') {
    if (i >= 14) {
      if (r > 140 && g > 80 && g > r * .38) return g > 201 ? '+' : g > 142 ? ']' : '['
      if (r > 72 && r > 1.45 * g) return r > 240 && g > 91 ? '#' : r > 183 ? '@' : '!'
      return '0'
    }
    if (head) {
      if (g > 74 && g > r * 1.45 && g > b * .86) return 's'
      if (b > 93 && b > r * 1.38 && b > g * 1.12) return g > 146 ? '&' : g > 78 ? '^' : '%'
      if (r > 189 && g > 182 && b > 169 && b > r * .8) return 'K'
      if (skin && v > .42 && b > 100) return g > 204 ? 'v' : g > 125 ? 'u' : 't'
      if (r > 54 && r > g * 1.14) return r < 100 ? 'w' : r < 146 ? 'x' : r < 207 ? 'y' : 'z'
      return '0'
    }
    if ((u < .21 || u > .78) && v > .47 && v < .7 && r > 80 && g < 124) return r > 135 ? 'g' : '5'
    if (i === 4 && u > .33 && u < .56 && v > .43 && v < .55 && r > 172) return '8'
    if (r > 168 && g > 138 && b > 109 && (r-g < 46 || v > .8)) return g > 188 ? 'K' : 'J'
    if (skin && (u < .32 || u > .67) && v < .7) return g > 192 ? 'v' : 'u'
    if (r > 138 && g > 58 && b < 94 && v < .81) return g > 170 ? 'F' : g > 103 ? 'E' : 'D'
  }
  if (id === 'kobold') {
    if (g > b * 1.28 && g > 58 && g > r * .93) return g > 222 ? 'v' : g > 146 ? 'u' : 't'
    if (head) {
      if (g > 104 && b > r * 1.15 && g > r * 1.15) return 's'
      if (r > 153 && g > 130 && b > 103) return g > 215 ? 'K' : g > 173 ? 'J' : 'I'
      if (r > 148 && g > 85 && b < 116) return g > 175 ? 'F' : g > 125 ? 'E' : 'D'
      if (r > 103 && r > g * 1.66 && b > 44) return r > 167 ? 'B' : 'A'
      return '0'
    }
    if (u > .584 && r > 98 && r > g * 1.85 && b > g * .72 && (u > .78 || v > .683))
      return r > 243 && g > 116 ? '#' : r > 203 ? '@' : '!'
    if (r > 151 && g > 116 && g > r * .67 && b < 122) return g > 164 ? '9' : '8'
    if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
    if (r > 140 && g > 58 && r > g * 1.1 && b < g * .65) return g > 175 ? 'F' : g > 105 ? 'E' : 'D'
    return luminance < 45 ? '0' : null
  }
  if (id === 'lepus') {
    if (head && r > 163 && g > 115 && g < r * .93 && b < 85) return 's'
    if (g > b * 1.24 && g > 55 && g > r * .92) return g > 229 ? 'v' : g > 153 ? 'u' : 't'
    if (head && r > 145 && r > g * 1.27 && b > 74) return r > 212 ? '8' : '7'
    if (r > 165 && g > 135 && b > 113 && g > r * .71) return g > 209 ? 'G' : 'J'
    if (head) return b > 71 && r < 130 ? '2' : '0'
    if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
    if (i===4 && r > 121 && g > 55 && b < 98 && r > g * 1.28) return g > 105 ? 'E' : 'D'
    if (i===5 && v < .337 && r > 167 && g > 55 && b < 80) return g > 110 ? 'E' : 'D'
    if (i===5 && u > .32 && u < .49 && v > .54 && r > 152 && g > 65 && b < 85) return g > 110 ? 'E' : 'D'
    if (i===5 && v > .326 && r > 165 && g > 108 && b < 131) return g > 149 ? '9' : '8'
    if (i===5 && (v > .332 || (u <= .44 && v > .241)) && r > 83 && g < r * .8 && b < 91) return r > 127 ? 'g' : 'f'
    if (r > 125 && g > 53 && r > g * 1.1 && b < g * .65) return g > 178 ? 'F' : g > 113 ? 'E' : 'D'
    return luminance < 45 ? '0' : null
  }
  if (id === 'grimalkin') {
    // The white paw key in the illustration takes the fur dye in the atlas.
    const paw = i === 4 ? u < .20 || u > .65 : u < .20 || u > .67
    if (!head && paw && v > .54 && v < .75 && r > 154 && g > 115 && b > 90 && g > r * .7)
      return g > 198 ? 'u' : 't'
    if (head && r > 167 && g > 120 && g < r * .93 && b < 98) return 's'
    if (head && g >= r && g > 215 && b < 153) return g > 233 ? 'v' : 'u'
    if (r > 165 && g > 130 && b > 105 && g > r * .7) return g > 213 ? 'K' : 'J'
    if (g > b * 1.21 && g > 53 && g > r * .9) return g > 216 ? 'v' : g > 155 ? 'u' : 't'
    if (head) return b > 69 && r < 132 ? '2' : '0'
    if (r > 146 && g > 110 && b < 125 && g > r * .66) {
      if (i === 4 || u > .33 && u < .545 && (v > .327 && v < .41 || v > .508 && v < .622))
        return g > 160 ? '9' : '8'
      return 'F'
    }
    if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
    if (r > 136 && g > 50 && r > g * 1.1 && b < g * .65) return g > 174 ? 'F' : g > 113 ? 'E' : 'D'
    return luminance < 45 ? '0' : null
  }
  if (id === 'golem') {
    if (head && r > 165 && g > 125 && b < 94 && g < r * .93) return 's'
    if (g > b * 1.28 && g > 46 && g >= r * .89) return g > 212 ? 'v' : g > 152 ? 'u' : 't'
    if (head && g > 49 && b > r * 1.03 && g > r * 1.05) return g > 203 ? 'T' : g > 134 ? 'S' : g > 82 ? 'R' : 'Q'
    if (head) return '0'
    if (i===4 && u > .41 && v > .43 && r > 165 && g > 119 && b < 90) return g > 181 ? '9' : '8'
    if (i===4 && r > 65 && g < r * .8 && b > g * .68) return r > 130 ? 'g' : 'f'
    if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
    if (r > 140 && g > 60 && r > g * 1.1 && b < g * .65) return g > 174 ? 'F' : g > 117 ? 'E' : 'D'
    return luminance < 45 ? '0' : null
  }
  if (id === 'water-kindled' || id === 'acid-kindled') {
    if (id === 'water-kindled') {
      if (head && g > 185 && b > 110 && b > r && r < 164) return 's'
      if (g > 212 && r > 167 && b > 137 && g >= r * .93) return 'K'
      if (g > 45 && g > b * 1.33 && g >= r * .93) return g > 224 && r > 220 ? 'v' : g > 146 ? 'u' : 't'
      if (head && g < 75) return '0'
      if (i === 4 && v < .38 && r > 151 && g > 91 && b < 140) return 'F'
    }
    if (id === 'acid-kindled') {
      if (i===4 && v > .34 && v < .79 && u > .19 && u < .79 && r > 124 && g < r * .64 && b < 94) return g > 110 ? 'E' : 'D'
      if (i===5 && v >= .4 && v < .57 && u > .28 && u < .65 && g > b * 1.28 && g > 52 && g >= r * .96) return g > 139 ? 'q' : 'o'
      if (head && r > 165 && g > 127 && b < 94 && g < r * .93) return 's'
      if (r > 175 && g > 190 && b > 133 && g > r * .93) return 'K'
      if (g > b * 1.28 && g > 52 && g >= r * .96) return g > 230 ? 'v' : g > 156 ? 'u' : 't'
      if (head) return r > 101 && g < r * .8 ? 'g' : '0'
      if (r > 170 && g > 154 && b > 119) return 'J'
      if (r > 69 && g > 42 && r > g * 1.23 && b >= g * .63 && b > 52) return r > 175 ? 'h' : r > 132 ? 'g' : 'f'
      if (i===5 && v > .40 && r > 145 && g > 110 && b < 120) return '9'
    }
    if (r > 142 && g > 161 && b > r * .79 && b > g * .65) return g > 224 ? 'K' : g > 181 ? 'O' : 'N'
    if (g > 53 && g > b * 1.33 && g >= r * .95) return g > 221 ? 'v' : g > 154 ? 'u' : 't'
    if (head) {
      if (r > 153 && g > 96 && b < 107) return 's'
      if (r > 136 && b > 54 && g < r * .72) return 'B'
      return '0'
    }
    if (r > 119 && g > 49 && b < 94 && g < r * .65) return g > 108 ? 'E' : 'D'
    if (gold && r > 163) return 'F'
    if (teal) return g < 85 ? 'o' : g < 114 ? 'p' : g < 143 ? 'q' : 'r'
    return luminance < 45 ? '0' : null
  }
  if (id === 'flame-kindled') {
    if (head) {
      if (g > 74 && g > r * 1.4 && g > b * .76) return 's'
      if (r > 153 && g > 110 && g < r * .88 && b > 89 && b > g * .65 && g > b * 1.08) return g > 195 ? 'v' : g > 148 ? 'u' : 't'
      if (r > 59 && r > g * 1.1) return g > 165 ? 'z' : g > 80 ? 'y' : r > 165 ? 'x' : 'w'
      return '0'
    }
    if (i===5 && u > .478 && u < .605 && v > .187 && v < .302) {
      if (r > 146 && b < 94 && g > 110) return 'F'
      if (r > 96 && b < 105) return r > 165 ? 'B' : 'A'
    }
    if (r > 134 && r > g*1.95 && b < 94 && (i === 4 || v < .29 || (u >= .46 && v > .425))) return g < 95 ? 'D' : 'E'
    if (r > 174 && g > 96 && b < 89) return g > 150 ? 'F' : 'E'
    if (i === 4 && r > 137 && b > 117 && v > .31 && v < .519 && g >= r * .8) return g > 204 ? 'K' : 'J'
    if (i === 5 && r > 160 && g > 131 && b > 104 && v < .31 && u < .51) return 'u'
    if (skin) return g >= 200 ? 'v' : g > 142 ? 'u' : 't'
    if (r > 157 && b > 133 && g > r * .79) return g > 209 ? 'K' : 'J'
    if (r > 163 && g > 65 && g < r * .68 && b < 78) return g > 112 ? 'E' : 'D'
  }
  if (recipe.purple) {
    if (id === 'frost-kindled') {
      if (head) {
        if (r > 165 && g > 144 && b < 89) return 's'
        if ((g > r * 1.14 || b >= r * .88 && g > 182) && g > 73 && b > r * .85)
          return r > 165 ? 'K' : g > 183 ? 'S' : g > 135 ? 'R' : 'Q'
      } else {
        if (r > 158 && b > 119 && g > r * .80) return g > 202 ? 'K' : 'J'
        if (v > .54 && v < .78 && (u < .23 || u > .76) && r > 167 && g > 110 && g < r * .8 && b > 90) return g > 145 ? 'u' : 't'
        const wrap = i === 4 ? v < .358 || (u > .72 && v < .384) : u > .48 && v < .47
        if (wrap && r > 110 && g < r * .65 && b < 97) return g > 80 ? 'E' : 'D'
        if (!wrap && r > 121 && g < r * .59 && b < 82 && g < 121) return 'g'
        if (r > 174 && g >= r * .65 && b < 98) return 'F'
      }
    }
    if (id === 'air-kindled') {
      if (i === 5 && v > .44 && u > .15 && u < .415 && r > 110 && b > r * .8 && g < r * .86) return '3'
      if (r > 172 && g > r * .8 && b > r * .67) return g > 213 ? 'K' : 'J'
      if (!head && r > 165 && g >= 70 && g < r * .65 && b < 77) return g < 121 ? 'D' : 'E'
      if (!head && r > 170 && g >= r * .65 && b < 104) return g > 180 ? 'F' : 'E'
    }
    if (id === 'harpy') {
      if (head) {
        if (i===2 && u > .67 && v < .57 && r > 165 && g > 131 && b > 110) return g > 208 ? 'K' : 'J'
        if ((i===2 || i===3) && v < .56 && r > 195 && b <= 120 && g > 122) return g > 160 ? 'F' : 'E'
      } else {
        const glove = (u < .194 || u > (i === 4 ? .78 : .65)) && v > (i === 4 ? .32 : .305) && v < .47
        if (glove && r > 169 && g < 201 && b > 91) return g > 148 ? 'u' : 't'
        if (r > 158 && g > 136 && b > 112) return g > 204 ? 'K' : 'J'
        if (r > 98 && r > g * 1.35 && b < 117 && (i === 4 ? v < .234 && u < .606 && g < 150 : v > .405 && v < .716 && u > .39 && g <= 142)) return g >= 112 ? 'E' : 'D'
      }
      if (!head && r > 165 && g > 72 && b < 77) return g > 182 ? 'F' : g > 107 ? 'E' : 'D'
    }
    // The women's curl and bob use three discrete plum planes, with
    // peaks at 93, 144 and 205. Keep the two peach ear rims independent.
    if (id === 'centaur' && (i === 2 || i === 3)) {
      if (g > 74 && g > r * 1.42 && g > b * .79) return 's'
      if (b > r * .78 && b > g * .99 && b > 53) return r < 66 ? 'w' : r < 118 ? 'x' : r < 175 ? 'y' : 'z'
      if (skin) return g < 161 ? 't' : 'u'
      return '0'
    }
    if (id === 'centaur' && i === 1 && u > .44 && b < r * .79 && g < r * .8 && r > 90) return 'f'
    if (id === 'centaur' && !head) {
      if (teal) return g > 95 ? 'q' : 'p'
      // The outrider's double waist strap is leather, clear of the saddle cloth.
      if (i === 5 && v > .34 && v < .515 && u > .17 && u < .376 && r > 110 && g < r * .78 && b < 106)
        return r > 140 ? 'g' : 'f'
      if ((i === 4 && v < .29 || i === 5 && v > .397) && r >= 160 && b < 75) return g < 95 ? 'D' : g < 126 ? 'E' : 'F'
      if (i === 4 && v >= .31 && r > 110 && g < r * .78 && b < 106)
        return r > 190 ? '8' : r > 140 ? 'g' : 'f'
      if (i === 5 && v > .44 && u > .275 && r > 139 && g < r * .69 && b < 94) return g > 137 ? 'E' : 'D'
      // Separate hoof, coat shadow and lit coat (peaks 65, 91 and 134).
      if (b > r * .8 && b > g * 1.15 && b > 53) return r < 75 ? 'w' : r < 111 ? 'x' : r < 154 ? 'y' : 'z'
      if (r > 165 && b > 131 && g > r * .8) return g > 214 ? 'K' : 'J'
    }
    if (id === 'changeling' && !head && ((i === 4 && v < .46 && u > .413) || (i === 5 && v > .34 && u > .32)) && r > 124 && r > g * 1.48 && b < 94) return g > 120 ? 'E' : 'D'
    if (id === 'changeling' && r > 154 && b > r * .8 && g > r * .79) return g > 221 ? 'K' : g > 175 ? 'J' : 'I'
    if (head) {
      if (g > 74 && g > r * 1.42 && g > b * 0.79) return 's'
      if (id === 'elf' && i === 1 && r > 83 && b > r * 0.6 && b > g && u > 0.45 && v > 0.4) return 'w'
      if (b > r * 0.78 && b > g * 0.99 && b > 53)
        return r < 66 ? 'w' : r < 91 ? 'x' : r < 143 ? 'y' : 'z'
      if (id === 'human' && i === 0 && v < 0.44 && r > 80) return 'f'
      if (gold && b < 110) return g > 155 ? 'F' : 'E'
      if (r > 140 && r > g * 1.12 && g > b * 1.04) return g >= 200 ? 'v' : g >= 141 ? 'u' : 't'
      return '0'
    }
    if (id === 'halfling' && r > 165 && g >= 132 && b > 104 && (g > r * .8 || v < (i === 4 ? .38 : .32) || (i === 4 && (v < .445 && u > .225 && u < .755)))) return g > 202 ? 'K' : 'J'
    if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
    if (gold || (g > 64 && r > 165 && b < 70 && r > g * 1.1))
      return g < 115 ? 'D' : g < 170 ? 'E' : 'F'
    if (skin && v < 0.7) return g >= 200 ? 'v' : g >= 137 ? 'u' : 't'
    return luminance < 45 ? '0' : null
  }
  if (id === 'fiend') {
    if (head) {
      if (g > 74 && g > r * 1.55 && g > b * 0.83) return 's'
      if (r > 180 && g > 176 && b > 170 && b > r * 0.83) return 'K'
      if (b > 100 && b > r * 1.45 && b > g * 1.18) return g > 135 ? '&' : g > 60 ? '^' : '%'
      if (gold && g > 128 && v < 0.5) return 'F'
    } else {
      if (r > 86 && g < r * 0.48 && b > g * 0.65 && u > 0.54) return r < 142 ? '!' : '@'
      if (skin && (u < 0.365 || u > 0.55) && v < 0.61) return g >= 200 ? 'v' : 'u'
      if (gold || (g > 74 && r > 154 && b < 74 && r > g * 1.1)) return g < 121 ? 'D' : g < 172 ? 'E' : 'F'
    }
  }
  if (['goblin','orc'].includes(id)) {
    if (g > b * 1.28 && g > 55 && g >= r * 0.9) return g > 209 ? 'v' : g > 140 ? 'u' : 't'
    if (head) {
      if (gold && r > 179 && g > 126) return id === 'goblin' && i === 2 && v > 0.65 ? 'F' : 's'
      if (g > 175 && b > 130) return g > 210 ? 'K' : 'J'
      if (r > 55 && r > g * 1.21 && r > b * 0.96)
        return r < 104 ? 'w' : r < 149 ? 'x' : r < 202 ? 'y' : 'z'
      return '0'
    }
    if (id === 'goblin' && ((i === 4 && v >= 0.5) || (i === 5 && u > 0.41 && u < 0.57 && v > 0.41 && v < 0.53)) && gold) return g > 168 ? '9' : '8'
    if (gold || (g > 62 && r > 159 && b < 70 && r > g * 1.1)) return g < 121 ? 'D' : g < 172 ? 'E' : 'F'
    if (!teal) return luminance < 45 ? '0' : null
  }
  if (head) {
    if (teal && g > 90) return 's'
    if (id === 'spark-kindled' && gold && g > r * 0.74) return '~'
    if (id === 'spark-kindled') {
      if (skin && u > 0.14 && u < (i === 2 ? 0.57 : 0.79) && v > 0.46 && (g > 156 || r > 216))
        return g >= 200 ? 'v' : 'u'
      return r > 53 ? (r < 122 ? 'w' : r < 166 ? 'x' : r < 211 ? 'y' : 'z') : '0'
    }
    if (skin && (v > 0.55 || g > 162)) return g >= 200 ? 'v' : g >= 140 ? 'u' : 't'
    if (r > 54 && g < r * 1.08 && r > b * 0.92) return r < 117 ? 'w' : r < 160 ? 'x' : r < 210 ? 'y' : 'z'
    return luminance < 68 ? '0' : null
  }
  if (teal) return g < 84 ? 'o' : g < 117 ? 'p' : g < 146 ? 'q' : 'r'
  if (id === 'spark-kindled' && i === 5) {
    if (v < .27 && r > 137 && g > 66 && r > g * 1.15) return g > 169 ? 'F' : g > 120 ? 'E' : 'D'
    if (teal) return g > 139 ? 'r' : g > 102 ? 'q' : g > 79 ? 'p' : 'o'
    if (g > 104 && r > 155) {
      if (u > .305 && u < .78 && v > .37 && v < .76 && (v < .633 || u > .53) && (v > .42 || u < .65)) return g > 175 ? '9' : '8'
      if (g > 158 && b > 132 && r - g < 45 && v < .631) return g > 197 ? 'K' : 'I'
      return g > 190 ? 'v' : 'u'
    }
    return luminance < 45 ? '0' : null
  }
  if (skin && (u < 0.34 || u > 0.68) && v < 0.74) return g >= 200 ? 'v' : g >= 139 ? 'u' : 't'
  if (id === 'spark-kindled' && i === 4 && u < 0.54 && v < 0.35 && r > 119 && g > 69) return g < 151 ? 'D' : g < 178 ? 'E' : 'F'
  if (gold && (v < 0.35 || u < 0.23 || (v > 0.48 && i === 4))) return g < 135 ? 'D' : g < 176 ? 'E' : 'F'
  if (luminance < 45) return '0'
  return null
}

for (const part of recipe.sources ?? [{ name: id + '-horizon', columns: 2, rows: 3 }]) {
  const bytes = read(source + part.name + '.png')
  hashes[part.name] = [sha(bytes), sha(read(source + part.name + '.md','utf8').replaceAll('\r',''))]
  const start = files.length
  const local = i => part.slots ? part.slots[i] : i + start
  const sizesFor = i => sizes[local(i)] ?? sizes[part.slots?.find(s => s != null) ?? start]
  const cells = extract(bytes, {
    columns: part.columns,
    rows: part.rows,
    ratio(i, w, h) {
      const size = sizesFor(i)
      return size > 0 ? size / w : -size / h
    },
    material: (i, ...args) => pigment(local(i), ...args),
    color: (i, x, y, w, h, r, g, b, n) => alphabet[n],
  })
  cells.forEach((value,i) => { if (local(i) !== null) files[local(i)] = value })
}
function correct(keys) {
for (const [i, runs] of Object.entries(keys ?? {})) {
  const rows = files[i].split('\n')
  for (const [x, y, before, after] of runs) {
    assert.equal(before, rows[y].slice(x, x + before.length), [id, i, x, y].join(' '))
    assert.equal(before.length, after.length)
    rows[y] = rows[y].slice(0,x) + after + rows[y].slice(x + before.length)
  }
  files[i] = rows.join('\n')
}
}
correct(recipe.keys)
for (const [i, boxes] of Object.entries(recipe.ink ?? {})) {
  files[i] = files[i].split('\n').map((s,y) => [...s].map((k,x) =>
    'wxyz'.includes(k) && boxes.some(([a,b,c,d]) => x >= a && x <= c && y >= b && y <= d) ? '0' : k
  ).join('')).join('\n')
}
if (recipe.seams) {
  // Retain original faces under the illustrated replacement hair. Boundaries
  // follow the artist's lines on each row, before any runtime placement.
  const original = read('apps/web/src/art/atlas/' + id + '.txt', 'utf8').trim().replaceAll('\r','').split('\n\n')
  const saved = recipe.seams.map(({ from, slot, dx, dy, full, ranges }) => {
    const source = files[from].split('\n')
    return original[slot].split('\n').map((row, y) => {
      const area = y < full ? [0, row.length - 1] : ranges[y-full]
      if (!area) return row
      const [left,right] = area
      return [...row].map((key,x) => x < left || x > right ? key : source[y-dy]?.[x-dx] ?? '.').join('')
    }).join('\n')
  })
  files.splice(recipe.keep, files.length, ...saved)
}
correct(recipe.finish)
if (id === 'lepus') {
  const { tuck } = await import('./lepus.mjs')
  files[4] = tuck(files[4], 14)
  files[5] = tuck(files[5], 15)
}
check(files)
const board = new PNG({width: 4 * 96, height: Math.ceil(files.length / 4) * 90})
board.data.fill(0)
for (const [i, cell] of files.entries()) {
  const im = raster(cell)
  assert.ok(im.width <= 96 && im.height <= 90)
  PNG.bitblt(im, board, 0, 0, im.width, im.height, 96 * (i % 4) + Math.floor((96-im.width)/2), 90 * Math.floor(i / 4) + Math.floor((90-im.height)/2))
  const positions = (pattern) => {
    const points = []
    cell.split('\n').forEach((row,y)=>[...row].forEach((key,x)=>{ if(pattern.includes(key)) points.push([x,y]) }))
    if (!points.length) return '-'
    const range = a => [Math.min(...points.map(p=>p[a])),Math.max(...points.map(p=>p[a]))].join('..')
    return points.length+'@'+range(0)+','+range(1)
  }
  console.log(i, im.width+'x'+im.height, i < 4 || i > 5 ? 'eye '+positions('s') : 'fabric '+positions('opqr')+' trim '+positions('DEF'), 'skin '+positions('tuv'))
}
write(dir+'raw.png', PNG.sync.write(board))
write(dir+'plates.json',JSON.stringify(files))
write(dir+'masters.json',JSON.stringify(hashes,null,2)+'\n')
if (mode) {
  const { heads, suits } = recipe
  const entry = { heads, suits, plates: files.join('\n\n') }
  assert.ok(heads.length >= 4 && suits.length === 2)
  if (mode === '--install') {
    bank[id] = entry
    write(index, '{\n' + Object.entries(bank).map(([k,v])=>'  "'+k+'": '+JSON.stringify(v)).join(',\n')+'\n}\n')
  } else {
    assert.equal(mode, '--check')
    assert.deepEqual(bank[id], entry)
  }
}
