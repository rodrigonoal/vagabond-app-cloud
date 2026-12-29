import { expect, it } from 'vitest'
import { orderedDice, capacity, diceSums } from '../apps/web/src/dice/ordered'
import { solid, track } from '../apps/web/src/dice/solids'
import { rollQuickDice, quickDiceFaces } from '@vagabond/domain/quick-roll'

const shapes = [3, 4, 6, 8, 10, 12, 20].map(solid)
function check(model: ReturnType<typeof solid>, value: number, seed: number, index: number) {
  const frames = track(model, value, seed, index)
  const pose = frames.at(-1)!
  const corners = model.vertices.map((v) => v.clone().applyQuaternion(pose.rotation))
  const highest = Math.max(...corners.map((v) => v.z))
  const top = model.faces.find((f) => f.vertices.every((id) => Math.abs(highest - corners[id].z) < 1e-6))
  const inferred = model.sides === 4 ? 1 + corners.findIndex((v) => Math.abs(v.z - highest) < 1e-6) : top?.value
  expect(inferred).toBe(value)
  expect(corners.filter((v) => Math.abs(v.z + pose.z) < 1e-6).length).toBeGreaterThanOrEqual(3)
  if (top) expect(top.vertical.clone().applyQuaternion(pose.rotation).y).toBeCloseTo(1)
  expect(pose.rotation.angleTo(frames.at(-2)!.rotation)).toBeLessThan(0.003)
  return frames
}
it('reads each actual resting polygon or the d4 tip independently of the landing quaternion', () => {
  for (const model of shapes) {
    expect(model.faces).toHaveLength(model.sides === 3 ? 6 : model.sides)
    for (let n = 1; n <= model.sides; n++) {
      const frames = check(model, n, n * 13, 1)
      for (const frame of frames) {
        const z = model.vertices.map((v) => v.clone().applyQuaternion(frame.rotation).z + frame.z)
        expect(Math.min(...z)).toBeGreaterThanOrEqual(-1e-8)
      }
    }
  }
})
it('replays 1200 seeded mixed and repeated throws with stable indices', () => {
  for (let seed = 1; seed <= 1200; seed++) {
    const model = shapes[seed % shapes.length]
    const value = 1 + (Math.floor(seed / 7) % model.sides)
    const frames = check(model, value, seed, seed % 6)
    expect(track(model, value, seed, seed % 6)[17]).toEqual(frames[17])
  }
})
it('keeps every physical result in the maximum pool including d66 tens and units', () => {
  const result = rollQuickDice(
    quickDiceFaces.map((sides) => ({ sides, count: 20 })),
    (sides) => sides,
  )
  expect(result.groups.flatMap((group) => group.dice)).toHaveLength(160)
  expect(result.groups.flatMap((group) => group.dice.flat())).toHaveLength(180)
  expect(result.groups.at(-1)?.dice[0]).toEqual([6, 6])
  const { dice, values } = orderedDice(result)
  expect(dice).toHaveLength(180)
  expect(values).toHaveLength(160)
  expect(dice.length).toBeGreaterThan(capacity)
  const frozen = JSON.stringify(result)
  dice.forEach(({ sides, value }, index) => check(shapes.find((s) => s.sides === sides)!, value, 847, index))
  expect(JSON.stringify(result)).toBe(frozen)
})

it('keeps checks separate and includes explosions and signed damage modifiers in 3D totals', () => {
  expect(diceSums({ capped: false, groups: [
    { sides: 4, dice: [[4, 2]], damage: { fixed: -1, perDie: 1 } },
    { sides: 20, dice: [[20, 1], [3]], edge: { kind: 'hinder', faces: [3, 5] } },
    { sides: 6, dice: [[6]] },
  ] })).toEqual([
    { kind: 'check', expression: '20 + 1 − 3', total: 18 },
    { kind: 'check', expression: '3 − 5', total: -2 },
    { kind: 'damage', expression: '4 + 2 + 2 − 1', total: 7 },
  ])
  expect(diceSums({ capped: false, groups: [
    { sides: 6, dice: [[3]], damage: { fixed: 2, perDie: 0, healing: true } },
  ] })).toEqual([{ kind: 'healing', expression: '3 + 2', total: 5 }])
})

it('only adds related faces and never treats the digits of d66 as an explosion', () => {
  const result = { capped: false, groups: [
    { sides: 4 as const, dice: [[2]], damage: { fixed: 0, perDie: 0 } },
    { sides: 6 as const, dice: [[6, 3], [4]] },
    { sides: 66 as const, dice: [[4, 5]] },
  ] }
  expect(diceSums(result)).toEqual([])
  expect(orderedDice(result).values.map(item => item.value)).toEqual(['2', '6 + 3 = 9', '4', '45'])
})
