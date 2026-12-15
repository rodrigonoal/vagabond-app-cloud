// Compare the active Orc portraits under identical lighting, kit and colors.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { api, out, render, sheet } from '../sprite-render.mjs'

mkdirSync(join(out, 'orc'), { recursive: true })
const matches = [
  ['braids', 'braids'],
  ['crest', 'crest'],
  ['crop', 'crop'],
  ['ringlets', 'tied'],
]
const looks = [
  { outfit: 'scarf', skin: 'moss', dye: 'copper', eyes: 'sun', fabric: 'walnut', trimColor: 'crimson' },
  { outfit: 'coat', skin: 'jade', dye: 'pearl', eyes: 'ice', fabric: 'indigo', trimColor: 'gold' },
]
const rows = matches.map(([male, female]) =>
  looks.flatMap((look, i) =>
    [male, female].map((hair, j) => {
      const p = { ancestry: 'orc', gender: j ? 'feminine' : 'masculine' }
      const { options } = api.catalog(p)
      const appearance = { ...look, hair, beard: 'none', detail: 'plain' }
      for (const [field, value] of Object.entries(appearance))
        if (!options[field].includes(value)) throw Error(field + ' ' + value)
      return render({ ...p, appearance }, Boolean(i))
    })
  )
)
sheet('orc/kin', rows, 2)
for (const [i, [, style]] of matches.entries()) {
  sheet('orc/' + style, [[rows[i][1], rows[i][3]]], 4)
}
