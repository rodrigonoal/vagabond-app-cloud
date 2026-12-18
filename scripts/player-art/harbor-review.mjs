// Render the shipped JSON through the production brush in both directions.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { PNG } from 'pngjs'
import { root, sources } from './archive.mjs'
import './harbor.mjs'

const bundle = await build({
  stdin: {
    resolveDir: root,
    contents: `
      export * from './apps/web/src/art/harbor-portraits'
      export * from './apps/web/src/art/pixels'
    `,
  },
  bundle: true,
  format: 'esm',
  write: false,
})
const { harborPortrait, pixels, headroom, portraitHeight: height } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const width = 96
function render(key, east) {
  const rgba = Buffer.alloc(width * height * 4)
  const ctx = {
    canvas: { width, height },
    clearRect() {},
    fillRect(x, y) {
      assert.match(this.fillStyle, /^#[0-9a-f]{6}$/i)
      const offset = (y * width + x) * 4
      rgba.writeUIntBE(parseInt(this.fillStyle.slice(1), 16), offset, 3)
      rgba[offset + 3] = 255
    },
  }
  const brush = pixels(ctx)
  harborPortrait(brush, key)
  const bounds = brush.finish(east)
  assert(bounds.left > 0 && bounds.right < width && bounds.top > 0)
  assert.equal(bounds.bottom, headroom + 92)
  return rgba
}

const keys = ['captain', 'whiskers', 'priest', 'host']
const sheet = new PNG({ width: keys.length * width * 3, height: height * 6 })
sheet.data.fill(Buffer.from('e1e9edff', 'hex'))
keys.forEach((key, index) => {
  const west = render(key, false), east = render(key, true)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    assert.equal(west.readUInt32BE(4 * (y * width + x)), east.readUInt32BE(4 * ((y + 1) * width - 1 - x)))
  }
  function show(frame, scale, left, top) {
    for (let y = 0; y < height * scale; y++) for (let x = 0; x < width * scale; x++) {
      const src = 4 * (Math.floor((y + 0.5) / scale) * width + Math.floor((x + 0.5) / scale))
      const dst = 4 * ((top + y) * sheet.width + left + x)
      if (frame[src + 3]) frame.copy(sheet.data, dst, src, src + 4)
    }
  }
  const left = index * width * 3
  show(west, 0.5, left + 96, 0)
  show(east, 0.5, left + 144, 0)
  show(west, 1, left + 48, 60)
  show(east, 1, left + 144, 60)
  show(west, 2, left + 48, 180)
  show(east, 2, left + 48, 420)
})
writeFileSync(join(sources, '../harbor/review.png'), PNG.sync.write(sheet))
