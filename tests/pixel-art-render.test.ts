import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { catalog, normalizeAppearance, ratEars } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { concealed } from '../apps/web/src/art/fitting'
import { hasTrim, nativeSize } from '../apps/web/src/art/miniature'
import { adventurer } from '../apps/web/src/art/adventurer'
import { creature, creatureCanvas } from '../apps/web/src/art/creatures'
import type { Pose } from '../apps/web/src/art/registration'
import { pixels, portraitHeight, headroom, ink } from '../apps/web/src/art/pixels'

// Capture the native raster without relying on a browser PNG encoder.
function raster(input: Portrait | string, east = false, pose?: (value: Pose) => void, headOnly = false) {
  const [width, height] =
    typeof input === 'string' ? creatureCanvas(input) : [nativeSize(input), portraitHeight]
  const grid = Array(width * height).fill('')
  const context = {
    canvas: { width, height },
    fillStyle: '',
    clearRect() {
      grid.fill('')
    },
    fillRect(x: number, y: number) {
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= width || y < 0 || y >= height)
        throw Error('Outside canvas')
      grid[y * width + x] = this.fillStyle
    },
  }
  const brush = pixels(context as unknown as CanvasRenderingContext2D)
  if (typeof input === 'string') creature(brush, input)
  else adventurer({ ...brush, pose }, input, false, headOnly)
  brush.finish(east)
  return grid
}

// Landmarks in the illustrated source are relative to the 96px body,
// even when a weapon has made the native frame wider.
function bodyRaster(input: Portrait,east=false,pose?: (value: Pose) => void,headOnly=false) {
  const grid=raster(input,east,pose,headOnly)
  const width=nativeSize(input), inset=(width-96)/2
  return inset?grid.filter((_,i)=>i%width>=inset&&i%width<inset+96):grid
}

test('Lepus ranger hoods follow the garment fabric without recoloring the ears, muzzle or eye', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const hero = { ancestry: 'lepus', gender }
    const { defaults, options } = catalog(hero)
    expect(options.hair.at(-1)).toBe('hood')
    const appearance = { ...defaults, hair: 'hood' } as const
    for (const east of [false, true]) {
      const bare = bodyRaster({ ...hero, appearance }, east, undefined, true)
      const cloth = bodyRaster({ ...hero, appearance: { ...appearance, fabric: 'azure' } }, east, undefined, true)
      const fur = bodyRaster({ ...hero, appearance: { ...appearance, skin: 'honey' } }, east, undefined, true)
      expect(bare.filter((c,i) => c !== cloth[i]).length).toBeGreaterThan(200)
      expect(bare.filter((c,i) => c !== fur[i]).length).toBeGreaterThan(150)
      expect(bare.every((c,i) => c === cloth[i] || c === fur[i])).toBe(true)
      const marks = options.detail.map(detail =>
        bodyRaster({ ...hero, appearance: { ...appearance, detail } }, east, undefined, true).join('|'))
      expect(new Set(marks).size).toBe(options.detail.length)
    }
  }
})

test('Ratman tails remain visible behind raised wrists and independent of fur and fabric', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const identity = { ancestry: 'ratman', gender }
    const { defaults, options } = catalog(identity)
    for (const outfit of options.outfit) {
      for (const gear of [{}, { right: 'bow', both: true }, { left: 'knife' }, { left: 'torch' }] as const) {
        const tail = (skin: 'coal' | 'cream', fabric: 'azure' | 'teal') =>
          bodyRaster({ ...identity, ...gear, appearance: { ...defaults, skin, fabric, outfit } })
            .flatMap((color, i) => i % 96 >= 65 && i >= 96 * (headroom + 43) && color === '#ff815a' ? [i] : [])
        const original = tail('coal', 'azure')
        expect(original.length, gender + ' ' + outfit).toBeGreaterThan(20)
        expect(tail('cream', 'teal')).toEqual(original)
      }
    }
  }
})

