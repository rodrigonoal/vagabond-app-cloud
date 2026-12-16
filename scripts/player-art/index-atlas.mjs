// Recovered from the original player atlas pack.cjs. This is an offline
// first pass, before anatomical registration and hand-corrected material masks.
// Never use this palette to re-index a corrected or already composited sprite.
import { PNG } from 'pngjs'
export const palette =
  '10152f 20223f 383050 54415d 765570 6c3e42 a35b47 c7855e f6b576 ffd5a0 973044 d6484d ff815a ce691a f99c2d ffd460 fff0bb 655245 948576 dcc1aa fff9ea 494f73 717aa1 9ba6c8 ced1e9 253b54 315779 398491 61b4b1 98e3cf 344638 687840 9ca94e d4e77e 442f65 744891 a869ad f1aad7 324795 4770c0 81bdfa 583535 854b42 b67451 453053 212841 581f37 ad2935 b8edfa 369c64'
    .split(' ')
    .map((s) => [0, 2, 4].map((v) => parseInt(s.slice(v, v + 2), 16)))
const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

const fixedSheet = (k) => ['props', 'extras', 'newC'].includes(k)

// The input colors are authoring keys. Keep the historical thresholds and
// order of overrides so archived sheets are reproducible, including exceptions.
function pigment(k, i, x, y, W, H, r, g, b, id) {
  let key = chars[id]
  if (!fixedSheet(k)) {
    if (i < 8) {
      if (k === 'dwarf' && y / H > 0.53 && x / W < 0.64 && r > 92 && r > g * 1.35 && r > b * 1.1)
        key = r > 235 ? 'v' : r > 189 ? 'u' : 't'
      else if (
        (k === 'frost-kindled' ||
          k === 'elf' ||
          k === 'human' ||
          k === 'orc' ||
          k === 'halfling' ||
          (k === 'dwarf' && i !== 1)) &&
        y / H < 0.45 &&
        r > 170 &&
        r > g &&
        r > b + 25
      )
        key = 'z'
      else if (r > 174 && g > 112 && b > 87 && r > b + 37 && g > b + 13)
        key = r > 239 ? 'v' : r > 208 ? 'u' : 't'
      else if (r > 65 && r > g * 1.17 && r > b * 1.06)
        key = r < 105 ? 'w' : r < 145 ? 'x' : r < 195 ? 'y' : 'z'
    } else if (g > 47 && g > r * 1.18 && b > r * 1.12 && g > b * 0.7)
      key = g < 74 ? 'o' : g < 104 ? 'p' : g < 145 ? 'q' : 'r'
  }
  if (k === 'extras' && i >= 8 && i < 12 && r > 83 && r > g * 1.25)
    key = r < 145 ? 'w' : r < 194 ? 'x' : r < 242 ? 'y' : 'z'
  if (k === 'goblin' || k === 'orc') {
    if (g > b * 1.35 && g > 56 && g >= r * 0.92) key = g > 218 ? 'v' : g > 150 ? 'u' : 't'
    if (i < 8 && r > 220 && g > 166 && b < 54 && y / H > 0.4) key = 's'
    if (i < 8 && r > 55 && b > r * 0.86 && g < r * 0.8) key = r < 90 ? 'o' : r < 140 ? 'p' : 'q'
  }
  if (k === 'draken' && i < 8 && y / H < 0.55 && g > 122 && r > g && b < g * 0.85) key = chars[id]
  if (['kobold', 'grimalkin', 'lepus', 'golem', 'acid-kindled', 'water-kindled'].includes(k)) {
    if (i < 8) key = chars[id]
    if (g > b * 1.35 && g > 56 && g >= r * 0.86) key = g > 218 ? 'v' : g > 150 ? 'u' : 't'
    if (i < 8 && r > 202 && g > 150 && b < 92 && x / W < 0.66 && y / H > 0.32) key = 's'
  }
  if (k === 'centaur' && i >= 8 && r > 64 && r > g * 1.3 && r > b * 1.06)
    key = r < 105 ? 'w' : r < 145 ? 'x' : r < 195 ? 'y' : 'z'
  if (
    k === 'harpy' &&
    i >= 8 &&
    y / H < 0.72 &&
    (x / W < 0.28 || x / W > 0.72) &&
    r > 64 &&
    r > g * 1.25 &&
    r > b * 1.06
  )
    key = r < 105 ? 'w' : r < 145 ? 'x' : r < 195 ? 'y' : 'z'
  if (k === 'flame-kindled') {
    if (i < 8 && r > 74 && r > b * 1.1 && !(y / H > 0.7 && b > 104 && g > 122 && g > b + 10))
      key = r < 154 ? 'w' : g < 91 ? 'x' : g < 176 ? 'y' : 'z'
    if (i >= 8 && r > 193 && g > 115 && b > 98 && r > b + 37 && g > b + 13)
      key = r > 239 ? 'v' : r > 208 ? 'u' : 't'
  }
  if (k === 'air-kindled' && i < 8 && (y / H < 0.53 || x / W > 0.61) && r > 184 && g > 129)
    key = r > 235 ? 'K' : 'G'
  if (
    (k === 'air-kindled' || k === 'spark-kindled') &&
    i >= 8 &&
    r > 198 &&
    b > 89 &&
    g > 125 &&
    r > b + 37 &&
    g > b + 13
  )
    key = r > 239 ? 'v' : r > 208 ? 'u' : 't'
  if (k === 'human' && i === 3 && 'wxyz'.includes(key)) key = r > 235 ? 'v' : r > 179 ? 'u' : 't'
  if (k === 'draken' && i >= 8 && x / W > 0.56 && r > 74 && r > g * 1.7 && b > g * 0.75)
    key = r < 120 ? '!' : r < 185 ? '@' : '#'

  return key
}

