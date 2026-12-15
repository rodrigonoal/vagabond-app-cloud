import { api, sheet, render, out } from './sprite-render.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const ids = process.argv.slice(2)
const { catalog, normalizeAppearance, collections } = api
const samples = [
  ['changeling', 4, 'mantle', 'stone', 'pearl', 'azure', 'teal'],
  ['centaur', 6, 'mantle', 'honey', 'pearl', 'azure', 'teal'],
  ['dwarf', 3, 'mantle', 'honey', 'pearl', 'azure', 'teal', 'plain', 'full'],
  ['elf', 7, 'mantle', 'honey', 'sun', 'azure', 'copper', 'rings'],
  ['harpy', 4, 'scarf', 'honey', 'pearl', 'azure', 'copper'],
  ['draken', 5, 'vest', 'sand', 'coal', 'azure', 'teal'],
  ['fiend', 7, 'court', 'rose', 'copper', 'teal', 'indigo'],
  ['orc', 0, 'hide', 'jade', 'coal', 'sun', 'copper', 'rings'],
  ['goblin', 2, 'scarf', 'moss', 'coal', 'sun', 'plum', 'rings'],
  ['grimalkin', 5, 'scarf', 'pearl', 'pearl', 'teal', 'indigo', 'rings'],
  ['lepus', 4, 'scarf', 'pearl', 'pearl', 'teal', 'rose', 'rings'],
  ['kobold', 4, 'tunic', 'bronze', 'copper', 'sun', 'indigo', 'rings'],
]
const refs = samples.map(
  ([ancestry, index, outfit, skin, dye, eyes, fabric, detail = 'plain', beard = 'none']) => {
    const id = { ancestry, gender: index < 4 ? 'masculine' : 'feminine' }
    return {
      ...id,
      appearance: normalizeAppearance(id, {
        hair: catalog(id).options.hair[index % 4],
        outfit,
        skin,
        dye,
        eyes,
        fabric,
        beard,
        detail,
      }),
    }
  }
)
const groups = (list, n) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
writeFileSync(out + '/references.json', JSON.stringify(refs, null, 2) + '\n')
sheet('references', groups(refs, 4), 3)
sheet(
  'grasp',
  groups(
    refs.map((p, i) => ({ ...p, right: ['staff', 'axe', 'sword', 'bow'][i % 4], both: !!(i % 2) })),
    4
  ),
  2
)
const falseColor = [
  0x1471fa, 0x138ffe, 0x138ffe, 0x38bfff, 0x00ff28, 0xff9500, 0xffcd00, 0xffff44, 0x9d169e, 0xc223cf,
  0xe544fc, 0xfb73ff, 0x008075, 0x00bda6, 0x06ffd0, 0xe52544, 0xff4864, 0xff8998,
]
for (const ancestry of ids.length ? ids : Object.keys(collections)) {
  const base = Array.from({ length: 8 }, (_, i) => {
    const id = { ancestry, gender: i >= 4 ? 'feminine' : 'masculine' }
    const { options, defaults } = catalog(id)
    return {
      ...id,
      appearance: {
        ...defaults,
        beard: 'none',
        detail: 'plain',
        hair: options.hair[i % 4],
        outfit: options.outfit[i % 4],
      },
    }
  })
  const probe = base.map((p) => {
    let channel = -1
    const mask = new Uint32Array(96 * api.portraitHeight)
    const grid = render(p, false, {
      index(value) {
        channel = value
      },
      layer() {
        channel = -1
      },
      pixel(x, y) {
        mask[(y + api.headroom) * 96 + x] = falseColor[channel - 50] ?? 0
      },
    })
    return grid.map((v, i) => mask[i] || v)
  })
  if (ancestry === 'draken') {
    const rows = [
      base,
      ...['plum', 'lime', 'ice', 'coal'].map((hornColor, i) =>
        base.map((p) => ({
          ...p,
          appearance: { ...p.appearance, hornColor, tailColor: ['ice', 'coal', 'plum', 'lime'][i] },
        }))
      ),
    ]
    sheet('draken-palette', rows, 2)
    writeFileSync(out + '/draken-palette.json', JSON.stringify(rows))
  }
  const ring = collections[ancestry].marks.includes('rings')
  const looks = base.map((p, i) => ({
    ...p,
    appearance: {
      ...p.appearance,
      skin: catalog(p).options.skin.at(-1),
      dye: catalog(p).options.dye.at(-1),
      detail: ring ? 'rings' : 'plain',
    },
  }))
  sheet(ancestry + '-masks', [...groups(probe, 4), ...groups(looks, 4)], 2)
  writeFileSync(out + '/' + ancestry + '.json', JSON.stringify({ base, looks }))
}
