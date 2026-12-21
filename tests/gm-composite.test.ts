import { it, expect } from 'vitest'
import { creatureFinish, contactStrength, finishInk } from '../apps/web/src/art/creature-materials'
import { castSocket } from '../apps/web/src/sheet/gm-impact-pose'
import { signatures } from '../apps/web/src/battlefield/spellcraft'
import { spellById } from '@vagabond/domain/abilities'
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
it('covers the live spell catalog with distinct procedural compositions', () => {
  expect(Object.keys(signatures).sort()).toEqual([...spellById.keys()].sort())
  expect(new Set(Object.values(signatures).map(recipe => recipe.join(':'))).size).toBe(spellById.size)
})
