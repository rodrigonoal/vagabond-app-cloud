import { api, sheet, render } from './sprite-render.mjs'
const beards = []
for (const ancestry of Object.keys(api.collections)) {
  const id = { ancestry, gender: 'masculine' },
    { options, defaults } = api.catalog(id)
  if (options.beard.length < 2) continue
  for (let two = 0; two < options.hair.length; two += 2) {
    const row = []
    for (const hair of options.hair.slice(two, two + 2))
      for (const beard of options.beard.filter((b) => b !== 'none')) {
        const p = { ...id, appearance: { ...defaults, beard, hair, dye: options.dye.at(-1), detail: 'scar' } }
        let f
        const grid = render(p, false, {
          pose(p) {
            f = p.face
          },
        })
        const crop = new Uint32Array(9216)
        for (let y = 0; y < 96; y++)
          for (let x = 0; x < 96; x++) {
            const dx = Math.floor(x / 2) - 24,
              dy = Math.floor(y / 2) - 20
            crop[y * 96 + x] = grid[(api.headroom + f.mouthY + dy) * 96 + f.mouthX + dx]
          }
        row.push(crop)
      }
    while (row.length < 8) row.push(new Uint32Array(9216))
    beards.push(row)
  }
  console.log(ancestry)
}
sheet('beards', beards)
