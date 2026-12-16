// Repack only the separately illustrated map facings. Originals remain untouched.
import { segment } from './segment.mjs'
import fs from 'node:fs'
import sharp from 'sharp'

const production = 'docs/sprite-studies/production/monster-directions'
const groups = {
  deep: ['sea-serpent', 'purple-worm', 'slug-giant'],
  predators: ['shark-megalodon', 'shark-great-white', 'whale-killer', 'whale-blue'],
  reptiles: ['alligator-crocodile', 'alligator-crocodile-giant', 'snake-giant-poisonous', 'snake-giant-constrictor'],
  'predatory-turns': ['dragon-ancient', 'dragon-elder', 'zombie-dragon'],
  'flight-alpha': ['wyvern', 'quetzalcoatlus', 'roc', 'dragon-turtle'],
}
fs.mkdirSync('apps/web/public/miniatures/facings', { recursive: true })
const selected = process.argv.slice(2)
for (const [sheet, profiles] of Object.entries(groups)) {
  if (selected.length && !selected.includes(sheet)) continue
  const { data, info } = await sharp(production + '/masters/' + sheet + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const crop = segment(data, info.width, info.height, profiles.length * 2, profiles.length)
  for (const [row, facing] of ['north', 'south'].entries()) {
    for (const [i, id] of profiles.entries()) {
      if (id === 'shark-great-white' && facing === 'south') continue
      const slot = row * profiles.length + i + 1
      const path = 'apps/web/public/miniatures/facings/' + id + '-' + facing + '.webp'
      const out = await crop(slot).webp({ lossless: true }).toFile(path)
      console.log(path, out.width, out.height)
    }
  }
}

// The isolated, stern south pose supersedes the smiling atlas slot.
if (!selected.length || selected.includes('predators')) {
  const { data, info } = await sharp(production + '/masters/shark.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const face = segment(data, info.width, info.height, 1, 1)(1)
  await face.webp({ lossless: true }).toFile('apps/web/public/miniatures/facings/shark-great-white-south.webp')
}
// The age-specific sheets have one side view above two turns. Sort the
// lower pair by column, independent of the vertical position of their tails.
for (const [sheet, ids] of [
  ['predatory-sides', ['dragon-ancient', 'dragon-elder', 'zombie-dragon']],
  ['hatchling-wild', ['dragon-hatchling']],
  ['young-wild', ['dragon-young']],
]) {
  if (selected.length && !selected.includes(sheet)) continue
  const { data, info } = await sharp(production + '/masters/' + sheet + '.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const crop = segment(data, info.width, info.height, 3, 1)
  const side = ids.length === 3
  const slots = [1, 2, 3].map((slot) => crop(slot))
  // Both rear tails curl lower than the front claws. The connected
  // component order by vertical centre is side, front, rear.
  if (!side) [slots[1], slots[2]] = [slots[2], slots[1]]
  for (const [i, image] of slots.entries()) {
    const id = side ? ids[i] : ids[0]
    const facing = side ? 'west' : ['west', 'north', 'south'][i]
    await image.webp({ lossless: true }).toFile('apps/web/public/miniatures/facings/' + id + '-' + facing + '.webp')
  }
}
