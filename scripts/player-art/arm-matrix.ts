import { heldProp, type Portrait } from '@vagabond/domain/sprite'
import { deriveCharacter } from '@vagabond/domain/character'
import { handChoices, emptyHands } from '@vagabond/domain/gear-actions'
import { itemById } from '@vagabond/domain/gear'
import { ancestries } from '@vagabond/rulebook/people'
import {
  normalizeAppearance,
  randomAppearance,
  catalog,
  palette,
  type Color,
} from '@vagabond/domain/appearance'
import { buyer } from '../../tests/fixtures/purchases'
import { portraitHeight } from '../../apps/web/src/art/pixels'
import { light, probe, raster } from './arm-contact'

// Every entry is tested through the same inventory and grip rules as the
// sheet. Two copies let the chooser offer legal same-item dual grips.
const gear = deriveCharacter({
  ...buyer,
  heroClass: 'wizard',
  perks: { initial: { id: 'cardistry' } },
  purchases: [...itemById.keys()].map((id) => ({ id, quantity: 2 })),
}).gear
type Choice = ReturnType<typeof handChoices>[number]
const prop = (entry?: Choice) => entry && heldProp(entry.line.item, entry.kind, entry.hands)
const options = handChoices(gear, emptyHands, 'left')
const key = (p: Partial<Portrait>) => (p.both ? '2h.' + p.right : (p.left ?? '-') + '.' + (p.right ?? '-'))
const hands = ['left', 'right'] as const
export const pairs = new Map<string, Partial<Portrait>>()
// Item IDs with identical rendered appearances share a raster case.
const record = (p: Partial<Portrait>) => pairs.set(key(p), p)
record({})
for (const left of options) {
  if (left.hands === 2) record({ right: prop(left), both: true })
  else {
    record({ left: prop(left) })
    record({ right: prop(left) })
    for (const right of handChoices(gear, { left, right: undefined }, 'right'))
      record({ left: prop(left), right: prop(right) })
  }
}
const bodies = ancestries
  .map((a) => a.id)
  .sort((a, b) => Number(b === 'spark-kindled') - Number(a === 'spark-kindled'))
const genders = ['masculine', 'feminine'] as const
const brawl = options.filter(
  (o) => o.kind === 'weapon' && o.copy === 1 && o.line.item.weapon?.skills.includes('brawl'),
)
const natural = [
  '-.-',
  'fist.-',
  '-.fist',
  'fist.fist',
  'knife.-',
  '-.knife',
  'knife.knife',
  'knife.fist',
  'fist.knife',
  'shield.-',
  'shield.fist',
  'shield.knife',
]
function brawlSheet(PNG: any, save: Save, ancestry: string) {
  const cases = genders.flatMap((gender) => {
    const base = { ancestry, gender }
    return catalog(base).options.outfit.map((outfit) => ({
      ...base,
      appearance: normalizeAppearance(base, { ...catalog(base).defaults, outfit }),
    }))
  })
  const width = ancestry === 'harpy' ? 120 : 96
  const sheet = () =>
    new PNG({ width: width * natural.length, height: portraitHeight * cases.length, fill: true })
  const charts = { west: sheet(), east: sheet() }
  for (const [row, p] of cases.entries()) {
    const raws = new Map<string, Uint32Array>()
    for (const [column, id] of natural.entries()) {
      const loadout = pairs.get(id)
      if (!loadout) throw Error('Unsupported Brawl comparison ' + id)
      const facing = raster({ ...p, ...loadout })
      const { w, west } = facing
      const clean = id.replaceAll('fist', '-')
      if (clean !== id) {
        const original = raws.get(clean)
        if (!original || west.length !== original.length || !west.every((c, i) => c === original[i]))
          throw Error('Brawl changed the resting artwork ' + id + ' ' + JSON.stringify(p))
      }
      raws.set(id, west)
      for (const direction of ['west', 'east'] as const) {
        const chart = charts[direction],
          data = facing[direction]
        for (let i = 0; i < data.length; i++) {
          const x = column * width + (width - w) / 2 + (i % w),
            y = row * portraitHeight + Math.floor(i / w)
          const rgb = data[i],
            k = 4 * (y * chart.width + x)
          if (rgb) {
            chart.data[k] = rgb >> 16
            chart.data[k + 1] = (rgb >> 8) & 255
            chart.data[k + 2] = rgb & 255
            chart.data[k + 3] = 255
          }
        }
      }
    }
  }
  for (const [direction, chart] of Object.entries(charts)) {
    save(
      ancestry + '-' + direction + '.png',
      PNG.sync.write(chart, { filterType: 0, deflateLevel: 9, deflateStrategy: 0 }),
    )
  }
}
type Wear = Pick<Portrait, 'ancestry' | 'gender' | 'appearance'>
function contrasts(model: Wear) {
  const rgb = (k: Color) =>
    palette[k][1]
      .slice(1)
      .match(/../g)!
      .map((c) => parseInt(c, 16))
  const value = (k: Color) => rgb(k).reduce((sum, c, i) => sum + c * [3, 6, 1][i], 0)
  const saturation = (k: Color) => Math.max(...rgb(k)) - Math.min(...rgb(k))
  const high = (colors: readonly Color[], f: (c: Color) => number) =>
    colors.reduce((a, b) => (f(a) > f(b) ? a : b))
  const { skin, fabric } = catalog(model).options
  const closest = skin
    .flatMap((s) =>
      fabric.map((f) => ({
        skin: s,
        fabric: f,
        diff: rgb(s).reduce((d, v, j) => d + Math.abs(v - rgb(f)[j]), 0),
      })),
    )
    .sort((a, b) => a.diff - b.diff)[0]
  return [
    {
      skin: high(skin, value),
      fabric: high(fabric, (k) => -value(k)),
      trimColor: 'ice',
      secondaryColor: 'pearl',
    },
    {
      skin: high(skin, (k) => -value(k)),
      fabric: high(fabric, value),
      trimColor: 'coal',
      secondaryColor: 'coal',
    },
    { skin: high(skin, saturation), fabric: 'crimson', trimColor: 'lime', secondaryColor: 'teal' },
    { skin: closest.skin, fabric: closest.fabric, trimColor: 'stone', secondaryColor: closest.fabric },
  ].map((colors) => normalizeAppearance(model, { ...model.appearance, ...colors }))
}