// Alpha segmentation, 8-connected components, then one aspect-preserving
// reduction per cell. Include associated detached details in the crop.
export function indexSheet(k, bytes) {
  const side = k === 'newC' ? 90 : k === 'props' ? 76 : 64
  return extract(bytes, {
    columns: 4,
    rows: 4,
    square: true,
    ratio: (_, w, h) => side / Math.max(w, h),
    color: (...args) => pigment(k, ...args),
  })
}

export function extract(bytes, { columns, rows: bands, square, ratio, color, material, span, registerX, preserveOpaque, shade }) {
  const png = PNG.sync.read(bytes, { checkCRC: true })
  if (square && (png.width !== png.height || png.width < 256))
    throw Error('Expected a square 4 by 4 RGBA source sheet')
  const { width: w, height: h, data } = png
  if (!png.alpha) throw Error('Expected transparent RGBA source')
  const seen = new Uint8Array(w * h),
    parts = []
  const threshold = 110
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || data[i * 4 + 3] < threshold) continue
    let l = w,
      r = 0,
      t = h,
      b = 0
    const pix = [i]
    seen[i] = 1
    for (let n = 0; n < pix.length; n++) {
      const j = pix[n],
        x = j % w,
        y = Math.floor(j / w)
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, y)
      b = Math.max(b, y)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const p = j + dy * w + dx
          if (x + dx < 0 || x + dx >= w || p < 0 || p >= w * h || seen[p] || !(data[p * 4 + 3] >= threshold))
            continue
          seen[p] = 1
          pix.push(p)
        }
    }
    if (pix.length > 90) parts.push({ l, r, t, b, pix })
  }
  const index = (p) =>
    Math.floor(((p.t + p.b) * bands) / (2 * h)) * columns + Math.floor(((p.l + p.r) * columns) / (2 * w))
  const atlas = []

  for (let i = 0; i < columns * bands; i++) {
    const group = parts.filter((p) => index(p) === i).sort((a, b) => b.pix.length - a.pix.length)
    if (!group.length)
      throw Error(`Missing component at row ${Math.floor(i / columns) + 1}, column ${(i % columns) + 1}`)
    const left = Math.min(...group.map((p) => p.l)),
      top = Math.min(...group.map((p) => p.t))
    const width = Math.max(...group.map((p) => p.r)) - left + 1,
      height = Math.max(...group.map((p) => p.b)) - top + 1
    const scale = ratio(i, width, height),
      W = span?.[i] ?? Math.round(width * scale),
      H = Math.round(height * scale)
    if (!W || !H) throw Error('Empty component after reduction')
    const sum = new Float64Array(W * H * 4)
    // For additional sheets, classify the full-resolution material before
    // reduction. Averaging the edges of navy and cream can look like skin.
    const votes = material ? Array.from({ length: W * H }, () => new Map()) : null
    for (const p of group)
      for (const j of p.pix) {
        const u = (j % w) - left, v = Math.floor(j / w) - top
        const x = registerX ? Math.max(0, Math.min(W-1, Math.floor(registerX(i, u/width, v/height)*W))) : Math.floor(u*W/width),
          y = Math.floor(v*H/height)
        const d = 4 * (y * W + x)
        if (votes) {
          const key = material(
            i,
            ((j % w) - left) / width,
            (Math.floor(j / w) - top) / height,
            data[4 * j],
            data[4 * j + 1],
            data[4 * j + 2]
          )
          const counts = votes[d / 4]
          counts.set(key, (counts.get(key) ?? 0) + 1)
        }
        for (let c = 0; c < 3; c++) sum[d + c] += data[4 * j + c]
        sum[d + 3]++
      }
    let rows = []
    for (let y = 0; y < H; y++) {
      let row = ''
      for (let x = 0; x < W; x++) {
        const d = (y * W + x) * 4,
          count = sum[d + 3]
        // A fractional reduction can give a bin just one source pixel even
        // when neighbouring bins have four. Never reject a fully covered
        // bin on the basis of the average area of its neighbours.
        const full = preserveOpaque && count > 0 && count ===
          (Math.ceil((x+1)*width/W)-Math.ceil(x*width/W)) *
          (Math.ceil((y+1)*height/H)-Math.ceil(y*height/H))
        if (!full && count * (span?.[i] ? (W * H) / (width * height) : scale * scale) < 0.36) {
          row += '.'
          continue
        }
        const [r, g, b] = Array.from(sum.slice(d, d + 3), (v) => v / count)
        let id = 0,
          best = Infinity
        palette.forEach(([R, G, B], j) => {
          const dist = (R - r) ** 2 + (G - g) ** 2 + (B - b) ** 2
          if (dist < best) {
            best = dist
            id = j
          }
        })

        const dominant = votes && [...votes[d / 4]].sort((a, b) => b[1] - a[1])[0][0]
        const key = dominant ?? color(i, x, y, W, H, r, g, b, id)
        row += shade?.(i, key, r, g, b) ?? key
      }
      rows.push(row)
    }
    if (!rows.some((row) => /[^.]/.test(row))) throw Error('Empty indexed cell')
    atlas.push(rows.join('\n'))
  }
  return atlas
}
