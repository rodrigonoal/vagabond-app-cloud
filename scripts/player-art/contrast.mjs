// Skin extremes alongside pearl hair and rose fabric expose misplaced material keys.
// Save this sheet before installing a mask correction, then replay unchanged.
import { api, out, render, sheet } from '../sprite-render.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [ancestry, kind, tag] = process.argv.slice(2)
if (!api.collections[ancestry] || !['faces', 'armor'].includes(kind) || !['before', 'after'].includes(tag))
  throw Error('Use <ancestry> faces|armor before|after')
const rows = []
for (const gender of ['masculine', 'feminine']) {
  const p = { ancestry, gender }
  const { options: o, defaults } = api.catalog(p)
  for (const skin of [o.skin[0], ['ebony', 'coal', 'jade'].find((s) => o.skin.includes(s)) || o.skin.at(-1)]) {
    const dye = o.dye.includes('pearl') ? 'pearl' : o.dye[0]
    const base = { ...defaults, skin, dye, fabric: 'rose', detail: 'plain', beard: 'none' }
    const parts = kind === 'faces' ? o.hair.slice(0, 4) : o.outfit.slice(4, 7)
    rows.push(parts.map((part) => {
      const hair = kind === 'faces' ? part : o.hair[1]
      const outfit = kind === 'faces' ? o.outfit[1] : part
      return { ...p, appearance: { ...base, hair, outfit } }
    }))
  }
}
mkdirSync(join(out, ancestry), { recursive: true })
sheet(ancestry + '/mask-' + tag, rows.map((row) => row.map((p) => render(p))), 3)
writeFileSync(join(out, ancestry, 'mask.json'), JSON.stringify(rows, null, 2) + '\n')
