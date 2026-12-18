import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { api, sheet, renderFrame, out } from '../sprite-render.mjs'
const basis = { ancestry: 'harpy' }
const { catalog, nativeSize, portraitHeight: height } = api
const cells = [
  {},
  { left: 'axe', right: 'axe' },
  { left: 'shield', right: 'sword' },
  { right: 'bow', both: true },
  { left: 'torch', right: 'lantern' },
  { left: 'knife', right: 'cards' },
]
const width = 168
const draw = (p, east = false) => {
  const w = nativeSize(p),
    values = renderFrame(p, east)
  if (w > width) throw Error('Extend study cell')
  const dst = new Uint32Array(width * height)
  for (let y = 0; y < height; y++) dst.set(values.subarray(y * w, (y + 1) * w), y * width + (width - w) / 2)
  return dst
}
const proofs = []
const wrists = []
for (const gender of ['feminine', 'masculine']) {
  const p = { ...basis, gender }
  const { defaults, options } = catalog(p)
  for (const airborne of [false, true])
    proofs.push(cells.map((g) => draw({ ...p, ...g, airborne }, gender === 'masculine')))
  if (!process.argv.includes('--before')) {
    for (const east of [false, true]) {
      for (const airborne of [false, true]) {
        wrists.push(
          [{ right: 'axe' }, { left: 'axe' }, { right: 'staff' }, { left: 'shield' }, { left: 'lantern' }, { right: 'fist' }]
            .map((slot) => draw({ ...p, ...slot, airborne }, east))
        )
      }
      const rows = options.outfit.map((outfit, i) => {
        const appearance = {
          ...defaults,
          outfit,
          hair: options.hair[i % options.hair.length],
          skin: options.skin.at(-1),
          wingColor: 'pearl',
          fabric: 'crimson',
          trimColor: 'lime',
        }
        return [false, true].flatMap((airborne) =>
          [{}, cells[(i % 5) + 1], { right: 'spear', left: 'shield' }].map((slot) =>
            draw({ ...p, ...slot, airborne, appearance }, east)
          )
        )
      })
      sheet(gender + '-' + (east ? 'east' : 'west'), rows, 1, width)
    }
  }
}
sheet(process.argv.includes('--before') ? 'before' : 'after', proofs, 1, width)

if (wrists.length) sheet('wrists', wrists, 1, width)

// The Brawl slot already carries the painted fist. Compare it to the same unarmed hand.
async function audit() {
  const built = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      export { pairs } from './scripts/player-art/arm-matrix'
      export { raster, probe, light } from './scripts/player-art/arm-contact'
    `,
    },
    loader: { '.txt': 'text', '.png': 'dataurl' },
    platform: 'node',
    bundle: true,
    write: false,
    format: 'esm',
  })
  const { pairs, raster, probe, light } = await import(
    'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64')
  )
  const slots = [...pairs.values()]
  const csv = ['gender,pose,outfit,pairs,hairVariants,seeded,minimumSeam,maxOverflow,isolatedSleeves']
  let count = 0,
    failures = 0
  for (const gender of ['feminine', 'masculine']) {
    const base = { ...basis, gender }
    const { defaults, options } = catalog(base)
    const seeds = Array.from({ length: 256 }, (_, i) => api.randomAppearance(base, i))
    for (const airborne of [false, true]) {
      for (const outfit of options.outfit) {
        const look = { ...base, airborne, appearance: { ...defaults, outfit } }
        let min = Infinity,
          spilled = 0,
          loose = 0,
          seeded = 0
        function check(p, tone) {
          const { seams, outside, gripCount, region, weapon } = probe(p, tone)
          if (airborne) {
            if (gripCount || region || weapon || seams.length || outside)
              throw Error('Airborne equipment overlay ' + JSON.stringify(p))
            const { west } = raster(p)
            const clean = raster({ ...p, left: undefined, right: undefined, both: false })
            if (west.length !== clean.west.length || !west.every((c, i) => c === clean.west[i]))
              throw Error('Airborne silhouette changed with loadout ' + JSON.stringify(p))
            count++
            return
          }
          const held = [p.left, p.right].filter((v) => v && v !== 'fist')
          if (gripCount < held.length || (held.length && !region) || (!weapon && held.some((h) => !light(h))))
            throw Error('Missing equipment ' + JSON.stringify(p))
          for (const s of seams) {
            min = Math.min(min, s.overlap + s.edge)
            if (!s.overlap && !s.edge) loose++
          }
          spilled = Math.max(outside, spilled)
          const { west } = raster(p)
          if (p.left === 'fist' || p.right === 'fist') {
            const clean = raster({
              ...p,
              left: p.left === 'fist' ? undefined : p.left,
              right: p.right === 'fist' ? undefined : p.right,
            })
            if (west.length !== clean.west.length || !west.every((c, i) => c === clean.west[i]))
              throw Error('Brawl altered the resting artwork ' + JSON.stringify(p))
          }
          count++
        }
        for (const slot of slots) check({ ...look, ...slot })
        for (const hair of options.hair) {
          for (const [i, slot] of [...cells, { right: 'axe' }, { left: 'axe' }].entries()) {
            const appearance = {
              ...look.appearance,
              hair,
              skin: options.skin.at(-1),
              wingColor: 'pearl',
              dye: 'coal',
              trimColor: 'jade',
              fabric: 'crimson',
            }
            check({ ...look, appearance, ...slot }, ['warm', 'cold', 'off'][i % 3])
          }
        }
        for (const [i, appearance] of seeds.entries())
          if (appearance.outfit === outfit) {
            check({ ...look, appearance, ...slots[(47 * i) % slots.length] })
            seeded++
          }
        csv.push(
          [
            gender,
            airborne ? 'air' : 'ground',
            outfit,
            slots.length,
            options.hair.length * (cells.length + 2),
            seeded,
            airborne ? 'n/a' : min,
            spilled,
            loose,
          ].join(',')
        )
        if (spilled || loose) failures++
      }
      console.log(gender, airborne, count)
    }
  }
  writeFileSync(join(out, 'audit.csv'), csv.join('\n') + '\n')
  if (failures) throw Error(failures + ' rows need inspection')
}
if (process.argv.includes('--audit')) await audit()
