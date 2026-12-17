import { it, expect } from 'vitest'
import { creatureFinish, contactStrength, finishInk } from '../apps/web/src/art/creature-materials'
import { castSocket } from '../apps/web/src/sheet/gm-impact-pose'
import { pigment } from '../apps/web/src/sheet/gm-vfx'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'

it('lights painted fire independently of attack type', () => {
  for (const id of [
    'elemental-lesser-fire',
    'elemental-fire',
    'elemental-greater-fire',
    'skeleton-blazing-bones',
    'nightmare',
    'viskyd',
  ]) {
    expect(gmReferenceProfileById.has(id)).toBe(true)
    expect(creatureFinish(id)?.radius).toBeGreaterThan(0)
  }
  for (const id of ['mage-fire', 'dragon-ancient', 'pit-fiend', 'goblin', 'knight'])
    expect(creatureFinish(id)).toBeUndefined()
  expect(contactStrength('green-slime')).toBeLessThan(1)
  expect(contactStrength('ghost')).toBeLessThan(contactStrength('green-slime'))
  expect(contactStrength('orc')).toBe(1)
})
it('keeps outlines, trapped bone, eyes and highlights while transmitting through gel', () => {
  const data = new Uint8ClampedArray(7 * 5 * 4)
  for (let y = 1; y < 4; y++) for (let x = 1; x < 6; x++) data.set([101, 164, 92, 255], 4 * (7 * y + x))
  data.set([25, 15, 37, 255], 4 * 16)
  data.set([250, 245, 219, 255], 4 * 17)
  finishInk({ data, width: 7, height: 5 } as ImageData, 'green-slime', 'gel')
  expect([15, 16, 17, 18, 19].map((i) => data[i * 4 + 3])).toEqual([255, 255, 255, 214, 255])
})
it('favors the near shoulder and mirrors mouths, eyes and torso sockets', () => {
  for (const id of ['', 'dragon-ancient', 'ogler', 'floating-eye', 'hellhound']) {
    const a = castSocket(id, false),
      b = castSocket(id, true)
    expect(a.x + b.x).toBeCloseTo(1)
    expect(a.y).toBe(b.y)
  }
  expect(castSocket('', false).y).toBeCloseTo(0.3)
  expect(castSocket('dragon-ancient', true).x).toBeGreaterThan(0.8)
})
it('retains the bright core and physical contacts while thinning residue and vapor', () => {
  expect(pigment(0, 3, 255, 226, 56)).toBe(1)
  expect(pigment(0, 3, 192, 60, 55)).toBeLessThan(0.86)
  expect(pigment(1, 2, 255, 255, 255)).toBe(1)
  expect(pigment(1, 7, 90, 90, 170)).toBeLessThan(0.86)
  expect(pigment(3, 8, 90, 90, 70)).toBeLessThan(pigment(3, 2, 90, 90, 70))
  expect(pigment(7, 3, 90, 90, 90)).toBeLessThan(0.66)
  for (const i of [4, 5, 6]) expect(pigment(i, 3, 40, 50, 60)).toBe(1)
})
