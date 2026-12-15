// Contrast the extremities with the body for the two scaled ancestries.
import { api, out, render, sheet } from '../sprite-render.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const ancestry = process.argv[2]
if (!['draken', 'kobold'].includes(ancestry)) throw Error('Use draken or kobold')
const rows = []
for (const gender of ['masculine', 'feminine']) {
  const { defaults, options } = api.catalog({ ancestry, gender })
  for (const [i, outfit] of options.outfit.entries()) {
    const appearance = {
      ...defaults,
      outfit,
      hair: options.hair[i % options.hair.length],
      ...(ancestry === 'draken'
        ? { dye: 'pearl', hornColor: 'jade', spineColor: 'lime', tailColor: 'azure' }
        : {}),
      skin: options.skin.includes('jade') ? 'jade' : options.skin.at(-1),
      trimColor: 'ice',
      fabric: 'crimson',
      eyes: 'black',
    }
    const p = { ancestry, gender, appearance }
    rows.push([
      render(p),
      render({ ...p, right: 'staff', both: true }),
      render({ ...p, left: 'knife' }, true),
      render({ ...p, left: 'shield', right: 'sword' }),
    ])
  }
}
mkdirSync(join(out, ancestry), { recursive: true })
sheet(ancestry + '/tails', rows, 2)
