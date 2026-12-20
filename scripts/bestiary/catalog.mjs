import fs from 'node:fs'
import sharp from 'sharp'
import {
  profiles,
  figures,
  encounters,
  creatureVariants,
  gmCreatureFootprint,
  gmPrintFootprint,
  gmProfileSize,
} from '../bestiary-data.mjs'
import { anatomy, batches, batchOf, fit, replacements, corrections } from './plan.mjs'
export const inventory = JSON.parse(fs.readFileSync('scripts/bestiary/inventory.json'))
export const sources = new Map(),
  plates = new Map()
for (const [sheet, group] of Object.entries(inventory)) {
  group.forEach((names, i) => {
    const [key, ...ids] = names.split(' ')
    if (sheet === 'portraits') sources.set(key, { ancestry: ids[0] })
    else
      for (const id of [key, ...ids])
        sources.set(id, { sheet, slot: i + 1, key, anatomy: anatomy[sheet].split('|')[i] })
  })
}
for (const [id, s] of sources) if (s.key) plates.set(id, s)
for (const [sheet, group] of Object.entries(replacements))
  group.forEach((row, i) => {
    if (!row) return // superseded slot
    const [names, note] = row.split('|'),
      ids = names.split(' ')
    for (const id of ids) {
      if (!profiles.has(id)) throw Error(id)
      plates.set(id, { sheet, slot: i + 1, key: ids[0], anatomy: note })
    }
  })
// A shared plate can remain in use after its former namesake gets new art.
// Give the surviving group its own file so extraction order cannot overwrite it.
const renamed = new Map()
for (const [id, source] of plates) {
  const owner = plates.get(source.key)
  if (owner?.sheet === source.sheet && owner.slot === source.slot) continue
  const key = renamed.get(source.key) ?? id
  renamed.set(source.key, key)
  plates.set(id, { ...source, key })
}
export const asset = (key) => 'apps/web/public/miniatures/' + key + '.webp'
const docs = 'docs/bestiary/'
const detail = (id, variant = 0) => {
  const enemy = { profileId: id, variant },
    f = gmCreatureFootprint(enemy)
  return { size: gmProfileSize(enemy), width: f.width, height: f.height, pattern: gmPrintFootprint(f) }
}
export async function register() {
  const approved = fs
    .readFileSync(docs + 'reviewed.txt', 'utf8')
    .trim()
    .split(/\s+/)
  const manifest = [],
    index = {}
  // The winter adventure has its own plates and titio-fit.json.
  const bestiary = [...profiles].filter(([, profile]) => profile.source !== 'titio')
  if (bestiary.length !== sources.size || bestiary.length !== figures.size) throw Error('Update source inventory')
  for (const [id, p] of bestiary) {
    const batch = batchOf(p),
      original = sources.get(id),
      plate = plates.get(id),
      figure = figures.get(id)
    const wait = corrections.includes(id) && (!plate || !replacements[plate.sheet])
    const ready = plate ? fs.existsSync(asset(plate.key)) && !wait : !wait
    const body =
      plate?.anatomy ??
      [
        figure.portrait.ancestry,
        figure.portrait.appearance.outfit,
        figure.portrait.armor,
        figure.portrait.right,
        figure.portrait.left,
        figure.helm ? 'helmet' : '',
      ]
        .filter(Boolean)
        .join(', ')
    const tactical = detail(id),
      variants = creatureVariants(encounters.get(id))
        .slice(1)
        .map((_, i) => detail(id, i + 1))
    const { size, width, height } = tactical
    const [scale, x = 0, y = 0] =
      fit[id] ??
      (size === 'small'
        ? [0.84, 0, 0.03]
        : width > height
          ? [0.985]
          : width >= 3
            ? [0.98]
            : width === 2
              ? [0.965]
              : [0.95])
    const registration = { scale, ...(x && { x }), ...(y && { y }) }
    const verified = approved.includes(batch)
    if (verified && !ready) throw Error('Missing art for ' + id)
    let native
    if (ready && plate) {
      const meta = await sharp(asset(plate.key)).metadata()
      native = [meta.width, meta.height]
      if (!meta.hasAlpha || (meta.width < 90 && meta.height < 90)) throw Error('Bad asset ' + id)
      registration.key = plate.key
    }
    index[id] = registration
    for (const [i, variant] of variants.entries()) {
      const key = id + '/' + (i + 1)
      variant.fit = variant.size === size ? registration : { ...registration, scale: fit[key]?.[0] ?? 0.95, y: 0 }
      index[key] = variant.fit
    }
    manifest.push({
      id,
      name: p.name,
      original: p.original,
      family: p.type,
      batch,
      description: p.overview?.en ?? p.description ?? p.original + ' — ' + body,
      anatomy: wait ? 'Correction pending' : body,
      tactical,
      ...(variants.length && { variants }),
      existing: original,
      required: wait ? 'Dedicated silhouette' : (plate ?? figure),
      production: ready
        ? 'processed'
        : plate && fs.existsSync('test-results-art/' + plate.sheet + '.png')
          ? 'generated'
          : 'pending',
      integration: ready ? 'integrated' : 'pending',
      validation: verified ? 'approved' : wait ? 'requires correction' : 'pending',
      ...(native && { native }),
      fit: registration,
    })
  }
  const order = Object.keys(batches)
  manifest.sort((a, b) => order.indexOf(a.batch) - order.indexOf(b.batch) || a.id.localeCompare(b.id))
  for (let b of order) {
    const rows = manifest.filter((r) => r.batch === b)
    console.log(
      b,
      rows.length,
      rows.filter((r) => r.integration === 'integrated').length,
      rows.filter((r) => r.validation === 'approved').length
    )
  }
  fs.writeFileSync(docs + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n')
  fs.writeFileSync(
    'apps/web/src/art/creature-fit.json',
    '{\n' +
      Object.entries(index)
        .map(([id, f]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(f))
        .join(',\n') +
      '\n}\n'
  )
}
if (process.argv[1]?.endsWith('catalog.mjs')) await register()
