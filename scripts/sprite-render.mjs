import { build } from 'esbuild'
import { resolve } from 'node:path'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
export const out =
  process.env.ART_REVIEW ||
  (process.argv[1]?.endsWith('appearance-review.mjs')
    ? 'docs/appearance-review'
    : 'test-results-art/registration/after')
mkdirSync(out, { recursive: true })
const art = process.env.ART_SOURCE || 'apps/web/src/art'
const result = await build({
  stdin: {
    contents: `
 export * from './${art}/fitting'
 export * from './${art}/miniature'
 ${existsSync(art + '/carry.ts') ? "export { stances } from './" + art + "/carry'" : ''}
 export * from './${art}/pixels'
 ${existsSync(art + '/garment-accents.ts') ? "export * from './" + art + "/garment-accents'" : ''}
 export * from '@vagabond/domain/appearance'
`,
    resolveDir: process.cwd(),
  },
  // A historical renderer must use its matching option lists and defaults.
  alias: process.env.ART_APPEARANCE ? { '@vagabond/domain/appearance': resolve(process.env.ART_APPEARANCE) } : {},
  loader: { '.txt': 'text' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const renderer = await import(
  'data:text/javascript;base64,' +
    Buffer.from(result.outputFiles[0].text + '\n//# sourceURL=sprite-bundle.mjs').toString('base64')
)
// Earlier review sources predate the extension above the head.
export const api = { headroom: 0, portraitHeight: 96, ...renderer }
const { miniature, pixels } = api
const size = 96
export const loadouts = [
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
// Historic contact sheets and pair deltas use a central 96 px window.
// Use renderFrame for the full native silhouette, including wing overhang.
export function render(p, east = false, observe) {
  return renderFrame(p, east, observe, size)
}
export function renderFrame(p, east = false, observe, size = api.nativeSize(p)) {
  const grid = new Uint32Array(size * api.portraitHeight)
  const ctx = {
    canvas: { width: size, height: api.portraitHeight },
    fillStyle: '',
    clearRect() {},
    fillRect(x, y) {
      if (!rgb.has(this.fillStyle)) rgb.set(this.fillStyle, parseInt(this.fillStyle.slice(1), 16))
      grid[y * size + x] = rgb.get(this.fillStyle)
    },
  }
  const brush = pixels(ctx, observe?.pixel)
  if (observe) Object.assign(brush, observe)
  miniature(brush, p)
  brush.finish(east)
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
export function sheet(file, rows, scale = 1, size = 96) {
  const tileHeight = rows[0][0] instanceof Uint32Array ? rows[0][0].length / size : api.portraitHeight
  if (rows.some((row) => row.length !== rows[0].length)) throw Error('Uneven contact sheet ' + file)
  const width = size * rows[0].length * scale,
    height = tileHeight * rows.length * scale,
    stride = width * 3 + 1
  const buffer = Buffer.alloc(stride * height)
  rows.forEach((row, j) =>
    row.forEach((p, i) => {
      const grid = p instanceof Uint32Array ? p : render(p)
      grid.forEach((color, k) => {
        const x = k % size,
          y = Math.floor(k / size)
        for (let dx = 0; dx < scale; dx++)
          for (let dy = 0; dy < scale; dy++)
            buffer.writeUIntBE(
              color || ((i + j) % 2 ? 0xa9bbc0 : 0x70858f),
              stride * ((j * tileHeight + y) * scale + dy) + 1 + 3 * ((i * size + x) * scale + dx),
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
