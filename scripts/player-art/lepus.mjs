import { readFileSync } from 'node:fs'
import { sha } from './archive.mjs'

const read = (file) => readFileSync('docs/sprite-studies/production/illustrated/lepus-' + file, 'utf8').replaceAll('\r', '')
export const originalClothes = () => read('tail-plates.txt').trim().split('\n\n')

// Register the illustrated tail behind the hip. Each column follows the
// existing foreground contour on one scanline, including the paw and boot.
export function tuck(tile, slot) {
  const {input, registration: [dx, y, ...hip]} = JSON.parse(read('tails.json'))[slot]
  if (sha(tile) !== input) throw Error('Recheck Lepus tail registration for body ' + slot)
  const rows = tile.split('\n')
  for (const [j, x] of hip.entries()) {
    const row = rows[y+j]
    rows[y+j] = (row.slice(0,x) + row.slice(x+dx)).padEnd(row.length, '.')
  }
  return rows.join('\n')
}
