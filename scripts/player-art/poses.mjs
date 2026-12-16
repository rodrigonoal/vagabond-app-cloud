// Run from the repository root. Archive 207aad1 into the baseline folder first.
import { strict as assert } from 'node:assert'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { api, out, render, sheet } from '../sprite-render.mjs'
import { audit } from '../pose-audit.mjs'
import { ancestryIds, reviewedLooks } from './archive.mjs'

const ancestry = process.argv[2]
if (!ancestryIds.includes(ancestry)) throw Error('Expected one playable ancestry')
const verify = process.argv.includes('--verify')
const laurewind = process.argv.includes('--laurewind')
const expanded = process.argv.includes('--expanded') || !!api.wardrobe?.[ancestry]
const reviewRoot = 'docs/sprite-studies/production/' + (laurewind ? 'laurewind' : expanded ? 'additions' : 'poses') + '/'
const acceptedLooks = verify && !expanded ? reviewedLooks(ancestry) : undefined
const dir = out + '/' + ancestry + '/'
if (!verify) mkdirSync(dir, { recursive: true })
const baseline = process.env.ART_BASELINE ?? 'test-results-art/poses/baseline'
process.env.ART_SOURCE = baseline + '/apps/web/src/art'
process.env.ART_APPEARANCE = baseline + '/packages/domain/src/appearance.ts'
const before = !verify && !laurewind && (await import('../sprite-render.mjs?poses'))
const one =
  'sword knife axe hammer club spear staff shield gun crossbow fist whip sling instrument focus bottle bow'.split(
    ' ',
  )
const two = 'sword hammer club axe spear staff bow crossbow gun shield instrument focus sling'.split(' ')
// Include both hand orders, slot discounts, custom items and old portraits,
// even combinations that are unavailable on a particular starting sheet.
const hands = [undefined, ...one]
const loadouts = [
  ...hands.flatMap((right) => hands.map((left) => ({ right, left }))),
  ...two.map((right) => ({ right, both: true })),
]
const hash = createHash('sha256')
let count = 0
const errors = {}
const boards = { west: [], east: [], fitting: [] }
const inspect = (p) => {
  const check = audit(p)
  const { observer } = check
  // Probe actual composite contact before the item is painted. A hand can
  // be on the shaft while its sleeve is completely detached from the body.
  const body = new Uint8Array(96 * api.portraitHeight)
  let layer, arm, shoulder
  const arms = []
  const west = render(p, false, {
    ...observer,
    pose(pose) {
      shoulder = pose.far.sy
      observer.pose(pose)
    },
    layer(name) {
      observer.layer(name)
      layer = name
      if (layer === 'sleeve') {
        arm = { contact: 0, top: Infinity, first: Infinity }
        arms.push(arm)
      }
    },
    pixel(x, y, color) {
      observer.pixel(x, y, color)
      const n = (y + api.headroom) * 96 + x
      if (layer === 'body') body[n] = 1
      if (layer === 'sleeve') arm.top = Math.min(arm.top, y)
      if (layer === 'sleeve' && (body[n] || body[n - 1] || body[n + 1] || body[n - 96] || body[n + 96])) {
        arm.contact++
        arm.first = Math.min(arm.first, y)
      }
    },
  })
  const east = render(p, true)
  hash.update(west).update(east)
  const issues = check.finish()
  // The lifted hand must never punch a rectangular window through the back.
  if (ancestry === 'centaur' && (p.both || p.left)) {
    for (let y = 60; y <= 66; y++)
      for (let x = 40; x <= 48; x++)
        if (!body[96 * (y + api.headroom) + x]) issues.add('open saddle cloth')
  }
  if (arms.some((arm) => !arm.contact)) issues.add('detached sleeve')
  // A hand overlapping the hem can conceal a gap above the elbow.
  // The supporting sleeve is painted first for these two-handed poses.
  if (p.both && api.stances[ancestry].carry?.[p.right]?.length === 4 &&
      (!arms.length || arms[0].first > arms[0].top + 2)) issues.add('gap above the supporting cuff')
  if (ancestry === 'dwarf' && p.both && api.stances[ancestry].carry?.[p.right]?.length === 4 &&
      arms[0]?.first > shoulder) issues.add('supporting arm below the shoulder')
  for (let i = 0; i < west.length; i++)
    if (west[i] !== east[i + 95 - 2 * (i % 96)]) throw Error('Facing ' + JSON.stringify(p))
  for (const error of issues) {
    const {
      gender,
      right,
      left,
      both,
      appearance: { outfit, hair },
    } = p
    const entry = (errors[error] ??= { count: 0, examples: [] })
    if (++entry.count <= 4) entry.examples.push({ gender, hair, outfit, right, left, both })
  }
  count++
}

