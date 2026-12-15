// Compare repeated checks separately from the independently seeded galleries.
// Run with --save only after inspecting both sessions in the application.
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { api } from './sprite-render.mjs'
const [first, second, save] = process.argv.slice(2)
assert(first && second && resolve(first) !== resolve(second), 'Supply two distinct review directories')
const read = (dir, name) => readFileSync(join(dir, name))
function compare(file) {
  const a = read(first, file)
  assert(a.equals(read(second, file)), file + ' drift')
  return a
}
const ids = Object.keys(api.collections)
const counts = {}
const matrices = {}
const count = (obj) => Object.values(obj).reduce((n, list) => n + list.length, 0)
for (const id of ids) {
  const fixed = JSON.parse(compare(id + '/hashes.json'))
  const extra = compare('expanded/' + id + '/hashes.json')
  const hashes = JSON.parse(extra)
  const colors = JSON.parse(compare(id + '-colors.json'))
  const tally = (name) => hashes['masculine-' + name].length + hashes['feminine-' + name].length
  const bodies = tally('outfit')
  const equipment = tally('grips') + tally('other-grips')
  assert.equal(equipment, bodies * 46, id + ' equipment')
  const group = {
    frozen: count(fixed),
    extended: count(hashes),
    bodies,
    equipment,
    pairs: tally('pairs'),
    random: 256,
    palettes: colors.renders,
  }
  for (const [key, value] of Object.entries(group)) counts[key] = (counts[key] ?? 0) + value
  matrices[id] = { ...group, expandedSha256: createHash('sha256').update(extra).digest('hex') }
  for (const file of [
    id + '/cases.json',
    'expanded/' + id + '/cases.json',
    id + '/inspect.png',
    id + '/focus.png',
    id + '.png',
    id + '-stress.png',
    id + '-masks.png',
  ])
    compare(file)
}
const poses = JSON.parse(compare('art-evidence.json'))
for (const name of Object.keys(poses)) {
  compare(name + '.png')
  compare(name + '-native.png')
}
for (const name of [
  'hand-study.png',
  'landmarks.json',
  'beards.png',
  'eye-study.png',
  'ear-study.png',
  'references.png',
  'draken-palette.png',
])
  compare(name)
for (let i = 0; i < ids.length; i += 3) compare('gm-' + i + '.png')
for (let i = 0; i < ids.length; i += 7) compare('wardrobe-' + i + '.png')
const sessions = [
  [first, 9371],
  [second, 1983],
]
const galleries = sessions.map(([dir, seed]) => JSON.parse(read(dir, 'random-' + seed + '.json')))
for (const [i, id] of ids.entries()) {
  const a = galleries[0][i],
    b = galleries[1][i]
  assert(a.length === 8 && b.length === 8 && [...a, ...b].every((p) => p.ancestry === id))
  assert.notDeepEqual(a, b, id + ' independent gallery')
}
console.log(counts)
if (save === '--save') {
  const target = 'docs/artistic'
  mkdirSync(target, { recursive: true })
  const store = (name, value) =>
    writeFileSync(join(target, name + '.json'), JSON.stringify(value, null, 2) + '\n')
  store('passes', { seeds: sessions.map(([, seed]) => seed), perPass: counts, matrices })
  store('reported', poses.reported)
  for (const [dir, seed] of sessions)
    copyFileSync(join(dir, 'random-' + seed + '.png'), join(target, 'random-' + seed + '.png'))
  for (const name of [
    'reported',
    'plait',
    'beards',
    'same-0-native',
    'same-7-native',
    'same-14-native',
    'armor-0-native',
    'armor-5-native',
    'armor-10-native',
    'armor-15-native',
    'armor-20-native',
  ]) {
    copyFileSync(join(second, name + '.png'), join(target, name + '.png'))
  }
}
