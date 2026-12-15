// Run from the repository root. Read the original 42 choices without replacing
// the approved inputs or any images covered by the original catalog manifest.
import { deepStrictEqual } from 'node:assert'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { api, out, render, sheet } from '../sprite-render.mjs'

const file = 'docs/sprite-studies/production/review/catalog/west.json.gz'
const rows = JSON.parse(gunzipSync(readFileSync(file))).defaults
mkdirSync(join(out, 'catalog'), { recursive: true })
const current = rows.map(({ cells }) => cells.map(({ ancestry, gender }) => ({ ancestry, gender })))
for (const side of ['west', 'east']) {
  const views = current.map((row) => row.map((p) => render(p, side === 'east')))
  sheet('catalog/' + side + '-accents', views)
}

function withoutAccent(appearance) {
  const look = { ...appearance }
  delete look.trimColor
  return look
}

let changed = 0
const pairs = rows.map(({ cells }, r) => {
  const line = []
  for (let i = 0; i < cells.length; i += 2) {
    const after = []
    for (const j of [i, i + 1]) {
      const p = current[r][j]
      const original = withoutAccent(cells[j].appearance)
      deepStrictEqual(withoutAccent(api.catalog(p).defaults), original)
      // The former gold selection reproduced the original illustrated pigments.
      const before = render({ ...p, appearance: original })
      const now = render(p)
      if (before.some((value, k) => value !== now[k])) changed++
      line.push(before)
      after.push(now)
    }
    line.push(...after)
  }
  return line
})
sheet('catalog/compare-accents', pairs)
console.log(changed, 'starting looks with different garment colors')

const scarves = ['kobold', 'human'].flatMap((ancestry) =>
  ['masculine', 'feminine'].map((gender) => {
    const p = { ancestry, gender }
    const { defaults } = api.catalog(p)
    return ['crimson', 'ice', 'jade', 'plum'].map((trimColor) =>
      render({ ...p, appearance: { ...defaults, outfit: 'scarf', trimColor } })
    )
  })
)
sheet('catalog/scarves', scarves, 3)
