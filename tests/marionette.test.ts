import { expect, test } from 'vitest'
import { clips, type Motion } from '../apps/web/src/marionette/motion'
import { bind, human, joints, pose, sub, type Joint } from '../apps/web/src/marionette/rig'

const original = bind(human)
for (const motion of Object.keys(clips) as Motion[]) {
  test(`Marionette: ${motion} respects rigid bones, grounded contacts and grip constraints`, () => {
    const clip = clips[motion]
    for (let frame = 0; frame <= 40; frame++) {
      const time = frame / 40
      const { world, sockets } = pose(human, motion, clip.gear, time, 'smooth')
      for (const name of joints) {
        const { parent, local } = human[name]
        if (!parent || name === 'torso') continue
        const length = Math.hypot(...sub(world[name].position, world[parent as Joint].position))
        expect(length).toBeCloseTo(Math.hypot(...local))
      }
      if (motion !== 'Walk') for (const foot of ['foot', 'offFoot'] as const)
        expect(world[foot].position).toEqual(original[foot].position)
      if (sockets.support) expect(Math.hypot(...sub(sockets.support, sockets.secondary))).toBeLessThan(.001)
    }
  })
}

test('Marionette: stride covers 16 pixels per cycle and the planted foot cancels travel', () => {
  for (let frame = 0; frame < 20; frame++) {
    const time = frame / 20
    const { world } = pose(human, 'Walk', 'empty', time, 'smooth')
    const planted = time < .5 ? world.foot : world.offFoot
    expect(planted.position[1]).toBe(89)
    expect(planted.position[0] - 16 * time).toBeCloseTo(time < .5 ? 29 : 50)
  }
})

test('Marionette: keys hold, snapped coordinates are integral, and release follows the cue', () => {
  const at = (time: number) => pose(human, 'Throw', 'knife', time, 'keys')
  expect(at(.3)).toEqual(at(.51))
  expect(at(.51).released).toBe(false)
  expect(at(.52).released).toBe(true)
  const snapped = pose(human, 'Slash', 'guard', .33, 'snapped')
  expect(joints.every(name => snapped.world[name].position.every(Number.isInteger))).toBe(true)
})