import { audit } from './pose-audit.mjs'
import { api, render, sheet, out } from './sprite-render.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
const { catalog, collections, randomAppearance, palette } = api
const single =
  'sword knife axe hammer staff spear shield club crossbow gun fist bow focus instrument bottle whip sling'.split(
    ' '
  )
const double = 'sword hammer club axe spear staff bow crossbow gun'.split(' ')
const gear = [
  {},
  ...single.map((right) => ({ right })),
  ...single.map((left) => ({ left })),
  ...double.map((right) => ({ right, both: true })),
  { right: 'sword', left: 'shield' },
  { left: 'sword', right: 'shield' },
  ...['shield','focus','instrument'].map(right => ({right, both: true})),
]
const armor = [undefined, 'light', 'medium', 'heavy']
// Cover all pairs of factor values. Each row starts with a missing pair and
// chooses the remaining values by how many new pairs they cover.
function pairs(factors) {
  const axes = Object.keys(factors),
    values = Object.values(factors)
  assert(
    values.every((items) => items.length > 0 && items.length <= 64),
    'Pair keys reserve six bits per value'
  )
  const missing = new Set()
  const key = (a, i, b, j) => (a < b ? ((a * 64 + i) * 64 + b) * 64 + j : ((b * 64 + j) * 64 + a) * 64 + i)
  for (const [a, items] of values.entries())
    for (let b = a + 1; b < axes.length; b++)
      items.forEach((_, i) => values[b].forEach((_, j) => missing.add(key(a, i, b, j))))
  const rows = []
  while (missing.size) {
    const first = missing.values().next().value
    const row = new Map([
      [first >> 18, (first >> 12) & 63],
      [(first >> 6) & 63, first & 63],
    ])
    for (const [a, items] of values.entries())
      if (!row.has(a)) {
        let best = -1,
          pick
        for (let n = 0; n < items.length; n++) {
          const i = (n + rows.length) % items.length
          let score = 0
          for (const [b, j] of row) score += Number(missing.has(key(a, i, b, j)))
          if (score > best) {
            best = score
            pick = i
          }
        }
        row.set(a, pick)
      }
    for (const [a, i] of row) for (const [b, j] of row) if (a < b) missing.delete(key(a, i, b, j))
    rows.push(Object.fromEntries(axes.map((name, i) => [name, values[i][row.get(i)]])))
  }
  return rows
}
const lightness = (k) =>
  parseInt(palette[k][1].slice(1, 3), 16) * 0.3 +
  parseInt(palette[k][1].slice(3, 5), 16) * 0.6 +
  parseInt(palette[k][1].slice(5), 16) * 0.1
