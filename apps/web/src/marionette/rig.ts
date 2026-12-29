import { clips, sample, type Actor, type Loadout, type Motion, type Point, type Sampling } from './motion'
import { mapFits, type Fit } from './fits'

type Bone = { parent: string | null; local: Point; rotation: number }
const bone = (parent: string | null, left: number, top: number): Bone => ({ parent, local: [left, top], rotation: 0 })
export const human = {
  root: bone(null, 48, 90), pelvis: bone('root', -2, -16), torso: bone('pelvis', 0, -16), head: bone('torso', -1, -4),
  shoulder: bone('torso', -15, 2), elbow: bone('shoulder', -2, 9), hand: bone('elbow', -4, 6),
  offShoulder: bone('torso', 14, 2), offElbow: bone('offShoulder', 6, 9), offHand: bone('offElbow', 1, 6),
  hip: bone('pelvis', -7, 1), knee: bone('hip', -9, 5), foot: bone('knee', 3, 9),
  offHip: bone('pelvis', 7, 1), offKnee: bone('offHip', 11, 5), offFoot: bone('offKnee', -2, 9),
}
export type Joint = keyof typeof human
export type Definition = Record<Joint, Bone>
export const dwarf: Definition = {
  ...human,
  torso: bone('pelvis', 0, -12), head: bone('torso', 0, -4),
  shoulder: bone('torso', -19, 2), elbow: bone('shoulder', -1, 5), hand: bone('elbow', -7, 4),
  offShoulder: bone('torso', 18, 2), offElbow: bone('offShoulder', 8, 4), offHand: bone('offElbow', 0, 5),
}
export const orc: Definition = {
  ...human,
  torso: bone('pelvis', 0, -21), head: bone('torso', 0, -4),
  shoulder: bone('torso', -17, 2), elbow: bone('shoulder', -3, 6), hand: bone('elbow', -5, 6),
  offShoulder: bone('torso', 20, 2), offElbow: bone('offShoulder', 7, 5), offHand: bone('offElbow', 1, 8),
}
export const elf: Definition = {
  ...human,
  torso: bone('pelvis', 2, -22), head: bone('torso', 0, -6),
  shoulder: bone('torso', -15, 2), elbow: bone('shoulder', -1, 7), hand: bone('elbow', -5, 7),
  offShoulder: bone('torso', 14, 2), offElbow: bone('offShoulder', 5, 7), offHand: bone('offElbow', 1, 7),
}
const halfling: Definition = {
  ...human,
  torso: bone('pelvis', 0, -9), head: bone('torso', 0, -4),
  shoulder: bone('torso', -12, 2), elbow: bone('shoulder', -2, 6), hand: bone('elbow', -5, 5),
  offShoulder: bone('torso', 15, 2), offElbow: bone('offShoulder', 5, 3), offHand: bone('offElbow', 1, 5),
}
const goblin: Definition = {
  ...human,
  torso: bone('pelvis', 0, -10), head: bone('torso', 0, -5),
  shoulder: bone('torso', -13, 2), elbow: bone('shoulder', -1, 6), hand: bone('elbow', -5, 4),
  offShoulder: bone('torso', 16, 2), offElbow: bone('offShoulder', 6, 4), offHand: bone('offElbow', 1, 7),
}
export function fitSkeleton({ neck, shoulder, near, far }: Fit, bend = 4): Definition {
  const torso = shoulder - 2
  function arm([left, row]: number[], other: boolean) {
    const start = Math.round((left - neck[0]) * .7)
    const across = left - neck[0] - start, down = row - shoulder
    const split = !other && bend === 5 && down === 12 ? 3 : 2
    const elbow: Point = [Math.round(across / 2) + bend, Math.round(down / 2) + (other ? -split : split)]
    return [bone('torso', start, 2), bone(other ? 'offShoulder' : 'shoulder', ...elbow),
      bone(other ? 'offElbow' : 'elbow', across - elbow[0], down - elbow[1])]
  }
  const [upper, elbow, hand] = arm(near, false)
  const [offShoulder, offElbow, offHand] = arm(far, true)
  return { ...human, torso: bone('pelvis', neck[0] - 46, torso - 74), head: bone('torso', 0, neck[1] - torso),
    shoulder: upper, elbow, hand, offShoulder, offElbow, offHand }
}
export const skeletons: Record<Actor, Definition> = { human, dwarf, orc, elf, halfling, goblin, ...mapFits(fit => fitSkeleton(fit)) }
export const joints = Object.keys(human) as Joint[]
type Transform = { position: Point; angle: number }
export type World = Record<Joint, Transform>
export const radians = Math.PI / 180
export const add = (first: Point, second: Point): Point => [first[0] + second[0], first[1] + second[1]]
export const sub = (first: Point, second: Point): Point => [first[0] - second[0], first[1] - second[1]]
export function rotate([left, top]: Point, degrees: number): Point {
  const angle = degrees * radians
  return [left * Math.cos(angle) - top * Math.sin(angle), left * Math.sin(angle) + top * Math.cos(angle)]
}
const direction = ([left, top]: Point) => Math.atan2(top, left) / radians
export function bind(definition: Definition, chest: Point = [0, 0], tilt = 0): World {
  const world = {} as World
  for (const name of joints) {
    const { parent, local, rotation } = definition[name]
    const origin = parent ? world[parent as Joint] : undefined
    const position = origin ? add(origin.position, rotate(local, origin.angle)) : local
    world[name] = { position: name === 'torso' ? add(position, chest) : position,
      angle: (origin?.angle ?? 0) + rotation + (name === 'torso' ? tilt : 0) }
  }
  return world
}

