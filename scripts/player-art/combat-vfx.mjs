// Offline conversion of illustrated frames. No runtime illustration or frame synthesis.
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const root = 'docs/sprite-studies/production/combat/vfx'
const check = process.argv.includes('--check')
function save(path, img) {
  const bytes = PNG.sync.write(img)
  if (check) {
    if (!readFileSync(path).equals(bytes)) throw Error('Stale ' + path)
  } else writeFileSync(path, bytes)
}
const ramps = {
  fire: '201633 74233d b32e32 eb4723 ff7921 ffb632 ffe35a fff9b0 fffff2',
  shock: '1b153b 42277a 653dcc 9667ff b5abff e2e5ff ffffff',
  cold: '161b42 243775 3f5cb3 5476c1 409dc8 61d3ec a1eff9 e3fdff ffffff',
  acid: '102336 125344 2a883b 63b136 a8dc2d e4f035 fff787 fffff2',
  slash: '18182f 384579 6177b2 98b8e4 d5eeff ffffff c37123 ffc132 fff099',
  blunt: '201632 50313a 774536 af6a37 e29a4d ffce71 ffeaba fffff2',
  pierce: '171333 283477 4670bd 81baff d3efff ffffff e46b48 ffab61',
  poison: '201632 452453 733180 a753b9 f499fd 50963a 9cd965 e1ffbc',
  magic: '241332 672557 a5296b e45095 ff9bd2 ffd0eb ffc452 fff7cd',
  untyped: '19172f 44395b 716e96 bbb8d1 f2eafa ffe389 fffffc',
  feedback: '201632 364f92 79b9fb f3f2ff ffb542 fff18a 92233f e73a43 ff8045 713296 b18acf 196b3d 56cf52 d6ffc5',
}
function colors(name) {
  return ramps[name].split(' ').map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)))
}
function cuts(img, count, y0 = 0, y1 = img.height, vertical = false) {
  const extent = vertical ? img.height : img.width
  const lines = [0]
  for (let n = 1; n < count; n++) {
    let best = Infinity,
      at
    const center = (extent * n) / count
    for (let i = Math.floor(center - (extent / count) * 0.28); i < center + (extent / count) * 0.28; i++) {
      let weight = 0
      for (let j = y0; j < y1; j++)
        if (img.data[(vertical ? i * img.width + j : j * img.width + i) * 4 + 3] > 150) weight++
      const cost = weight * extent + Math.abs(center - i)
      if (cost < best) {
        best = cost
        at = i
      }
    }
    if (best >= extent) console.warn('Inspect gutter', at, Math.floor(best / extent))
    lines.push(at)
  }
  return [...lines, extent]
}
function read(name, cols, rows, manual = {}) {
  const png = PNG.sync.read(readFileSync(join(root, 'masters', name + '.png')))
  const { width: w, height: h, data } = png
  const ys = manual.y ?? cuts(png, rows, 0, w, true)
  const list = []
  for (let row = 0; row < rows; row++) {
    const xs = manual[row] ?? cuts(png, cols, ys[row], ys[row + 1])
    for (let col = 0; col < cols; col++) {
      let x0 = w,
        x1 = 0,
        y0 = h,
        y1 = 0
      for (let y = ys[row]; y < ys[row + 1]; y++)
        for (let x = xs[col]; x < xs[col + 1]; x++) {
          if (data[(y * w + x) * 4 + 3] < 166) continue
          x0 = Math.min(x, x0)
          x1 = Math.max(x, x1)
          y0 = Math.min(y, y0)
          y1 = Math.max(y, y1)
        }
      if (x1 <= x0 || y1 <= y0) throw Error('Missing artwork ' + name + ' ' + row + ' ' + col)
      if (x0 <= xs[col] || y0 <= ys[row] || x1 >= xs[col + 1] - 1 || y1 >= ys[row + 1] - 1)
        console.warn('Inspect edge', name, row, col)
      const part = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 })
      PNG.bitblt(png, part, x0, y0, part.width, part.height, 0, 0)
      list.push(part)
    }
  }
  return list
}
// Area-weighted alpha coverage at native resolution, nearest ramp entry
// for every retained pixel. All partial coverage stays in the source.
function pack(part, palette, size, extent, align = 0.5, threshold = 0.45) {
  const { width: w, height: h, data } = part
  const scale = extent / Math.max(w, h)
  const width = Math.round(w * scale),
    height = Math.round(h * scale)
  const result = new PNG({ width: size, height: size })
  const left = Math.round((size - width) / 2),
    top = Math.round((size - height - 4) * align) + 2
  const bins = new Float32Array(size * size * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const a = data[i + 3] / 255
      if (a < 0.3) continue
      const j = ((top + Math.floor((y * height) / h)) * size + left + Math.floor((x * width) / w)) * 4
      bins[j] += a * data[i]
      bins[j + 1] += a * data[i + 1]
      bins[j + 2] += a * data[i + 2]
      bins[j + 3] += a
    }
  for (let j = 0; j < bins.length; j += 4) {
    const a = bins[j + 3]
    if ((a * width * height) / (w * h) < threshold) continue
    let best = Infinity
    for (const rgb of palette) {
      const d = (rgb[0] - bins[j] / a) ** 2 + (rgb[1] - bins[j + 1] / a) ** 2 + (rgb[2] - bins[j + 2] / a) ** 2
      if (d < best) {
        best = d
        result.data.set(rgb, j)
      }
    }
    result.data[j + 3] = 255
  }
  return result
}
function sheet(frames, cols, size) {
  const art = new PNG({ width: size * cols, height: size * Math.ceil(frames.length / cols) })
  frames.forEach((frame, i) => PNG.bitblt(frame, art, 0, 0, size, size, (i % cols) * size, Math.floor(i / cols) * size))
  return art
}
const five = ['fire', 'shock', 'cold', 'acid', 'slash']
const concepts = read('directions', 3, 5).map((part, i) => pack(part, colors(five[Math.floor(i / 3)]), 96, 88))
save(root + '/directions.png', sheet(concepts, 3, 96))

