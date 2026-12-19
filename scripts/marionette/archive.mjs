// Snapshot the existing offline compositor at its native resolution before any new art.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'

const { bodies, revision } = JSON.parse(readFileSync('docs/marionette/catalog.json', 'utf8'))
const writing = process.argv.includes('--write')
process.env.ART_REVIEW = writing ? 'docs/marionette/originals' : 'test-results/marionette-originals'
const { api, sheet, renderFrame, out } = await import('../sprite-render.mjs')
const hash = data => createHash('sha256').update(data).digest('hex')
const sheets = {}
let frames = 0
for (const { id, options, defaults } of bodies) {
  const [ancestry, gender] = id.split('/')
  const variants = ['outfit', 'hair', 'beard', 'detail', 'hornShape', 'earShape', 'tailStyle']
    .flatMap(key => (options[key] || []).map(value => [key, value]))
  const rows = variants.map(([key, value]) => ({ ancestry, gender, appearance: { ...defaults, [key]: value } }))
  if (ancestry === 'harpy') {
    variants.push(['airborne', true])
    rows.push({ ancestry, gender, appearance: defaults, airborne: true })
  }
  const width = Math.max(...rows.map(p => api.nativeSize(p)))
  const name = id.replace('/', '-')
  const images = rows.map(p => [false, true].map(east => {
    const grid = renderFrame(p, east, undefined, width)
    assert.equal(grid.length, width * api.portraitHeight)
    assert(grid.some(Boolean), 'Empty frame ' + name)
    frames++
    return grid
  }))
  sheet(name, images, 1, width)
  const file = name + '.png'
  const pixels = images.flat().map(grid => hash(Buffer.from(grid.buffer)))
  const record = { file, width, height: api.portraitHeight, origin: [(width - 96) / 2, api.headroom], variants, pixels }
  sheets[id] = record
  if (!writing) assert(readFileSync('docs/marionette/originals/' + file).equals(readFileSync(out + '/' + file)), file)
}
const report = JSON.stringify({ revision, frames, facings: ['west','east'], sheets }, null, 2) + '\n'
if (writing) writeFileSync(out + '/index.json', report)
else assert.equal(readFileSync('docs/marionette/originals/index.json','utf8').replaceAll('\r\n','\n'), report)
console.log(Object.keys(sheets).length + ' sheets, ' + frames + ' reference frames')
