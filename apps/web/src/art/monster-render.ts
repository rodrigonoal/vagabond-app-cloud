import type { GmFacing } from '@vagabond/domain/gm-facing'

// Map registration only. Dimensions are painted heights in column units at
// tabletop scale. A facing never alters the marker's occupied cells.
type Posture = 'terrestrial' | 'serpentine' | 'aquatic' | 'winged' | 'dragon' | 'massive'
type Anatomy = {
  posture: Posture
  // Side, rear and frontal heights. A single number uses the original plate.
  heights: number | readonly [number, number, number]
  // Contact on the painted body, measured down from the top of each pose.
  support: number | readonly [number, number, number]
  sidePlate?: boolean
}
const dragon = (heights: readonly [number, number, number]): Anatomy => ({
  posture: 'dragon',
  heights,
  support: [0.99, 0.86, 0.99],
  sidePlate: true,
})
const swimming = (heights: readonly [number, number, number]): Anatomy => ({
  posture: 'aquatic',
  heights,
  support: [0.5, 0.57, 0.57],
})
const low = (heights: readonly [number, number, number]): Anatomy => ({
  posture: 'terrestrial',
  heights,
  support: [0.94, 0.72, 0.86],
})
const flying = (heights: readonly [number, number, number]): Anatomy => ({
  posture: 'winged',
  heights,
  support: [0.83, 0.77, 0.94],
})
const massive = (height: number, support = 0.99): Anatomy => ({ posture: 'massive', heights: height, support })

export const registrations: Readonly<Record<string, Anatomy>> = {
  'sea-serpent': { posture: 'serpentine', heights: [1.07, 5.92, 5.67], support: [0.5, 0.56, 0.58] },
  'purple-worm': { posture: 'serpentine', heights: [1.88, 6.26, 5.95], support: [0.88, 0.62, 0.7] },
  'slug-giant': low([1.65, 5.08, 4.9]),
  'alligator-crocodile': low([1.07, 2.38, 2.27]),
  'alligator-crocodile-giant': low([1.5, 3.3, 3.16]),
  'snake-giant-poisonous': low([1.08, 2.5, 2.45]),
  'snake-giant-constrictor': low([1.9, 3.55, 3.45]),
  'shark-great-white': swimming([1.6, 3.55, 3.44]),
  'shark-megalodon': swimming([1.54, 4.87, 4.58]),
  'whale-killer': swimming([2.73, 5.59, 5.33]),
  'whale-blue': swimming([2.16, 5.71, 5.36]),
  wyvern: flying([2.16, 3.12, 3.01]),
  quetzalcoatlus: flying([2.15, 2.78, 2.66]),
  roc: flying([3.37, 4.39, 4.21]),
  'dragon-turtle': { posture: 'terrestrial', heights: [3.46, 5.12, 4.54], support: [0.98, 0.93, 0.98] },
  'dragon-hatchling': dragon([0.7, 1.19, 1.1]),
  'dragon-young': dragon([1.27, 2.12, 1.99]),
  'dragon-elder': dragon([2.04, 3.27, 3.04]),
  'dragon-ancient': dragon([2.67, 4.3, 4.0]),
  'zombie-dragon': dragon([2.75, 4.36, 3.95]),
  thunderfoot: massive(5.13),
  'stone-colossus': massive(5.07),
  tarrasque: massive(2.94),
  'flail-snail': massive(2.4, 0.96),
  kraken: massive(4.85, 0.89),
}

// Leave approved midpoint registrations alone, including mounted characters.
// Standard actors use their original illustration and fitting rules.
const mounted = new Set([
  'centaur',
  'horse-draft',
  'horse-riding',
  'horse-war',
  'elephant',
  'mastodon',
  'unicorn',
  'nightmare',
  'wolf-dire',
  'wolf-winter',
  'hippogriff',
  'griffon',
  'boar-giant',
  'lizard-giant-draco',
  'lizard-giant-gecko',
  'rhinoceros',
  'sabre-tooth-tiger',
  'triceratops',
  'owl-bear',
  'sea-lion',
])
// The heavy mounts have a rectangular base. Swapping its axes on a turn
// should not change shoulder height. Square mounts already use a fixed scale.
export function mountedHeight(id?: string) {
  return id === 'elephant' ? 1.94 : id === 'mastodon' ? 2 : undefined
}

export function monsterAnatomy(id: string): Posture | 'mounted' | 'standard' {
  return registrations[id]?.posture ?? (mounted.has(id) ? 'mounted' : 'standard')
}

function axis(facing?: GmFacing) {
  return facing === 'north' ? 1 : facing === 'south' ? 2 : 0
}
export function hasVerticalPoses(id?: string) {
  return !!id && Array.isArray(registrations[id]?.heights)
}

export function monsterPlate(id: string, facing?: GmFacing) {
  const shape = registrations[id]
  if (!shape) return
  if (axis(facing) && hasVerticalPoses(id)) return 'facings/' + id + '-' + facing
  if (shape.sidePlate) return 'facings/' + id + '-west'
}

function valueAt(value: Anatomy['heights'], facing?: GmFacing) {
  return typeof value === 'number' ? value : value[axis(facing)]
}

export function monsterPose(id: string | undefined, facing: GmFacing | undefined, rows: number, pitch: number) {
  const shape = id && registrations[id]
  if (!shape) return
  const side = !axis(facing) || typeof shape.heights === 'number'
  const height = valueAt(shape.heights, facing)
  const support = valueAt(shape.support, facing)
  const submerged = shape.posture === 'aquatic' || id === 'sea-serpent'
  const flying = shape.posture === 'winged'
  const low = shape.posture === 'terrestrial' || shape.posture === 'serpentine'
  // On the flat map a long body can extend all the way along its base.
  const span = pitch === 1 && !side && (low || submerged) ? Math.max(rows * 0.94, height) : height
  const floor = rows * pitch
  const gap = flying ? 0.15 : 0.04
  const contact = submerged && side ? floor * 0.5 : Math.min(floor - 0.08, floor - gap - span * (1 - support))
  const y = Math.max(floor * 0.26, contact)
  return {
    posture: shape.posture,
    span,
    support,
    y: y / pitch,
    top: y - span * support,
    bottom: y + span * (1 - support),
    long: !side && (submerged || low) && id !== 'dragon-turtle',
    shadow: submerged ? 0.28 : flying ? 0.45 : 0.74,
  }
}
