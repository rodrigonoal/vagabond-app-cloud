import { expect, it } from 'vitest'
import { coversActor } from '../apps/web/src/battlefield/occlusion'

it('distinguishes transparent foreground corners from painted spokes in both facings', () => {
  const plate = { key: 'prop1', art: 'cart', x: 5, y: 3, z: 6, w: 2, ax: .5 }
  const data = new Uint8ClampedArray(20 * 10 * 4)
  for (let row = 0; row < 10; row++) {
    data[(row * 20 + 4) * 4 + 3] = 255
    data[(row * 20 + 16) * 4 + 3] = 12
  }
  const image = { width: 20, height: 10, data } as ImageData
  for (const flip of [false, true]) {
    const covered = (center: number, feet = 3) => coversActor({ ...plate, flip }, image, 1, center, feet, .5, 1)
    expect(covered(4.45)).toBe(!flip)
    expect(covered(5.55)).toBe(flip)
    expect(covered(5)).toBe(false)
    expect(covered(4.45, 2)).toBe(false)
  }
})