for (const gender of ['masculine', 'feminine']) {
  const identity = { ancestry, gender }
  const { options, defaults: current } = api.catalog(identity)
  options.outfit = options.outfit.filter(v => (v === 'laurewind') === laurewind)
  assert.ok(options.outfit.length)
  const defaults = acceptedLooks?.[gender] ?? current
  const dress = (look, kit) => ({ ...identity, ...kit, appearance: { ...defaults, ...look } })
  for (const [i, outfit] of options.outfit.entries()) {
    const hair = options.hair[i % options.hair.length]
    if (verify || !process.argv.includes('--preview'))
      for (const [j, kit] of loadouts.entries())
        inspect(
          dress(
            {
              outfit,
              hair: options.hair[(j + i) % options.hair.length],
              ...(options.hornShape && { hornShape: options.hornShape[j % options.hornShape.length] }),
              ...(options.tailStyle && { tailStyle: options.tailStyle[j % options.tailStyle.length] }),
            },
            kit,
          ),
        )
    if (verify) continue
    boards.fitting.push(
      ['-', 'sword/shield', 'knife/axe', 'staff/spear', '2axe', '2sword', '2bow', '2crossbow'].map(
        (item, j) => {
          const [right, left] = item.replace('2', '').split('/')
          return render(
            dress(
              { outfit, hair },
              { right: right === '-' ? undefined : right, left, both: item.startsWith('2') },
            ),
            j % 2 === 1,
          )
        },
      ),
    )
  }
  if (verify || laurewind) continue
  const sets = [
    {},
    ...one.map((right) => ({ right })),
    ...two.map((right) => ({ right, both: true })),
    ...[
      'sword/shield',
      'shield/sword',
      'knife/knife',
      'gun/gun',
      'axe/hammer',
      'staff/focus',
      'staff/spear',
      'club/whip',
      'bottle/sling',
      'fist/fist',
      'axe/shield',
      'crossbow/shield',
      'spear/knife',
      'focus/instrument',
    ].map((key) => {
      const [right, left] = key.split('/')
      return { right, left }
    }),
  ]
  for (const east of [false, true]) {
    const rows = boards[east ? 'east' : 'west']
    for (const [i, kit] of sets.entries()) {
      if (i % 5 === 0) rows.push([])
      const p = dress(
        {
          outfit: options.outfit[(i + Number(east)) % options.outfit.length],
          hair: options.hair[(i + Number(east)) % options.hair.length],
          ...(options.wingColor && { wingColor: east ? 'ice' : 'jade' }),
        },
        kit,
      )
      rows.at(-1).push(before.render(p, east), render(p, east))
    }
  }
}
if (!verify) for (const [name, rows] of Object.entries(boards)) if (rows.length) sheet(ancestry + '/' + name, rows)
const report = {
  ancestry,
  baseline: laurewind ? 'anatomy' : expanded || baseline.endsWith('/start') ? 'd1ce7509' : '207aad1',
  loadouts: loadouts.length,
  perFacing: count,
  sha256: hash.digest('hex'),
  errors,
}
console.log(report.ancestry, count, 'x2', JSON.stringify(errors))
if (Object.keys(errors).length) process.exitCode = 1
if (verify) {
  const entry = JSON.parse(readFileSync(reviewRoot + ancestry + '/review.json'))
  for (const [key, value] of Object.entries(report)) assert.deepEqual(value, entry[key], ancestry + ' ' + key)
} else if (count) writeFileSync(dir + 'review.json', JSON.stringify(report, null, 2) + '\n')