function reach(origin: Point, target: Point, limit: number, minimum = 0): Point {
  const delta = sub(target, origin), length = Math.hypot(...delta)
  const radius = Math.max(minimum, Math.min(limit, length))
  if (!length) return add(origin, [0, radius])
  return add(origin, [delta[0] * radius / length, delta[1] * radius / length])
}

function limbTarget(origin: Point, target: Point, upper: number, lower: number) {
  return reach(origin, target, upper + lower, Math.max(.001, Math.abs(upper - lower)))
}

function solve(world: World, start: Joint, middle: Joint, end: Joint, target: Point, bend: number) {
  const origin = world[start].position
  const upper = sub(world[middle].position, origin), lower = sub(world[end].position, world[middle].position)
  const first = Math.hypot(...upper), second = Math.hypot(...lower)
  const tip = limbTarget(origin, target, first, second)
  const delta = sub(tip, origin), distance = Math.hypot(...delta)
  const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance)
  const across = bend * Math.sqrt(Math.max(0, first ** 2 - along ** 2))
  const joint = add(origin, rotate([along, across], direction(delta)))
  world[start].angle += direction(sub(joint, origin)) - direction(upper)
  world[middle].angle += direction(sub(tip, joint)) - direction(lower)
  world[middle].position = joint
  world[end].position = tip
}

type Grip = { lead: Point; angle: number; second?: Point; emission?: Point }
export const hafts = { axe: [0, 0], longAxe: [9, 4], shortAxe: [-3, -1], narrowAxe: [-12, -6] } satisfies Record<string, Point>
export function fitHaft(span: number): keyof typeof hafts {
  return span < 34 ? 'narrowAxe' : span < 40 ? 'shortAxe' : span >= 47 ? 'longAxe' : 'axe'
}
export const axeFit: Record<Actor, keyof typeof hafts> = {
  ...mapFits(({ near, far }) => fitHaft(far[0] - near[0])),
  human: 'axe', dwarf: 'axe', orc: 'longAxe', elf: 'axe', halfling: 'shortAxe', goblin: 'axe',
}
export const grips: Record<Loadout, Grip> = {
  empty: { lead: [0, 0], angle: 0 }, sword: { lead: [-3, -4], angle: -19 },
  guard: { lead: [-3, -4], angle: -19 }, dual: { lead: [-3, -4], angle: -19 },
  axe: { lead: [0, 0], angle: 0, second: [38, 18] },
  bow: { lead: [-3, -12], angle: 0, second: [26, 0], emission: [-15, 0] },
  crossbow: { lead: [-3, -10], angle: 0, second: [21, 1], emission: [-18, -2] },
  gun: { lead: [-3, -9], angle: 0, second: [20, 2], emission: [-17, -4] },
  knife: { lead: [-2, -5], angle: -12 }, torch: { lead: [-3, -4], angle: 0, emission: [-1, -31] },
}

export type Mounts = {
  shieldGrip?: boolean
  anchorPrimary?: boolean
  leftAction?: boolean; span?: Point; rightOffset?: Point; leftOffset?: Point
  carry?: 'front' | 'grapple'
}

