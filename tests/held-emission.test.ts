import { expect, it } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import { illumination, type LightCarrier } from '@vagabond/domain/gm-lights'
import { reliefIndex, type GmRelief } from '@vagabond/domain/gm-relief'
import { heldLightPoints } from '../apps/web/src/art/held-light'
import { lightSurface } from '../apps/web/src/art/light-surface'
import { portraitHeight } from '../apps/web/src/art/pixels'
import { density, paintLightFilm } from '../apps/web/src/sheet/gm-light-film'
import { projectedSource, visualLights } from '../apps/web/src/sheet/gm-light-model'

const companions: (Prop | undefined)[] = [undefined, 'sword', 'shield', 'lantern', 'torch']
if (process.env.VAGABOND_LIGHTS === 'all')
  companions.push(
    'knife',
    'axe',
    'hammer',
    'staff',
    'spear',
    'club',
    'crossbow',
    'gun',
    'fist',
    'bow',
    'focus',
    'bottle',
    'whip',
    'sling',
    'instrument',
  )

for (const { id: ancestry } of ancestries) {
  it('keeps projected light inside visible flame or glass on ' + ancestry, () => {
    for (const gender of ['masculine', 'feminine'] as const) {
      for (const side of ['left', 'right'] as const) {
        const other = side === 'left' ? 'right' : 'left'
        for (const item of ['lantern', 'torch'] as const)
          for (const companion of companions) {
            const dual = companion === 'torch' || companion === 'lantern'
            const sprite: Portrait = { ancestry, gender, [side]: item, [other]: companion }
            // Include an unrelated active source at index zero.
            const hands = { [side]: 1, ...(dual && { [other]: 2 }) }
            const west = heldLightPoints(sprite, hands, false)
            const east = heldLightPoints(sprite, hands, true)
            expect(west.points.size).toBe(dual ? 2 : 1)
            for (const [index, p] of west.points) {
              const q = east.points.get(index)!
              expect(q.x + p.x).toBeCloseTo(96)
              expect(q.y).toBe(p.y)
              expect(q.grip.x + p.grip.x).toBeCloseTo(96)
              expect(p.y < p.grip.y).toBe((index === 1 ? item : companion) === 'torch')
              let distance = Infinity
              let count = 0
              for (let y = Math.floor(p.y) - 12; y <= p.y + 12; y++)
                for (let x = Math.floor(p.x) - 12; x <= p.x + 12; x++) {
                  if (x < 0 || x >= 96 || west.mask[96 * y + x] !== index + 1) continue
                  count++
                  if (east.mask[96 * y + 95 - x] !== index + 1) throw Error('Non-mirrored emission')
                  distance = Math.min(distance, Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y))
                }
              expect(distance, JSON.stringify(sprite)).toBeLessThan(1.8)
              expect(count).toBeGreaterThan(4)
            }
          }
      }
    }
  })
}

it('warms the grip and near cheek, preserving distant shade, transparency, contour and source', () => {
  const width = 96
  const image = { data: new Uint8ClampedArray(width * portraitHeight * 4), width } as ImageData
  const mask = new Uint8Array(width * portraitHeight)
  function sample(x: number, y: number) {
    return image.data.subarray(4 * (width * y + x), 4 * (width * y + x + 1))
  }
  const base = [129, 106, 82, 255]
  const hand = sample(18, 77),
    cheek = sample(35, 52),
    sleeve = sample(27, 80),
    far = sample(70, 80)
  for (const pixel of [hand, cheek, sleeve, far]) pixel.set(base)
  sample(17, 77).set([16, 21, 47, 255])
  sample(18, 54).set([255, 249, 234, 255])
  mask[54 * width + 18] = 1
  const source = { index: 0, x: 18, y: 54, grip: { x: 18, y: 77 }, lantern: false, cold: false }
  lightSurface(image, { sources: [source], mask, shade: 0.29, soft: false })
  expect(hand[0]).toBeGreaterThan(cheek[0])
  expect(cheek[0]).toBeGreaterThan(base[0])
  expect(sleeve[0]).toBeGreaterThan(far[0])
  expect(hand[0] - hand[2]).toBeGreaterThan(base[0] - base[2])
  expect(far[0]).toBeCloseTo(base[0] * 0.71, 0)
  expect([...sample(17, 77)]).toEqual([16, 21, 47, 255])
  expect([...sample(18, 54)]).toEqual([255, 249, 234, 255])
  expect([...sample(19, 54)]).toEqual([0, 0, 0, 0])
})

