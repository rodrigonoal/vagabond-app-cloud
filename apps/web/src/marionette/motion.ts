import type { Origin } from '@vagabond/domain/appearance'
import { mapFits } from './fits'

export type Point = [number, number]
export type Actor = Origin
export type Sampling = 'smooth' | 'snapped' | 'keys'
export type Loadout = 'empty' | 'sword' | 'guard' | 'dual' | 'axe' | 'bow' | 'crossbow' | 'gun' | 'knife' | 'torch'
type Channels = {
  chest: Point
  tilt: number
  lead: Point
  support: Point
  blade: number
  guard: number
  step: Point
  trail: Point
}
type Key = [number, Partial<Channels>]
type Cue = 'contact' | 'release' | 'cast' | 'plant'
export type Clip = { duration: number; gear: Loadout; keys: Key[]; events: [number, Cue][] }
const rest: Channels = { chest: [0, 0], tilt: 0, lead: [0, 0], support: [0, 0], blade: 0, guard: 0, step: [0, 0], trail: [0, 0] }
export const axeHold: Record<Actor, Channels> = {
  ...mapFits(() => ({ ...rest, blade: -20 })),
  human: { ...rest, blade: -14 },
  dwarf: { ...rest, blade: -16 },
  orc: { ...rest, blade: -22 },
  elf: { ...rest, blade: -16 },
  halfling: { ...rest, blade: -23 },
  goblin: { ...rest, blade: -21 },
}

function action(duration: number, gear: Loadout, wind: Key[1], peak: Key[1], cue: Cue = 'contact'): Clip {
  const keys: Key[] = gear === 'axe'
    ? [[0, {}], [.24, {}], [.4, wind], [.52, peak], [.6, peak], [.8, {}], [1, {}]]
    : [[0, {}], [.28, wind], [.52, peak], [.64, peak], [1, {}]]
  return { duration, gear, keys, events: [[.52, cue]] }
}

const punch = action(350, 'empty', { lead: [3, -6], chest: [2, 0] }, { lead: [-13, -14], chest: [-3, 0] })

export const clips = {
  Rest: { duration: 1000, gear: 'empty', keys: [[0, {}], [1, {}]], events: [] },
  Breathe: { duration: 3800, gear: 'empty', keys: [[0, {}], [.5, { chest: [0, -2], lead: [0, -1], support: [0, -1] }], [1, {}]], events: [] },
  Walk: { duration: 640, gear: 'empty', keys: [
    [0, { step: [-4, 0], trail: [4, 0], lead: [4, 0], support: [-4, 0] }],
    [.25, { step: [0, 0], trail: [0, -4], chest: [0, -2] }],
    [.5, { step: [4, 0], trail: [-4, 0], lead: [-4, 0], support: [4, 0] }],
    [.75, { step: [0, -4], trail: [0, 0], chest: [0, -2] }],
    [1, { step: [-4, 0], trail: [4, 0], lead: [4, 0], support: [-4, 0] }],
  ], events: [[0, 'plant'], [.5, 'plant']] },
  Slash: action(450, 'guard', { chest: [1, 1], lead: [0, -12], blade: 35 },
    { chest: [-3, 0], lead: [-11, -9], blade: -46, support: [-2, 1] }),
  Thrust: action(400, 'dual', { lead: [4, -2], blade: -38 },
    { chest: [-3, 1], lead: [-13, -6], blade: -52, support: [-3, -3] }),
  'Great axe': action(650, 'axe', { chest: [2, 0], support: [-2, 0], blade: 10 },
    { chest: [-3, 2], support: [-2, 0], blade: -12 }),
  Punch: punch,
  Block: action(350, 'guard', { support: [-3, -3] }, { support: [-18, -10], guard: -14, chest: [2, 1] }),
  Bow: action(650, 'bow', { lead: [-5, -3], support: [5, -3] }, { lead: [-6, -4], support: [0, -3] }, 'release'),
  Crossbow: action(450, 'crossbow', { lead: [-3, -4] }, { lead: [0, -5], chest: [2, 0] }, 'release'),
  Firearm: action(400, 'gun', { lead: [-4, -3] }, { lead: [-1, -6], blade: 8, chest: [2, 0] }, 'release'),
  Cast: { ...punch, events: [[.52, 'cast']] },
  Throw: action(500, 'knife', { lead: [3, -23], blade: 65 }, { lead: [-12, -12], chest: [-3, 0], blade: -45 }, 'release'),
  Hit: { duration: 200, gear: 'empty', keys: [[0, {}], [.3, { chest: [4, 1], tilt: 8 }], [1, {}]], events: [] },
  Defeat: { duration: 500, gear: 'empty', keys: [[0, {}], [.4, { chest: [1, 4], tilt: 8 }], [1, { chest: [-4, 12], tilt: -24 }]], events: [] },
} satisfies Record<string, Clip>
export type Motion = keyof typeof clips

export function sample(clip: Clip, time: number, mode: Sampling, actor: Actor = 'human', gear = clip.gear): Channels {
  const hold = gear === 'axe' ? axeHold[actor] : rest
  const progress = Math.min(1, Math.max(0, time))
  const index = clip.keys.findLastIndex(([at]) => at <= progress)
  const [start, from] = clip.keys[index]
  const [end, to] = clip.keys[index + 1] ?? clip.keys[index]
  const amount = mode === 'keys' || end === start ? 0 : (progress - start) / (end - start)
  const mix = (left: number, right: number) => left + (right - left) * amount
  const point = (key: 'chest' | 'lead' | 'support' | 'step' | 'trail'): Point => {
    const first = from[key] ?? hold[key], last = to[key] ?? hold[key]
    return [mix(first[0], last[0]), mix(first[1], last[1])]
  }
  return { chest: point('chest'), lead: point('lead'), support: point('support'), step: point('step'), trail: point('trail'),
    tilt: mix(from.tilt ?? 0, to.tilt ?? 0), blade: mix(from.blade ?? hold.blade, to.blade ?? hold.blade), guard: mix(from.guard ?? 0, to.guard ?? 0) }
}