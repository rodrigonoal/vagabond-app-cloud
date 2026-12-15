import { segment } from './segment.mjs'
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
