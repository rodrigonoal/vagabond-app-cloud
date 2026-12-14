import fs from 'node:fs'
import sharp from 'sharp'
import { asset } from './catalog.mjs'
const manifest = JSON.parse(fs.readFileSync('docs/bestiary/manifest.json'))
for (const batch of process.argv.slice(2)) {
  const ids = [...new Set(manifest.filter((r) => r.batch === batch && r.fit.key).map((r) => r.fit.key))]
  if (!ids.length) continue
  const size = 180,
    columns = Math.min(6, ids.length)
  const cells = []
  for (const [i, id] of ids.entries()) {
    const tile = await sharp(asset(id))
      .resize(size - 10, size - 30, { fit: 'contain', background: '#0000' })
      .toBuffer()
    const top = Math.floor(i / columns) * size,
      left = (i % columns) * size
    cells.push(
      { input: tile, top: top + 4, left: left + 5 },
      {
        input: Buffer.from(
          '<svg width="180" height="22"><text x="90" y="16" font-family="Arial" font-size="12" text-anchor="middle" fill="#dbd6e5">' +
            id +
            '</text></svg>'
        ),
        left,
        top: top + size - 24,
      }
    )
  }
  await sharp({
    create: {
      width: columns * size,
      height: size * Math.ceil(ids.length / columns),
      channels: 3,
      background: '#333147',
    },
  })
    .composite(cells)
    .png({ palette: true, colours: 256 })
    .toFile('docs/bestiary/' + batch + '-art.png')
}
