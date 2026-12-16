// Independently predict each visible pixel after a single swatch change.
// Record the topmost source slot before varying the swatch. This checks both
// directions of the delta, including unchanged trim and overlapping layers.
import { api, render, out } from './sprite-render.mjs'
import { writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
const rgb = (s) => parseInt(s.slice(1), 16)
const colors = Object.fromEntries(Object.entries(api.palette).map(([k, v]) => [k, v.map(rgb)]))
const bands = {
  skin: [55, 56, 57],
  eyes: [54],
  lightningColor: [69],
  trimColor: [73, 74, 75, 76, 77],
  spineColor: [70, 71, 72],
  fabric: [50, 51, 52, 53],
  dye: [58, 59, 60, 61],
  wingColor: [78, 79, 80, 81],
  hornColor: [65, 66, 67],
  tailColor: [62, 63, 64],
}
function shades(id, key, tone) {
  const c = colors[tone]
  if ((key === 'hornColor' || key === 'spineColor') && tone === 'ivory') return [0xc7855e, 0xf6b576, 0xffd5a0]
  if (key === 'tailColor' && tone === 'element') return colors.rose
  if (key === 'eyes') return [c[1]]
  if (key === 'trimColor') return [...c, ...(tone === 'gold' ? [0xc7855e, 0xf6b576] : c.slice(0, 2))]
  if (key === 'lightningColor') return [c[2]]
  if (key === 'fabric') return [c[0], c[1], c[1], c[2]]
  if (key === 'dye' || key === 'wingColor') return id === 'flame-kindled' ? [...c, 0xfff0bb] : [c[0], ...c]
  return c
}
const ids = process.argv.slice(2)
const report = {}
for (const ancestry of ids.length ? ids : Object.keys(api.collections)) {
  const totals = (report[ancestry] = { renders: 0, changedPixels: 0 })
  const cases = JSON.parse(gunzipSync(readFileSync('docs/registration/cases/' + ancestry + '.json.gz')))
  for (const gender of ['masculine', 'feminine']) {
    const id = { ancestry, gender }
    const { options, defaults } = api.catalog(id)
    const compare = (p, keys) => {
      const vivid = p.appearance.detail === 'paint' || ancestry === 'lepus' || ancestry === 'golem'
      let layer, slot
      const mask = new Int16Array(96 * api.portraitHeight).fill(-1)
      const original = render(p, false, {
        layer(name) {
          layer = name
          slot = -1
        },
        index(n) {
          slot = n
        },
        pixel(x, y, color) {
          mask[x + (y + api.headroom) * 96] =
            layer === 'eye'
              ? color === '#10152f'
                ? -1
                : color === api.palette[p.appearance.eyes][1]
                  ? 54
                  : -1
              : ancestry === 'harpy' && layer === 'body' && slot >= 58 && slot <= 61 ? slot + 20
              : layer === 'detail' && (slot === 5 || slot === 10) ? (vivid ? -10 : -5) : slot
        },
      })
      for (const key of keys) {
        if (!options[key]) continue
        const expected = original.slice(),
          indices =
            key === 'skin' && (ancestry === 'fiend' || ancestry === 'kobold')
              ? [...bands.skin, ...bands.tailColor]
              : key === 'dye' && ancestry === 'harpy' && !p.appearance.wingColor
                ? [...bands.dye, ...bands.wingColor]
                : bands[key]
        const offsets = []
        for (let n = 0; n < mask.length; n++) {
          const pos = indices.indexOf(mask[n])
          if (pos !== -1) offsets.push([n, pos])
          else if (key === 'skin' && (mask[n] === -5 || mask[n] === -10)) offsets.push([n, mask[n]])
        }
        for (const tone of options[key]) {
          const values = shades(ancestry, key, tone)
          const probe = { ...p, appearance: { ...p.appearance, [key]: tone } }
          const actual = tone === p.appearance[key] ? original : render(probe)
          const pale = !(ancestry === 'golem' && tone === 'stone') && ((values[1] >> 8) & 255) >= 122
          for (const [n, k] of offsets) {
            if (k === -5 && p.appearance.detail === 'weathered')
              expected[n] = tone === 'ebony' ? 0xfff0bb : 0x6c3e42
            else if (k === -5 && ancestry === 'grimalkin' && tone === 'stone' && p.appearance.detail === 'spots')
              expected[n] = 0xfff0bb
            else if (k === -5 && ancestry === 'kobold' && (p.appearance.detail === 'spots' ||
              (p.appearance.detail === 'scar' && ['sailfin','ramCurl','oryx','quills'].includes(p.appearance.hair) &&
                ['bronze','rose'].includes(tone))))
              expected[n] = 0x6c3e42
            else if (k === -5 && ancestry === 'acid-kindled' && p.appearance.detail === 'spots' &&
              (p.appearance.hair === 'foam' || ['teal', 'coral', 'amethyst'].includes(tone)))
              expected[n] = 0xfff0bb
            else if (k === -5) expected[n] = pale ? 0x6c3e42 : 0xf6b576
            else if (k === -10) expected[n] = pale ? 0x973044 : 0xfff0bb
            else expected[n] = values[k % values.length]
          }
          for (let n = 0; n < actual.length; n++) {
            if (actual[n] !== expected[n])
              throw Error(
                JSON.stringify({
                  probe,
                  key,
                  x: n % 96,
                  y: Math.floor(n / 96) - api.headroom,
                  slot: mask[n],
                  expected: expected[n],
                  actual: actual[n],
                })
              )
            if (actual[n] !== original[n]) totals.changedPixels++
          }
          totals.renders++
        }
      }
    }
    for (const tailStyle of options.tailStyle ?? [undefined])
    for (const shape of options.hornShape || [undefined])
      for (const hair of options.hair)
        for (const outfit of options.outfit)
          for (const beard of options.beard) {
            const appearance = { ...defaults, hair, outfit, beard, detail: 'plain', hornShape: shape, tailStyle }
            if (options.wingColor) compare({ ...id, appearance: { ...appearance, wingColor: 'ice' } }, ['dye', 'wingColor'])
            compare({ ...id, appearance }, beard === 'none' ? Object.keys(bands) : ['dye', 'skin'])
          }
    // Check adaptive skin ink, visible irises, facial hair and accessories
    // against every facial palette on each cut, jaw and horn combination.
    if (process.env.ART_CHECK_MARKS)
      for (const hornShape of options.hornShape ?? [undefined])
        for (const hair of options.hair)
          for (const beard of options.beard)
            for (const detail of options.detail) {
              if (detail === 'plain') continue
              const appearance = { ...defaults, hair, beard, detail, hornShape }
              compare({ ...id, appearance }, ['skin', 'dye', 'eyes', 'lightningColor', 'hornColor'])
            }
    // Full grip matrix includes both hands, all outfits and armor.
    for (const p of cases[gender + '-grips'])
      for (const outfit of new Set([p.appearance.outfit, ...options.outfit.slice(4)])) {
        const appearance = api.normalizeAppearance(p, { ...p.appearance, outfit })
        compare({ ...p, appearance }, options.wingColor ? ['skin', 'wingColor'] : ['skin'])
      }
  }
  console.log(ancestry, totals)
  writeFileSync(out + '/' + ancestry + '-colors.json', JSON.stringify(totals) + '\n')
}
