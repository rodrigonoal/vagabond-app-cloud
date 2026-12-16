// Standalone registration and indexing of supplemental illustrated masters.
// Every opaque pixel comes from the source PNG. Never synthesize a silhouette.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { drakenForms } from './draken.mjs'
import { tempest } from './tempest.mjs'
import { infernal } from './infernal.mjs'
import { dwarves } from './dwarf.mjs'
import { tuck, originalClothes } from './lepus.mjs'
import { updraft, garment } from './updraft.mjs'
import { gel, resin } from './resin.mjs'
import { clan } from './clan.mjs'
import { portraits } from './faces.mjs'
import { extract } from './index-atlas.mjs'
import { check, alphabet } from './indices.mjs'
import { ancestryIds, serialize, root, sha } from './archive.mjs'
const [id, mode] = process.argv.slice(2)
if (!ancestryIds.includes(id)) throw Error('Provide an ancestry id')
const dir = join(root, 'docs/sprite-studies/production/illustrated')
const src = (ext) => read(join(dir, id + ext))
const recipe = JSON.parse(src('.json'))
const armorSource = recipe.armorSource ?? ''
const master = src(armorSource + '.png')
const brief = src(armorSource + '.md').toString('utf8').replaceAll('\r', '')
const staging = join(root, 'test-results-art/candidates', id)
mkdirSync(staging, { recursive: true })
const atlas = join(root, 'apps/web/src/art/atlas')
const file = (key) => join(atlas, key + '.txt')
const readTiles = (key) =>
  existsSync(file(key)) ? read(file(key), 'utf8').trim().replaceAll('\r', '').split('\n\n') : []