// Largest painted dimension of each frame. Retain the author's small
// anticipation poses and pin upright eruptions to their shared ground line.
const extents = {
  fire: [25, 48, 82, 90, 90, 73, 78, 87, 52],
  shock: [20, 52, 84, 92, 86, 87, 83, 91, 67],
  cold: [28, 49, 71, 90, 87, 90, 86, 87, 84],
  acid: [25, 53, 72, 84, 89, 90, 82, 63, 90],
  slash: [23, 55, 80, 89, 81, 79, 64, 76, 53],
  blunt: [35, 59, 75, 90, 88, 77, 84, 53, 76],
  pierce: [23, 55, 78, 92, 81, 67, 48, 60, 78],
  poison: [30, 61, 75, 87, 83, 70, 62, 69, 55],
  magic: [22, 47, 70, 91, 92, 75, 73, 43, 61],
  untyped: [19, 39, 58, 79, 86, 86, 52, 55, 62],
  feedback: [86, 76, 83, 76, 85, 87, 67, 68, 64],
}
const size = 96
const atlas = []
for (const [name, extent] of Object.entries(extents)) {
  const parts = read(name, 3, 3)
  const frames = parts.map((p, i) => {
    const floor = name === 'fire' || name === 'cold' || name === 'acid'
    const align = floor && i !== 8 && !(name === 'acid' && (i === 0 || i === 7)) ? 1 : 0.5
    const frame = pack(p, colors(name), size, extent[i], align)
    if (!frame.data.some((v, j) => j % 4 === 3 && v)) throw Error('Empty frame ' + name + ' ' + i)
    return frame
  })
  mkdirSync(join(root, 'frames', name), { recursive: true })
  frames.forEach((f, i) => save(join(root, 'frames', name, i + 1 + '.png'), f))
  atlas.push(...frames)
}
const atlasPNG = sheet(atlas, 9, size)
save(join(root, 'library.png'), atlasPNG)
if (check || process.argv.includes('--install')) save('apps/web/src/assets/combat-vfx.png', atlasPNG)
