import fs from 'node:fs'
import sharp from 'sharp'
import { segment } from './segment.mjs'

const plates = {
  revelers: ['doce', 'duende', 'quebra-nozes', 'homem-de-ferro', 'boneco', 'saco'],
  embrulhadora: ['embrulhadora'],
  abyss: ['rodolpho', null, 'bengala', 'geleia'],
}
const dest = 'apps/web/public/miniatures/titio'
fs.mkdirSync(dest, { recursive: true })
for (const [sheet, ids] of Object.entries(plates)) {
  const { data, info } = await sharp('docs/bestiary/titio/' + sheet + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const crop = segment(data, info.width, info.height, ids.length, Math.max(1, ids.length / 2))
  for (const [index, id] of ids.entries()) {
    if (!id) continue // Superseded six-arm illustration on the first sheet.
    const { width, height } = await crop(index + 1)
      .webp({ lossless: true, effort: 5 })
      .toFile(dest + '/' + id + '.webp')
    console.log(id, width, height)
  }
}
