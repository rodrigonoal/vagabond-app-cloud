// Compare the resting hand, a raised pair, a single grip and a shield.
// Light wings and a contrasting tunic make exposed seams easier to see.
import { api, out, render, sheet } from '../sprite-render.mjs'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const rows = []
for (const gender of ['masculine', 'feminine']) {
  const ancestry = 'harpy'
  const { defaults, options } = api.catalog({ ancestry, gender })
  for (const [i, outfit] of options.outfit.entries()) {
    const appearance = {
      ...defaults,
      outfit,
      hair: options.hair[i % options.hair.length],
      dye: 'pearl',
      skin: options.skin.at(-1),
      trimColor: 'lime',
      fabric: 'crimson',
      eyes: 'ice',
    }
    const p = { ancestry, gender, appearance }
    rows.push([
      render(p),
      render({ ...p, right: 'staff', both: true }),
      render({ ...p, right: 'knife' }, true),
      render({ ...p, left: 'shield', right: 'sword' }),
    ])
  }
}
mkdirSync(join(out, 'harpy'), { recursive: true })
sheet('harpy/flight-test', rows, 2)
