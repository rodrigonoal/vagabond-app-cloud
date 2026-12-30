import { expect, it } from 'vitest'
import { coneTravel, playerCone } from '../apps/web/src/battlefield/player-wave'

it('synchronizes contact with the projected cone plane, including multi-cell figures', () => {
  const origin = { x: 4, y: 4 }
  for (const [dx, dy] of [[1,0], [0,1], [-1,0], [0,-1]]) {
    const along = (i: number) => ({x: origin.x + dx * i, y: origin.y + dy * i})
    const front = playerCone({ shape: 'cone', origin, cells: [along(1), along(2), along(3)],
      cone: { aim: along(2), length: 3, width: 3 } })!
    expect(front.contact(along(1))).toBeCloseTo(coneTravel / 6)
    expect(front.contact(along(2))).toBeCloseTo(coneTravel / 2)
    expect(front.contact(along(3))).toBeCloseTo(coneTravel * 5 / 6)
    expect(front.contains(origin.x, origin.y)).toBe(false)
    const first = dx + dy > 0 ? along(2) : along(3)
    expect(front.contact({ ...first, width: 1 + Math.abs(dx), height: 1 + Math.abs(dy) })).toBeCloseTo(coneTravel / 2)
  }
})

it('starts diagonal casts at the cell corner and clips gaps to the disclosed field', () => {
  const origin = { x: 1, y: 2 }
  const cells = [{ x: 2, y: 3 }, { x: 4, y: 5 }]
  const wave = playerCone({ shape: 'cone', origin, cells, cone: { aim: cells[1], length: 5, width: 5 } })!
  expect(wave.x).toBeCloseTo(2)
  expect(wave.z).toBeCloseTo(3)
  expect(wave.contains(2.4, 3.2)).toBe(true)
  expect(wave.contains(3.2, 4.7)).toBe(false)
  expect(playerCone({ shape: 'cone', origin, cells })).toBeUndefined()
})
