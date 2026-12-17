import { expect, test } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import { catalog } from '@vagabond/domain/appearance'
import { gmDruidDamageTypes } from '@vagabond/domain/gm-druid'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { miniature, nativeSize, weaponPlate } from '../apps/web/src/art/miniature'
import { pixels, portraitHeight } from '../apps/web/src/art/pixels'
import {
  canGlow,
  paintWeapon,
  traceWeapons,
  weaponGlow,
  weaponPixel,
  type Imbuements,
} from '../apps/web/src/art/weapon-light'
import { party } from './fixtures/gm-expedition'

const human = party()[1].combat!.sprite!
function render(gear: Partial<Portrait>, active: Imbuements = { left: 'cold', right: 'fire' }, east = false) {
  const portrait = { ...human, ...gear }
  const width = nativeSize(portrait)
  const color = Array<string>(width * portraitHeight).fill('')
  const ctx = {
    canvas: { width, height: portraitHeight },
    fillStyle: '',
    clearRect() {},
    fillRect(x: number, y: number) {
      color[y * width + x] = this.fillStyle
    },
  }
  const trace = traceWeapons(pixels(ctx as unknown as CanvasRenderingContext2D), width, east, active)
  miniature(trace.brush, portrait)
  trace.brush.finish(east)
  return { ...trace, color, width }
}

test('Brawl uses the resting hands and leaves the other equipment untouched', () => {
  expect(canGlow('fist')).toBe(false)
  for (const east of [false, true]) {
    for (const gear of [{}, { right: 'sword' }, { left: 'shield' }] as const) {
      const bare = render({ left: undefined, right: undefined, both: false, ...gear }, undefined, east)
      const brawl = render({ left: 'fist', right: 'fist', both: false, ...gear }, undefined, east)
      expect(brawl.color).toEqual(bare.color)
      expect(brawl.owner).toEqual(bare.owner)
    }
  }
})

test('Rage locates only visible iris pigment after accessories, hair and equipment', () => {
  const visible = (p: Portrait) => {
    const eyes = new Set<string>()
    const ctx = { canvas: { width: nativeSize(p), height: portraitHeight } }
    const brush = pixels(ctx as CanvasRenderingContext2D)
    const pigments = new Map<string, number>()
    let pigment = -1
    miniature({
      ...brush,
      eye(x, y) { eyes.add(x + ',' + y) },
      index(value) { pigment = value },
      box(x, y) { pigments.set(x + ',' + y, pigment) },
    }, p)
    const expected = new Set([...pigments].filter(([, value]) => value === 54).map(([at]) => at))
    expect(eyes).toEqual(expected)
    return eyes.size
  }
  const ordinary = visible({ ancestry: 'spark-kindled' })
  expect(ordinary).toBeGreaterThan(0)
  expect(visible({ ancestry: 'spark-kindled', appearance: { detail: 'eyepatch' } })).toBeLessThan(ordinary)
  for (const { id: ancestry } of ancestries) {
    visible({ ancestry, gender: 'feminine', right: 'sword', left: 'shield' })
    visible({ ancestry, gender: 'masculine', right: 'fist' })
  }
})

const single: Prop[] = [
  'sword',
  'knife',
  'axe',
  'hammer',
  'spear',
  'club',
  'staff',
  'bow',
  'crossbow',
  'gun',
  'shield',
  'sling',
  'whip',
  'bottle',
  'cards',
]
const braced: Prop[] = ['sword', 'axe', 'hammer', 'spear', 'club', 'staff', 'bow', 'crossbow', 'gun', 'sling']

test('all weapon plates expose a visible highlight and preserve the original outline and grip', () => {
  for (const item of single) {
    const tile = weaponPlate(item)
    const east = render({ left: item, right: undefined })
    const west = render({ right: item, left: undefined })
    expect(east.owner.includes(1), item + ' left').toBe(true)
    expect(west.owner.includes(2), item + ' right').toBe(true)
    if (braced.includes(item)) {
      const two = render({ right: item, both: true })
      expect(two.owner.includes(2), item + ' braced').toBe(true)
      expect(two.owner.includes(1), item + ' braced').toBe(false)
    }
    let active = 0
    tile.forEach((row, y) =>
      row.forEach((v, x) => {
        if (!weaponPixel({ item, right: true }, x, y, v)) return
        expect(v).toBeGreaterThan(3)
        expect(v).toBeLessThan(255)
        if (['knife', 'axe', 'spear', 'hammer', 'sword', 'club', 'staff'].includes(item))
          expect(y / tile.length, item).toBeLessThan(0.7)
        active++
      }),
    )
    expect(active, item).toBeGreaterThan(3)
  }
})

