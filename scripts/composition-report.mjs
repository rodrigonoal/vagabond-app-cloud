import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { api } from './sprite-render.mjs'
const [first, second] = process.argv.slice(2)
const target = 'docs/composition/'
const read = (dir, name) => readFileSync(dir + '/' + name)
const results = {}
let cases = 0,
  renders = 0
for (const id of Object.keys(api.collections)) {
  for (const file of [
    id + '/cases.json',
    id + '/hashes.json',
    id + '/inspect.png',
    id + '/focus.png',
    id + '.png',
    id + '-stress.png',
    id + '-colors.json',
  ]) {
    assert(read(first, file).equals(read(second, file)), file + ' drift')
  }
  const hashes = JSON.parse(read(second, id + '/hashes.json'))
  const count = Object.values(hashes).reduce((n, list) => n + list.length, 0)
  const colors = JSON.parse(read(second, id + '-colors.json'))
  results[id] = { poses: count, mirrored: count, random: 256, ...colors }
  cases += count
  renders += colors.renders
}
for (const name of [
  'hand-study.png',
  'landmarks.json',
  'beards.png',
  'references.png',
  'ear-study.png',
  'eye-study.png',
]) {
  assert(read(first, name).equals(read(second, name)), name + ' drift')
  if (!['ear-study.png', 'eye-study.png'].includes(name))
    copyFileSync(second + '/' + name, target + (name === 'references.png' ? 'references-after.png' : name))
}
for (let n = 0; n < 21; n += 3) {
  const file = 'gm-' + n + '.png'
  assert(read(first, file).equals(read(second, file)), file + ' drift')
  copyFileSync(second + '/' + file, target + file)
}
for (const [dir, seed] of [
  [first, 9371],
  [second, 1983],
]) {
  for (const ext of ['png', 'json'])
    copyFileSync(dir + '/random-' + seed + '.' + ext, target + 'random-' + seed + '.' + ext)
}
writeFileSync(
  target + 'passes.json',
  JSON.stringify({ seeds: [9371, 1983], perPass: { cases, renders, results } }, null, 2) + '\n'
)
console.log(cases, renders)
