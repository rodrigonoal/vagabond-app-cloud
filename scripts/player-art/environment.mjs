// Additional illustrated masters for the table. Use the same offline packer and
// staging convention as illustrated.mjs, without character material overrides.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { root, sha } from './archive.mjs'

const source = join(root, 'docs/sprite-studies/production/environment/illustrated')
const stage = join(root, 'test-results-art/candidates/environment')
const installed = join(root, 'apps/web/public/environment')
const mode = process.argv[2]
const out = mode === '--install' ? installed : stage
mkdirSync(out, { recursive: true })
const manifest = {}
function save(name, bytes) {
  if (mode === '--check' && !readFileSync(join(installed, name)).equals(bytes))
    throw Error('Outdated plate ' + name)
  writeFileSync(join(out, name), bytes)
}
function master(sheet) {
  const bytes = readFileSync(join(source, sheet + '.png'))
  const brief = readFileSync(join(source, sheet + '.md'), 'utf8').replaceAll('\r','')
  manifest[sheet] = { source: sha(bytes), prompt: sha(brief), plates: {} }
  return bytes
}
function plate(sheet, name, png) {
  const bytes = PNG.sync.write(png)
  manifest[sheet].plates[name] = { width: png.width, height: png.height, sha: sha(bytes) }
  save(name + '.png', bytes)
}

// Sample isolated opaque swatches at their logical resolution. Feather only
// the outer four pixels into their opposite partners for an exact wrap.
function surfaces(sheet, names, columns) {
  const original = PNG.sync.read(master(sheet))
  const w = original.width / columns, h = original.height / (names.length / columns)
  const side = 96
  names.forEach((name, i) => {
    const png = new PNG({ width: side, height: side })
    const { data } = png
    const size = Math.floor(Math.min(w, h)) - 12
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const col = Math.floor((i % columns + .5) * w + ((x + .5) / side - .5) * size)
      const row = Math.floor((Math.floor(i / columns) + .5) * h + ((y + .5) / side - .5) * size)
      const from = (row * original.width + col) * 4
      if (original.data[from+3] !== 255) throw Error('Transparent ground ' + name)
      original.data.copy(data, (y * side + x) * 4, from, from + 4)
    }
    for (const step of [1, side]) for (let line = 0; line < side; line++) {
      for (let edge = 0; edge < 4; edge++) {
        const a = 4 * (line * side / step + edge * step)
        const b = 4 * (line * side / step + (side - edge - 1) * step)
        for (let c = 0; c < 3; c++) {
          const delta = (data[b+c] - data[a+c]) * (4 - edge) / 8
          data[a+c] = Math.round(data[a+c] + delta)
          data[b+c] = Math.round(data[b+c] - delta)
        }
      }
    }
    plate(sheet, name, png)
  })
}
surfaces('meadow', ['grass', 'dirt'], 2)
save('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'))
