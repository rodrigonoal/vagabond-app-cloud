import { api, render, sheet, out } from './sprite-render.mjs'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const data = {},
  rows = []
for (const ancestry of Object.keys(api.collections)) {
  const row = []
  const records = (data[ancestry] = [])
  for (const gender of ['masculine', 'feminine']) {
    const id = { ancestry, gender },
      { defaults, options } = api.catalog(id)
    for (const [index, hair] of options.hair.entries()) {
      const appearance = { ...defaults, hair, beard: 'none', detail: 'plain', outfit: options.outfit[index] }
      const p = { ...id, appearance }
      let pose, layer, slot
      const horns = [[], []],
        wings = [[], []]
      const plain = render(p, false, {
        layer(name) {
          layer = name
        },
        index(n) {
          slot = n
        },
        pose(value) {
          pose = value
        },
        pixel(x, y) {
          if (layer === 'head' && ancestry === 'draken' && slot >= 65)
            horns[Number(x >= pose.face.x)].push([x, y])
          if (layer === 'body' && ancestry === 'harpy' && slot >= 58 && slot <= 61)
            wings[Number(x >= pose.neck[0])].push([x, y])
        },
      })
      const { face: f, near, far, neck } = pose
      const baseline = Math.floor(plain.findLastIndex((v) => !!v) / 96) - api.headroom
      const record = {
        hair,
        gender,
        outfit: appearance.outfit,
        neck,
        near,
        far,
        baseline,
        cranium: [pose.anatomy.skullWidth, pose.anatomy.skullHeight],
        faceBounds: [f.left, f.top, f.right, f.chin],
        skullTop: pose.anatomy.skullTop,
        jaw: f.jaw,
        nose: [f.noseX, f.noseY],
        mouth: [f.mouthX, f.mouthY],
        eye: [f.eyeX, f.eyeY],
        side: [f.sideX, f.sideY],
      }
      for (const [key, sets] of [
        ['horns', horns],
        ['wings', wings],
      ])
        if (sets.flat().length) {
          record[key] = sets.map((points) => {
            assert(points.length >= 8, JSON.stringify({ p, key }))
            return points.reduce((best, value) =>
              key === 'horns'
                ? value[1] > best[1]
                  ? value
                  : best
                : Math.abs(value[0] - neck[0]) < Math.abs(best[0] - neck[0])
                  ? value
                  : best
            )
          })
        }
      assert(baseline >= 88 && baseline <= 92, JSON.stringify({ p, baseline }))
      records.push(record)
      let grips = []
      const gear = [
        { right: 'sword' },
        { left: 'shield' },
        { right: 'axe', both: true },
        { right: 'bow', both: true },
      ][index % 4]
      const grid = render({ ...p, ...gear }, false, {
        grips(g) {
          grips = g
        },
      })
      const [x, y] = grips.at(-1),
        crop = new Uint32Array(9216)
      for (let n = 0; n < 9216; n++) {
        const u = Math.floor(x + (n % 96) / 3) - 16,
          v = Math.floor(y + n / 288) - 16
        if (u >= 0 && u < 96 && v >= 0 && v < 96) crop[n] = grid[(v + api.headroom) * 96 + u]
      }
      row.push(crop)
    }
  }
  rows.push(row)
}
sheet(
  'hand-study',
  rows.map((row) =>
    row.concat(
      Array.from({ length: Math.max(...rows.map((r) => r.length)) - row.length }, () => new Uint32Array(9216))
    )
  )
)
writeFileSync(out + '/landmarks.json', JSON.stringify(data, null, 2) + '\n')
