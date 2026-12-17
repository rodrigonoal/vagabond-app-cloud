// Offline conversion of illustrated monster sheet cells. Never executed in the browser.
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync } from 'node:fs'

pack('impacts', 40, 40, [['impacts', 3, 3]])
const metadata = JSON.parse(readFileSync('docs/sprite-studies/production/combat/catalog/layout.json'))
const legacy = [
  ['prototype', 2, 2],
  [
    'families',
    4,
    4,
    [
      [0, 323, 622, 913, 1254],
      [0, 325, 626, 905, 1254],
      [0, 331, 619, 905, 1254],
      [0, 303, 618, 925, 1254],
    ],
  ],
  ['special', 4, 3],
  ['mythic', 4, 4],
  ['distinct', 4, 3],
]
const sources = metadata.sheets.map((sheet, i) => {
  const { ids } = JSON.parse(readFileSync('docs/sprite-studies/production/combat/catalog/' + i + '.json'))
  if (ids.join() !== sheet.join()) throw Error('Wrong order on sheet ' + i)
  return ['catalog/' + i, 4, 4]
})
pack('remains', 80, 48, [...legacy, ...sources], metadata.plates)

function gutters(data, w, h, start, end, rows, vertical) {
  const extent = vertical ? h : w
  const lines = [0]
  for (let k = 1; k < rows; k++) {
    let best = Infinity,
      at
    const center = (k * extent) / rows
    for (let i = Math.floor(center - (extent / rows) * 0.31); i < center + (extent / rows) * 0.31; i++) {
      let ink = 0
      for (let j = start; j < end; j++) if (data[4 * (vertical ? i * w + j : j * w + i) + 3] >= 170) ink++
      const cost = ink * extent + Math.abs(center - i)
      if (cost < best) {
        best = cost
        at = i
      }
    }
    lines.push(at)
  }
  return [...lines, extent]
}
function pack(name, width, height, sources, plates) {
  const count = sources.reduce((n, [, cols, rows]) => n + cols * rows, 0)
  const columns = plates ? 16 : 1
  const atlas = new PNG({ width: width * columns, height: Math.ceil((plates?.length ?? count) / columns) * height })
  const indices = plates && new Map(plates.map((v, i) => [v, i]))
  let slot = 0
  for (const [sheet, cols, rows, cuts] of sources) {
    const img = PNG.sync.read(readFileSync('docs/sprite-studies/production/combat/' + sheet + '.png'))
    const { data, width: w, height: h } = img
    const ys = gutters(data, w, h, 0, w, rows, true)
    const xs = cuts ?? ys.slice(1).map((end, i) => gutters(data, w, h, ys[i], end, cols, false))
    for (let cell = 0; cell < cols * rows; cell++, slot++) {
      const col = cell % cols,
        row = Math.floor(cell / cols)
      const index = indices ? indices.get(slot) : slot
      if (index === undefined) continue
      const x0 = xs[row][col],
        x1 = xs[row][col + 1],
        y0 = ys[row],
        y1 = ys[row + 1]
      let left = x1,
        top = y1,
        right = x0,
        bottom = y0
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          if (data[4 * (y * w + x) + 3] < 180) continue
          left = Math.min(x, left)
          top = Math.min(y, top)
          right = Math.max(x, right)
          bottom = Math.max(y, bottom)
        }
      if (right <= left || bottom <= top) throw Error('Empty cell ' + sheet + ' ' + cell)
      if (left <= x0 || right >= x1 - 1 || top <= y0 || bottom >= y1 - 1) console.warn('Check margins:', sheet, cell)
      const scale = Math.min(width / (right - left + 1), height / (bottom - top + 1))
      const dx = Math.round((width - (right - left + 1) * scale) / 2),
        dy = Math.round((height - (bottom - top + 1) * scale) / (name === 'impacts' ? 2 : 1))
      const bins = Array.from({ length: width * height }, () => [0, 0, 0, 0, 0])
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const px = dx + Math.floor((x - left) * scale),
            py = dy + Math.floor((y - top) * scale)
          if (px >= width || py >= height) continue
          const bin = bins[py * width + px],
            i = 4 * (y * w + x)
          bin[4]++
          if (data[i + 3] < 170) continue
          for (let j = 0; j < 3; j++) bin[j] += data[i + j]
          bin[3]++
        }
      bins.forEach(([r, g, b, n, total], i) => {
        if (n && n >= 0.36 * total)
          atlas.data.set(
            [r, g, b].map((c) => Math.min(255, Math.round(c / n / 8) * 8)).concat(255),
            4 *
              ((Math.floor(index / columns) * height + Math.floor(i / width)) * atlas.width +
                (index % columns) * width +
                (i % width)),
          )
      })
    }
  }
  const output = 'apps/web/src/assets/' + name + '.png'
  const result = PNG.sync.write(atlas)
  if (process.argv.includes('--check')) {
    if (!readFileSync(output).equals(result)) throw Error('Repack the illustrated remains')
  } else writeFileSync(output, result)
}