export function pose(definition: Definition, motion: Motion, gear: Loadout, time: number, mode: Sampling, setup = false, actor: Actor = 'human', axe = axeFit[actor], mounts?: Mounts) {
  const clip = clips[motion]
  const frame = sample(clip, setup ? 0 : time, mode, actor, gear)
  if ((mounts?.carry === 'front' || mounts?.shieldGrip) && motion === 'Block') {
    frame.lead = frame.support
    frame.blade = frame.guard
  } else if (mounts?.leftAction) {
    const { lead, support, blade, guard } = frame
    frame.lead = [-support[0], support[1]]
    frame.support = [-lead[0], lead[1]]
    frame.blade = -guard
    frame.guard = -blade
  }
  if (mounts?.carry === 'grapple' || mounts?.carry === 'front' && motion === 'Walk')
    frame.lead = [-frame.chest[0], -frame.chest[1]]
  const world = bind(definition, setup ? [0, 0] : frame.chest, setup ? 0 : frame.tilt)
  const grip = grips[gear]
  const angle = grip.angle + world.hand.angle + (setup ? 0 : frame.blade)
  const string = gear === 'bow' && !setup ? frame.support[0] : 0
  const adjustment: Point = gear === 'axe' && !mounts?.span ? hafts[axe] : [string, 0]
  const span = mounts?.span ?? grip.second
  const support = span && rotate(add(span, adjustment), angle)
  let carryPivot: Point | undefined
  if (!setup) {
    const lead: Point = mounts?.rightOffset ?? (actor !== 'human' && grip.second && gear !== 'axe' ? [-3, -3] : grip.lead)
    let target = add(world.hand.position, add(lead, frame.lead))
    const other = add(world.offHand.position, add(frame.support, mounts?.leftOffset ?? (gear === 'guard' ? [2, -5] : [0, 0])))
    if (support && !mounts?.anchorPrimary) {
      if (gear === 'axe') target = sub(other, support)
      const radius = Math.hypot(...definition.offElbow.local) + Math.hypot(...definition.offHand.local)
      const center = sub(world.offShoulder.position, support)
      target = reach(center, target, radius)
      if (gear === 'axe' && mounts?.span) {
        const length = Math.hypot(...definition.elbow.local) + Math.hypot(...definition.hand.local)
        const shoulder = world.shoulder.position
        const shift = sub(reach(target, shoulder, length), shoulder)
        for (const joint of [world.shoulder, world.elbow, world.hand]) joint.position = add(joint.position, shift)
      }
    }
    solve(world, 'shoulder', 'elbow', 'hand', target, -1)
    let offTarget = support && add(world.hand.position, support)
    // The captive still pivots around the same grip, but the exposed arm
    // follows the unarmed pose instead of reaching across the torso.
    if (offTarget && mounts?.carry === 'front') {
      const upper = Math.hypot(...definition.offElbow.local), lower = Math.hypot(...definition.offHand.local)
      carryPivot = limbTarget(world.offShoulder.position, offTarget, upper, lower)
      offTarget = undefined
    }
    solve(world, 'offShoulder', 'offElbow', 'offHand', offTarget ?? other, -1)
    solve(world, 'hip', 'knee', 'foot', add(world.foot.position, frame.step), 1)
    solve(world, 'offHip', 'offKnee', 'offFoot', add(world.offFoot.position, frame.trail), -1)
  }
  if (mode !== 'smooth') for (const name of joints) {
    const joint = world[name]
    joint.position = [Math.round(joint.position[0]), Math.round(joint.position[1])]
    joint.angle = Math.round(joint.angle)
  }
  if (carryPivot && mode !== 'smooth') carryPivot = [Math.round(carryPivot[0]), Math.round(carryPivot[1])]
  const primary = world.hand.position
  const sockets = {
    primary, secondary: carryPivot ?? world.offHand.position, shield: world.offHand.position,
    support: support && add(primary, support), bowstring: gear === 'bow' ? world.offHand.position : undefined,
    emission: add(primary, rotate(grip.emission ?? [0, 0], angle)), cast: primary, release: primary,
  }
  return { world, sockets, angle, axe, setup, guard: frame.guard + world.offHand.angle,
    released: !setup && clip.events.some(([at, event]) => event === 'release' && time >= at) }
}
export type Pose = ReturnType<typeof pose>
