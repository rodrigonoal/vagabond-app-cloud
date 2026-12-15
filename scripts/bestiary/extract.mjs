import fs from 'node:fs'
import sharp from 'sharp'
import { asset, inventory, plates, register } from './catalog.mjs'
import { batchOf, corrections, replacements } from './plan.mjs'
import { profiles } from '../bestiary-data.mjs'

const source = process.env.ART_SOURCE ?? 'test-results-art'
const columns = {
  riverking: 1,
  chibi: 4,
  longhunters: 1,
  predators: 2,
  six: 3,
  colossi: 2,
  wyrmstyle: 3,
  river: 2,
  savanna: 4,
  meadow: 4,
  megalodon: 1,
  ocean: 2,
  deep: 2,
  titans: 2,
  dragons: 2,
  spirits: 3,
  hybrids: 3,
  constructs: 3,
  depths: 3,
  long: 1,
  crawlers: 2,
  crypt: 3,
  tall: 2,
  sky: 2,
  reptiles: 2,
}
// Alpha-connected islands, ordered by row. Disconnected details go to the
// nearest silhouette, not necessarily the nearest mathematical grid cell.
function segment(data, width, height, count, cols) {
  const n = width * height,
    labels = new Int32Array(n),
    queue = new Int32Array(n),
    objects = []
  for (let p = 0; p < n; p++) {
    if (labels[p] || data[p * 4 + 3] < 120) continue
    const id = objects.length + 1
    let a = width,
      b = height,
      c = 0,
      d = 0,
      k = 1
    labels[p] = id
    queue[0] = p
    for (let j = 0; j < k; j++) {
      const i = queue[j],
        x = i % width,
        y = Math.floor(i / width)
      a = Math.min(a, x)
      b = Math.min(b, y)
      c = Math.max(c, x)
      d = Math.max(d, y)
      for (let v = Math.max(0, y - 1); v <= Math.min(height - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(width - 1, x + 1); u++) {
          const z = v * width + u
          if (!labels[z] && data[z * 4 + 3] >= 120) {
            queue[k++] = z
            labels[z] = id
          }
        }
    }
    objects.push({ id, k, a, b, c, d, x: (a + c) / 2, y: (b + d) / 2 })
  }
  objects.sort((a, b) => b.k - a.k)
  const cores = objects.slice(0, count).sort((a, b) => a.y - b.y)
  if (cores.length < count || cores.some((o) => o.k < 2000)) throw Error('Check source layout')
  const ordered = []
  for (let j = 0; j < count; j += cols) ordered.push(...cores.slice(j, j + cols).sort((a, b) => a.x - b.x))
  const owner = new Int32Array(objects.length + 1)
  ordered.forEach((o, i) => (owner[o.id] = i + 1))
  for (const obj of objects.slice(count)) {
    if (obj.k < 16) continue
    let nearest = -1,
      dist = Infinity
    ordered.forEach((o, i) => {
      const delta =
        Math.hypot(Math.max(0, o.a - obj.c, obj.a - o.c), Math.max(0, o.b - obj.d, obj.b - o.d)) +
        0.08 * Math.hypot(obj.x - o.x, obj.y - o.y)
      if (delta < dist) {
        dist = delta
        nearest = i
      }
    })
    if (dist < (width / cols) * 0.24) owner[obj.id] = nearest + 1
    else if (obj.k > 100) console.warn('Unassigned island', obj)
  }
  const boxes = ordered.map(() => ({ left: width, top: height, right: 0, bottom: 0 }))
  // Restore the antialiased edge just outside the strong-alpha core.
  const mask = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    if (data[4 * i + 3] < 24) continue
    let slot = owner[labels[i]]
    const x = i % width,
      y = Math.floor(i / width)
    if (!slot && !labels[i]) {
      for (let v = Math.max(0, y - 1); v <= Math.min(height - 1, y + 1) && !slot; v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(width - 1, x + 1) && !slot; u++)
          slot = owner[labels[v * width + u]]
    }
    if (!slot) continue
    mask[i] = slot
    const r = boxes[slot - 1]
    r.left = Math.min(r.left, x)
    r.right = Math.max(r.right, x)
    r.top = Math.min(r.top, y)
    r.bottom = Math.max(r.bottom, y)
  }
  return function crop(slot) {
    const { left, top, right, bottom } = boxes[slot - 1]
    const w = right - left + 5,
      h = bottom - top + 5
    if (left === 0 || top === 0 || right === width - 1 || bottom === height - 1)
      console.warn('CHECK EDGE', slot, left, top, right, bottom)
    const pixels = Buffer.alloc(w * h * 4)
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const i = y * width + x
        if (mask[i] === slot)
          pixels.writeUInt32LE(data.readUInt32LE(i * 4), 4 * ((y - top + 2) * w + x - left + 2))
      }
    return sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
  }
}
const batches = process.argv.slice(2)
if (!batches.length) throw Error('Pass batch names, or all')
const files = new Map()
for (const [id, p] of plates) {
  if (!batches.includes('all') && !batches.includes(batchOf(profiles.get(id)))) continue
  if (corrections.includes(id) && !replacements[p.sheet]) continue
  if (!files.has(p.sheet)) files.set(p.sheet, new Map())
  files.get(p.sheet).set(p.key, p.slot)
}
fs.mkdirSync('apps/web/public/miniatures', { recursive: true })
for (const [sheet, targets] of files) {
  const input = source + '/' + sheet + '.png'
  if (!fs.existsSync(input) && [...targets.keys()].every((key) => fs.existsSync(asset(key)))) continue
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const offset = sheet === 'newC' ? 12 : 0
  const crop = segment(
    data,
    info.width,
    info.height,
    offset + (replacements[sheet] ?? inventory[sheet]).length,
    columns[sheet] ?? 4
  )
  for (const [key, slot] of targets) {
    const { width, height } = await crop(slot + offset)
      .webp({ lossless: true, effort: 5 })
      .toFile(asset(key))
    console.log(sheet, key, width, height)
  }
}
await register()