test('Ratazana faces retain all eight ear silhouettes and the hood follows fabric', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const identity = { ancestry: 'ratman', gender }
    const { defaults, options } = catalog(identity)
    expect(options.hair).toHaveLength(8)
    const faces = new Set<string>()
    for (const hair of options.hair) {
      expect(normalizeAppearance(identity, { hair })).toMatchObject({ hair, earShape: ratEars(hair) })
      for (const earShape of options.earShape!) {
        const appearance = { ...defaults, hair, earShape }
        const head = bodyRaster({ ...identity, appearance }, false, undefined, true)
        faces.add(head.join('|'))
        if (hair === 'hood') {
          const change = bodyRaster({ ...identity, appearance: { ...appearance, fabric: 'rose' } }, false, undefined, true)
          expect(head.filter((p, i) => p !== change[i]).length).toBeGreaterThan(50)
        }
      }
    }
    expect(faces.size).toBe(64)
  }
  expect(normalizeAppearance({ ancestry: 'human' }, { earShape: 'torn' })).not.toHaveProperty('earShape')
})

test('all published profiles have ink and transparent breathing room', () => {
  for (const id of gmReferenceProfileById.keys()) {
    const data = raster(id)
    expect(data.filter(Boolean).length, id).toBeGreaterThan(50)
    expect(data.includes(''), id).toBe(true)
    const [w] = creatureCanvas(id)
    expect(
      data.every((ink, i) => !ink || (i >= w && i < data.length - w && i % w > 0 && i % w < w - 1)),
      id
    ).toBe(true)
  }
})

test('lifting the Hobbit hand keeps the entire exposed scarf tip', () => {
  const base = { ancestry: 'halfling', gender: 'feminine' } as const
  const p = { ...base, appearance: { ...catalog(base).defaults, outfit: 'scarf', trimColor: 'crimson' } } as const
  const idle = bodyRaster(p)
  for (const right of ['sword', 'bow'] as const) {
    const equipped = bodyRaster({ ...p, right, both: true })
    for (let y = 68; y < 77; y++) {
      const start = (headroom + y) * 96 + 67
      expect(equipped.slice(start - 11, start - 2).every(Boolean)).toBe(true)
      expect(idle[start], right + ' row ' + y).toBeTruthy()
      expect(equipped.slice(start, start + 6)).toEqual(idle.slice(start, start + 6))
    }
  }
})

test('gel and female Kobold markings leave both visible irises intact', () => {
  for (const ancestry of ['acid-kindled', 'kobold'] as const) {
    for (const gender of ['masculine', 'feminine'] as const) {
      if (ancestry === 'kobold' && gender === 'masculine') continue
      const base = { ancestry, gender }
      const { options, defaults } = catalog(base)
      for (const hair of options.hair) {
        const iris = (detail: typeof defaults.detail) => {
          const appearance = { ...defaults, hair, detail }
          const black = raster({ ...base, appearance: { ...appearance, eyes: 'black' } })
          const sun = raster({ ...base, appearance: { ...appearance, eyes: 'sun' } })
          return black.flatMap((c, i) => c !== sun[i] ? [i] : [])
        }
        const original = iris('plain')
        expect(original.length).toBeGreaterThan(12)
        for (const mark of options.detail) expect(iris(mark), ancestry + ' ' + hair + ' ' + mark).toEqual(original)
      }
    }
  }
})

test('lifting a bow reveals skin-colored tail scales behind all six Kobold armor cuffs', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const base = { ancestry: 'kobold', gender, right: 'bow', both: true } as const
    for (const outfit of ['light-armor', 'medium-armor', 'heavy-armor'] as const) {
      const pose = (skin: 'moss' | 'azure') =>
        bodyRaster({ ...base, appearance: { ...normalizeAppearance(base, { outfit, skin }), tailColor: 'plum' } })
      const green = pose('moss')
      const blue = pose('azure')
      for (let y = 69; y <= 73; y++) {
        for (let x = 69; x <= 73; x++) {
          const index = (headroom + y) * 96 + x
          expect(green[index]).toBeTruthy()
          expect(green[index]).not.toBe(blue[index])
        }
      }
    }
  }
})