const { row, extension, heights, centers, headWidth } = recipe
const cells = extract(master, {
  columns: 3,
  span: recipe.span,
  rows: extension === undefined ? 2 : 3,
  ratio: (i, w, h) =>
    i === 6 || i === 7
      ? (i === 7 && recipe.braidWidth ? recipe.braidWidth : headWidth) / w
      : heights[i === 8 ? 6 : i] / h,
  color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
  // The ninth Goblin study uses a darker teal wash than its armor. Resolve
  // the fold value after the material vote so the cord and cuffs stay intact.
  shade(i, key, r, g) {
    if (id === 'goblin' && i === 8 && 'oqr'.includes(key)) return g < 95 ? 'o' : g < 127 ? 'q' : 'r'
  },
  material(i, u, v, r, g, b) {
    const head = i === 6 || i === 7
    if (b >= r && b > g && g < 48 && r < 50) return '0'
    const peach = r > 192 && g > 122 && r > b + 56 && g > b + 17 && b > 99 && g < 210 && b > g * 0.7
    const cloth = g > 43 && g > r * 1.22 && b > r * 1.12 && g > b * 0.75
    if (id === 'dwarf') {
      if (cloth) return g < 99 ? 'o' : g < 131 ? 'q' : 'r'
      if (
        (u < 0.237 || u > 0.753) &&
        v > (i < 3 ? 0.384 : 0.489) &&
        v < 0.73 &&
        r > 159 &&
        g > 92 &&
        r > g * 1.14 &&
        b > 80 &&
        b > g * 0.7 &&
        g > b * 1.05
      )
        return r > 242 && g > 194 ? 'v' : r > 209 ? 'u' : 't'
      if (r > 204 && g > 130 && b < g * 0.62) return 'F'
      return null
    }
    if (id === 'halfling') {
      if (cloth) return g < 122 ? 'o' : g < 142 ? 'q' : 'r'
      if (
        (u < 0.244 || u > 0.773) &&
        v > 0.41 &&
        v < (i < 3 ? 0.619 : 0.583) &&
        r > 126 &&
        g > 74 &&
        r > g * 1.25 &&
        b > 65 &&
        g > b * 0.89
      )
        return r > 145 ? 'u' : 't'
      if (r > 204 && g > 130 && b < g * 0.62) return 'F'
      return null
    }
    if (id === 'fiend') {
      if (u > 0.62 && r > 120 && r > g * 1.75 && g < 105 && b > g * 0.82) return r > 178 ? 'B' : 'A'
      if (cloth) return g < 103 ? 'o' : g < 135 ? 'q' : 'r'
      if (
        (u < 0.21 || (u > 0.53 && u < 0.76)) &&
        v > 0.32 &&
        v < 0.69 &&
        r > 159 &&
        g > 92 &&
        r > g * 1.14 &&
        b > 80 &&
        b > g * 0.7 &&
        g > b * 1.05
      )
        return r > 242 && g > 194 ? 'v' : r > 209 ? 'u' : 't'
      if (r > 204 && g > 130 && b < g * 0.62) return 'F'
      return null
    }
    if (id === 'changeling') {
      if (v < 0.2 && r > 220 && g > 143 && b > 110 && b < 171 && r - g > 40 && g - b < 50) return 'u'
      if (cloth) return g < 115 ? 'o' : g < 134 ? 'q' : 'r'
      if (
        (u < 0.25 || u > 0.74) &&
        v > 0.36 &&
        v < 0.72 &&
        r - g > 46 &&
        g - b < 50 &&
        r > 159 &&
        g > 92 &&
        r > g * 1.14 &&
        b > 80 &&
        b > g * 0.7 &&
        g > b * 1.05
      )
        return r > 242 && g > 194 ? 'v' : r > 209 ? 'u' : 't'
      if (r > 204 && g > 130 && b < g * 0.62) return 'F'
      return null
    }
    if (id === 'harpy') return garment(i,u,v,r,g,b)
    if (id === 'centaur') {
      if (cloth) return g < 125 ? 'o' : g < 151 ? 'q' : 'r'
      const hand = v > 0.277 && v < 0.451 && (u < 0.17 || (u > 0.38 && u < 0.57))
      if (hand && r > 145 && g > 78 && b > 67 && g - b < 47 && r > g * 1.14) return r > 208 ? 'u' : 't'
      if (r > 195 && g > 128 && b < g * 0.65) return g > 185 ? 'F' : 'E'
      const light = i === 0 || i === 3
      const straps =
        light && u > 0.457 && u < 0.756 && v > (i === 0 ? 0.563 : 0.541) && v < (i === 0 ? 0.667 : 0.644)
      const leg = v > 0.627 || (v > 0.423 && u > 0.545)
      if (!straps && (leg || u > 0.642) && r > 64 && r > g * 1.27 && r > b * 1.2)
        return r < 111 ? 'w' : r < 147 ? 'x' : r < 197 ? 'y' : 'z'
      return null
    }
    if (id === 'human') {
      if (cloth) return g < 119 ? 'o' : g < 127 ? 'q' : 'r'
      if (
        v > 0.345 &&
        v < 0.67 &&
        (u < 0.236 || u > 0.62) &&
        r > 198 &&
        g > 122 &&
        b > 96 &&
        r - g > 47 &&
        g - b < 62
      )
        return g > 185 ? 'v' : 'u'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      if (r > 140 && g < 100 && b > g && r > b * 1.6) return r > 192 ? 'B' : 'A'
      return null
    }
    if (id === 'air-kindled') {
      if (cloth) return g < 107 ? 'o' : g < 142 ? 'q' : 'r'
      if (
        v > 0.32 &&
        v < 0.68 &&
        (u < 0.2 || u > 0.55) &&
        r > 196 &&
        g > 122 &&
        b > 96 &&
        r - g > 47 &&
        g - b < 62
      )
        return g > 185 ? 'v' : 'u'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      return null
    }
    if (id === 'flame-kindled') {
      if (cloth) return g < 115 ? 'o' : g < 138 ? 'q' : 'r'
      if (
        v > (i === 3 ? 0.16 : 0.36) &&
        v < 0.69 &&
        (u < (i === 3 ? 0.35 : 0.23) || u > (i === 3 ? 0.64 : 0.73)) &&
        r > 182 &&
        g > 122 &&
        b > 96 &&
        r - g > 47 &&
        g - b < 62
      )
        return g > 196 ? 'v' : 'u'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      if (r > 126 && g < 85 && b < 123) return r > 175 ? 'B' : 'A'
      return null
    }
    if (id === 'frost-kindled') {
      if (cloth) return g < 105 ? 'o' : g < 128 ? 'q' : 'r'
      if (
        v > 0.409 &&
        v < 0.73 &&
        (u < 0.24 || u > 0.71) &&
        r > 188 &&
        g > 122 &&
        b > 96 &&
        r - g > 47 &&
        g - b < 62
      )
        return g > 195 ? 'v' : 'u'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      if (g > 199 && r > 210 && r > b + 25) return 'G'
      return null
    }
    if (id === 'golem') {
      if (cloth) return g < 140 ? 'o' : g < 150 ? 'q' : 'r'
      const cuff = i === 1 && (u < 0.25 || u > 0.745) && v > 0.286 && v < 0.386
      if (
        Math.abs(0.48 - u) < 0.096 &&
        v > 0.19 &&
        v < 0.5 &&
        r > 158 &&
        g > 122 &&
        g > b * 1.35 &&
        r > g * 0.92
      )
        return g > 211 ? 'F' : 'E'
      if (g > 68 && g > b * 1.35 && g > r * 0.942 && r > 56 && !cuff)
        return g > 186 ? 'v' : g > 148 ? 'u' : 't'
      if (cuff && g > 79) return g > 133 ? 'N' : 'M'
      return null
    }
    if (id === 'kobold') {
      if (u > 0.61 && v < 0.715 && r > 98 && r > g * 1.82 && r > b * 1.35 && g < 125)
        return r < 169 ? '!' : g < 91 ? '@' : '#'
      if (cloth) return g < 111 ? 'o' : g < 132 ? 'q' : 'r'
      if (g > 85 && g > b * 1.34 && g > r * 0.983 && r > 68) return g > 218 ? 'v' : g > 178 ? 'u' : 't'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      return null
    }
    if (id === 'grimalkin') {
      if (i === 1 && v > 0.59 && v < 0.725 && u > 0.65 && u < 0.79 && cloth) return '0'
      if (cloth) return g < 107 ? 'o' : g < 127 ? 'q' : 'r'
      if (g > 79 && g > b * 1.325 && g > r * 0.995 && r > 64) return g > 222 ? 'v' : g > 174 ? 'u' : 't'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      return null
    }
    if (id === 'lepus') {
      if (cloth) return g < 110 ? 'o' : g < 128 ? 'q' : 'r'
      if (g > 79 && g > b * 1.35 && g > r * 0.995 && r > 64) return g > 218 ? 'v' : g > 178 ? 'u' : 't'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      if (v < 0.38 && r > 119 && r > g * 1.7 && r > b * 1.2) return r > 172 ? 'B' : 'A'
      return null
    }
    if (recipe.resin) return gel(false, u, v, r, g, b, 8 + i)
    if (id === 'water-kindled') {
      if (cloth) return g < 108 ? 'o' : g < 127 ? 'q' : 'r'
      if (g > 79 && g > b * 1.35 && g > r * 0.995 && r > 64) return g > 230 ? 'v' : g > 197 ? 'u' : 't'
      if (r > 196 && g > 133 && b < g * 0.63) return 'F'
      return null
    }
    if (id === 'draken') {
      if (head) {
        if (
          v < 0.41 &&
          (u > 0.56 || (u < 0.24 && v < 0.29) || (u < 0.44 && v < 0.215)) &&
          r > 177 &&
          g > 131 &&
          r > b + 20
        )
          return g > 222 ? '*' : g > 201 ? '&' : g > 168 ? '^' : '%'
        if (v > 0.44 && u > 0.35 && u < 0.56 && r < 95 && b > g && g > 50 && b > r * 1.3)
          return g < 96 ? '0' : 's'
        if (
          u > 0.65 &&
          u < 0.87 &&
          v > 0.49 &&
          v < 0.68 &&
          u + v < 1.435 &&
          r > 138 &&
          r > g * 1.25 &&
          g > 80
        )
          return g > 212 ? 'v' : g > 150 ? 'u' : 't'
        if (v > 0.38 && v < 0.82 && u > 0.225 && u < 0.88 && r > 201 && g > 114 && r > g * 1.08)
          return r > 246 && g > 212 ? 'v' : g > 168 ? 'u' : 't'
        if (r > 54 && r > g * 1.12 && r > b * 1.04) return r < 95 ? 'w' : r < 127 ? 'x' : r < 180 ? 'y' : 'z'
        return null
      }
      if (u > 0.56 && r > 95 && r > g * 1.8 && b > g * 0.88) return r > 207 ? '#' : r > 160 ? '@' : '!'
      if (
        (u < 0.158 || (u > 0.578 && u < 0.81)) &&
        v > 0.355 &&
        v < 0.65 &&
        r > 82 &&
        r > g * 1.19 &&
        g > b * 0.72 &&
        g < 126 &&
        b > 40
      )
        return r < 142 ? 't' : 'u'
      if (peach && (v > 0.61 || u > 0.75 || i === 8)) return '9'
    }
    if (id === 'orc') {
      if (g > 62 && g > b * 1.52 && g > r * 0.94 && (head || i === 8 || u < 0.27 || u > 0.72))
        return g > 208 ? 'v' : g > 149 ? 'u' : 't'
      if (head) {
        if (r > 183 && g > 134 && b < g * 0.62) return v < 0.64 ? 's' : 'F'
        if (u > 0.2 && u < 0.61 && v > 0.57 && v < 0.8 && r > 132 && g > 90 && b > 68)
          return r > 235 ? 'K' : 'J'
        if (i === 7 && u > 0.57 && v < 0.5 && r > 53 && g < 90 && b < 105) return 'x'
        if (r > 49 && r > g * 1.15 && r > b * 0.98) return r < 96 ? 'w' : r < 127 ? 'x' : r < 170 ? 'y' : 'z'
        return null
      }
      if (cloth) return g < 86 ? 'o' : g < 118 ? 'q' : 'r'
      if (peach) return 'J'
    }
    if (id === 'goblin') {
      if (head && r > 206 && g > 140 && b < 71) return 's'
      if (g > 57 && g > r * 0.94 && g > b * 1.35) return g > 211 ? 'v' : g > 150 ? 'u' : 't'
      if (head && b > r * 1.08 && r > 44 && r > g * 1.12) return r < 84 ? 'o' : r < 117 ? 'q' : 'r'
      if (head && r > 53 && r > g * 1.18 && r > b * 1.07)
        return r < 95 ? 'w' : r < 135 ? 'x' : r < 175 ? 'y' : 'z'
      if (head) return u > 0.7 && g > 40 && g > r * 1.14 ? 't' : null
      if (cloth) return g < 125 ? 'o' : g < 145 ? 'q' : 'r'
      if (r > 201 && g > 130 && b < g * 0.65) return 'F'
      return null
    }
    if (id === 'elf') {
      if (head) {
        if (r < 68 && g > 59 && b > 59 && g > r * 1.6 && u > 0.27 && u < 0.51) return g > 90 ? 's' : '0'
        if (
          v > 0.34 &&
          v < 0.75 &&
          u > 0.23 &&
          u < 0.97 &&
          r > 185 &&
          ((b > 139 && g < 220 && g - b < 51) || (r > 212 && r - g > 57 && g > 110 && b > 80 && g - b < 51))
        )
          return g > 209 ? 'v' : g > 150 ? 'u' : 't'
        if (r > 107 && r > g * 1.04 && g > b * 1.12)
          return g > 220 ? 'z' : g > 156 ? 'y' : g > 122 ? 'x' : 'w'
        return null
      }
      if (cloth) return g < 103 ? 'o' : g < 144 ? 'q' : 'r'
      if (i === 1 && u > 0.732 && u < 0.796 && v > 0.43 && v < 0.486 && peach) return 'J'
      if (
        (peach ||
          (i < 6 &&
            (u < 0.244 || u > 0.753) &&
            r > 151 &&
            g > 80 &&
            b > 65 &&
            g - b < 42 &&
            r - g > 40 &&
            b > g * 0.69)) &&
        g < 194 &&
        (i !== 1 || u < 0.185 || u > 0.812 || v > 0.486) &&
        v > (i === 1 ? 0.446 : i === 4 ? 0.36 : 0.33) &&
        v < 0.652 &&
        (u < 0.22 || u > 0.53)
      )
        return g < 162 ? 't' : 'u'
      if (r > 202 && g > 140 && b < g * 0.65) return 'F'
      return null
    }
    if (head) {
      if (id === 'spark-kindled' && r > 170 && g > 156 && b > 134 && u < 0.48 && v < 0.74 && r - g < 39)
        return r > 225 ? 'K' : 'T'
      if (peach && v > 0.44) return r > 244 && g > 190 ? 'v' : r > 211 ? 'u' : 't'
      if (r > 54 && r > g * 1.18 && r > b * 1.06) return r < 95 ? 'w' : r < 122 ? 'x' : r < 180 ? 'y' : 'z'
      return null
    }
    if (cloth) return g < 125 ? 'o' : g < 142 ? 'q' : 'r'
    if (peach && (i !== 8 || (v > 0.47 && v < 0.62 && (u < 0.16 || (u > 0.58 && u < 0.74)))))
      return r > 244 && g > 190 ? 'v' : r > 211 ? 'u' : 't'
    if (i === 8 && g > 68 && b > r * 1.25 && g > r * 1.12 && u > 0.57 && v < 0.83) return 'o'
    if (r > 180 && g > 130 && b < g * 0.65) return r > 236 ? 'F' : 'E'
    return null
  },
})
const skyguard = {}
if (recipe.updraft) {
  const alternate = src('-skyguard-feminine.png')
  skyguard.feminineSource = sha(alternate)
  skyguard.feminineBrief = sha(src('-skyguard-feminine.md').toString('utf8').replaceAll('\r',''))
  cells.splice(3,3,...extract(alternate,{
    rows:1, columns:3, ratio:(i,w,h) => heights[i+3]/h,
    material:garment, color:()=>'0',
  }))
}
const storm = {}
if (recipe.tempest) {
  const parts = tempest(src, recipe.tempest, storm)
  for (const [slot, edits] of Object.entries(recipe.tempest.clothesKeys ?? {}))
    parts[slot] = reviewedKeys(parts[slot], edits, slot)
  storm.civilian = sha(serialize(parts.slice(0, 8)))
  write(join(staging, 'clothes.txt'), serialize(parts.slice(0, 8)))
  put(id, 8, parts.slice(0, 8))
  cells.splice(0, 7, ...parts.slice(8, 15))
  write(join(staging, 'storm.txt'), serialize(parts.slice(14)))
}
const additional = recipe.clan && clan(src, cells, recipe)
if (additional) {
  const { style } = additional
  for (const [slot, edits] of Object.entries(recipe.clan.keys ?? {}))
    style[slot] = reviewedKeys(style[slot], edits, slot)
  additional.result.heads = sha(serialize(style.slice(0, 8)))
  additional.result.civilian = sha(serialize(style.slice(8)))
  write(join(staging, 'faces.txt'), serialize(style.slice(0, 8)))
  write(join(staging, 'clothes.txt'), serialize(style.slice(8)))
  put(id, 0, style)
}
check(cells)
function align(tile, center) {
  const rows = tile.split('\n'),
    w = rows[0].length,
    h = rows.length
  const l = Math.round(center - w / 2),
    r = 96 - w - l
  if (l < 1 || r < 1 || h > 61) throw Error('Overflow ' + [w, h, center])
  // Row 91 belongs to the compositor's existing one-pixel exterior outline.
  return [
    ...Array(61 - h).fill('.'.repeat(96)),
    ...rows.map((line) => '.'.repeat(l) + line + '.'.repeat(r)),
    '.'.repeat(96),
  ].join('\n')
}
const bodies = cells.slice(0, 6)
if (extension !== undefined) bodies.push(cells[8])
if (recipe.travelCowl) {
  // The shortened travel cape shares the new reference sheet with wraps.
  bodies[6] = extract(src('-horizon-stance.png'), {
    columns: 2, rows: 1, ratio: (i, w, h) => heights[6] / h,
    color: (i, x, y, w, h, r, g, b, n) => alphabet[n],
    material(i, u, v, r, g, b) {
      if (r < 54 && g < 52 && b < 90) return '0'
      if (g > 40 && g > r * 1.2 && b > r * 1.1) return g < 85 ? 'o' : g < 120 ? 'p' : g < 142 ? 'q' : 'r'
      if ((v < .38 && (u < .32 || u > .61 || v < .24) || v > .49 && u > .77) &&
        r > 112 && r > g * 1.32 && b < 81) return g > 143 ? 'F' : g > 91 ? 'E' : 'D'
      if (r > 170 && g > 100 && b > 83) {
        if (b > 132 && r - g < 43 && v < .49) return g > 196 ? 'K' : 'I'
        return g > 191 ? 'v' : 'u'
      }
      return g < 38 && r < 61 ? '0' : null
    },
  })[1]
}
const fitted = bodies.map((tile, i) => align(tile, centers[i]))
if (id === 'fiend') {
  // The red arrow-tipped tail is the only red region on these plates.
  const scales = (tile) => tile.replace(/[klA]/g, '!').replaceAll('B', '@')
  const civilian = readTiles(id).slice(8, 16).map(scales)
  put(id, 8, civilian)
  for (let i = 0; i < 6; i++) fitted[i] = scales(fitted[i])
}
if (id === 'draken') {
  // Register each column of pale tail spines independently from the claws,
  // cuff and warm linen. Coordinates are local to the unscaled body.
  const spines = (tile, left, bottom) =>
    tile
      .split('\n')
      .map((line, y) =>
        y > bottom
          ? line
          : line.slice(0, left) +
            line
              .slice(left)
              .replace(/[789CIJ]/g, (c) => ('7I'.includes(c) ? '[' : '8C'.includes(c) ? ']' : '+'))
      )
      .join('\n')
  const clothes = readTiles(id)
    .slice(8, 16)
    .map((tile, i) => spines(tile, ...recipe.spines[i]))
  put(id, 8, clothes)
  for (let i = 0; i < fitted.length; i++) fitted[i] = spines(fitted[i], i < 3 ? 73 : 71, 46)
}
// A reviewed run can change material or close a documented pinhole with
// ink. Never erase alpha or grow a colored region into transparent space.
function validRun(old, keys) {
  return old.length === keys.length && !keys.includes('.') &&
    [...old].every((c, i) => c !== '.' || keys[i] === '0')
}
function reviewedKeys(source, edits, slot) {
  const tile = source.split('\n')
  for (const [x, y, old, keys] of edits) {
    const line = tile[y]
    if (!validRun(old, keys) || line.slice(x, x + old.length) !== old)
      throw Error('Stale plate mask correction ' + [id, slot, x, y])
    tile[y] = line.slice(0, x) + keys + line.slice(x + old.length)
  }
  return tile.join('\n')
}
for (const [slot, edits] of Object.entries(recipe.armorKeys || {}))
  fitted[slot] = reviewedKeys(fitted[slot], edits, slot)
