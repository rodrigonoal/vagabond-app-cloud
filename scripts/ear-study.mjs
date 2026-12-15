import { api, sheet, render } from './sprite-render.mjs'
const rows = []
for (const [ancestry, c] of Object.entries(api.collections)) {
  if (!c.marks.includes('rings')) continue
  const row = c.hair.flat().map((hair, i) => {
    const p = { ancestry, gender: i >= c.hair[0].length ? 'feminine' : 'masculine' }
    p.appearance = api.normalizeAppearance(p, { hair, detail: 'rings', beard: 'none' })
    let f
    const grid = render(p, false, {
      pose(p) {
        f = p.face
      },
    })
    const plain = render({ ...p, appearance: { ...p.appearance, detail: 'plain' } })
    const post = (api.headroom + f.sideY - 2) * 96 + f.sideX
    if (!process.env.ART_SOURCE && (!plain[post] || grid[post] !== 0xffd460))
      throw Error('Unseated post ' + ancestry + ' ' + i)
    const crop = new Uint32Array(9216)
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 96; x++) {
        const dx = Math.floor(x / 4) - 12,
          dy = Math.floor(y / 4) - 12
        crop[y * 96 + x] = grid[(api.headroom + f.sideY + dy) * 96 + f.sideX + dx]
      }
    return crop
  })
  rows.push(row)
}
const width = Math.max(...rows.map((row) => row.length))
sheet(
  'ear-study',
  rows.map((row) => row.concat(Array.from({ length: width - row.length }, () => new Uint32Array(9216))))
)
