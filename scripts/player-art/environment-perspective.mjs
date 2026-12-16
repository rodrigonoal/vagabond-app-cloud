// Run from the repository root with the isolated player-art dependencies.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { root, sha } from './archive.mjs'

const dir = join(root, 'apps/web/public/environment')
const report = join(root, 'docs/sprite-studies/production/environment/perspective/catalog.md')
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json')))
const corrections = {
  table: [
    'Replacement required',
    'The old top obscured the apron and legs. Register the three boards against the short end.',
  ],
  chair: [
    'Perspective correction',
    'Match the ladder back, seat plane and height of the existing rear and profile views.',
  ],
  bed: [
    'Replacement required',
    'The old view had no visible front rail. Preserve the pillow at the head and the crimson cover.',
  ],
  counter: ['Perspective correction', 'Use the same rail, upright posts and top line across a continuous bar.'],
  crate: ['Perspective correction', 'Expose the rectangular lid above the braced front.'],
  'feast-end': [
    'Perspective correction',
    'Rectify the converging plank edges while retaining the illustrated setting.',
  ],
  'bar-end': ['Perspective correction', 'Keep the far end of the bar as wide as its near end.'],
  'seat-side': ['Minor correction', 'Register the seat against a touching table or desk. Face the work surface.'],
  'seat-back': ['Minor correction', 'Match the height of the front and profile seats.'],
  feast: ['Minor correction', 'Use the plain table span including the end seats.'],
  stairs: ['Minor correction', 'Keep the risers upright and use an illustrated return on side access.'],
  stoneSteps: ['Minor correction', 'Project the treads once. Match the return to the higher landing.'],
}
const added = new Set(
  'bookshelf-side bookshelf-back cabinet-side cabinet-back tent-side tent-back bed-end counter-back plushSeat-back plushSeat-side stoneSteps-side stairs-side table-end bench-end'.split(
    ' ',
  ),
)
const rows = []
const ids = new Set()
for (const [source, { plates }] of Object.entries(manifest)) {
  for (const [id, p] of Object.entries(plates)) {
    assert(!ids.has(id), 'Duplicate ' + id)
    ids.add(id)
    const raw = readFileSync(join(dir, id + '.png'))
    assert.equal(sha(raw), p.sha, id)
    const { width, height } = PNG.sync.read(raw)
    assert.deepEqual([width, height], [p.width, p.height], id)
    const [status, detail] = corrections[id] ?? [
      'Approved',
      added.has(id) ? 'New view registered to its parent.' : 'Retain the original plate.',
    ]
    rows.push('| `' + id + '` | ' + source + ' | ' + width + ' × ' + height + ' | ' + status + ' | ' + detail + ' |')
  }
}
for (const id of [...Object.keys(corrections), ...added]) assert(ids.has(id), id)
const md = [
  '# Environment plate review',
  '',
  'The decision applies to the incoming artwork. The dimensions describe the installed result. Each row represents one packed PNG. New views are listed separately from their parents and share the parent’s game data.',
  '',
  '| Plate | Master | Native pixels | Decision | Review |',
  '| --- | --- | --- | --- | --- |',
  ...rows.sort(),
  '',
].join('\n')
if (process.argv.includes('--write')) writeFileSync(report, md)
else assert.equal(readFileSync(report, 'utf8').replaceAll('\r', ''), md, 'Review changes in the plate inventory')

// Scan below the bevel and stop at the front lip. Check both edge positions,
// since equal widths alone would also accept a leaning parallelogram.
const runs = {
  table: [2, 21],
  'table-end': [2, 46],
  'bar-end': [2, 40],
  'bench-end': [2, 42],
  'feast-end': [11, 47],
  counter: [9, 19],
  crate: [2, 27],
}
for (const [id, [start, end]] of Object.entries(runs)) {
  const { width, data } = PNG.sync.read(readFileSync(join(dir, id + '.png')))
  for (let y = start; y <= end; y++) {
    for (const x of [0, width - 1]) assert.equal(data[4 * (y * width + x) + 3], 255, id + ' edge at ' + x + ',' + y)
  }
}
console.log(ids.size + ' unique plates verified, ' + Object.keys(runs).length + ' parallel surfaces')
