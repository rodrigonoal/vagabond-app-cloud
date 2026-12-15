import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ancestryIds, root, original, serialize, sha, manifest, style } from './archive.mjs'
import { check } from './indices.mjs'
import { indexSheet } from './index-atlas.mjs'
import { figure, page } from './view.mjs'

const [id, file, brief] = process.argv.slice(2)
if (!ancestryIds.includes(id) || !file || !brief)
  throw Error('Usage: node scripts/player-art/stage.mjs <ancestry> <source.png> <brief.md>')
const source = readFileSync(file),
  prompt = readFileSync(brief, 'utf8')
if (!prompt.trim()) throw Error('Missing brief')
if (sha(readFileSync(style)) !== manifest.style) throw Error('C reference has changed')
const reference = original(id)
const plates = indexSheet(id, source)
check(plates)
const folder = join(root, 'test-results-art', 'candidates')
mkdirSync(folder, { recursive: true })
const output = mkdtempSync(join(folder, id + '-'))
const write = (name, bytes) => writeFileSync(join(output, name), bytes, { flag: 'wx' })
write('source.png', source)
write('brief.md', prompt)
write('candidate.txt', serialize(plates))
write(
  'record.json',
  JSON.stringify(
    {
      ancestry: id,
      reference: manifest.sheets[id].source,
      style: manifest.style,
      source: sha(source),
      brief: sha(prompt),
      candidate: sha(serialize(plates)),
      status: 'unreviewed',
    },
    null,
    2
  ) + '\n'
)
let panels = ''
for (let i = 0; i < 16; i++) {
  panels +=
    '<section>' +
    figure('Original · ' + i, reference[i]) +
    figure('Candidata · ' + i, plates[i]) +
    '</section>'
}
write(
  'compare.html',
  page(
    'Revisão de origem · ' + id,
    'Confira primeiro o PNG em <a href="./source.png">tamanho original</a>. A tabela compara os primeiros índices com cores de controle. Os números indicam as posições de 0 a 15. Nenhuma peça foi instalada.',
    panels
  )
)
console.log(output)
