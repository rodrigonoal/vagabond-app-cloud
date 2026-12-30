import { expect, it } from 'vitest'
import type { BattlefieldScene } from '../apps/web/src/battlefield/scene'
import { Spells3D } from '../apps/web/src/battlefield3d/spells3d'

it('draws the Rage ring below the figures with motion on or off', () => {
  const effects = new Spells3D()
  const scene = { pitch: .58, light: { ground: {} } } as BattlefieldScene
  const mark = { id: 1, kind: 'rage' as const, size: .4, at: { x: 2, y: 3 }, foot: 3 }
  try {
    for (const motion of [true, false]) {
      effects.begin()
      effects.mark(scene, mark, motion)
      expect(effects.strokeCount).toBeGreaterThan(0)
      expect(effects.mesh.count).toBe(0)
      effects.mark(scene, { ...mark, kind: 'hex' }, motion)
      expect(effects.mesh.count).toBeGreaterThan(0)
    }
  } finally {
    effects.destroy()
  }
})
