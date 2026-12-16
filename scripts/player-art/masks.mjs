// Inspect both controls on the unfitted garments, including the tailless set.
// A detached sample may be a deliberate button. Never fill it automatically.
import { readFileSync as read } from 'node:fs'
import { api } from '../sprite-render.mjs'
import { ancestryIds } from './archive.mjs'
import { alphabet } from './indices.mjs'

const cache = {}
const tiles = (name) => cache[name] ??= api.plate(read('apps/web/src/art/atlas/' + name + '.txt', 'utf8'))
export function inspectMasks(id) {
  const recipe = JSON.parse(read('docs/sprite-studies/production/illustrated/' + id + '.json'))
  const pieces = [...tiles(id).slice(8, 16), ...tiles('armored').slice(recipe.row, recipe.row + 6)]
  if (recipe.extension !== undefined) pieces.push(tiles('journey-bodies')[recipe.extension])
  if (id === 'draken') pieces.push(...tiles(id).slice(34, 49))
  const additions = JSON.parse(read('apps/web/src/art/atlas/additions.json'))[id]
  const start = pieces.length
  if (additions) pieces.push(...api.plate(additions.plates).slice(4,6))
  return pieces.map((piece, index) => {
    api.registerAccent(piece, id, index >= start ? 15+index-start : index % 15, alphabet)
    const plate = api.accented(piece)
    const stray = []
    const counts = []
    for (const [low, high] of [[50, 53], [73, 77]]) {
      const owned = new Set()
      for (const [y, row] of plate.entries()) for (const [x, value] of row.entries()) {
        if (value >= low && value <= high) owned.add(y * 128 + x)
      }
      counts.push(owned.size)
      for (const cell of owned) {
        if ([-129, -128, -127, -1, 1, 127, 128, 129].some(offset => owned.has(cell + offset))) continue
        const x = cell % 128, y = Math.floor(cell / 128)
        stray.push([x, y, alphabet[piece[y][x]], low === 50 ? 'fabric' : 'accent'])
      }
    }
    return { index, counts, stray }
  })
}

if (process.argv[1]?.endsWith('masks.mjs')) {
  for (const id of process.argv[2] ? [process.argv[2]] : ancestryIds) {
    const results = inspectMasks(id)
    console.log(id, results.length, JSON.stringify(results.filter(row => row.stray.length)))
  }
}