test('the masculine Orc mane and braid leave the collar and far shoulder visible', () => {
  const base = { ancestry: 'orc', gender: 'masculine' } as const
  const { defaults, options } = catalog(base)
  for (const outfit of options.outfit) {
    for (const east of [false, true]) {
      const view = (hair: 'bare' | 'braids' | 'ringlets') =>
        raster({ ...base, appearance: { ...defaults, outfit, hair, dye: 'pearl' } }, east)
      const bare = view('bare')
      for (const hair of ['braids', 'ringlets'] as const) {
        const grid = view(hair)
        const label = [hair, outfit, east].join(' ')
        expect(grid.some((v, i) => v !== bare[i]), label).toBe(true)
        for (let y = 52; y <= 62; y++) {
          for (let x = y >= 54 && y <= 57 ? 55 : 62; x <= 72; x++) {
            const i = (headroom + y) * 96 + (east ? 95 - x : x)
            expect(grid[i], label).toBe(bare[i])
          }
        }
      }
    }
  }
})

test('lifting the far hand reveals the lining of the human coat in either facing', () => {
  const base = { ancestry: 'human', gender: 'masculine' } as const
  const appearance = normalizeAppearance(base, { hair: 'crop', outfit: 'coat' })
  for (const gear of [{ right: 'axe', both: true }, { left: 'sword' }] as const) {
    for (const east of [false, true]) {
      const grid = bodyRaster({ ...base, appearance, ...gear }, east)
      for (let y = 71; y <= 78; y++) {
        for (let x = 65; x <= 68; x++) expect(grid[(headroom + y) * 96 + (east ? 95 - x : x)]).toBeTruthy()
      }
    }
  }
})

const raijinStyles = (['masculine', 'feminine'] as const).flatMap((gender) =>
  catalog({ ancestry: 'spark-kindled', gender }).options.hair.map((hair) => ({ gender, hair }))
)

test.each(raijinStyles)('Raijin patch covers the near iris behind the fringe • $gender $hair', ({ gender, hair }) => {
  const identity = { ancestry: 'spark-kindled', gender } as const
  const { options, defaults } = catalog(identity)
  for (const outfit of options.outfit) for (const east of [false, true]) {
    const appearance = { ...defaults, hair, outfit }
    const render = (patch: boolean, eyes: typeof defaults.eyes, alternate = false) => raster({
      ...identity,
      appearance: {
        ...appearance,
        detail: patch ? 'eyepatch' : 'plain',
        eyes,
        dye: alternate ? 'pearl' : 'plum',
        lightningColor: alternate ? 'ice' : 'gold',
      },
    }, east)
    const plain = render(false, 'lime'), dark = render(false, 'black')
    const covered = render(true, 'lime')
    const contrast = render(false, 'lime', true)
    const eyes = plain.flatMap((c, i) => c !== dark[i] ? [i] : [])
    const x = (n: number) => east ? 95 - n % 96 : n % 96
    const single = gender === 'masculine' && hair === 'crop'
    const left = single ? -Infinity : Math.min(...eyes.map(x))
    const far = eyes.filter((n) => x(n) <= left + 2)
    const near = eyes.filter((n) => x(n) > left + 2)
    const label = [hair, outfit, east].join(' ')
    if (single) expect(far, label).toHaveLength(0)
    else expect(far.length, label).toBeGreaterThan(0)
    expect(near.length, label).toBeGreaterThan(8)
    for (const color of options.eyes) {
      const open = render(false, color), patched = render(true, color)
      expect(far.every((n) => open[n] === patched[n]), label).toBe(true)
      expect(near.every((n) => plain[n] !== covered[n] && covered[n] === patched[n]), label).toBe(true)
    }
    expect(plain.every((c, n) => c === contrast[n] || c === covered[n]), label).toBe(true)
  }
})

test('lifting the Raijin arm preserves both the inner lining and the tip of the travel cloak', () => {
  const base = { ancestry: 'spark-kindled', gender: 'feminine' } as const
  const appearance = normalizeAppearance(base, { hair: 'streak', outfit: 'traveler' })
  for (const gear of [{ right: 'bow', both: true }, { left: 'staff' }, { left: 'shield' }] as const) {
    for (const east of [false, true]) {
      const grid = bodyRaster({ ...base, appearance, ...gear }, east)
      for (const [left, right, y] of [[56, 60, 62], [57, 60, 66], [60, 62, 70]]) {
        for (let x = left; x <= right; x++) expect(grid[(headroom + y) * 96 + (east ? 95 - x : x)]).toBeTruthy()
      }
    }
  }
})

