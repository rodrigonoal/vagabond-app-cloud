import { readFileSync, writeFileSync } from 'node:fs'
import { strictEqual } from 'node:assert'
import { extract } from './index-atlas.mjs'
import { serialize } from './archive.mjs'

const path = 'docs/sprite-studies/production/review/arms-final/'
const plates = ['cards', 'wand'].flatMap(id => extract(readFileSync(path + id + '.png'), {
  columns: 1, rows: 1,
  ratio: (_, w, h) => 76 / Math.max(w, h),
  color: (_, x, y, w, h, r, g, b, index) => '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[index],
}))
const file = 'apps/web/src/art/atlas/cards.txt'
const packed = serialize(plates)
if (process.argv.includes('--install')) writeFileSync(file, packed)
strictEqual(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), packed)