function inspect(ancestry: string) {
  const rows: string[] = [],
    flags = new Map<string, number>(),
    colorways: string[] = []
  const slots = [...pairs.values()]
  const log = (...parts: string[]) => {
    const code = parts.join(',')
    flags.set(code, (flags.get(code) ?? 0) + 1)
  }
  for (const gender of genders) {
    const base = { ancestry, gender }
    const { defaults, options: o } = catalog(base)
    const seeds = Array.from({ length: 256 }, (_, i) => ({
      seed: i + 1,
      appearance: randomAppearance(base, i + 1),
    }))
    let seedCount = 0
    for (const outfit of o.outfit) {
      const look = { ...base, appearance: normalizeAppearance(base, { ...defaults, outfit }) }
      let cases = 0,
        isolated = 0,
        minSeam = Infinity,
        minSize = Infinity,
        maxOutside = 0
      const counts = [0, 0, 0, 0, 0, 0]
      function test(p: Portrait, variant: number, tone?: 'warm' | 'cold' | 'off') {
        const { seams, size, outside, gripCount, region, weapon } = probe(p, tone)
        counts[variant]++
        const expect = hands.filter((h) => p[h] && p[h] !== 'fist')
        if (size < 200 || gripCount < expect.length) throw Error('Missing composition ' + JSON.stringify(p))
        if (expect.length && !region) log(ancestry, gender, outfit, key(p), 'no contact at grip')
        if (!weapon && expect.some((h) => !light(p[h])))
          log(ancestry, gender, outfit, key(p), 'invisible item')
        if (outside) log(ancestry, gender, outfit, key(p), 'outside canvas')
        minSize = Math.min(size, minSize)
        maxOutside = Math.max(outside, maxOutside)
        for (const [i, s] of seams.entries()) {
          const seam = s.overlap + s.edge
          minSeam = Math.min(seam, minSeam)
          if (!seam) {
            isolated++
            log(ancestry, gender, outfit, key(p), 'check sleeve ' + i)
          }
          if (s.pixels < 24) log(ancestry, gender, outfit, key(p), 'short sleeve ' + i)
        }
        cases++
      }
      const variants = contrasts(look)
      colorways.push(
        [
          ancestry,
          gender,
          outfit,
          ...variants.map((v) => [v.skin, v.fabric, v.trimColor, v.secondaryColor].join('/')),
        ].join(','),
      )
      for (const props of slots) {
        test({ ...look, ...props }, 0)
        if (!props.left || !props.right) {
          for (const [i, appearance] of variants.entries())
            test({ ...base, appearance, ...props }, i + 1, (['warm', 'cold', 'off', undefined] as const)[i])
        }
      }
      for (const { seed, appearance } of seeds) {
        if (appearance.outfit !== outfit) continue
        seedCount++
        const p = { ...base, appearance, ...slots[(seed * 47) % slots.length] }
        test(p, 5)
        raster(p)
      }
      rows.push(
        [ancestry, gender, outfit, cases, ...counts, minSeam, isolated, minSize, maxOutside].join(','),
      )
    }
    if (seedCount !== 256) throw Error('Unexpected seeds ' + ancestry + ' ' + gender + ' ' + seedCount)
  }
  console.log(ancestry, rows.length, flags.size)
  return { rows, colorways, issues: [...flags].map(([key, n]) => key + ',' + n) }
}
type Save = (name: string, bytes: string | Uint8Array) => void
export function run(PNG: any, save: Save, args: string[]) {
  const filter = args.filter((arg) => !arg.startsWith('--'))
  const focus = bodies.filter((id) => !filter.length || filter.includes(id))
  if (!focus.length) throw Error('No matching ancestry')
  if (args.includes('--brawl')) {
    console.log(brawl.map((o) => [o.line.item.id, prop(o)]))
    for (const id of focus) {
      brawlSheet(PNG, save, id)
      console.log(id)
    }
    return
  }
  console.log(gear.lines.length, options.length, [...pairs.keys()].length)
  if (args.includes('--audit')) {
    save(
      'equipment.csv',
      [
        'id,kind,hands,prop,skills',
        ...options
          .filter((o) => !('copy' in o) || o.copy === 1)
          .map((o) =>
            [o.line.item.id, o.kind, o.hands, prop(o), o.line.item.weapon?.skills.join('/')].join(','),
          ),
      ].join('\n') + '\n',
    )
    save('pairs.txt', [...pairs.keys()].sort().join('\n') + '\n')
    const results = focus.map(inspect)
    save(
      'matrix.csv',
      [
        'ancestry,gender,outfit,cases,poses,lightSkin,darkSkin,saturated,similar,seeded,minContact,noContact,minDrawnPixels,maxClippedPixels',
        ...results.flatMap((r) => r.rows),
      ].join('\n') + '\n',
    )
    save(
      'colors.csv',
      [
        'ancestry,gender,outfit,lightSkin,darkSkin,saturated,similar',
        ...results.flatMap((r) => r.colorways),
      ].join('\n') + '\n',
    )
    const issues = results.flatMap((r) => r.issues)
    save('flags.csv', ['ancestry,gender,outfit,loadout,check,count', ...issues].join('\n') + '\n')
    if (issues.length) throw Error(issues.length + ' cases need inspection in flags.csv')
    return
  }
  const checks = args.includes('--items')
    ? [...pairs.keys()].filter((k) => k.includes('-') || k.startsWith('2h'))
    : [
        '-.torch',
        'torch.-',
        '-.lantern',
        'lantern.-',
        '-.cards',
        'cards.-',
        'knife.cards',
        'torch.knife',
        'knife.torch',
      ]
  const rows = []
  for (const ancestry of focus)
    for (const gender of genders) {
      const base = { ancestry, gender }
      for (const outfit of catalog(base).options.outfit)
        for (const slot of checks) {
          const p = { ...base, appearance: normalizeAppearance(base, { outfit }), ...pairs.get(slot) }
          const q = probe(p)
          for (const s of q.seams)
            rows.push([ancestry, gender, outfit, slot, s.hand, s.pixels, s.overlap, s.edge, q.outside])
        }
    }
  save(
    'seams.csv',
    ['ancestry,gender,outfit,loadout,hand,pixels,overlap,edge,outside', ...rows.map((r) => r.join(','))].join(
      '\n',
    ) + '\n',
  )
  console.log(rows.length)
}
