// Run from the project root with ART_REVIEW set to a scratch directory.
// Flag visually similar heads for side-by-side review. A score alone cannot
// establish either equivalence or meaningful variety in the final design.
import { writeFileSync } from 'node:fs'
import { api, out, render, sheet } from '../sprite-render.mjs'

const matches = []
for (const ancestry of Object.keys(api.wardrobe)) {
  for (const gender of ['masculine','feminine']) {
    const base = { ancestry, gender }
    const { defaults, options, additions } = api.catalog(base)
    const previous = new Map()
    for (const hair of options.hair) {
      const portrait = { ...base, appearance: { ...defaults, hair, beard: 'none', detail: 'plain' } }
      const head = new Set()
      let layer
      render(portrait, false, {
        layer(name) { layer = name },
        pixel(x,y) { if (layer === 'head') head.add(x + y * 96) },
      })
      if (!head.size) throw Error([ancestry,gender,hair].join(' '))
      if (additions.includes(hair)) {
        for (const [other, pixels] of previous) {
          const overlap = [...pixels].filter(n => head.has(n)).length / new Set([...head,...pixels]).size
          matches.push({ ancestry, gender, hair, other, overlap })
        }
      }
      previous.set(hair, head)
    }
  }
}
matches.sort((a,b) => b.overlap - a.overlap)
writeFileSync(out + '/silhouettes.json', JSON.stringify(matches, null, 2) + '\n')
const pairs = matches.slice(0, 20).map(({ancestry, gender, hair, other}) => {
  const base = {ancestry, gender}
  const { defaults } = api.catalog(base)
  return [other,hair].map(style => ({
    ...base, appearance: { ...defaults, hair: style, beard: 'none', detail: 'plain' }
  }))
})
sheet('silhouettes', Array.from({length:5}, (_,i) => pairs.slice(i*4, i*4+4).flat()), 2)
console.table(matches.slice(0, 20))
