import { expect, it } from 'vitest'
import { projectedArea } from '../apps/web/src/battlefield/area'
import { Tactical, type Guides } from '../apps/web/src/battlefield/tactical'
import { projectGround } from '../apps/web/src/sheet/GmRelief'

const cone = {
  tool: 'cone' as const, origin: { x: 1, y: 3 }, end: { x: 5, y: 3 },
  steps: 0, widthSteps: 0, heightSteps: 0,
}

it('projects both far corners of the committed 15-foot cone from the elevated cell edge', () => {
  const ground = { pitch: .6, shift: () => .5 }
  const shape = projectedArea(cone, ground, cone.origin, 'straight')
  expect(shape?.points).toEqual([2, 3 * .6, 5, 4.5 * .6, 5, 1.5 * .6])
  const north = projectedArea({ ...cone, end: { x: 1, y: 0 } }, ground, cone.origin, 'straight')
  const expected = [1.5, 2.5 * .6, 3, -.5 * .6, 0, -.5 * .6]
  expected.forEach((value, i) => expect(north?.points?.[i]).toBeCloseTo(value))
  // The Desk retains its existing curved guide.
  expect(projectedArea(cone, ground)?.points?.length).toBeGreaterThan(6)
})

it('replaces the public cone and its marks with one remote ring, then clears on cancel', () => {
  const guides = new Tactical()
  const ground = projectGround(undefined, .58)
  const mesh = guides.spell.mesh
  const update = (cast?: Guides['cast']) => {
    guides.update({ cast, areas: [], threats: [] }, ground, 60, '', '', false)
    guides.spell.sync(ground.pitch)
  }
  update({ player: true, area: cone, marks: [{ x: 3, y: 3 }, { x: 4, y: 3 }] })
  expect(mesh.visible).toBe(true)
  const coneGeometry = mesh.geometry
  update({ player: true, area: cone, marks: [{ x: 3, y: 3 }, { x: 4, y: 3 }] })
  expect(mesh.geometry).toBe(coneGeometry)
  update({ player: true, marks: [{ x: 8, y: 1 }] })
  mesh.geometry.computeBoundingBox()
  expect(mesh.geometry.boundingBox!.min.x).toBeGreaterThan(8)
  expect(mesh.geometry.boundingBox!.max.x).toBeLessThan(9)
  update()
  expect(mesh.visible).toBe(false)
  guides.spell.dispose()
})