it('matches a stationary and carried light at equal positions through cover without altering ranges', () => {
  const columns = 16,
    rows = 13
  const point = { x: 5.82, y: 5.85 }
  for (const id of ['torch-basic', 'hooded-lantern'] as const) {
    const raster = (held: boolean, block: 'wall' | 'ridge' | 'clear') => {
      const actor: LightCarrier = {
        id: 1,
        x: 5,
        y: 6,
        facing: 'south',
        kind: held ? 'hero' : 'object',
        symbol: 'box',
        lights: [{ id, on: true, ...(held && { slot: 'left' as const }) }],
      }
      const actors: LightCarrier[] = [actor]
      if (block === 'wall')
        actors.push({ id: 2, x: 7, y: 0, height: rows, kind: 'object', terrain: 'wall', symbol: 'wall' })
      const relief: GmRelief =
        block === 'ridge'
          ? Array.from({ length: rows }, (_, y) => ({
              x: 7,
              y,
              level: 3,
              walkable: true,
              material: 'stone' as const,
              rim: 'climb' as const,
            }))
          : []
      const field = illumination(columns, rows, actors, relief, 'dark')
      const coverage = JSON.stringify(field)
      const lights = visualLights(field, actors)
      Object.assign(lights[0], { x: point.x, y: 6.5, lift: 0.63 })
      const pixels = new Uint8ClampedArray(columns * rows * density * density * 4)
      paintLightFilm(
        {
          actors,
          columns,
          rows,
          field,
          lights,
          ground: { at: reliefIndex(relief), shift: () => 0, inverse: (p) => p, base: () => 0, pitch: 0.58, relief },
          lighting: { ambient: 'dark', level: 'atmospheric', profile: 'cavern' },
          cold: new Set(),
          decorations: [],
          offsets: new Map([[0, point]]),
        },
        pixels,
      )
      expect(JSON.stringify(field)).toEqual(coverage)
      expect(field.emitters[0].feet).toBe(30)
      const i = 4 * (Math.floor(6.5 * density) * columns * density + Math.floor(9.5 * density))
      if (block === 'clear') expect(pixels[i + 3]).toBeLessThan(150)
      else expect([...pixels.subarray(i, i + 4)]).toEqual([9, 13, 42, 150])
      return Buffer.from(pixels)
    }
    for (const block of ['wall', 'ridge', 'clear'] as const)
      expect(raster(true, block).equals(raster(false, block))).toBe(true)
  }
})

it('registers the burning logs, campfire, candle and lamp glass on their own mirrored plates', () => {
  const ground = {
    at: reliefIndex(),
    shift: () => 0.275,
    inverse: (p: { x: number; y: number }) => p,
    base: () => 0.275,
    pitch: 0.58,
    relief: undefined,
  }
  for (const scenery of ['fireplace', 'fire', 'altar', 'pierLamp', 'streetlamp'] as const) {
    const actor: LightCarrier = {
      id: 4,
      x: 5,
      y: 5,
      kind: 'object',
      scenery,
      symbol: 'box',
      lights: [{ id: 'fixture', band: 'near', on: true }],
    }
    const field = illumination(12, 12, [actor])
    const a = projectedSource(actor, field.emitters[0], ground)!
    const b = projectedSource({ ...actor, mirrored: true }, field.emitters[0], ground)!
    expect(a.x + b.x).toBeCloseTo(11)
    expect(a.y).toBe(b.y)
    expect(a.y).toBeLessThan(5.5)
  }
})
