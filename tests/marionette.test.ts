import { expect, test } from 'vitest'
import { clips, sample, type Actor, type Motion } from '../apps/web/src/marionette/motion'
import { bind, human, joints, pose, skeletons, sub, type Joint, type Mounts } from '../apps/web/src/marionette/rig'

const original = bind(human)
const actors = Object.keys(skeletons) as Actor[]
for (const actor of actors) for (const motion of Object.keys(clips) as Motion[]) {
  test(`${actor}: ${motion} respects rigid bones, grounded contacts and grip constraints`, () => {
    const skeleton = skeletons[actor]
    const idle = bind(skeleton)
    const clip = clips[motion]
    for (let frame = 0; frame <= 40; frame++) {
      const time = frame / 40
      const { world, sockets } = pose(skeleton, motion, clip.gear, time, 'smooth', false, actor)
      for (const name of joints) {
        const { parent, local } = skeleton[name]
        if (!parent || name === 'torso') continue
        const length = Math.hypot(...sub(world[name].position, world[parent as Joint].position))
        expect(length).toBeCloseTo(Math.hypot(...local))
      }
      if (motion !== 'Walk') for (const foot of ['foot', 'offFoot'] as const)
        expect(world[foot].position).toEqual(idle[foot].position)
      if (sockets.support) expect(Math.hypot(...sub(sockets.support, sockets.secondary))).toBeLessThan(.001)
    }
  })
}

test('the captive follows the two-handed swing while the exposed arm follows the unarmed pose', () => {
  const grip: Mounts = { rightOffset: [-2, -8], span: [38, 4] }
  for (const time of [0, .28, .52, .8, 1]) {
    const swing = (mounts?: Mounts) =>
      pose(skeletons.orc, 'Great axe', 'empty', time, 'snapped', false, 'orc', undefined, mounts)
    const held = swing({ ...grip, carry: 'front' })
    const normal = swing(), braced = swing(grip)
    expect(held.sockets.primary).toEqual(braced.sockets.primary)
    expect(held.sockets.secondary).toEqual(braced.sockets.secondary)
    for (const joint of ['offShoulder', 'offElbow', 'offHand'] as const)
      expect(held.world[joint]).toEqual(normal.world[joint])
  }
})

test('Marionette: axe pivots around the lower arm at its idle position', () => {
  for (let frame = 0; frame <= 40; frame++) {
    const { world } = pose(human, 'Great axe', 'axe', frame / 40, 'snapped')
    for (const name of ['offElbow', 'offHand'] as const) {
      const idle = sub(original[name].position, original.offShoulder.position)
      const current = sub(world[name].position, world.offShoulder.position)
      expect(Math.hypot(...sub(current, idle))).toBeLessThanOrEqual(2)
    }
  }
})

for (const actor of actors) {
  test(`${actor} axe rests on the unarmed lower hand before and after the swing`, () => {
    const skeleton = skeletons[actor]
    const idle = bind(skeleton)
    for (const time of [0, .24, .8, 1]) {
      const { world, sockets } = pose(skeleton, 'Great axe', 'axe', time, 'snapped', false, actor)
      expect(world.offHand).toEqual(idle.offHand)
      expect(world.offElbow.position).toEqual(idle.offElbow.position)
      if (actor === 'orc') expect(Math.hypot(...sub(world.hand.position, idle.hand.position))).toBeLessThan(3)
      const [span, rise] = sub(sockets.secondary, sockets.primary)
      expect(Math.abs(rise)).toBeLessThan(span / 4)
    }
  })
}

for (const actor of actors) {
  test(`${actor}: every braced two-hand pose keeps the lead wrist at its unarmed rest position`, () => {
    const skeleton = skeletons[actor]
    const span = [28, 12] as [number, number]
    for (const motion of ['Rest', 'Great axe'] as const) for (const time of [0, .24, .4, .52, .64, .8, 1]) {
      const channels = sample(clips[motion], time, 'snapped', actor, 'axe')
      const expected = bind(skeleton, channels.chest, channels.tilt)
      const actual = pose(skeleton, motion, 'axe', time, 'snapped', false, actor, undefined, { span, anchorPrimary: true })
      const snappedHand = expected.hand.position.map(Math.round)
      expect(actual.world.hand.position, `${motion} at ${time}`).toEqual(snappedHand)
      expect(actual.sockets.primary).toEqual(snappedHand)
    }
  })
}

test('Cast reaches exactly like Punch but signals a spell', () => {
  expect(clips.Cast.duration).toBe(clips.Punch.duration)
  expect(clips.Cast.events).toEqual([[.52, 'cast']])
  expect(clips.Punch.events).toEqual([[.52, 'contact']])
  for (const actor of actors) {
    for (const time of [0, .14, .28, .4, .52, .64, .8, 1]) {
      const cast = pose(skeletons[actor], 'Cast', 'empty', time, 'smooth', false, actor)
      expect(cast).toEqual(pose(skeletons[actor], 'Punch', 'empty', time, 'smooth', false, actor))
    }
  }
})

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
