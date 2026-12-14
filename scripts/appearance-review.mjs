// Run from the repository root with node scripts/appearance-review.mjs [ancestry ...]
import { checkAppearance } from './check-appearance.mjs'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
const out = process.env.ART_REVIEW || 'docs/appearance-review'
mkdirSync(out, { recursive: true })
const result = await build({
  stdin: {
    contents: `
 export * from './apps/web/src/art/fitting'
 export * from './apps/web/src/art/miniature'
 export * from './apps/web/src/art/pixels'
 export * from '@vagabond/domain/appearance'
`,
    resolveDir: process.cwd(),
  },
  loader: { '.txt': 'text' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const api = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
)
const { catalog, collections, randomAppearance, miniature, pixels } = api
const size = 96
const loadouts = [
  {},
  { right: 'sword', left: 'shield' },
  { right: 'bow', both: true },
  { right: 'staff', both: true },
  { armor: 'heavy', left: 'shield', right: 'sword' },
  { armor: 'light', right: 'knife' },
  { armor: 'medium', right: 'axe', both: true },
  { left: 'sword', right: 'shield' },
]
const rgb = new Map()
function render(p) {
  const grid = new Uint32Array(size * size)
  const ctx = {
    canvas: { width: size, height: size },
    fillStyle: '',
    clearRect() {},
    fillRect(x, y) {
      if (!rgb.has(this.fillStyle)) rgb.set(this.fillStyle, parseInt(this.fillStyle.slice(1), 16))
      grid[y * size + x] = rgb.get(this.fillStyle)
    },
  }
  const brush = pixels(ctx)
  miniature(brush, p)
  brush.finish()
  return grid
}
function u32(n) {
  const data = Buffer.alloc(4)
  data.writeUInt32BE(n)
  return data
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  return Buffer.concat([u32(data.length), body, u32(crc32(body))])
}
function sheet(file, rows) {
  const width = size * 8,
    height = size * rows.length,
    stride = width * 3 + 1
  const buffer = Buffer.alloc(stride * height)
  rows.forEach((row, j) =>
    row.forEach((p, i) => {
      const grid = render(p)
      grid.forEach((color, k) => {
        const x = k % size,
          y = Math.floor(k / size)
        buffer.writeUIntBE(
          color || ((i + j) % 2 ? 0xa9bbc0 : 0x70858f),
          stride * (j * size + y) + 1 + 3 * (i * size + x),
          3
        )
      })
    })
  )
  writeFileSync(
    out + '/' + file + '.png',
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([u32(width), u32(height), Buffer.from([8, 2, 0, 0, 0])])),
      chunk('IDAT', deflateSync(buffer)),
      chunk('IEND', Buffer.alloc(0)),
    ])
  )
}
const ids = process.argv.slice(2)
for (const ancestry of ids.length ? ids : Object.keys(collections)) {
  const rows = [],
    stress = []
  const bases = ['masculine', 'feminine'].map((gender) => ({ ancestry, gender }))
  const { options } = catalog(bases[0])
  const each = (fn) => Array.from({ length: 8 }, (_, i) => fn(i))
  const base = (i, patch = {}, gear = {}) => {
    const p = bases[Number(i >= 4)]
    return { ...p, ...gear, appearance: { ...catalog(p).defaults, beard: 'none', detail: 'plain', ...patch } }
  }
  const style = (i) => catalog(bases[Number(i >= 4)]).options.hair[i % 4]
  rows.push(
    each((i) => base(i, { hair: style(i) })),
    each((i) => base(i, { outfit: options.outfit[i % 4] }))
  )
  if (options.beard.length > 1) {
    for (const hair of options.hair)
      rows.push(each((i) => base(0, { hair, beard: options.beard[i % 5], outfit: options.outfit[i % 4] })))
  }
  for (let d = 0; d < options.detail.length; d += 4)
    rows.push(each((i) => base(i, { detail: options.detail[(d + (i % 4)) % options.detail.length] })))
  rows.push(
    each((i) =>
      base(i, { hair: style(i), eyes: 'rose', fabric: 'azure', skin: options.skin.at(-1), dye: options.dye.at(-1) })
    )
  )
  for (const start of [0, 4]) rows.push(each((i) => base(start, { hair: style(start + (i % 4)) }, loadouts[i])))
  for (let j = 0; j < 8; j++)
    stress.push(
      each((i) => {
        const p = bases[(i + j) % 2]
        return { ...p, ...loadouts[(2 * j + i) % 8], appearance: randomAppearance(p, 87 + j * 8 + i) }
      })
    )
  sheet(ancestry, rows)
  sheet(ancestry + '-stress', stress)
  if (checkAppearance(api, ancestry, loadouts)) process.exitCode = 1
}