test('ancestries remain distinct with matching colors, clothes and armor', () => {
  const silhouettes = new Set<string>()
  for (const { id: ancestry } of ancestries) {
    const appearance = normalizeAppearance(
      { ancestry },
      { fabric: 'teal', outfit: 'vest', hair: 'crop', dye: 'umber' }
    )
    const naked = { ancestry, appearance }
    const before = raster(naked)
    expect(raster({ ...naked, armor: 'heavy' }), ancestry).toEqual(before)
    const equipped = raster({ ...naked, armor: 'heavy', right: 'sword', left: 'shield' })
    silhouettes.add(equipped.join('|'))
    expect(equipped, ancestry).not.toEqual(before)
    expect(raster(naked), ancestry).toEqual(before)
    expect(raster({ ...naked, gender: 'feminine' }), ancestry).not.toEqual(before)
  }
  expect(silhouettes.size).toBe(ancestries.length)
})

test('grip, shield and weapon variants produce different pixels without changing the saved look', () => {
  const ancestry = 'goblin'
  const appearance = normalizeAppearance({ ancestry }, { outfit: 'court', fabric: 'plum', detail: 'rings' })
  const identity = { ancestry, appearance }
  const loadouts: Portrait[] = [
    identity,
    { ...identity, right: 'sword' },
    { ...identity, right: 'knife' },
    { ...identity, left: 'sword' },
    { ...identity, right: 'sword', left: 'shield' },
    { ...identity, right: 'sword', both: true },
    { ...identity, right: 'bow', both: true },
    { ...identity, right: 'axe', both: true },
    { ...identity, right: 'staff', both: true },
    { ...identity, right: 'spear', both: true },
  ]
  expect(new Set(loadouts.map((item) => raster(item).join('|'))).size).toBe(loadouts.length)
  expect(appearance).toMatchObject({ outfit: 'mantle', fabric: 'plum', detail: 'rings' })
})

test('all offered options leave distinct pixels on their intended base', () => {
  for (const { id: ancestry } of ancestries)
    for (const gender of ['masculine', 'feminine'] as const) {
      const p = { ancestry, gender }
      const { options, defaults } = catalog(p)
      for (const [key, values] of Object.entries(options)) {
        // Hair dye is hidden on a bare head. Equip the first available style.
        const hair = key === 'dye' ? (options.hair.find((h) => h !== 'bare') ?? defaults.hair) : defaults.hair
        // A visible iris must respond to every eye color. A fully occluded one must leave no trace.
        if (key === 'eyes') {
          for (const style of options.hair) {
            const hidden = concealed[ancestry]?.[Number(gender === 'feminine')].includes(style)
            const variants = values.map((eyes) =>
              raster({ ...p, appearance: { ...defaults, hair: style, eyes, detail: 'plain' } }).join('|')
            )
            expect(new Set(variants).size, [ancestry, gender, style].join(' ')).toBe(hidden ? 1 : values.length)
          }
          continue
        }
        const outfit = key === 'secondaryColor' ? 'laurewind' :
          key === 'trimColor' ? options.outfit.find((o) => hasTrim(p, o))! : defaults.outfit
        const tail = ancestry === 'draken' ? { tailStyle: 'spined' as const } : {}
        const rendered = values.map((value) =>
          raster({ ...p, appearance: { ...defaults, hair, outfit, ...tail, [key]: value } }).join('|')
        )
        expect(new Set(rendered).size, [ancestry, gender, key].join(' ')).toBe(values.length)
      }
    }
}, 20000)

test('every outfit has a visible accent independent of the main fabric', () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const p = { ancestry, gender }
      const { options, defaults } = catalog(p)
      for (const outfit of options.outfit) {
        const name = [ancestry, gender, outfit].join(' ')
        // Keep the folded-ear reference for the scarf. The long fringe
        // covers its trailing end and is checked separately below.
        // Use the short crest to expose the shoulder of the Raijin wraps.
        const hair = ancestry === 'lepus' && gender === 'feminine' && outfit === 'light-armor' ? 'fold'
          : ancestry === 'spark-kindled' && gender === 'feminine' && outfit === 'wraps' ? 'crest' : defaults.hair
        const appearance = { ...defaults, hair, outfit, fabric: 'indigo', trimColor: 'lime' } as const
        const base = raster({ ...p, appearance })
        const accent = raster({ ...p, appearance: { ...appearance, trimColor: 'crimson' } })
        const cloth = raster({ ...p, appearance: { ...appearance, fabric: 'azure' } })
        expect(hasTrim(p, outfit), name).toBe(true)
        // Catch tiny fittings and accents fully hidden behind a beard or a sleeve.
        expect(base.filter((v, i) => v !== accent[i]).length, name).toBeGreaterThanOrEqual(30)
        expect(base.some((v, i) => v !== cloth[i]), name).toBe(true)
        expect(base.every((v, i) => v === accent[i] || v === cloth[i]), name).toBe(true)
      }
    }
  }
})