test('all fitted poses register both active hands and the exposed tips of braced weapons', () => {
  const missing: string[] = []
  for (const { id: ancestry } of ancestries)
    for (const gender of ['masculine', 'feminine'] as const) {
      const identity = { ancestry, gender, appearance: catalog({ ancestry, gender }).defaults }
      for (const item of single) {
        for (const hand of ['left', 'right'] as const) {
          const { owner } = render({
            ...identity,
            left: undefined,
            right: undefined,
            [hand]: item,
            both: false,
          })
          if (!owner.includes(hand === 'left' ? 1 : 2)) missing.push([ancestry, gender, item, hand].join(' '))
        }
        if (
          braced.includes(item) &&
          !render({ ...identity, left: undefined, right: item, both: true }).owner.includes(2)
        )
          missing.push([ancestry, gender, item, 'braced'].join(' '))
      }
    }
  expect(missing).toEqual([])
}, 20000)

test('mirroring both weapons preserves ownership, the painted grips and fingers', () => {
  for (const hero of party()) {
    const gear = { ...hero.combat!.sprite, left: 'knife', right: 'axe', both: false } as const
    const a = render(gear)
    const b = render(gear, undefined, true)
    expect(a.owner.includes(1)).toBe(true)
    expect(a.owner.includes(2)).toBe(true)
    const reflected = a.owner.map((_, i) => b.owner[i + a.width - 1 - 2 * (i % a.width)])
    expect(reflected).toEqual(a.owner)
    const without = render(gear, {})
    expect(without.color).toEqual(a.color)
    expect(without.owner.some(Boolean)).toBe(false)
  }
})

test('releasing one dagger, stowing or expiring an effect does not light a torch or the empty hand', () => {
  const dropped = render({ left: 'knife', right: undefined })
  expect(dropped.owner.includes(1)).toBe(true)
  expect(dropped.owner.includes(2)).toBe(false)
  for (const hand of ['left', 'right'] as const) {
    const gear = { left: 'torch', right: 'torch', [hand]: 'knife' } as const
    const index = hand === 'left' ? 1 : 2
    const lit = render(gear)
    expect(lit.owner.includes(index)).toBe(true)
    expect(lit.owner.includes(3 - index)).toBe(false)
    expect(render({ ...gear, [hand]: undefined }).owner.some(Boolean)).toBe(false)
    expect(render(gear, {}).owner.some(Boolean)).toBe(false)
  }
})

test('all supported damage types color only the selected hand and anchor the glint to that mask', () => {
  const trace = render({ left: 'knife', right: 'axe' })
  const mirrored = render({ left: 'knife', right: 'axe' }, undefined, true)
  const width = trace.width
  const createImageData = () => ({
    width,
    height: portraitHeight,
    data: new Uint8ClampedArray(width * portraitHeight * 4),
  })
  const outputs = new Set<string>()
  for (const element of gmDruidDamageTypes) {
    const image = createImageData()
    const result: ImageData[] = []
    const ctx = {
      createImageData,
      putImageData: (img: ImageData) => result.push(img),
    } as unknown as CanvasRenderingContext2D
    paintWeapon(trace, image as ImageData, 'left', element, ctx, ctx)
    const [mask, glint] = result
    expect(glint.data.some(Boolean), element).toBe(true)
    expect(mask.data.some(Boolean), element).toBe(true)
    expect(image.data.some((v, i) => v && trace.owner[i >> 2] !== 1)).toBe(false)
    expect(glint.data.some((v, i) => v && !mask.data[(i & ~3) + 3])).toBe(false)
    paintWeapon(mirrored, createImageData() as ImageData, 'left', element, ctx, ctx)
    expect(
      glint.data.every((v, i) => v === result[3].data[i + 4 * (width - 1 - 2 * ((i >> 2) % width))]),
    ).toBe(true)
    outputs.add(weaponGlow(element))
  }
  expect(outputs.size).toBe(gmDruidDamageTypes.length)
})
