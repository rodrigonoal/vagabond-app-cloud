// Run from the repository root. Read only the fixed baseline from Git.
// Old and new drawings occupy the same 96 × 120 native cell at the same scale.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { sha } from './archive.mjs'
const mode = process.argv[2] || 'west'
if (!['west', 'east', 'compare'].includes(mode)) throw Error('Use west, east or compare')
const east = mode === 'east'
const dir = join(out, 'catalog')
mkdirSync(dir, { recursive: true })
const order = Object.keys(api.collections)
const layout = {},
  blank = new Uint32Array(96 * api.portraitHeight)
let previous
if (mode === 'compare') {
  const path = 'test-results-art/entry'
  mkdirSync(path, { recursive: true })
  execFileSync('git', [
    'archive',
    '-o',
    path + '/baseline.tar',
    '1ce387f',
    'apps/web/src/art',
    'packages/domain/src/appearance.ts',
  ])
  execFileSync('tar', ['-xf', path + '/baseline.tar', '-C', path])
  process.env.ART_SOURCE = path + '/apps/web/src/art'
  process.env.ART_APPEARANCE = path + '/packages/domain/src/appearance.ts'
  previous = await import('../sprite-render.mjs?baseline')
  if (previous.api.portraitHeight !== api.portraitHeight) throw Error('Different cell sizes')
}
const poses = [
  { right: 'sword', left: 'shield' },
  { left: 'staff' },
  { right: 'axe', both: true },
  { right: 'bow', both: true },
]
function group(ancestry, kind, before, hornShape) {
  const source = before ? previous.api : api
  const row = []
  for (const gender of ['masculine', 'feminine']) {
    const p = { ancestry, gender }
    const { options: o, defaults } = source.catalog(p)
    const pick = (key, wish) => o[key].find((c) => c === wish) || o[key][0]
    const hair = pick('hair', o.hair[1])
    const choice = {
      ...defaults,
      ...(ancestry === 'draken' && { hornColor: 'ivory' }),
      beard: 'none',
      detail: 'plain',
      hair,
      dye: pick('dye', east ? 'pearl' : 'copper'),
      skin: pick('skin', east ? 'umber' : 'sand'),
      eyes: pick('eyes', east ? 'sun' : 'teal'),
      fabric: pick('fabric', east ? 'rose' : 'teal'),
    }
    function add(patch, i) {
      const appearance = { ...choice, ...patch }
      const gear = east ? poses[i % poses.length] : {}
      row.push({ ...p, ...gear, appearance })
    }
    if (kind === 'defaults') row.push({ ...p, appearance: defaults })
    if (kind === 'horns')
      for (const [i, hair] of o.hair.entries())
        add({ hair, outfit: o.outfit[1], hornShape, hornColor: ['slate', 'ivory', 'jade', 'copper'][i % 4] }, i)
    if (kind === 'trim')
      for (const [i, outfit] of o.outfit.entries())
        add(
          {
            outfit,
            trimColor: east ? 'ice' : 'lime',
            fabric: 'coal',
            ...(ancestry === 'draken' && { spineColor: 'azure' }),
          },
          i
        )
    if (kind === 'heads') o.hair.slice(0, 4).forEach((hair, i) => add({ hair, outfit: o.outfit[1] }, i))
    if (kind === 'outfits') o.outfit.slice(0, 4).forEach((outfit, i) => add({ outfit, hair: o.hair[i] }, i))
    if (kind === 'armor')
      o.outfit.slice(4, 7).forEach((outfit, i) => add({ outfit, hair: o.hair[i + 1] }, i + 1))
    if (kind === 'extra')
      for (const hair of o.hair.slice(4))
        for (const [i, outfit] of [...o.outfit.slice(7), ...o.outfit.slice(4,7)].entries())
          add({ hair, outfit }, i)
    if (kind === 'trials')
      for (let i = 0; i < 4; i++)
        row.push({
          ...p,
          ...poses[i],
          appearance: source.randomAppearance(p, 82511 + (east ? 1543 : 0) + 97 * i),
        })
  }
  return row
}
const all = {}
function capture(key, rows) {
  const input = rows.map(({ before, cells }) => ({ before, cells }))
  all[key] = input
  const width = Math.max(...input.map((r) => r.cells.length))
  const pixels = input.map(({ before, cells }) => {
    const image = before ? previous.render : render
    const line = cells.map((p) => image(p, east))
    while (line.length < width) line.push(blank)
    return line
  })
  const name = mode + '-' + key
  sheet('catalog/' + name, pixels)
  layout[key] = { columns: width, rows: input.length, sha256: sha(readFileSync(join(dir, name + '.png'))) }
}
for (const kind of ['heads', 'outfits', 'armor', ...(previous ? [] : ['extra', 'trials', 'trim'])]) {
  const rows = []
  for (const id of order) {
    for (const before of previous ? [true, false] : [false]) {
      const cells = group(id, kind, before)
      if (cells.length) rows.push({ before, cells })
    }
  }
  capture(kind, rows)
}
if (!previous) {
  const starts = []
  for (let i = 0; i < order.length; i += 3)
    starts.push({ cells: order.slice(i, i + 3).flatMap((id) => group(id, 'defaults', false)) })
  capture('defaults', starts)
  capture(
    'horns',
    ['fiend', 'draken'].flatMap((ancestry) =>
      api.catalog({ ancestry }).options.hornShape.map((shape) => ({
        cells: group(ancestry, 'horns', false, shape),
      }))
    )
  )
}
const beardRows = []
for (const ancestry of order) {
  const p = { ancestry, gender: 'masculine' }
  const { options: o, defaults } = api.catalog(p)
  if (o.beard.length < 2) continue
  for (const [i, hair] of o.hair.entries())
    for (const before of previous ? [true, false] : [false]) {
      const source = before ? previous.api : api
      const { options, defaults: old } = source.catalog(p)
      const cells = options.beard.map((beard, j) => ({
        ...p,
        ...(east ? poses[(j + i) % 4] : {}),
        appearance: {
          ...(before ? old : defaults),
          skin: options.skin[0],
          eyes: 'teal',
          hair: options.hair[i] ?? old.hair,
          beard,
          detail: 'plain',
          outfit: options.outfit[east ? 4 + (i % 3) : i],
          dye: options.dye.includes('copper') ? 'copper' : options.dye[0],
          fabric: east ? 'rose' : 'teal',
        },
      }))
      beardRows.push({ before, cells })
    }
}
capture('beards', beardRows)
writeFileSync(join(dir, mode + '.json.gz'), gzipSync(JSON.stringify(all)))
writeFileSync(join(dir, mode + '.json'), JSON.stringify({ order, mode, layout }, null, 2) + '\n')
console.log(
  mode,
  order.length,
  'ancestries',
  Object.values(all)
    .flat()
    .reduce((total, r) => total + r.cells.length, 0),
  'cells'
)