test('the Lepus fringe covers the trailing scarf but leaves the collar dye visible', () => {
  const p = { ancestry: 'lepus', gender: 'feminine' } as const
  const { defaults } = catalog(p)
  for (const east of [false, true]) {
    const original = raster(p, east)
    const recolored = (change: Partial<typeof defaults>) =>
      raster({ ...p, appearance: { ...defaults, ...change } }, east)
    const scarf = recolored({ trimColor: 'crimson' })
    const fabric = recolored({ fabric: 'azure' })
    const changed = original.flatMap((v, i) => v !== scarf[i] ? [i] : [])
    expect(changed).toHaveLength(11)
    for (const i of changed) {
      expect([58, 59, 60, 61]).toContain(Math.floor(i / 96) - headroom)
      expect(fabric[i]).toBe(original[i])
    }
  }
})

test('Kobold and Human scarves change across the folds while the gold buckle and clasp stay fixed', () => {
  const hardware = ['#ce691a', '#f99c2d', '#ffd460']
  for (const ancestry of ['kobold', 'human']) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const p = { ancestry, gender }
      const heads = ancestry === 'kobold' && gender === 'feminine'
        ? ['frill', 'fins'] as const : [catalog(p).defaults.hair]
      for (const hair of heads) for (const east of [false, true]) {
        const original = normalizeAppearance(p, { outfit: 'scarf', hair })
        const source = raster({ ...p, appearance: original }, east)
        const red = raster({ ...p, appearance: { ...original, trimColor: 'crimson' } }, east)
        const ice = raster({ ...p, appearance: { ...original, trimColor: 'ice' } }, east)
        expect(red.filter((v, i) => v !== ice[i]).length).toBeGreaterThan(200)
        expect(source.some((v) => hardware.includes(v))).toBe(true)
        expect(source.every((v, i) => !hardware.includes(v) || (red[i] === v && ice[i] === v))).toBe(true)
        // The mouths use the same red pigment as the scarf.
        const aboveScarf = (headroom + (ancestry === 'kobold' ? 52 : 45)) * 96
        // The slimmer frilled cheek exposes two additional scarf pixels on row 51.
        const exposed = ancestry === 'kobold' && gender === 'feminine' && hair === 'frill'
          ? [aboveScarf - 96 + (east ? 41 : 53), aboveScarf - 96 + (east ? 42 : 54)]
          : []
        const changes = red.slice(0, aboveScarf).flatMap((v, i) => v !== ice[i] ? [i] : [])
        expect(changes).toEqual(exposed)
        expect(source.every((v, i) => i < aboveScarf || v !== '#d6484d' || red[i] !== ice[i])).toBe(true)
      }
    }
  }
})

test('garment accents leave the lightning intact', () => {
  const p = { ancestry: 'spark-kindled', gender: 'masculine' as const, right: 'sword' as const }
  const { defaults } = catalog(p)
  expect(hasTrim(p, defaults.outfit)).toBe(true)
  for (const east of [false, true]) {
    const gold = raster({ ...p, appearance: { ...defaults, trimColor: 'gold' } }, east)
    const jade = raster({ ...p, appearance: { ...defaults, trimColor: 'jade' } }, east)
    const changes = gold.flatMap((c, i) => c !== jade[i] ? [c] : [])
    expect(changes.length).toBeGreaterThan(0)
    expect(changes.every((c) => ['#ce691a', '#f99c2d', '#ffd460'].includes(c))).toBe(true)
    expect(jade).toContain('#ffd460')
  }
})

