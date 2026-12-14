// Run from the repository root with node scripts/appearance-review.mjs [ancestry ...]
import { checkAppearance } from './check-appearance.mjs'
import { api, loadouts, sheet } from './sprite-render.mjs'
const { catalog, collections, randomAppearance } = api
const ids = process.argv.slice(2)
for (const ancestry of ids.length ? ids : Object.keys(collections)) {
  const rows = [],
    stress = []
  const bases = ['masculine', 'feminine'].map((gender) => ({ ancestry, gender }))
  const { options } = catalog(bases[0])
  const each = (fn) => Array.from({ length: 8 }, (_, i) => fn(i))
  const base = (i, patch = {}, gear = {}) => {
    const p = bases[Number(i >= 4)]
    return { ...p, ...gear, appearance: { ...catalog(p).defaults, beard: 'none', detail: 'plain', ...patch } }
  }
  const style = (i) => catalog(bases[Number(i >= 4)]).options.hair[i % 4]
  rows.push(
    each((i) => base(i, { hair: style(i) })),
    each((i) => base(i, { outfit: options.outfit[i % 4] }))
  )
  if (options.beard.length > 1) {
    for (const hair of options.hair)
      rows.push(each((i) => base(0, { hair, beard: options.beard[i % 5], outfit: options.outfit[i % 4] })))
  }
  for (let d = 0; d < options.detail.length; d += 4)
    rows.push(each((i) => base(i, { detail: options.detail[(d + (i % 4)) % options.detail.length] })))
  rows.push(
    each((i) =>
      base(i, { hair: style(i), eyes: 'rose', fabric: 'azure', skin: options.skin.at(-1), dye: options.dye.at(-1) })
    )
  )
  for (const start of [0, 4]) rows.push(each((i) => base(start, { hair: style(start + (i % 4)) }, loadouts[i])))
  for (let j = 0; j < 8; j++)
    stress.push(
      each((i) => {
        const p = bases[(i + j) % 2]
        return { ...p, ...loadouts[(2 * j + i) % 8], appearance: randomAppearance(p, 87 + j * 8 + i) }
      })
    )
  sheet(ancestry, rows)
  sheet(ancestry + '-stress', stress)
  if (checkAppearance(api, ancestry, loadouts)) process.exitCode = 1
}
