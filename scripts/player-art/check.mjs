import { readFileSync } from 'node:fs'
import { check } from './indices.mjs'
const files = process.argv.slice(2)
if (!files.length) throw Error('Supply one or more indexed .txt source paths')
for (const file of files) {
  const cells = readFileSync(file, 'utf8').replaceAll('\r', '').replace(/\n$/, '').split('\n\n')
  check(cells)
  console.log(file, cells.length, 'valid plates')
}
