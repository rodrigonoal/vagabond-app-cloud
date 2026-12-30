import { expect, it } from 'vitest'
import { type GmPublicScene, type PresentationFrame, type PublicToken } from '@vagabond/domain/gm-presentation'
import { entering, publicEntrances, receiveReveals, rememberReveal } from '../apps/web/src/sheet/gm-reveal'

const frame: PresentationFrame = {
  type: 'scene', revision: 1,
  scene: { sceneId: 'desk', language: 'pt', tokens: [], clocks: [], overlays: [],
    grid: { columns: 8, rows: 8, visible: false, hex: false } },
}
const actor = (id: number): PublicToken => ({
  id, kind: 'marker', x: id, y: 1, label: false, symbol: 'skull', color: 'ink', sprite: { id: 'bat' },
})
const snapshot = (): GmPublicScene => ({ ...frame.scene, tokens: [actor(1), actor(2)] })

it('allows a group exactly once and only on a live addition', () => {
  const commits = [rememberReveal({ id: 1 }), rememberReveal({ id: 2 })]
  const scene = publicEntrances(frame, snapshot(), commits)
  receiveReveals(undefined, scene)
  expect(scene.tokens.some(entering)).toBe(false)
  receiveReveals(frame.scene, scene)
  expect(scene.tokens.every(entering)).toBe(true)
  const restored = publicEntrances(frame, snapshot(), commits)
  receiveReveals(frame.scene, restored)
  expect(restored.tokens.some(entering)).toBe(false)
  const other = { ...snapshot(), sceneId: 'another' }
  receiveReveals(frame.scene, other)
  expect(other.tokens.some(entering)).toBe(false)
})

it('keeps duplicates, disabled effects, invisible actors and already visible figures quiet', () => {
  const scene = snapshot()
  scene.tokens[0].noTransition = true
  scene.tokens.push({ ...actor(3), conditions: ['invisible'] }, actor(4))
  const before = { ...frame, scene: { ...frame.scene, tokens: [actor(4)] } }
  const next = publicEntrances(before, scene, [rememberReveal({ id: 1 }), { id: 2 }, rememberReveal({ id: 3 })])
  receiveReveals(before.scene, next)
  expect(next.tokens.some(entering)).toBe(false)
  expect(scene.tokens[1].noTransition).toBeUndefined()
})
