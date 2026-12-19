import { it, expect } from 'vitest'
import { gmTravelRoute, newGmMovement } from '@vagabond/domain/gm-movement'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { presentationFixture } from './fixtures/gm-presentation'
import { bodyContact, materialField } from '../apps/web/src/sheet/gm-contact'
import { projectGround } from '../apps/web/src/sheet/GmRelief'
import { continueTravel, rememberTravel, projectTravel, receiveTravel, travelFrames } from '../apps/web/src/sheet/gm-travel'

const point = (x: number, y: number) => ({ x, y })
it('keeps the unfinished step and its corner when the GM changes direction mid-move', () => {
  const ground=projectGround(undefined,.58)
  const field=materialField([],'stone')
  const hero={id:1,kind:'hero',x:3,y:1}
  const prev=travelFrames(hero,[point(1,1),point(3,1)],ground,field)
  const next=travelFrames({...hero,y:2},[point(3,1),point(3,2)],ground,field)
  const trip=continueTravel(prev,.25,next)
  expect(trip.samples.map(({x,y})=>[x,y])).toEqual([[-1.5,-.58],[-1,-.58],[0,-.58],[0,0]])
  expect(trip.samples[0].offset).toBe(0)
  expect(trip.samples.at(-1)?.offset).toBe(1)
  expect(trip.duration).toBeLessThan(prev.duration+next.duration)
})
it('clips only at the near rim of a submerged terrace, never on a straddling or flying base', () => {
  const cells = [2, 3, 4].map((y) => ({
    x: 1,
    y,
    level: -1,
    material: 'stone' as const,
    walkable: true,
    rim: 'climb' as const,
  }))
  const ground = projectGround(cells, 0.58)
  const field = materialField([], 'sea', ground.at)
  const body = { kind: 'hero', x: 1, y: 3, height: 2 }
  expect(bodyContact(body, undefined, field, ground)?.lip).toBeGreaterThan(0.1)
  expect(bodyContact({ ...body, y: 2 }, undefined, field, ground)?.lip).toBeUndefined()
  expect(bodyContact({ ...body, y: 4 }, undefined, field, ground)?.lip).toBeUndefined()
  expect(bodyContact({ ...body, movementMode: 'fly' }, undefined, field, ground)?.lip).toBeUndefined()
})
it('preserves the deliberate bends and refuses shortcuts through walls or under a second occupied cell', () => {
  const { table, encounter: b } = presentationFixture()
  const actor = b.tokens[0]
  b.tokens = [actor, { ...b.tokens[3], x: 3, y: 1, terrain: 'wall' }]
  const to = point(5, 1)
  expect(gmTravelRoute(b, actor, table.heroes, [], to)).toBeUndefined()
  const bend = [point(1, 2), point(5, 2)]
  expect(gmTravelRoute(b, actor, table.heroes, bend, to)).toEqual([point(1, 1), ...bend, to])
  expect(gmTravelRoute(b, { ...actor, y: 0, height: 2 }, table.heroes, [], point(5, 0))).toBeUndefined()
  for (const displacement of ['reposition', 'forced', 'teleport'] as const) {
    expect(
      gmTravelRoute(b, { ...actor, movement: { ...newGmMovement(actor), displacement } }, table.heroes, bend, to),
    ).toBeUndefined()
  }
})
it('publishes visible endpoints once and sends only integer path geometry, never notes, names or invisible actors', () => {
  const { table, encounter } = presentationFixture()
  const scene = () => projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'en')
  const before = scene()
  for (const i of [0, 2]) {
    const t = encounter.tokens[i]
    encounter.tokens[i] = rememberTravel({ ...t, y: 6 }, [t, point(t.x, 6)])
  }
  const after = scene()
  const tokens = encounter.tokens
  const travel = projectTravel(tokens, before, after)
  expect(travel).toEqual([{ id: 1, path: [point(1, 1), point(1, 6)] }])
  expect(projectTravel(tokens, before, after)).toEqual([])
  expect(projectTravel(structuredClone(tokens), before, after)).toEqual([])
  receiveTravel([{ id: 1, path: [point(1, 1), point(-1, 4), point(1, 6)] }], before, after)
  expect(projectTravel(after.tokens, before, after)).toEqual([])
})
it('crosses shallows in order, holds a level flight and bounds long trips', () => {
  const ground = projectGround(undefined, 0.58)
  const terrain = materialField([{ kind: 'object', x: 3, y: 3, surface: 'water' }], 'grass')
  const t = { id: 1, kind: 'hero', x: 5, y: 3 }
  const path = [point(1, 3), point(5, 3)]
  const walk = travelFrames(t, path, ground, terrain)
  const glide = travelFrames({ ...t, movementMode: 'fly' }, path, ground, terrain)
  expect(glide.samples.every(step => step.material === 'air')).toBe(true)
  expect(walk.samples.find(step => step.depth > 0)?.material).toBe('water')
  const bridge = materialField([{kind:'object',x:3,y:3,scenery:'bridge'}], 'water')
  const crossing = travelFrames(t,path,ground,bridge)
  expect(crossing.samples.some(step => step.material === 'deck' && step.depth === 0)).toBe(true)
  expect(walk.duration).toBeGreaterThan(glide.duration)
  expect(walk.samples.map((p) => p.depth > 0)).toEqual([false, false, true, false, false])
  expect(glide.samples.every((p) => !p.depth)).toBe(true)
  expect(walk.samples.at(-1)).toMatchObject({ offset: 1, x: 0, y: 0 })
  expect(travelFrames(t, [point(1, 3), point(49, 3)], ground, terrain).duration).toBeLessThanOrEqual(2100)
})