const shades = (items) => [...items].sort((a, b) => lightness(a) - lightness(b))
const ids = process.argv.slice(2)
for (const ancestry of ids.length ? ids : Object.keys(collections)) {
  mkdirSync(out + '/' + ancestry, { recursive: true })
  const generated = {},
    overview = [],
    details = []
  for (const gender of ['masculine', 'feminine']) {
    const base = { ancestry, gender },
      { options: o, defaults } = catalog(base)
    const make = (look = {}, kit = {}) => ({
      ...base,
      ...kit,
      appearance: { ...defaults, beard: 'none', detail: 'plain', ...look },
    })
    const add = (category, p) => (generated[gender + '-' + category] ??= []).push(p)
    for (const [i, hair] of o.hair.entries()) {
      for (const hornShape of o.hornShape?.slice(1) || []) {
        const look = { hair, hornShape }
        for (const outfit of o.outfit) add('horn-outfit', make({ ...look, outfit }))
        for (const beard of o.beard) add('horn-beard', make({ ...look, beard }))
        for (const detail of o.detail) add('horn-mark', make({ ...look, detail }))
        for (const equipment of gear) add('horn-grips', make(look, equipment))
      }
      const look = { hair }
      for (const outfit of o.outfit) add('outfit', make({ ...look, outfit }))
      for (const beard of o.beard) add('beard', make({ ...look, beard }))
      if (process.env.EXPANDED_REVIEW) {
        // Check each actual jaw against every collar, facial mark and hand pose.
        // Include alternative horn plates even when their jaw looks identical.
        for (const hornShape of o.hornShape ?? [undefined]) {
          const head = hornShape ? { hair, hornShape } : look
          if (o.tailStyle) {
            for (const outfit of o.outfit) {
              const tailless = { ...head, outfit, tailStyle: 'tailless' }
              for (const detail of o.detail) add('tailless-mark', make({ ...tailless, detail }))
              for (const kit of gear) add('tailless-grips', make(tailless, kit))
            }
          }
          for (const beard of o.beard.slice(1)) {
            for (const outfit of o.outfit)
              for (const detail of o.detail) add('jaw-outfit', make({ ...head, beard, outfit, detail }))
            for (const kit of gear) add('jaw-grips', make({ ...head, beard }, kit))
          }
        }
      }
      for (const detail of o.detail) add('mark', make({ ...look, detail }))
      for (const key of ['skin', 'dye', 'fabric', 'tailColor', 'trimColor', 'hornColor', 'spineColor', 'lightningColor'])
        for (const swatch of o[key] ?? []) add(key, make({ ...look, [key]: swatch }))
      for (const eyes of o.eyes) add('eyes', make({ ...look, eyes }))
      for (const dark of [true, false]) {
        const p = make({
          hair,
          skin: shades(o.skin).at(dark ? 0 : -1),
          dye: shades(o.dye).at(dark ? -1 : 0),
          fabric: dark ? 'sun' : 'indigo',
          outfit: o.outfit[i % o.outfit.length],
        })
        add('contrast', p)
      }
      const focus =
        ancestry === 'dwarf' && gender === 'masculine'
          ? make({
              hair,
              dye: 'pearl',
              fabric: 'copper',
              skin: 'honey',
              eyes: 'umber',
              outfit: 'vest',
              beard: 'moustache',
            })
          : make({
              hair,
              detail: o.detail.includes('scar') ? 'scar' : o.detail[1],
              outfit: o.outfit[i % o.outfit.length],
            })
      add('focus', focus)
      details.push(focus)
      overview.push(make({ hair, outfit: o.outfit[i] }))
    }
    for (const [i, outfit] of o.outfit.entries()) {
      const hair = o.hair[i % o.hair.length]
      for (const weight of armor) add('armor', make({ hair, outfit }, { armor: weight }))
      for (const equipment of gear) {
        add('grips', make({ hair, outfit }, equipment))
        for (const other of o.hair)
          if (other !== hair) add('other-grips', make({ hair: other, outfit }, equipment))
      }
    }
    for (const { equipment, weight, ...look } of pairs({ ...o, equipment: gear, weight: armor }))
      add('pairs', make(look, { ...equipment, armor: weight }))
    for (let i = 0; i < 256; i++)
      add(
        'seeded',
        make(randomAppearance(base, 2017 + i), { ...gear[(i * 7) % gear.length], armor: armor[i % 4] })
      )
  }
  const expanded = !!process.env.EXPANDED_REVIEW
  const compare = !expanded && !process.env.ART_SOURCE && !process.env.UPDATE_REGISTRATION
  const file = 'docs/registration/cases/' + ancestry + '.json'
  // Replay the original inputs verbatim, including older defaults and seeds.
  // Run the expanded catalog separately so it cannot change the frozen cases.
  const cases = expanded ? generated : JSON.parse(gunzipSync(readFileSync(file + '.gz')))
  const hashes = {}
  if (compare) {
    const { inputSha256, selection } = JSON.parse(readFileSync(file))
    assert.equal(
      createHash('sha256').update(JSON.stringify(cases)).digest('hex'),
      inputSha256,
      'Case drift: ' + ancestry
    )
    assert.deepEqual(Object.keys(cases), Object.keys(selection))
    for (const [name, items] of Object.entries(cases))
      assert.equal(items.length, selection[name].length, name)
  }
  const pad = (list, n) =>
    list.concat(
      Array.from({ length: (n - (list.length % n)) % n }, () => new Uint32Array(96 * api.portraitHeight))
    )
  let count = 0
  const errors = new Map()
  const group = (list, n) =>
    Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
  for (const [name, list] of Object.entries(cases)) {
    const grids = []
    for (const [index, p] of list.entries()) {
      const check = process.env.ART_SOURCE ? null : audit(p)
      const west = render(p, false, check?.observer),
        east = render(p, true)
      const digest = createHash('sha256').update(west).update(east).digest('hex').slice(0, 20)
      ;(hashes[name] ??= []).push(digest)
      if (!process.env.ART_SOURCE) {
        for (let i = 0; i < west.length; i++)
          if (west[i] !== east[i + 95 - 2 * (i % 96)])
            assert.fail(ancestry + ' ' + name + ' mirror ' + index + ' pixel ' + i)
        for (const error of check.finish()) {
          if (!errors.has(error)) errors.set(error, [name, index, 0])
          errors.get(error)[2]++
        }
      }
      grids.push(west, east)
      count++
    }
    if (!process.env.FAST_REVIEW)
      sheet(ancestry + '/' + name, group(pad(grids, Math.min(16, grids.length)), Math.min(16, grids.length)))
  }
  const rows = [...group(pad(overview, 8), 8), ...group(pad(details, 8), 8)]
  for (const gender of ['masculine', 'feminine']) {
    const by = (k) => cases[gender + '-' + k]
    rows.push(
      by('contrast').slice(0, 8),
      by('armor')
        .filter((_, i) => i % 2)
        .slice(0, 8),
      [1, 6, 40, 41, 42, 43, 44, 45].map((n, i) => by('grips')[n + (expanded ? gear.length : 46) * (i % 4)])
    )
  }
  sheet(ancestry + '/inspect', rows)
  sheet(ancestry + '/focus', group(pad(details, 4), 4), 2)
  writeFileSync(out + '/' + ancestry + '/cases.json', JSON.stringify(cases))
  writeFileSync(out + '/' + ancestry + '/hashes.json', JSON.stringify(hashes))
  if (compare) {
    const { selection } = JSON.parse(readFileSync(file))
    for (const [name, list] of Object.entries(hashes))
      for (const [index, digest] of list.entries())
        assert.equal(
          digest,
          selection[name][index],
          ancestry + ' ' + name + ' ' + index + ' ' + JSON.stringify(cases[name][index])
        )
  }
  console.log(ancestry, count, 'x2', errors.size ? Object.fromEntries(errors) : 'ok')
  if (errors.size) process.exitCode = 1
}
