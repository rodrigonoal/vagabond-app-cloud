// Compare indexed source plates directly. The first 16 entries in each
// ancestry file predate the separate armor and supplemental catalogs.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ancestryIds, root, original } from './archive.mjs'
import { inspect } from './indices.mjs'
import { page, figure } from './view.mjs'
const path = (id) => join(root, 'apps/web/src/art/atlas', id + '.txt')
const read = (id) => readFileSync(path(id), 'utf8').trim().replaceAll('\r', '').split('\n\n')
const mask = (cell) => cell.replace(/[^.\n]/g, '#')
const archive = new Map(),
  current = new Map()
let exact = 0
const changes = []
for (const id of ancestryIds) {
  const first = original(id),
    present = read(id)
  archive.set(id, first)
  current.set(id, present)
  first.forEach((cell, i) => {
    if (cell === present[i]) exact++
    if (mask(cell) !== mask(present[i])) changes.push(id + '[' + i + ']')
  })
}
const armor = read('armored')
const issues = inspect(armor)
const invalid = issues.flatMap(({ invalid }) => Object.values(invalid)).reduce((a, b) => a + b, 0)
const additions = existsSync(path('journey-heads')) && existsSync(path('journey-bodies'))
const heads = additions ? read('journey-heads') : []
const outfits = additions ? read('journey-bodies') : []
function count(tiles, template) {
  const pattern = template.split('/')
  return tiles.filter((tile) => {
    const rows = tile.split('\n')
    return rows.some(
      (row, y) =>
        row.includes(pattern[0]) &&
        [...row].some((_, x) => pattern.every((s, j) => rows[y + j]?.startsWith(s, x)))
    )
  }).length
}
const old = Array.from(archive.values()).flatMap((t) => t.slice(8, 16))
const buckle = '0FFFFE0/0GgggE0/0EEEEh0'
const belt = '0FF888880/0Ff0000E0/0Ff0000E0/0EFffffE0/0EEEEEED0'
const total = ancestryIds.length * 16
const intro =
  'Das ' +
  total +
  ' peças originais, ' +
  (total - changes.length) +
  ' mantêm a máscara de pixels opacos. Em ' +
  exact +
  ' delas, todos os índices continuam iguais. Cada quadro mostra a peça isolada, com uma paleta de controle comum. As medidas incluem margens transparentes. Compare a forma visível, pois os formatos de armazenamento diferem.'
let body =
  '<p>A fivela de sete pixels aparece em ' +
  count(armor, buckle) +
  ' de ' +
  armor.length +
  ' armaduras. O mesmo desenho aparece em ' +
  count(old, buckle) +
  ' de ' +
  old.length +
  ' roupas civis originais. A repetição identifica uma técnica de produção. A qualidade exige inspeção visual.</p>'
if (invalid)
  body +=
    '<p><b style="color:#ff84d6">Magenta</b> assinala índices inválidos. Há ' +
    invalid +
    ' pontos em ' +
    issues.length +
    ' armaduras. O jogo os interpreta como transparência.</p>'
if (additions)
  body +=
    '<p>A fivela de nove pixels se repete em ' +
    count(outfits, belt) +
    ' das ' +
    outfits.length +
    ' roupas em revisão e em ' +
    count(old, belt) +
    ' roupas originais. A coluna “Em revisão” mostra a versão local mais recente.</p>'
// Zero-based donor heads, civilian body slot 1 per base and first armor index
// in the inspected archive. Keep independent of the runtime registration.
const examples = [
  ['spark-kindled', 'Raijin', 4, 117, 0],
  ['goblin', 'Goblin', 0, 12, 3],
  ['orc', 'Orc', 3, 24, 2],
  ['draken', 'Draken', 5, 39, 1],
  ['elf', 'Elfa', 5, 3, 4],
  ['acid-kindled', 'Slime · Acid Kindled', 4, 99],
  ['water-kindled', 'Ondino', 4, 93],
  ['lepus', 'Lepus', 4, 57],
  ['grimalkin', 'Grimalkin', 4, 51],
]
for (const [id, title, h, a, j] of examples) {
  const initial = archive.get(id),
    now = current.get(id),
    b = h >= 4 ? 13 : 9
  body +=
    '<h2>' + title + '</h2><section>' + figure('Cabeça original', initial[h]) + figure('Base atual', now[h])
  if (j !== undefined && heads[j]) body += figure('Em revisão', heads[j])
  if (id === 'orc' && now[16]) body += figure('Trança adicional', now[16])
  const start = h >= 4 ? 4 : 0
  const originalRow = (offset, label) =>
    initial
      .slice(offset, offset + 4)
      .map((tile, n) => figure(label + ' · ' + (n + 1), tile))
      .join('')
  body +=
    '</section><details><summary>Ver os quatro cortes e as quatro roupas da base original</summary><section>' +
    originalRow(start, 'Corte') +
    '</section><section>' +
    originalRow(start + 8, 'Roupa') +
    '</section></details><section>' +
    figure('Roupa original', initial[b]) +
    figure('Base atual', now[b])
  if (j !== undefined && outfits[j]) body += figure('Em revisão', outfits[j])
  body +=
    '</section><section>' +
    ['Leve', 'Média', 'Pesada'].map((title, i) => figure(title, armor[a + i], true)).join('') +
    '</section>'
}
body +=
  '<h2>Máscaras alteradas</h2><p>Posições a partir de zero em cada arquivo de ancestralidade. ' +
  changes.join(', ') +
  '</p>'
const out = join(root, 'test-results-art', 'provenance')
mkdirSync(out, { recursive: true })
const file = join(out, 'comparison.html')
writeFileSync(file, page('Antes da montagem', intro, body))
console.log(
  JSON.stringify({
    total,
    exact,
    changes,
    invalid,
    affected: issues.length,
    armor: armor.length,
    repeatedArmor: count(armor, buckle),
    outfits: outfits.length,
    repeatedBelt: count(outfits, belt),
    oldArmor: count(old, buckle),
    oldBelt: count(old, belt),
  })
)
console.log(file)
