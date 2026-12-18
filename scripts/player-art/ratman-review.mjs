// Native facing and color checks. Historical before-faces.png used the same first six IDs.
import { api, sheet, renderFrame } from '../sprite-render.mjs'

const bodies = ['masculine', 'feminine'].map(gender => {
  const identity = { ancestry: 'ratman', gender }
  const { defaults, options } = api.catalog(identity)
  const frame = (hair, east, changes = {}) => renderFrame({
    ...identity,
    appearance: {
      ...defaults, skin: 'stone', outfit: 'scarf', dye: 'copper', hair,
      earShape: api.ratEars(hair), ...changes,
    },
  }, east, {}, 96)
  return { options, frame }
})
const directions = [false, true]
sheet('after-faces', bodies.flatMap(({ options, frame }) =>
  directions.map(east => options.hair.slice(0, 6).map(hair => frame(hair, east)))
), 2, 96)
for (const east of directions) {
  const suffix = east ? '-east' : '-west'
  for (const field of ['earShape', 'outfit', 'skin']) {
    sheet(field + suffix, bodies.flatMap(({ options, frame }) =>
      options[field].map(value => options.hair.map(hair => frame(hair, east, { [field]: value })))
    ), 1, 96)
  }
  sheet('hood' + suffix, bodies.flatMap(({ options, frame }) =>
    options.skin.map((skin, i) => options.earShape.map((earShape, j) => frame('hood', east, {
      skin, earShape, outfit: options.outfit[(j + i) % options.outfit.length],
      fabric: options.fabric[(i * 8 + j) % options.fabric.length],
    })))
  ), 1, 96)
}
