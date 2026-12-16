import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { indexSheet } from './index-atlas.mjs'

export const root = fileURLToPath(new URL('../../', import.meta.url))
export const sources = join(root, 'docs/sprite-studies/production/source')
export const style = join(sources, '../../v2/assets/C-art.png')
export const manifest = JSON.parse(readFileSync(join(sources, 'manifest.json'), 'utf8'))
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const serialize = (cells) => cells.join('\n\n') + '\n'
export const ancestryIds = Object.keys(manifest.sheets).filter(
  (id) => !['newC', 'props', 'extras'].includes(id)
)

// Preserve the reviewed input colors and face choices when player presets change.
export function reviewedLooks(ancestry) {
  const inputs = JSON.parse(readFileSync(join(sources, '../poses/looks.json')))
  if (!inputs[ancestry]) throw Error('Missing pose inputs for ' + ancestry)
  return inputs[ancestry]
}

// The original C study shipped only its last row (four creature examples).
export function original(id) {
  if (!Object.hasOwn(manifest.sheets, id)) throw Error('Unknown source sheet')
  const source = readFileSync(join(sources, id + '.png'))
  if (sha(source) !== manifest.sheets[id].source) throw Error('Source changed for ' + id)
  const cells = indexSheet(id, source)
  const shipped = id === 'newC' ? cells.slice(12) : cells
  if (sha(serialize(shipped)) !== manifest.sheets[id].indexed)
    throw Error('First pass differs from ' + manifest.commit + ' for ' + id)
  return cells
}
