// Save compact review evidence without checking thousands of large PNG files into Git.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { render, sheet, out } from './sprite-render.mjs'
const [id, dir] = process.argv.slice(2)
const load = (stage) => JSON.parse(readFileSync(dir + '/' + stage + '/' + id + '/cases.json'))
const cases = load('after')
if (JSON.stringify(load('before')) !== JSON.stringify(cases)) throw Error('Different comparison cases')
mkdirSync(out + '/cases', { recursive: true })
const selection = JSON.parse(readFileSync(dir + '/after/' + id + '/hashes.json'))
writeFileSync(out + '/cases/' + id + '.json.gz', gzipSync(JSON.stringify(cases)))
writeFileSync(
  out + '/cases/' + id + '.json',
  JSON.stringify(
    {
      focus: [...cases['masculine-focus'], ...cases['feminine-focus']],
      selection,
      inputSha256: createHash('sha256').update(JSON.stringify(cases)).digest('hex'),
    },
    null,
    2
  ) + '\n'
)
const rows = []
for (const gender of ['masculine', 'feminine']) {
  const poses = cases[gender + '-grips']
  for (const start of [0, 8, 16]) {
    const indices = [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45,
    ]
    rows.push(indices.slice(start, start + 8).map((n, i) => render(poses[n + 46 * (i % 4)], !!(i % 2))))
  }
  rows.push([41, 42, 43, 44, 45, 38, 37, 40].map((n, i) => render(poses[n + 46 * (i % 4)], !!(i % 2))))
}
sheet(id + '-equipment', rows)
