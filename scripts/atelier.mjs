import { api, render, renderFrame, sheet, out } from './sprite-render.mjs'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
const ids = process.argv.slice(2)
const genders = ['masculine', 'feminine']
const spec = {
  goblin: { dye: 'coal', fabric: 'pine' },
  orc: { skin: 'umber', dye: 'chestnut', fabric: 'walnut' },
  draken: { skin: 'honey', dye: 'ginger', hornColor: 'walnut', fabric: 'rust' },
  'spark-kindled': { skin: 'sand', dye: 'midnight', detail: 'eyepatch', fabric: 'pine' },
  elf: { skin: 'sand', dye: 'sun', eyes: 'moss', fabric: 'crimson' },
}
const blank = new Uint32Array(96 * api.portraitHeight)
const pad = (a, n) => a.concat(Array(n - a.length).fill(blank))
const make = (ancestry, gender) => {
  const identity = { ancestry, gender }
  const { options: o, defaults } = api.catalog(identity)
  const pose = (hair, outfit, changes = {}, gear = {}, east = false) =>
    render(
      {
        ...identity,
        ...gear,
        appearance: { ...defaults, detail: 'plain', beard: 'none', hair, outfit, ...changes },
      },
      east
    )
  const contrast = {
    skin: o.skin[0],
    dye: o.dye.find((v) => ['jade', 'copper', 'sun', 'indigo'].includes(v) && v !== o.skin[0]) || o.dye[0],
    fabric: 'teal',
  }
  const hasExtra = o.outfit.length > 7
  const ref = hasExtra ? spec[ancestry] : contrast
  const cuts = o.hair.map((h) => pose(h, o.outfit[hasExtra ? 7 : 1], ref))
  const clothes = o.outfit.map((b, i) =>
    pose(o.hair[i % o.hair.length], b, { ...contrast, fabric: i % 2 ? 'plum' : 'teal' })
  )
  const kits = [
    { right: 'sword', left: 'shield' },
    { right: 'bow', both: true },
    { right: 'staff', both: true },
    { left: 'sword' },
    { right: 'axe', both: true },
    { right: 'knife' },
    { right: 'sword', left: 'shield' },
    { right: 'staff' },
  ]
  const grips = o.outfit.map((b, i) =>
    pose(o.hair[(i + 2) % o.hair.length], b, { ...contrast, fabric: 'indigo' }, kits[i], true)
  )
  const mixed = o.hair.map((h, i) =>
    pose(h, o.outfit[i % 4], {
      skin: o.skin.at(-1),
      dye: o.dye.at(-1),
      fabric: 'sun',
      detail: o.detail[i % o.detail.length],
      beard: o.beard[(i + 1) % o.beard.length],
    })
  )
  const extra = o.detail.map((d) => pose(o.hair.at(-1), o.outfit[1], { ...ref, detail: d }))
  const costumes = o.outfit.map((b) => pose(o.hair.at(-1), b, ref))
  const all = o.hair.map((h, i) =>
    pad(
      o.outfit.map((b, j) => pose(h, b, (i + j) % 2 ? ref : contrast)),
      8
    )
  )
  const trials = Array.from({ length: 8 }, (_, j) =>
    render(
      { ...identity, ...kits[j], appearance: api.randomAppearance(identity, 2028 + j * 19) },
      j % 2 === 0
    )
  )
  return { cuts, clothes, grips, mixed, extra, costumes, all, trials }
}
function rows(id) {
  const halves = genders.map((g) => make(id, g))
  const n = Math.max(...halves.map((v) => v.cuts.length))
  return {
    all: halves.flatMap((v) => v.all),
    faces: halves.map((v) => pad(v.cuts, n)),
    outfits: halves.flatMap((v) => [pad(v.clothes, 8), pad(v.grips, 8)]),
    details: halves.flatMap((v) => [pad(v.mixed, 6), pad(v.extra, 6)]),
    review: halves.flatMap((v) => [
      pad(v.cuts.concat(v.clothes.slice(4, 7)), 9),
      pad(v.costumes, 9),
      pad(v.grips, 9),
      pad(v.trials, 9),
    ]),
  }
}
if (ids.length) {
  for (const id of ids) {
    if (!process.env.UPDATE_REGISTRATION) {
      const r = rows(id)
      mkdirSync(out + '/' + id, { recursive: true })
      for (const [key, grid] of Object.entries(r))
        sheet(id + '/' + key, grid, key === 'faces' || key === 'outfits' ? 2 : 1)
    } else {
      const file = 'docs/registration/cases/' + id + '.json'
      const legacy = JSON.parse(readFileSync(file))
      const inputs = JSON.parse(gunzipSync(readFileSync(file + '.gz')))
      if (createHash('sha256').update(JSON.stringify(inputs)).digest('hex') !== legacy.inputSha256)
        throw Error('Legacy cases changed')
      for (const [key, list] of Object.entries(inputs))
        legacy.selection[key] = list.map((p) =>
          createHash('sha256').update(renderFrame(p)).update(renderFrame(p, true)).digest('hex').slice(0, 20)
        )
      writeFileSync(file, JSON.stringify(legacy, null, 2) + '\n')
    }
  }
} else {
  const all = Object.keys(api.collections)
  for (const [i, key] of ['cuts', 'clothes'].entries()) {
    const full = all.map((id) =>
      genders.flatMap((g) => {
        const a = make(id, g)[key]
        return i === 0 ? pad(a, 6) : [...a.slice(0, 1), ...a.slice(4, 7), a.at(-1), a[2]]
      })
    )
    sheet('collection-' + key, full)
  }
}
