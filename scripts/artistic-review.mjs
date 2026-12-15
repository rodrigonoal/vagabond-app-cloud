import { api, render, sheet, out } from './sprite-render.mjs'
import { writeFileSync } from 'node:fs'
const ids = Object.keys(api.collections)
const variants = process.argv.slice(2)
const records = {}
function grid(name, rows, scale = 2) {
  records[name] = rows
  const pixels = rows.map((row) => row.map(({ east, ...p }) => render(p, east)))
  sheet(name, pixels, scale)
  sheet(name + '-native', pixels)
}
function style(ancestry, i) {
  const gender = i < 4 ? 'masculine' : 'feminine'
  const { options, defaults } = api.catalog({ ancestry, gender })
  const choose = (k, ...colors) => colors.find((c) => options[k].includes(c)) || options[k][0]
  return {
    ancestry,
    gender,
    appearance: {
      ...defaults,
      beard: 'none',
      detail: 'plain',
      hair: options.hair[i % 4],
      skin: choose('skin', 'sand', 'pearl', 'jade', 'azure', 'ice'),
      dye: choose('dye', 'jade', 'indigo', 'plum', 'copper', 'sun'),
      outfit: options.outfit[i % 4],
      fabric: 'indigo',
      ...(options.hornColor && { hornColor: 'lime' }),
      ...(options.tailColor && { tailColor: 'plum' }),
    },
  }
}
const row = (id) => Array.from({ length: 8 }, (_, i) => style(id, i))
if (!variants.length || variants.includes('faces')) {
  for (let i = 0; i < ids.length; i += 3) grid('faces-' + i / 3, ids.slice(i, i + 3).map(row), 2)
  grid('issues', ['draken', 'centaur', 'changeling', 'human', 'orc', 'kobold'].map(row))
}
if (variants.includes('large')) for (let id of ids) grid(id, [row(id).slice(0, 4), row(id).slice(4)], 4)
if (variants.includes('armor')) {
  const weights = api.armorStyles
  for (let j = 0; j < ids.length; j += 5) {
    const rows = ids.slice(j, j + 5).map((ancestry) =>
      Array.from({ length: 6 }, (_, n) => {
        const p = style(ancestry, n + (n >= 3 ? 1 : 0))
        const { defaults } = api.catalog(p)
        return {
          ...p,
          appearance: { ...defaults, beard: 'none', hair: p.appearance.hair, outfit: weights[n % 3] },
        }
      })
    )
    grid('armor-' + j, rows)
    grid(
      'armed-' + j,
      rows.map((row) =>
        row.map((p, n) => ({
          ...p,
          ...[
            { right: 'sword', left: 'shield' },
            { both: true, right: 'bow' },
            { both: true, right: 'axe' },
          ][n % 3],
          east: !!(n % 2),
        }))
      )
    )
  }
}
if (variants.includes('evidence')) {
  function sample(ancestry, hair, outfit, skin, dye, patch = {}, gear = {}) {
    const p = { ancestry, gender: ancestry === 'orc' || ancestry === 'dwarf' ? 'masculine' : 'feminine' }
    return {
      ...p,
      ...gear,
      appearance: api.normalizeAppearance(p, {
        hair,
        outfit,
        skin,
        dye,
        detail: 'plain',
        beard: 'none',
        fabric: 'indigo',
        ...patch,
      }),
    }
  }
  const guard = { right: 'sword', left: 'shield', armor: 'medium' }
  grid(
    'reported',
    [
      [
        sample('draken', 'crop', 'court', 'sand', 'jade', { hornColor: 'lime' }),
        sample('centaur', 'crop', 'vest', 'sand', 'umber'),
        sample('orc', 'bare', 'vest', 'jade', 'coal'),
        sample('changeling', 'curls', 'robe', 'pearl', 'pearl'),
      ],
      [
        sample('human', 'tied', 'court', 'honey', 'coal'),
        sample('human', 'curls', 'court', 'honey', 'coal'),
        sample('frost-kindled', 'tied', 'coat', 'ice', 'ice', {}, guard),
        sample('kobold', 'horns', 'vest', 'bronze', 'copper', { tailColor: 'plum' }),
      ],
      [
        sample('halfling', 'braids', 'vest', 'honey', 'copper'),
        sample('fiend', 'tied', 'vest', 'rose', 'coal'),
        sample('harpy', 'crest', 'mantle', 'sand', 'plum'),
        sample('harpy', 'crown', 'robe', 'honey', 'sun'),
      ],
      [
        sample('flame-kindled', 'sweep', 'court', 'honey', 'copper'),
        sample('air-kindled', 'curls', 'robe', 'sand', 'azure'),
        sample('dwarf', 'crop', 'vest', 'honey', 'pearl', { beard: 'moustache' }),
        sample('draken', 'tied', 'coat', 'honey', 'pearl', { tailColor: 'plum' }),
      ],
      [
        sample('orc', 'braids', 'heavy-armor', 'jade', 'coal', { detail: 'rings' }),
        sample('frost-kindled', 'tied', 'medium-armor', 'ice', 'ice', {}, guard),
        sample('harpy', 'sweep', 'light-armor', 'honey', 'pearl', {}, { armor: 'light' }),
        sample('lepus', 'tuft', 'heavy-armor', 'pearl', 'coal', {}, { armor: 'heavy' }),
      ],
    ],
    3
  )
  for (let i = 0; i < ids.length; i += 7)
    grid(
      'same-' + i,
      ids
        .slice(i, i + 7)
        .map((id) =>
          row(id).map((p, n) => ({
            ...p,
            east: !!(n % 2),
            appearance: { ...p.appearance, outfit: 'medium-armor' },
          }))
        ),
      2
    )
  grid(
    'plait',
    ['masculine'].map((gender) =>
      api
        .catalog({ ancestry: 'orc', gender })
        .options.hair.map((hair) => sample('orc', hair, 'medium-armor', 'jade', 'coal'))
    )
  )
}
if (variants.includes('wardrobe')) {
  for (let i = 0; i < ids.length; i += 7) {
    const rows = []
    for (const ancestry of ids.slice(i, i + 7))
      for (const gender of ['masculine', 'feminine']) {
        const base = { ancestry, gender }
        const { options, defaults } = api.catalog(base)
        const tiles = options.outfit.map((outfit) => {
          let body = false
          const pixels = new Uint32Array(96 * api.portraitHeight)
          render({ ...base, appearance: { ...defaults, outfit } }, false, {
            layer(layer) {
              body = layer === 'body'
            },
            pixel(x, y, color) {
              if (body) pixels[(y + api.headroom) * 96 + x] = Number.parseInt(color.slice(1), 16)
            },
          })
          return pixels
        })
        rows.push(tiles)
      }
    sheet('wardrobe-' + i, rows)
  }
}
if (variants.includes('alternate')) {
  // Revisit every cut with a different fabric, complexion, detail and pose.
  for (let i = 0; i < ids.length; i += 3) {
    const rows = ids.slice(i, i + 3).map((id, j) =>
      row(id).map((p, n) => {
        const { options } = api.catalog(p)
        const gear = [
          { right: 'sword', left: 'shield' },
          { right: 'bow', both: true },
          { left: 'staff' },
          { right: 'axe', both: true },
        ][(j + n) % 4]
        return {
          ...p,
          ...gear,
          east: !!((n + j) % 2),
          appearance: {
            ...api.randomAppearance(p, 1983 + 8 * (i + j) + n),
            hair: p.appearance.hair,
            skin: options.skin.at(-1),
            dye: options.dye.at(-1),
            detail: options.detail[1 + (n % (options.detail.length - 1))],
            outfit: api.armorStyles[(j + n) % 3],
          },
        }
      })
    )
    grid('alternate-' + i, rows)
  }
}
writeFileSync(out + '/art-' + (variants[0] || 'faces') + '.json', JSON.stringify(records, null, 2) + '\n')
