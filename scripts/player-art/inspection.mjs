// A row keeps the same illustrated head, jaw and lighting across every mark.
// The companion sheet follows each haircut past the collar of every garment.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { audit } from '../pose-audit.mjs'
import { ancestryIds, reviewedLooks } from './archive.mjs'

const ancestry = process.argv[2]
if (!ancestryIds.includes(ancestry)) throw Error('Expected one playable ancestry')
const dir = out + '/' + ancestry + '/'
const verify = process.argv.includes('--verify')
const expanded = process.argv.includes('--expanded') || !!api.wardrobe?.[ancestry]
const reviewRoot = 'docs/sprite-studies/production/' + (expanded ? 'additions' : 'poses') + '/'
const acceptedLooks = verify && !expanded ? reviewedLooks(ancestry) : undefined
if (!verify) mkdirSync(dir, { recursive: true })
const digest = createHash('sha256')
const report = { ancestry, faces: 0, joins: 0, combinations: 0, perFacing: 0, errors: {} }
const faces = [],
  joins = []
const length = 96 * api.portraitHeight
const blank = new Uint32Array(length)
function problem(p, issue) {
  const item = (report.errors[issue] ??= { count: 0, examples: [] })
  const { hair, outfit, beard, detail, hornShape } = p.appearance
  if (++item.count <= 3) item.examples.push([p.gender, hair, hornShape, beard, detail, outfit, p.right])
}
function inspect(p) {
  const { observer, finish } = audit(p)
  let pose, layer, slot
  const locksOnHand = []
  const resting = new Set()
  const west = render(p, false, {
    ...observer,
    pose(value) {
      pose = value
      observer.pose(value)
    },
    layer(value) {
      layer = value
      slot = -1
      observer.layer(value)
    },
    index(v) {
      slot = v
      observer.index(v)
    },
    pixel(x, y, c) {
      observer.pixel(x, y, c)
      if (
        layer === 'body' &&
        slot >= 55 &&
        slot <= 57 &&
        [pose.near, pose.far].some((h) => Math.abs(h.x - x) <= 4 && Math.abs(h.y - y) <= 4)
      )
        resting.add(96 * y + x)
      if (layer === 'head' && slot >= 58 && slot <= 61 && resting.has(96 * y + x))
        locksOnHand.push([x, y, slot])
    },
  })
  for (const error of finish()) problem(p, error)
  // The left tip of the integrated forked beard lies in front of the
  // fingers. Pin the reviewed contact pixels rather than ignoring this jaw.
  const a = p.appearance
  const fork = ancestry === 'dwarf' && a.hair === 'bare' && a.beard === 'forked' && !p.right
  // The split braid reaches one highlighted knuckle through this exact
  // coat opening. The complete outline remains in front of the hand.
  const braid =
    ancestry === 'fiend' &&
    p.gender === 'feminine' &&
    a.hair === 'braids' &&
    a.hornShape === 'ram' &&
    a.outfit === 'coat' &&
    !p.right &&
    !p.left
  const expected = braid
    ? [[60, 61, 60]]
    : fork && a.outfit === 'robe'
      ? [[22, 70, 60]]
      : fork && a.outfit === 'medium-armor'
        ? [
            [22, 70, 60],
            [24, 71, 60],
          ]
        : []
  if (JSON.stringify(locksOnHand) !== JSON.stringify(expected)) problem(p, 'hair on resting hand')
  const east = render(p, true)
  for (let n = 0; n < length; n++)
    if (west[n] !== east[n + 95 - 2 * (n % 96)]) throw Error(ancestry + ' mirror')
  digest.update(west).update(east)
  report.perFacing++
  return west
}

const kits = [
  { right: 'sword', left: 'shield' },
  { right: 'bow', both: true },
  { right: 'staff', left: 'spear' },
  { right: 'axe', both: true },
]
for (const gender of ['masculine', 'feminine']) {
  const base = { ancestry, gender }
  const { defaults: current, options: o } = api.catalog(base)
  const defaults = acceptedLooks?.[gender] ?? current
  const pick = (key, wanted) => (o[key]?.includes(wanted) ? wanted : defaults[key])
  const last = o.outfit.length - 1
  for (const hornShape of o.hornShape ?? [undefined])
    for (const hair of o.hair) {
      const row = []
      for (const beard of o.beard) {
        const samples = []
        const variant = faces.length
        const light = variant % 2 === 0
        const palette = {
          skin: pick('skin', light ? 'sand' : 'umber'),
          dye: pick('dye', light ? 'coal' : 'pearl'),
          eyes: pick('eyes', light ? 'black' : 'sun'),
          fabric: pick('fabric', light ? 'teal' : 'rose'),
          ...(o.hornColor && { hornColor: pick('hornColor', light ? 'ivory' : 'slate') }),
          ...(o.wingColor && { wingColor: pick('wingColor', light ? 'ice' : 'jade') }),
        }
        for (const detail of o.detail)
          for (const [i, outfit] of o.outfit.entries()) {
            const appearance = {
              ...defaults,
              ...palette,
              hair,
              beard,
              outfit,
              detail,
              ...(hornShape && { hornShape }),
            }
            const p = { ...base, appearance }
            const plain = inspect(p)
            const equipped = inspect({ ...p, ...kits[(i + variant) % kits.length] })
            report.combinations++
            if (i === variant % (last + 1)) {
              samples.push(plain)
              report.faces++
            }
            if (detail === 'plain' && beard === 'none') {
              row.push(i % 2 ? equipped : plain)
              report.joins++
            }
          }
        faces.push(samples)
      }
      joins.push(row)
    }
}
function page(key, rows) {
  const cols = Math.max(...rows.map((r) => r.length))
  for (const row of rows) while (row.length < cols) row.push(blank)
  sheet(ancestry + '/' + key, rows)
}
report.sha256 = digest.digest('hex')
if (verify) {
  const file = reviewRoot + ancestry + '/inspection.json'
  const accepted = JSON.parse(readFileSync(file))
  for (const [key, value] of Object.entries(report))
    assert.deepEqual(value, accepted[key], ancestry + ' ' + key)
} else {
  page('details', faces)
  page('joins', joins)
  writeFileSync(dir + 'inspection.json', JSON.stringify(report, null, 2) + '\n')
}
console.log(ancestry, report.combinations, report.perFacing, 'x2', JSON.stringify(report.errors))
if (Object.keys(report.errors).length) process.exitCode = 1
