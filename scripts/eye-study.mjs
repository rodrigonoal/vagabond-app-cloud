import { api, sheet, render } from './sprite-render.mjs'
let rows = []
for (const [ancestry, c] of Object.entries(api.collections)) {
  if (api.insetEyes.has(ancestry)) continue
  const row = c.hair.flat().map((hair, i) => {
    const p = { ancestry, gender: i >= c.hair[0].length ? 'feminine' : 'masculine' }
    p.appearance = api.normalizeAppearance(p, { hair, detail: 'plain', beard: 'none' })
    let f
    const grid = render(p, false, {
      pose(p) {
        f = p.face
      },
    })
    const crop = new Uint32Array(9216)
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) {
        const dx = Math.floor(x / 4) - 12,
          dy = Math.floor(y / 4) - 12
        crop[y * 96 + x] = grid[(api.headroom + f.eyeY + dy) * 96 + f.eyeX + dx]
      }
    return crop
  })
  rows.push(row)
  console.log(ancestry)
}
const width = Math.max(...rows.map((row) => row.length))
sheet(
  'eye-study',
  rows.map((row) => row.concat(Array.from({ length: width - row.length }, () => new Uint32Array(9216))))
)
