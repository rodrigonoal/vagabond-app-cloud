import { clips, sample, type Loadout, type Motion, type Point, type Sampling } from './motion'

type Bone = { parent: string | null; local: Point; rotation: number }
const bone = (parent: string | null, left: number, top: number): Bone => ({ parent, local: [left, top], rotation: 0 })
export const human = {
  root: bone(null, 48, 90), pelvis: bone('root', -2, -16), torso: bone('pelvis', 0, -16), head: bone('torso', -1, -4),
  shoulder: bone('torso', -15, 2), elbow: bone('shoulder', 1, 10), hand: bone('elbow', -7, 5),
  offShoulder: bone('torso', 14, 2), offElbow: bone('offShoulder', 8, 7), offHand: bone('offElbow', -1, 8),
  hip: bone('pelvis', -7, 1), knee: bone('hip', -9, 5), foot: bone('knee', 3, 9),
  offHip: bone('pelvis', 7, 1), offKnee: bone('offHip', 11, 5), offFoot: bone('offKnee', -2, 9),
}
export type Joint = keyof typeof human
export type Definition = Record<Joint, Bone>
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

function solve(world: World, start: Joint, middle: Joint, end: Joint, target: Point, bend: number) {
  const origin = world[start].position
  const upper = sub(world[middle].position, origin), lower = sub(world[end].position, world[middle].position)
  const first = Math.hypot(...upper), second = Math.hypot(...lower)
  const tip = reach(origin, target, first + second, Math.max(.001, Math.abs(first - second)))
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
export const grips: Record<Loadout, Grip> = {
  empty: { lead: [0, 0], angle: 0 }, sword: { lead: [-3, -4], angle: -19 },
  guard: { lead: [-3, -4], angle: -19 }, dual: { lead: [-3, -4], angle: -19 },
  axe: { lead: [-1, -9], angle: 0, second: [22, 10] },
  bow: { lead: [-3, -12], angle: 0, second: [26, 0], emission: [-15, 0] },
  crossbow: { lead: [-3, -10], angle: 0, second: [21, 1], emission: [-18, -2] },
  gun: { lead: [-3, -9], angle: 0, second: [20, 2], emission: [-17, -4] },
  knife: { lead: [-2, -5], angle: -12 }, torch: { lead: [-3, -4], angle: 0, emission: [-1, -31] },
}

export function pose(definition: Definition, motion: Motion, gear: Loadout, time: number, mode: Sampling, setup = false) {
  const clip = clips[motion]
  const frame = sample(clip, setup ? 0 : time, mode)
  const world = bind(definition, setup ? [0, 0] : frame.chest, setup ? 0 : frame.tilt)
  const grip = grips[gear]
  const angle = grip.angle + world.hand.angle + (setup ? 0 : frame.blade)
  const string = gear === 'bow' && !setup ? frame.support[0] : 0
  const support = grip.second && rotate(add(grip.second, [string, 0]), angle)
  if (!setup) {
    let target = add(world.hand.position, add(grip.lead, frame.lead))
    const other = add(world.offHand.position, add(frame.support, gear === 'guard' ? [2, -5] : [0, 0]))
    if (support) {
      const radius = Math.hypot(...definition.offElbow.local) + Math.hypot(...definition.offHand.local)
      const center = sub(world.offShoulder.position, support)
      target = reach(center, target, radius)
    }
    solve(world, 'shoulder', 'elbow', 'hand', target, -1)
    solve(world, 'offShoulder', 'offElbow', 'offHand', support ? add(world.hand.position, support) : other, -1)
    solve(world, 'hip', 'knee', 'foot', add(world.foot.position, frame.step), 1)
    solve(world, 'offHip', 'offKnee', 'offFoot', add(world.offFoot.position, frame.trail), -1)
  }
  if (mode !== 'smooth') for (const name of joints) {
    const joint = world[name]
    joint.position = [Math.round(joint.position[0]), Math.round(joint.position[1])]
    joint.angle = Math.round(joint.angle)
  }
  const primary = world.hand.position
  const sockets = {
    primary, secondary: world.offHand.position, shield: world.offHand.position,
    support: support && add(primary, support), bowstring: gear === 'bow' ? world.offHand.position : undefined,
    emission: add(primary, rotate(grip.emission ?? [0, 0], angle)), cast: primary, release: primary,
  }
  return { world, sockets, angle, guard: frame.guard + world.offHand.angle,
    released: !setup && clip.events.some(([at, event]) => event === 'release' && time >= at) }
}
export type Pose = ReturnType<typeof pose>