// Re-key existing paint only inside reviewed material bounds. The darkest
// fold of a tunic can otherwise consume its entire fabric at small sizes.
for (const [slot, panels] of Object.entries(recipe.finish ?? {})) {
  const rows = fitted[slot].split('\n')
  for (const [material, x1, y1, x2, y2] of panels) {
    const [from, to] = { leather: 'gh', hide: '5g', metal: 'OK', steel: 'NO', cloth: 'oq' }[material]
    let changed = 0
    for (let y = y1; y <= y2; y++) {
      const row = rows[y]
      const panel = row.slice(x1, x2 + 1).replaceAll(from, () => {
        changed++
        return to
      })
      rows[y] = row.slice(0, x1) + panel + row.slice(x2 + 1)
    }
    if (!changed) throw Error('Empty material selection ' + [id, slot, material])
  }
  fitted[slot] = rows.join('\n')
}
if (id === 'lepus') for (let i=0;i<6;i++) fitted[i] = tuck(fitted[i], i+8)
if (recipe.extensionKeys) cells[6] = reviewedKeys(cells[6], recipe.extensionKeys, 'extension')
const result = {
  ...additional?.result,
  ...storm,
  ...skyguard,
  source: sha(master),
  brief: sha(brief),
  armor: sha(serialize(fitted.slice(0, 6))),
}
if (extension !== undefined) {
  result.head = sha(cells[6])
  result.clothes = sha(fitted[6])
  if (recipe.travelCowl) result.travelCowl = sha(src('-horizon-stance.png'))
}
check(fitted)
let tied
if (id === 'fiend') {
  const set = infernal(src, recipe, result, reviewedKeys)
  const { horns } = set
  tied = set.tied
  write(join(staging, 'horns.txt'), serialize(horns))
  put(id, 16, horns)
}
if (id === 'dwarf') {
  const { heads, beards } = dwarves(src, recipe.widths, result)
  // Corrections are indexed after registration, in the same coordinates
  // as the isolated plates. Slots 8–15 belong to the civilian garments.
  for (const [slot, edits] of Object.entries(recipe.dwarfKeys ?? {})) {
    const index = Number(slot)
    if (index < 8) heads[index] = reviewedKeys(heads[index], edits, slot)
    else beards[index - 16] = reviewedKeys(beards[index - 16], edits, slot)
  }
  result.faces = sha(serialize(heads))
  result.facialHair = sha(serialize(beards))
  write(join(staging, 'faces.txt'), serialize(heads))
  write(join(staging, 'beards.txt'), serialize(beards))
  put(id, 0, heads)
  put(id, 16, beards)
}
if (recipe.updraft) {
  const { clothes, wings } = updraft(src, recipe.updraft, result, reviewedKeys, align)
  write(join(staging, 'clothes.txt'), serialize(clothes))
  write(join(staging, 'wings.txt'), serialize(wings))
  put(id, 8, [...clothes, ...wings])
}
if (recipe.resin) {
  const tiles = resin(src, recipe.resin, result, reviewedKeys, align)
  write(join(staging, 'faces.txt'), serialize(tiles.slice(0, 8)))
  write(join(staging, 'clothes.txt'), serialize(tiles.slice(8)))
  put(id, 0, tiles)
}
let revisedHeads
if (recipe.portraits) {
  const heads = portraits(id, recipe.portraits, src, readTiles(id), result)
  if (tied) {
    heads[7] = tied
    result.heads = sha(serialize(heads))
  }
  revisedHeads = heads
  write(join(staging, 'faces.txt'), serialize(heads))
}
if (recipe.dart) {
  // Retain the four reviewed masculine heads, bodies and tail underlays.
  const source = src('-dart.png')
  const heads = extract(source, {
    columns: 2,
    rows: 2,
    ratio: (i, w) => recipe.dart.widths[i] / w,
    color: () => '0',
    material(i, u, v, r, g, b) {
      if (g < 61 && b < 95 && r < 66) return '0'
      if (g > r * .98 && g > b * 1.31 && g > 65)
        return g < 166 ? 't' : g > 216 ? 'v' : 'u'
      if (r > 140 && r > g * 1.5 && b > g * .71) return g > 114 ? 'C' : 'B'
      if (r > 140 && g > 82 && b < g * .65) {
        if (u < .55 && v > .47) return r > 179 && g < r * .93 && b < 94 ? 's' : 'v'
        return g > 161 ? 'F' : 'E'
      }
      if (g > 104 && r > 154) return g > 207 ? 'G' : g > 162 ? 'J' : 'I'
      return '0'
    },
  })
  for (const [slot, edits] of Object.entries(recipe.dart.keys ?? {}))
    heads[slot] = reviewedKeys(heads[slot], edits, slot)
  check(heads)
  result.dartSource = sha(source)
  result.dartBrief = sha(src('-dart.md').toString('utf8').replaceAll('\r', ''))
  revisedHeads = [...readTiles(id).slice(0, 4), ...heads]
}
if (recipe.rekey) {
  // Review corrections refer to local indexed runs in previously fitted
  // plates. A replay may see the already reviewed version in the atlas.
  const current = readTiles(id)
  if (id === 'lepus') current.splice(8, 8, ...originalClothes())
  if (revisedHeads) current.splice(0, 8, ...revisedHeads)
  for (const [slot, edits] of Object.entries(recipe.rekey)) {
    const lines = current[slot].split('\n')
    for (const [x, y, old, keys] of edits) {
      const row = lines[y],
        area = row.slice(x, x + keys.length)
      if (!validRun(old, keys) || (area !== old && area !== keys))
        throw Error('Stale mask correction ' + [id, slot, x, y])
      lines[y] = row.slice(0, x) + keys + row.slice(x + keys.length)
    }
    const tile = lines.join('\n')
    check([tile])
    if (revisedHeads && Number(slot) < 8) revisedHeads[slot] = tile
    else if (id !== 'lepus' || Number(slot) < 8) put(id, Number(slot), [tile])
    current[slot] = tile
  }
  if (Object.keys(recipe.rekey).some((n) => Number(n) < 8)) {
    write(join(staging, 'faces.txt'), serialize(current.slice(0, 8)))
    if (revisedHeads) result.heads = sha(serialize(current.slice(0, 8)))
    else result.faces = sha(serialize(current.slice(0, 8)))
  }
  if (id === 'lepus') {
    const tucked = current.slice(8, 16).map(tuck)
    check(tucked)
    put(id, 8, tucked)
    current.splice(8, 8, ...tucked)
  }
  if (!recipe.updraft) {
    write(join(staging, 'clothes.txt'), serialize(current.slice(8, 16)))
    result.civilian = sha(serialize(current.slice(8, 16)))
  }
}
// Verify and install the final reviewed masks, including any small corrections.
if (revisedHeads) put(id, 0, revisedHeads)
if (recipe.draken) {
  const garments = [...readTiles(id).slice(8, 16), ...fitted]
  const { heads, bodies } = drakenForms(src, recipe.draken, garments, result, reviewedKeys)
  write(join(staging, 'horns.txt'), serialize(heads))
  write(join(staging, 'tailless.txt'), serialize(bodies))
  put(id, 16, [...heads, ...bodies])
}
if (recipe.underlay) {
  // The hand in the complete suit conceals the hip. A second illustrated
  // sheet supplies the short length of tail revealed by lifting that hand.
  const source = src('-tails.png')
  const { widths, crops } = recipe.underlay
  const sections = extract(source, {
    columns: 3,
    rows: 2,
    ratio: (i, w) => widths[i] / w,
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material: (i, u, v, r, g, b) => {
      if (id === 'grimalkin') return g < 72 ? '0' : g > 178 ? 'u' : 't'
      return r < 74 ? '0' : r < 164 ? '!' : g < 80 ? '@' : '#'
    },
  }).map((part, i) => {
    const [w, h] = crops[i]
    return part
      .split('\n')
      .slice(-h)
      .map((line) => line.slice(0, w))
      .join('\n')
  })
  check(sections)
  write(join(staging, 'tails.txt'), serialize(sections))
  put(id, 16, sections)
  result.tailsSource = sha(source)
  result.tailsBrief = sha(src('-tails.md').toString('utf8').replaceAll('\r', ''))
  result.tails = sha(serialize(sections))
}
if (id === 'centaur') {
  // The lifted hand reveals the draped cloth between rider and croup.
  const master = src('-underfold.png')
  const [panel] = extract(master, {
    columns: 1,
    rows: 1,
    ratio: (_, W) => 25 / W,
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material: (i, u, v, r, g, b) => g < 48 ? '0' : g < 95 ? '2' : 'o',
  })
  check([panel])
  write(join(staging, 'lining.txt'), serialize([panel]))
  put(id, 16, [panel])
  result.underfoldSource = sha(master)
  result.underfoldBrief = sha(src('-underfold.md').toString('utf8').replaceAll('\r', ''))
  result.underfold = sha(panel)
}
if (recipe.lining) {
  const {
    width,
    crop: [x, y, w, h],
  } = recipe.lining
  const master = src('-cloak.png')
  const [cape] = extract(master, {
    columns: 1,
    rows: 1,
    ratio: (_, W) => width / W,
    color: (i, x, y, W, H, r, g, b, n) => alphabet[n],
    material: (i, u, v, r, g, b) => {
      if (id === 'halfling') return r < 58 ? '0' : r < 135 ? 'A' : 'B'
      if (id === 'spark-kindled') return g > 80 ? 'E' : b > 58 ? 'D' : '0'
      return g > r && g > b ? (g > 112 ? 'V' : 'U') : '0'
    },
  })
  const panel = cape
    .split('\n')
    .slice(y, y + h)
    .map((l) => l.slice(x, x + w))
    .join('\n')
  if (panel.includes('.') || panel.split('\n').length !== h || panel.indexOf('\n') !== w)
    throw Error('Missing cape lining')
  check([panel])
  write(join(staging, 'lining.txt'), serialize([panel]))
  put(id, 16, [panel])
  result.cloakSource = sha(master)
  result.cloakBrief = sha(src('-cloak.md').toString('utf8').replaceAll('\r', ''))
  result.cloak = sha(panel)
}
if (recipe.beards) {
  // The cutouts are illustrated individually, in head order. A jaw
  // measurement for each cell fixes the crop width and the position of
  // the painted mouth relative to the original (14, 5) socket.
  const { start, fits, source: suffix = '-beards' } = recipe.beards
  const source = src(suffix + '.png')
  const specs = fits.flat()
  if (specs.length !== 16) throw Error('Missing jaw registration')
  const cuts = extract(source, {
    columns: 4,
    rows: 4,
    ratio: (i, w) => specs[i][0] / w,
    color: (i, x, y, W, H, r, g, b) => (r < 51 ? '0' : r < 96 ? 'w' : r < 134 ? 'x' : r < 194 ? 'y' : 'z'),
    material: (i, u, v, r, g, b) => (r < 48 || b > r * 1.12 ? '0' : r < 176 ? 'w'
      : recipe.beards.copper ? (g < 130 ? 'y' : 'z') : r < 219 ? 'y' : 'z'),
  })
  const beards = cuts.map((tile, i) => {
    const rows = tile.split('\n'),
      [w, x, y] = specs[i]
    const left = 14 + x,
      top = 5 + y,
      right = 40 - w - left,
      bottom = 30 - rows.length - top
    if (Math.min(top, left, right, bottom) < 0)
      throw Error('Overflow ' + [i, w, rows.length, left, top, right, bottom])
    return [
      ...Array(top).fill('.'.repeat(40)),
      ...rows.map((line) => '.'.repeat(left) + line + '.'.repeat(right)),
      ...Array(bottom).fill('.'.repeat(40)),
    ].join('\n')
  })
  // Match a quantized lip edge to the original ink, e.g. the high
  // outside corner of the braided Fiend's smile above the moustache.
  for (const [slot, edits] of Object.entries(recipe.beards.rekey ?? {}))
    beards[slot] = reviewedKeys(beards[slot], edits, slot)
  check(beards)
  result.facialHairSource = sha(source)
  result.facialHairBrief = sha(src(suffix + '.md').toString('utf8').replaceAll('\r', ''))
  result.facialHair = sha(serialize(beards))
  write(join(staging, 'beards.txt'), serialize(beards))
  console.log('beards', cuts.map((t) => t.indexOf('\n') + 'x' + t.split('\n').length).join(' '))
  put('beards', start, beards)
}
write(join(staging, 'bodies.txt'), serialize(fitted))
write(join(staging, 'extracted.txt'), serialize(cells))
write(join(staging, 'hashes.json'), JSON.stringify(result, null, 2) + '\n')
console.log(id, cells.map((t) => [t.indexOf('\n'), t.split('\n').length].join('x')).join(' '))
for (const [i, tile] of fitted.entries()) {
  const clusters = []
  const rows = tile.split('\n').map((l) => Array.from(l))
  for (let y = 0; y < 62; y++)
    for (let x = 0; x < 96; x++) {
      if (!'tuv'.includes(rows[y][x])) continue
      const points = [[x, y]]
      rows[y][x] = '.'
      for (const [a, b] of points)
        for (const [j, k] of [
          [a - 1, b],
          [a + 1, b],
          [a, b + 1],
          [a, b - 1],
        ]) {
          if (!'tuv'.includes(rows[k]?.[j])) continue
          points.push([j, k])
          rows[k][j] = '.'
        }
      const mid = (d) => Math.round(points.reduce((sum, p) => sum + p[d], 0) / points.length)
      if (points.length >= 4) clusters.push([mid(0), mid(1) + 30, points.length])
    }
  console.log(
    i,
    clusters.map((c) => c.join(',')).join('   '),
    [...new Set(tile.match(/[opqrtuv!@#]/g))].sort().join('')
  )
}
function put(key, start, tiles) {
  const slots = readTiles(key)
  if (start > slots.length) throw Error('Gap in ' + key)
  if (mode === '--install') {
    slots.splice(start, tiles.length, ...tiles)
    write(file(key), serialize(slots))
  } else if (mode === '--check' && serialize(slots.slice(start, start + tiles.length)) !== serialize(tiles))
    throw Error('Source drift in ' + key)
}
put('armored', row, fitted.slice(0, 6))
if (id === 'orc') put('orc', 16, [cells[7]])
if (id === 'spark-kindled') {
  // Trim only the patch and strap from the illustrated second head.
  const patch = cells[7]
    .split('\n')
    .slice(30, 41)
    .map((s, y) =>
      [...s.slice(20, 44)]
        .map((c, x) => {
          if (!'01'.includes(c) || (y < 3 && x < 14) || (x > 14 && y > 5) || (x > 21 && y > 2)) return '.'
          return c
        })
        .join('')
    )
    .join('\n')
  check([patch])
  put('eyepatch', 0, [patch])
}
if (extension !== undefined) {
  put('journey-heads', extension, [cells[6]])
  put('journey-bodies', extension, [fitted[6]])
}