test('airborne Harpies hide both hand slots and restore the original held artwork when landed', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const hero = { ancestry: 'harpy', gender } as const
    for (const east of [false, true]) {
      const bare = bodyRaster(hero, east)
      const flying = raster({ ...hero, airborne: true }, east)
      for (const gear of [
        { left: 'shield', right: 'sword' }, { right: 'bow', both: true },
        { left: 'torch', right: 'lantern' }, { left: 'axe', right: 'axe' },
      ] as const) {
        const equipped = { ...hero, ...gear }
        const landed = bodyRaster(equipped, east)
        expect(landed).not.toEqual(bare)
        expect(raster({ ...equipped, airborne: true }, east)).toEqual(flying)
        expect(bodyRaster({ ...equipped, airborne: false }, east)).toEqual(landed)
      }
    }
  }
})

test('Harpy wings follow old saves until a separate feather color is selected', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    for (const airborne of [false, true]) {
      const p = { ancestry: 'harpy', gender, right: 'bow', both: true, airborne } as const
      const { defaults, options } = catalog(p)
      for (const outfit of options.outfit) {
        const pose = (dye: 'pearl' | 'coal', wingColor?: 'pearl' | 'coal') =>
          raster({ ...p, appearance: normalizeAppearance(p, { ...defaults, outfit, dye, wingColor }) })
        const linked = pose('coal')
        expect(linked).toEqual(pose('coal', 'coal'))
        const feathers = pose('coal', 'pearl')
        const hair = pose('pearl', 'coal')
        // The dancer's broad skirt and the bow occlude both folded primaries.
        const area = airborne ? 600 : outfit === 'skyDancer' ? 290 : 300
        expect(linked.filter((c, i) => c !== feathers[i]).length, outfit).toBeGreaterThan(area)
        expect(linked.every((c, i) => c === hair[i] || c === feathers[i]), outfit).toBe(true)
        expect(pose('pearl').every((c, i) => c === (hair[i] === linked[i] ? feathers[i] : hair[i]))).toBe(true)
      }
    }
  }
  expect(normalizeAppearance({ ancestry: 'human' }, { wingColor: 'ice' })).not.toHaveProperty('wingColor')
})

test('clothing trim leaves the Harpy talons gold on every outfit', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    for (const airborne of [false, true]) {
      const p = { ancestry: 'harpy', gender, airborne }
      const { defaults, options } = catalog(p)
      for (const outfit of options.outfit) {
        const pair = (['gold', 'jade'] as const).map((trimColor) =>
          raster({ ...p, appearance: { ...defaults, outfit, trimColor } })
        )
        const feet = (headroom + (airborne ? 78 : 87)) * nativeSize(p)
        expect(pair[0].slice(feet).some(Boolean)).toBe(true)
        expect(pair[0].slice(feet)).toEqual(pair[1].slice(feet))
        expect(pair[0].some((c, i) => c !== pair[1][i])).toBe(hasTrim(p, outfit))
      }
    }
  }
})

test('Draken can remove the whole tail on every outfit without losing the horn choices', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const p = { ancestry: 'draken', gender }
    const { defaults, options } = catalog(p)
    for (const hair of options.hair) {
      const heads = options.hornShape!.map((hornShape) =>
        bodyRaster({ ...p, appearance: { ...defaults, hair, hornShape, hornColor: 'ice' } }).join('|')
      )
      expect(new Set(heads).size, hair).toBe(3)
    }
    for (const outfit of options.outfit) for (const both of [true, false]) for (const east of [true, false]) {
      const pose = { ...p, ...(both ? { right: 'bow', both } as const : {}) }
      const appear = { ...defaults, outfit, tailStyle: 'tailless' } as const
      const hidden = bodyRaster({ ...pose, appearance: appear }, east)
      const tinted = bodyRaster({ ...pose, appearance: { ...appear, spineColor: 'lime', tailColor: 'azure' } }, east)
      expect(hidden.every((ink, i) => ink === tinted[i]), outfit).toBe(true)
      const original = bodyRaster({ ...pose, appearance: { ...defaults, outfit, tailStyle: 'spined' } }, east)
      const difference = original.filter((ink, i) => ink !== hidden[i])
      expect(difference.length, outfit).toBeGreaterThan(80)
      // Removing the tail exposes a rim of outline ink and, on some feminine
      // cuts, the ends of the hair behind the shoulder.
      const hair = bodyRaster({ ...p, appearance: appear }, east, undefined, true)
      expect(hidden.every((pixel, i) => !pixel || pixel === ink || pixel === original[i] || pixel === hair[i]), outfit).toBe(true)
    }
  }
})

test('lifting the rear hand preserves the inner contour of the spined tail', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const p = { ancestry: 'draken', gender }
    const { defaults, options } = catalog(p)
    for (const outfit of options.outfit) {
      const look = (color: 'ice' | 'jade') => ({
        ...p, appearance: { ...defaults, outfit, tailStyle: 'spined' as const, tailColor: color, spineColor: color },
      })
      const rest = bodyRaster(look('ice'))
      const other = bodyRaster(look('jade'))
      const raised = bodyRaster({ ...look('ice'), right: 'bow', both: true })
      const exposed = rest.filter((c, i) => c !== other[i] && c === raised[i] &&
        [-96, -1, 1, 96].some(step => rest[i + step] && !raised[i + step]))
      expect(exposed, gender + ' ' + outfit).toEqual([])
    }
  }
})

test('Draken hide trim stops above the toe claws and a raised bow keeps the tail below the cuff', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const p = { ancestry: 'draken', gender }
    const { defaults, options } = catalog(p)
    const hide = (trimColor: 'ice' | 'jade') =>
      bodyRaster({ ...p, appearance: { ...defaults, outfit: 'hide', trimColor } })
    const feet = (headroom + 86) * 96
    expect(hide('ice').slice(feet)).toEqual(hide('jade').slice(feet))
    for (const outfit of options.outfit) {
      let below = 0
      const scales = (raised: boolean) => {
        const grid = (tailColor: 'moss' | 'azure') =>
          bodyRaster(
            { ...p, appearance: { ...defaults, outfit, tailStyle: 'spined' as const, tailColor }, ...(raised ? { right: 'bow', both: true } as const : {}) },
            false,
            ({ far }) => { below = (headroom + far.y + 6) * 96 }
          )
        const green = grid('moss')
        const blue = grid('azure')
        return new Set(green.flatMap((c, i) => i >= below && c !== blue[i] ? [i] : []))
      }
      const resting = scales(false)
      const raised = scales(true)
      expect(resting.size, outfit).toBeGreaterThan(0)
      expect([...resting].filter((i) => !raised.has(i)), outfit).toEqual([])
    }
  }
})

test('the ochre border of both Infernal coats responds to the trim swatch', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const p = { ancestry: 'fiend', gender }
    const { defaults } = catalog(p)
    const coat = (trimColor: 'gold' | 'jade') => raster({ ...p, appearance: { ...defaults, trimColor } })
    const gold = coat('gold')
    const jade = coat('jade')
    expect(gold.filter((c, i) => (c === '#c7855e' || c === '#f6b576') && c !== jade[i]).length).toBeGreaterThan(50)
  }
})

test('both bases remain distinct at the face and body in each loadout', () => {
  const equipment: Omit<Portrait, 'ancestry'>[] = [
    {},
    { right: 'sword', left: 'shield', armor: 'heavy' },
    { right: 'knife', armor: 'light' },
    { right: 'bow', both: true },
    { right: 'staff', both: true },
    { right: 'sword', both: true },
  ]
  for (const { id: ancestry } of ancestries) {
    const appearance = normalizeAppearance(
      { ancestry },
      { beard: 'none', hair: 'crop', detail: 'plain', outfit: 'vest', fabric: 'teal' }
    )
    const saved = JSON.stringify(appearance)
    for (const gear of equipment) {
      const p = { ancestry, appearance, ...gear }
      const m = raster(p),
        f = raster({ ...p, gender: 'feminine' })
      const middle = m.length / 2
      const changed = m.map((color, i) => Number(color !== f[i]))
      expect(changed.slice(0, middle).filter(Boolean).length, ancestry).toBeGreaterThan(20)
      expect(changed.slice(middle).filter(Boolean).length, ancestry).toBeGreaterThan(20)
    }
    expect(JSON.stringify(appearance)).toBe(saved)
  }
})

test('hair pigments stay off bare scalps and elemental scales stay on Draken tails', () => {
  const ancestry = 'human'
  const appearance = normalizeAppearance({ ancestry }, { hair: 'bare', beard: 'none' })
  expect(raster({ ancestry, appearance })).toEqual(
    raster({ ancestry, appearance: { ...appearance, dye: 'jade' } })
  )
  const draken = { ancestry: 'draken', armor: 'medium' as const }
  expect(raster({ ...draken, element: 'fire' })).toEqual(raster({ ...draken, element: 'cold' }))
  const elemental = normalizeAppearance(draken, { tailColor: 'element' })
  const fire = raster({ ...draken, appearance: elemental, element: 'fire' })
  const cold = raster({ ...draken, appearance: elemental, element: 'cold' })
  expect(fire.slice(0, 40 * 96)).toEqual(cold.slice(0, 40 * 96))
  expect(fire).not.toEqual(cold)
})

test('every haircut preserves the skull dimensions, neck, shoulder line and foot position on every outfit', () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const p = { ancestry, gender, airborne: ancestry === 'harpy' }
      const { options, defaults } = catalog(p)
      for (const outfit of options.outfit) {
        const measures = new Set<string>()
        for (const hair of options.hair) {
          const label = [ancestry, gender, outfit, hair].join(' ')
          let airborne: Pose | undefined
          const grid = raster(
            { ...p, appearance: { ...defaults, hair, outfit } },
            false,
            (pose) => {
              const { anatomy, neck, near, far, face } = pose
              if (ancestry === 'harpy') airborne = pose
              measures.add(JSON.stringify([anatomy, neck, near, far, face.chin]))
            }
          )
          const width = nativeSize(p)
          const flying = ancestry === 'harpy'
          expect(Math.floor(grid.findLastIndex(Boolean) / width), label).toBe(headroom + (flying ? 82 : 91))
          if (flying) {
            expect(grid.every((c, i) => !c || (i % width > 0 && i % width < width - 1)), label).toBe(true)
            const landed = raster({ ancestry, gender, appearance: { ...defaults, hair, outfit } }, false, standing => {
              const flight = airborne!
              expect(flight.foot).toBe(standing.foot)
              expect(flight.anatomy.skullWidth).toBe(standing.anatomy.skullWidth)
              expect(flight.anatomy.skullHeight).toBe(standing.anatomy.skullHeight)
              expect(flight.neck).toEqual([standing.neck[0], standing.neck[1] - 9])
              expect(flight.face.chin).toBe(standing.face.chin - 9)
              expect(flight.far.x - flight.near.x).toBeGreaterThan(standing.far.x - standing.near.x)
            })
            expect(Math.floor(landed.findLastIndex(Boolean) / 96), label).toBe(headroom + 91)
          }
          expect(grid.findIndex(Boolean), label).toBeGreaterThanOrEqual(width)
        }
        expect(measures.size, [ancestry, gender, outfit].join(' ')).toBe(1)
      }
    }
  }
}, 20000)

// Small CI subset of the full registration matrix. Replay the reviewed inputs
// directly, including fitted outfits, every ear/cheek position and every beard.
for (const { id } of ancestries) {
  test('registered facial layers and mirror for ' + id, () => {
    const file = 'tests/fixtures/registration-cases/' + id + '.json'
    const cases: Record<string, Portrait[]> = JSON.parse(gunzipSync(readFileSync(file + '.gz')).toString())
    const { selection, inputSha256 } = JSON.parse(readFileSync(file, 'utf8'))
    expect(createHash('sha256').update(JSON.stringify(cases)).digest('hex')).toBe(inputSha256)
    for (const [name, items] of Object.entries(cases)) {
      if (!/-(focus|mark|beard)$/.test(name)) continue
      for (const [index, p] of items.entries()) {
        const west = raster(p),
          east = raster(p, true)
        const digest = createHash('sha256')
        for (const colors of [west, east])
          digest.update(Uint32Array.from(colors, (c) => (c ? Number.parseInt(c.slice(1), 16) : 0)))
        expect(digest.digest('hex').slice(0, 20), name + ' ' + index).toBe(selection[name][index])
        const width = nativeSize(p)
        expect(west.every((pixel, n) => east[n + width - 1 - 2 * (n % width)] === pixel)).toBe(true)
      }
    }
  })
}

test('the asymmetric giant crocodile mirrors its entire wide canvas', () => {
  const id = 'alligator-crocodile-giant'
  const west = raster(id),
    east = raster(id, true)
  expect(east).not.toEqual(west)
  expect(west.every((pixel, n) => east[n + 95 - 2 * (n % 96)] === pixel)).toBe(true)
})
