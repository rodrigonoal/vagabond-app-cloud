import {lightTiles as exposeLights, lightPixel} from './hand-light'
import portraits from './atlas/arms.json'
import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Portrait, Prop } from '@vagabond/domain/sprite'
import type { Paint, Tile } from './miniature'
import type { Pose } from './registration'
import type { harpyWardrobe } from './harpy'
import type { Brush } from './pixels'

type Point = [x: number, y: number]
// Local hand socket on each complete illustrated forearm. No elbow segments.
const fists: Point[] = [
  [5, 5],
  [5, 13],
  [4, 6],
  [6, 5],
  [15, 5],
  [15, 12],
  [15, 4],
  [14, 4],
  [5, 6],
  [5, 16],
  [4, 13],
  [5, 17],
  [5, 10],
  [13, 10],
  [5, 8],
  [6, 12],
]
const sockets = new Map<number, Point[]>([[0, fists]])
sockets.set(36, [
  [5, 5],
  [6, 13],
  [5, 7],
  [6, 5],
  [15, 5],
  [14, 13],
  [15, 5],
  [15, 4],
  [5, 8],
  [6, 15],
  [5, 11],
  [5, 17],
  [6, 10],
  [13, 10],
  [5, 10],
  [7, 13],
])
sockets.set(52, [
  [7, 6],
  [6, 14],
  [6, 9],
  [6, 5],
  [17, 6],
  [16, 13],
  [17, 6],
  [18, 5],
  [6, 8],
  [7, 15],
  [5, 12],
  [6, 16],
  [7, 12],
  [14, 12],
  [6, 11],
  [8, 14],
])
type Stance = {
  // Only these large items conceal the garment or face in the original pose.
  beside: Prop[]
  rest: [sleeve: number, reach: number, raise: number]
  sleeve?: number
  farReach?: Point
  lightReach?: Point
  lightDrop?: number
  lampBottom?: number
  angledTorch?: boolean
  // Some sleeves need the entire pose closer to the shoulder. Both hands
  // and the carried illustration move together.
  carry?: Partial<Record<Prop, [front: number, rear: number, dx?: number, dy?: number]>>
  size: number
  arm: number
  lead: number
  guard: number
  lift: number
  brace: number
  draw: number
  ready: Point
  heavy: Point
}
export const stances: Record<Origin, Stance> = {
  ratman: {
    beside: ['shield', 'staff'],
    rest: [1, 5, 1],
    lampBottom: 89,
    lightReach: [19, 20],
    size: 0.84,
    arm: 0.83,
    lead: 3,
    guard: 2,
    lift: 2,
    brace: -1,
    draw: -4,
    ready: [0, 7],
    heavy: [1, 13],
    carry: {
      club: [15, 15, 1, -6],
      sword: [13, 15, 1, -6],
      bow: [8, 2],
      axe: [15, 15, 1, -6],
      hammer: [10, 15, 1, -6],
      staff: [12, 15, 1, -6],
      spear: [0, 15, 1, -6],
      gun: [12, 14],
      // Bring the front grip against the narrow wharf coat sleeve.
      crossbow: [0, 10, 3],
    },
  },
  dwarf: {
    beside: ['shield', 'focus'],
    rest: [1, 5, 1],
    lampBottom: 89,
    lightReach: [17, 17],
    sleeve: 36,
    size: 0.91,
    arm: 1,
    lead: -1,
    guard: 0,
    lift: 2,
    brace: -2,
    draw: -5,
    ready: [12, 7],
    heavy: [10, 13],
    carry: {
      sword: [5, 11, 0, -7],
      axe: [12, 11, 0, -7],
      hammer: [10, 11, 0, -7],
      bow: [2, 8],
      staff: [12, 11, 0, -7],
      spear: [0, 15, 4, -7],
      club: [15, 11, 0, -7],
    },
  },
  centaur: {
    beside: ['shield'],
    rest: [1, 5, 0],
    lightReach: [14, 19],
    lightDrop: 3,
    size: 0.76,
    arm: 0.82,
    lead: 1,
    guard: 4,
    lift: 2,
    brace: -2,
    draw: -3,
    ready: [0, 6],
    heavy: [12, 5],
    carry: {
      sword: [13, 15, 3, -4],
      axe: [15, 15, 3, -4],
      hammer: [12, 15, 3, -4],
      bow: [2, 8],
      crossbow: [0, 10],
      staff: [12, 15, 3, -4],
      spear: [0, 15, 3, -4],
      gun: [0, 14],
    },
  },
  harpy: {
    beside: ['staff', 'shield'],
    rest: [1, 3, 1],
    size: 0.86,
    arm: 0.86,
    lead: 5,
    guard: 7,
    lift: 1,
    brace: -5,
    draw: -5,
    ready: [0, 7],
    heavy: [12, 5],
    carry: {
      sword: [13, 11, 5],
      bow: [8, 2],
      axe: [1, 11, 0, -1],
      hammer: [1, 11],
      staff: [1, 11],
      club: [1, 11],
      spear: [1, 11],
      gun: [12, 10],
      crossbow: [1, 10, 1, 1],
    },
  },
  fiend: {
    beside: ['shield', 'focus'],
    rest: [1, 7, 1],
    lightReach: [19, 19],
    size: 0.93,
    arm: 0.95,
    lead: 3,
    guard: 1,
    lift: 1,
    brace: -1,
    draw: -3,
    ready: [3, 7],
    heavy: [1, 13],
    carry: {
      sword: [13, 11],
      bow: [8, 2],
      axe: [15, 9],
      hammer: [10, 9],
      staff: [12, 10],
      spear: [0, 11],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  elf: {
    beside: ['shield', 'focus'],
    rest: [1, 5, 0],
    lightDrop: 5,
    lightReach: [18, 18],
    size: 0.98,
    arm: 0.95,
    lead: 3,
    guard: 3,
    lift: 0,
    brace: 1,
    draw: -2,
    ready: [0, 7],
    heavy: [1, 13],
    carry: {
      club: [15, 15, 1, -5],
      sword: [13, 15, 1, -5],
      bow: [8, 2],
      axe: [15, 15, 1, -5],
      hammer: [10, 15, 1, -5],
      staff: [12, 15, 1, -5],
      spear: [0, 15, 1, -5],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  goblin: {
    beside: ['shield', 'staff', 'focus'],
    rest: [1, 7, 1],
    lightReach: [19, 19],
    farReach: [7, 2],
    size: 0.76,
    arm: 0.9,
    lead: 3,
    guard: 0,
    lift: 2,
    brace: -3,
    draw: -5,
    ready: [2, 5],
    heavy: [10, 7],
    carry: {
      sword: [13, 15],
      bow: [2, 8],
      axe: [0, 15, 2, -5],
      hammer: [12, 15, 2, -5],
      staff: [0, 15, 2, -5],
      spear: [14, 15, 2, -5],
      gun: [12, 8],
      crossbow: [2, 10],
      club: [12, 15, 2, -5],
    },
  },
  halfling: {
    beside: ['staff', 'shield'],
    rest: [1, 5, 0],
    farReach: [2, 2],
    lampBottom: 88,
    lightReach: [15, 15],
    size: 0.73,
    arm: 0.78,
    lead: 0,
    guard: 0,
    lift: 2,
    brace: -1,
    draw: -2,
    ready: [12, 4],
    heavy: [1, 5],
    carry: {
      sword: [13, 15, 2, -4],
      axe: [10, 11],
      bow: [2, 8],
      hammer: [12, 15, 2, -4],
      staff: [0, 15, 2, -4],
      spear: [12, 15, 2, -4],
      gun: [0, 10],
      crossbow: [12, 9],
      club: [12, 15],
    },
  },
  orc: {
    beside: ['shield', 'focus'],
    rest: [1, 5, 0],
    lampBottom: 89,
    lightDrop: 3,
    lightReach: [19, 19],
    sleeve: 36,
    size: 1.04,
    arm: 1.06,
    lead: 2,
    guard: 2,
    lift: 1,
    brace: 1,
    draw: 0,
    ready: [3, 6],
    heavy: [10, 5],
    carry: {
      sword: [5, 9],
      axe: [10, 11],
      bow: [8, 14],
      hammer: [10, 9],
      staff: [15, 15, 0, -1],
      spear: [0, 15, 0, -1],
      gun: [12, 8],
      crossbow: [2, 10],
      club: [1, 9],
    },
  },
  draken: {
    beside: ['shield', 'staff'],
    rest: [1, 7, 1],
    lightReach: [18, 18],
    farReach: [8, 3],
    size: 0.91,
    arm: 0.96,
    lead: 3,
    guard: -1,
    lift: 0,
    brace: -2,
    draw: -3,
    ready: [0, 6],
    heavy: [12, 7],
    carry: {
      sword: [13, 11],
      axe: [1, 15, 2, -5],
      bow: [8, 2],
      hammer: [10, 11],
      staff: [0, 15, 2, -5],
      spear: [14, 15, 2, -5],
      gun: [12, 10],
      crossbow: [0, 14],
      club: [1, 15],
    },
  },
  'acid-kindled': {
    beside: ['shield', 'focus'],
    rest: [1, 7, 1],
    lightDrop: 3,
    lightReach: [17, 18],
    size: 0.91,
    arm: 0.9,
    lead: 3,
    guard: 3,
    lift: 1,
    brace: -1,
    draw: -4,
    ready: [0, 6],
    heavy: [10, 13],
    carry: {
      club: [15, 15, 1, -6],
      sword: [13, 15, 1, -6],
      bow: [8, 2],
      axe: [15, 15, 1, -6],
      hammer: [10, 15, 1, -6],
      staff: [12, 15, 1, -6],
      spear: [0, 15, 1, -6],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  kobold: {
    beside: ['shield', 'staff'],
    rest: [8, 5, 2],
    lightReach: [17, 18],
    angledTorch: true,
    size: 0.83,
    arm: 0.83,
    lead: 3,
    guard: 1,
    lift: 1,
    brace: -1,
    draw: -3,
    ready: [12, 7],
    heavy: [10, 5],
    carry: {
      club: [15, 15, 2, -5],
      sword: [13, 15, 2, -5],
      axe: [15, 15, 2, -5],
      hammer: [10, 15, 2, -5],
      spear: [0, 15, 2, -5],
      bow: [8, 2],
      staff: [12, 15, 2, -5],
      gun: [12, 14],
      crossbow: [0, 9],
    },
  },
  grimalkin: {
    beside: ['shield', 'staff'],
    rest: [1, 6, 0],
    lightReach: [18, 18],
    size: 0.91,
    arm: 0.94,
    lead: 1,
    guard: -2,
    lift: 1,
    brace: -1,
    draw: -5,
    ready: [3, 7],
    heavy: [10, 13],
    carry: {
      sword: [13, 15, 1, -5],
      axe: [1, 11],
      hammer: [10, 15, 1, -5],
      spear: [14, 11],
      bow: [8, 2],
      staff: [12, 15, 1, -5],
      gun: [12, 8],
      crossbow: [2, 10],
    },
  },
  lepus: {
    beside: ['shield', 'staff'],
    rest: [1, 7, 1],
    lampBottom: 88,
    lightReach: [17, 17],
    size: 0.87,
    arm: 0.9,
    lead: 3,
    guard: 2,
    lift: 2,
    brace: 1,
    draw: -4,
    ready: [0, 7],
    heavy: [1, 13],
    carry: {
      club: [15, 15, 1, -6],
      sword: [13, 15, 1, -6],
      bow: [8, 2],
      axe: [15, 15, 1, -6],
      hammer: [10, 15, 1, -6],
      staff: [12, 15, 1, -6],
      spear: [0, 15, 1, -6],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  changeling: {
    beside: ['shield'],
    rest: [1, 7, 1],
    lightReach: [20, 20],
    farReach: [5, 3],
    size: 0.97,
    arm: 0.95,
    lead: 3,
    guard: 1,
    lift: 3,
    brace: 1,
    draw: -3,
    ready: [3, 6],
    heavy: [1, 7],
    carry: {
      sword: [5, 15, 3, -7],
      axe: [12, 15, 3, -7],
      bow: [8, 14],
      hammer: [10, 15, 3, -7],
      staff: [0, 15, 3, -7],
      spear: [2, 15, 3, -7],
      crossbow: [0, 9],
      gun: [12, 8],
    },
  },
  golem: {
    beside: ['shield', 'focus'],
    rest: [1, 7, 1],
    lampBottom: 87,
    sleeve: 52,
    farReach: [2, 2],
    size: 1.04,
    arm: 1,
    lead: 2,
    guard: 0,
    lift: 2,
    brace: -1,
    draw: -5,
    ready: [10, 7],
    heavy: [14, 13],
    carry: {
      sword: [13, 11],
      bow: [8, 2],
      axe: [15, 11, 0, -3],
      hammer: [10, 11],
      club: [12, 11],
      staff: [12, 11, 0, -3],
      spear: [0, 11, 0, -3],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  'flame-kindled': {
    beside: ['shield'],
    rest: [1, 7, 1],
    lampBottom: 89,
    lightDrop: 3,
    lightReach: [18, 18],
    size: 0.97,
    arm: 0.92,
    lead: 3,
    guard: 1,
    lift: 2,
    brace: 1,
    draw: -4,
    ready: [0, 7],
    heavy: [1, 13],
    carry: {
      club: [15, 15, 3, -6],
      sword: [13, 15, 3, -6],
      bow: [8, 2],
      axe: [15, 15, 3, -6],
      hammer: [10, 15, 3, -6],
      staff: [12, 15, 3, -6],
      spear: [0, 15, 3, -6],
      gun: [12, 14],
      crossbow: [0, 10],
    },
  },
  'water-kindled': {
    beside: ['shield', 'staff'],
    rest: [1, 7, 1],
    lampBottom: 89,
    lightDrop: 3,
    lightReach: [18, 18],
    size: 0.91,
    arm: 0.89,
    lead: 3,
    guard: 2,
    lift: 2,
    brace: -1,
    draw: -5,
    ready: [3, 6],
    heavy: [12, 5],
    farReach: [3, 2],
    carry: {
      sword: [13, 15, 4, -5],
      bow: [2, 8],
      axe: [15, 15, 4, -5],
      hammer: [10, 15, 4, -5],
      club: [12, 15, 4, -5],
      staff: [0, 15, 4, -5],
      spear: [12, 15, 4, -5],
      gun: [12, 8],
      crossbow: [2, 10],
    },
  },
  'air-kindled': {
    beside: ['shield'],
    rest: [1, 7, 1],
    lightDrop: 3,
    lightReach: [18, 18],
    size: 0.91,
    arm: 0.88,
    lead: 3,
    guard: 3,
    lift: 1,
    brace: 0,
    draw: -2,
    ready: [0, 7],
    heavy: [10, 5],
    farReach: [3, 3],
    carry: {
      sword: [13, 11, 0, -2],
      bow: [8, 14],
      axe: [12, 11, 1, -3],
      hammer: [10, 11, 1, -3],
      club: [15, 11, 0, -2],
      staff: [0, 11, 0, -2],
      spear: [12, 11, 1, -3],
      gun: [12, 14],
      crossbow: [0, 11],
    },
  },
  'frost-kindled': {
    beside: ['shield', 'focus'],
    rest: [1, 5, 1],
    lampBottom: 89,
    lightDrop: 3,
    lightReach: [18, 18],
    sleeve: 36,
    size: 0.96,
    arm: 0.96,
    lead: 1,
    guard: 2,
    lift: 2,
    brace: -1,
    draw: -4,
    ready: [12, 7],
    heavy: [1, 5],
    farReach: [3, 3],
    carry: {
      sword: [13, 11],
      bow: [8, 2],
      axe: [10, 9],
      hammer: [12, 11],
      club: [15, 9],
      staff: [12, 15, 1, -6],
      spear: [0, 15, 1, -6],
      gun: [12, 14],
      crossbow: [2, 11],
    },
  },
  'spark-kindled': {
    beside: ['shield', 'focus'],
    rest: [1, 7, 1],
    lampBottom: 89,
    lightReach: [18, 17],
    lightDrop: 3,
    size: 0.93,
    arm: 0.87,
    lead: 3,
    guard: 2,
    lift: 2,
    brace: 1,
    draw: -3,
    ready: [3, 7],
    heavy: [10, 13],
    farReach: [3, 2],
    carry: {
      sword: [13, 15, 1, -7],
      bow: [8, 2],
      axe: [12, 15, 1, -7],
      hammer: [10, 15, 1, -7],
      club: [12, 15, 1, -7],
      staff: [0, 15, 1, -7],
      spear: [12, 15, 1, -7],
      gun: [2, 8],
      crossbow: [0, 10],
    },
  },
  human: {
    beside: ['shield', 'focus'],
    rest: [1, 6, 0],
    lampBottom: 89,
    lightReach: [18, 18],
    size: 1,
    arm: 1,
    lead: 2,
    guard: 2,
    lift: 0,
    brace: 0,
    draw: 0,
    ready: [0, 4],
    heavy: [1, 5],
    carry: {
      staff: [15, 15, 1, -5],
      spear: [12, 15, 1, -5],
      sword: [5, 15, 1, -5],
    },
  },
}

// The upright views use their painted shaft. Widths here are native delivery
// widths. Height always follows the illustration's aspect ratio.
type Single = [plate: number, width: number, socketX: number, socketY: number, near: number, far: number]
type RestingProp = [slot: number, width: number, x: number, y: number]
const resting: Partial<Record<Prop, RestingProp>> = {
  staff: [28, 39, 0.64, 0.70],
  shield: [29, 37, 0.5, 0.46],
  focus: [16, 29, 0.44, 0.77],
}
export const sideCarry = (p: Portrait, id: Origin) =>
  !!(p.both && p.right && p.right !== 'staff' && resting[p.right] && stances[id].beside.includes(p.right))

const singles: Record<Prop, Single> = {
  wand: [35, 18, .66, .72, 12, 13],
  cards: [34, 24, .5, .82, 12, 13],
  torch: [30, 17, .48, .77, 0, 4],
  lantern: [31, 19, .5, .08, 12, 13],
  sword: [22, 28, 0.69, 0.77, 0, 4],
  knife: [23, 17, 0.64, 0.74, 12, 13],
  axe: [24, 34, 0.73, 0.71, 1, 5],
  hammer: [25, 32, 0.73, 0.71, 1, 5],
  staff: [28, 35, 0.64, 0.7, 2, 6],
  spear: [27, 32, 0.64, 0.69, 14, 7],
  shield: [29, 33, 0.5, 0.46, 10, 5],
  club: [26, 27, 0.74, 0.77, 1, 5],
  crossbow: [10, 33, 0.23, 0.55, 10, 13],
  gun: [11, 31, 0.18, 0.72, 12, 13],
  fist: [12, 20, 0.48, 0.5, 3, 7],
  bow: [6, 23, 0.77, 0.5, 2, 6],
  focus: [16, 24, 0.44, 0.77, 0, 4],
  bottle: [18, 17, 0.5, 0.7, 12, 13],
  whip: [19, 28, 0.15, 0.83, 1, 5],
  sling: [20, 26, 0.76, 0.53, 14, 7],
  instrument: [21, 29, 0.58, 0.72, 0, 6],
}
// Front and trailing grip sockets measured on the oblique illustrations.
// Plate, forward hand, supporting hand, two sleeves, lead relative to neck.
type Brace = [plate: number, lead: Point, rear: Point, arms: Point, forward: number, height: number]
const braces: Partial<Record<Prop, Brace>> = {
  sword: [16, [43, 26], [56, 33], [5, 11], -4, 9],
  axe: [17, [29, 23], [50, 32], [15, 11], -13, 8],
  hammer: [18, [29, 22], [50, 32], [15, 11], -12, 7],
  spear: [19, [31, 20], [58, 32], [12, 11], -15, 4],
  staff: [20, [32, 22], [54, 32], [15, 9], -11, 6],
  club: [21, [31, 20], [50, 29], [15, 11], -11, 7],
  bow: [22, [16, 20], [46, 20], [8, 14], -28, 2],
  crossbow: [23, [19, 19], [42, 21], [12, 10], -19, 7],
  gun: [24, [18, 12], [39, 14], [12, 10], -17, 8],
  sling: [25, [5, 6], [22, 5], [15, 10], -13, 9],
  instrument: [26, [12, 9], [34, 18], [0, 11], -16, 6],
}
const feathers = [59, 60, 61], flight = [78, 79, 80], cloth = [50, 50, 52],
  hide = [5, 42, 43],
  steel = [21, 22, 24],
  linen = [18, 19, 20],
  skin = [55, 56, 57]
function material(outfit: Appearance['outfit'], id: Origin) {
  switch (outfit) {
    case 'heavy-armor':
      return steel
    case 'light-armor':
      return hide
    case 'medium-armor':
    case 'habit':
      return cloth
    case 'waistcoat':
    case 'overcoat':
    case 'silk':
    case 'traveler':
    case 'wraps':
      return linen
    case 'scout':
      return hide
    default:
      return ['orc', 'goblin', 'harpy', 'water-kindled', 'acid-kindled', 'flame-kindled', 'golem'].includes(
        id,
      )
        ? skin
        : cloth
  }
}
export function sleeve(tile: Tile, fabric: number[], grip?: number[], glove = skin) {
  // Extract the knuckles and their contour from the SAME indexed drawing.
  // Leave the palm behind the handle and the closing fingers in front.
  const flesh = (v: number) => v >= 55 && v <= 57
  const fingers = tile.map((row, y) =>
    row.map((v, x) => {
      if (grip && (grip[0] < row.length / 2) !== (x < row.length / 2)) return 255
      const rim =
        v === 0 &&
        (flesh(row[x - 1]) || flesh(row[x + 1]) || flesh(tile[y - 1]?.[x]) || flesh(tile[y + 1]?.[x]))
      return rim ? v : flesh(v) ? glove[v - 55] : 255
    }),
  )
  const back = tile.map((row) =>
    row.map((v, x) => {
      if (grip && flesh(v) && (grip[0] < row.length / 2) === (x < row.length / 2)) return glove[v - 55]
      return v === 50 ? fabric[0] : v === 52 ? fabric[1] : v === 53 ? fabric[2] : v
    }),
  )
  return { back, fingers }
}
const clamp = (n: number, min: number, max: number) => Math.round(Math.max(min, Math.min(n, max)))
export function uprightEquipment(plates: Tile[], extras: Tile[], gestures: Tile[], lights: Tile[]) {
  return [...plates, ...extras, gestures[25], gestures[27], ...gestures.slice(28, 36), ...lights]
}
export const singleSlot = (item: Prop) => singles[item]?.[0]
export function wardrobe(upright: Tile[], gestures: Tile[], birds:ReturnType<typeof harpyWardrobe>, angled: Tile[], decode: (raw: string) => Tile[]) {
  const arms = new Map<Origin, Tile[]>()
  const variants = new Map<string, ReturnType<typeof sleeve>>()
  const lightTiles = exposeLights(birds.lights)
  const angledLights = exposeLights([angled[0]])
  const pinions = gestures.length
  sockets.set(pinions,birds.sockets)
  gestures = [...gestures,...birds.arms.slice(0,16)]
  const fabricSets = new Map(
    Array.from(sockets.keys(), (start) => [
      start,
      new Map(
        [cloth, hide, steel, linen, skin, flight].map((key) => [
          key,
          fists.map((_, i) => sleeve(gestures[start + i], key)),
        ]),
      ),
    ]),
  )
  return function carry(
    draw: Paint,
    p: Portrait,
    pose: Pose,
    b: Brush,
    outfit: Appearance['outfit'],
    id: Origin,
    stance: Stance,
    wingPass?: 'primaries' | 'grip',
    lightPaint?: Paint,
    behind = false,
  ) {
    const {
      near,
      far,
      neck: [cx],
    } = pose
    const { size, lift } = stance
    const folded = !!wingPass
    const arm = folded ? 1 : stance.arm
    const shoulder = near.sy
    const set = folded ? pinions : stance.sleeve ?? 0
    // The wrist and shoulder belong to the same drawing. Leave the rounded
    // shoulder cap inside the coat, even on a narrow torso with a wide pose.
    const fitted = !b.bestiary && !b.shieldSlot && !b.grapple
    const shoulderReach = (forward: boolean) => {
      const arm = portraits[id]
      const wristX = arm.sockets[forward ? 0 : 1][0]
      return (forward ? arm.plates.indexOf('\n') - 1 - wristX : wristX) - 4
    }
    // Each illustrated arm has its own wrist socket. Take the natural
    // wrist as the starting point and leave the shoulder inside its coat.
    const beside = (right: boolean, extra: number) => {
      const wrist = right ? near : far
      const side = right ? -1 : 1
      const span = (wrist.x - wrist.sx) * side
      return wrist.sx + side * Math.min(shoulderReach(right), span + extra)
    }
    const points = sockets.get(set)!
    const fabrics = fabricSets.get(set)!
    const fabric = folded && outfit==='laurewind' ? flight : folded && !outfit.endsWith('-armor') && outfit !== 'robe' ? cloth : material(outfit, id)
    // The white half stays on the anatomical right when a Changeling
    // raises a hand, crosses both arms or turns around.
    const split = id === 'changeling' && ['court', 'mantle', 'robe', 'coat', 'laurewind'].includes(outfit)
    const hand = (index: number, [x, y]: Point, forward: boolean, mirrored = false) => {
      const prop = forward || p.both ? p.right : p.left
      const clothKey = forward && split ? linen : fabric
      let [u, v] = points[index]
      let poseArm = fabrics.get(clothKey)![index]
      let scale = arm
      // Books and carried creatures use their own registered holds.
      if (fitted && prop !== 'focus') {
        const source = portraits[id]
        const down = y >= shoulder + lift + 6
        const column = (down ? 2 : 0) + Number(!forward && (!p.both || x >= far.sx))
        const socket = source.sockets[column]
        const glove = outfit === 'heavy-armor' ? steel : outfit.endsWith('-armor') ? hide : skin
        const sleeveKey = folded ? feathers : clothKey
        const key = [id, column, sleeveKey[0], glove[0]].join('/')
        let variant = variants.get(key)
        if (!variant) {
          if (!arms.has(id)) arms.set(id, decode(source.plates))
          variant = sleeve(arms.get(id)![column], sleeveKey, socket, glove)
          variants.set(key, variant)
        }
        poseArm = variant
        ;[u, v] = socket
        scale = 1
        mirrored = false
      }
      const { back, fingers } = poseArm
      const left = x - Math.round((mirrored ? back[0].length - 1 - u : u) * scale),
        top = y - Math.round(v * scale)
      const w = Math.round(back[0].length * scale),
        h = Math.round(back.length * scale)
      // In a side-on hold the extended wing passes behind the tunic.
      // Its knuckles still close over the prop in the foreground pass.
      const braced = fitted && p.both && prop && braces[prop] && !sideCarry(p, id)
      const extended = folded && braced && forward && x <= cx - 12
      // The forward wrist crosses behind the tunic. At the center of
      // the chest only the illustrated knuckles wrap around the shaft.
      // An outboard bow hand still shows the reaching forearm.
      const tucked = braced && forward && x >= near.sx - Math.floor(u * .8)
      // Outside the shoulder the shaft needs support, but the original
      // shoulder, collar and torso must cover the inner end of that arm.
      if (behind) {
        if (braced && forward && !tucked) {
          b.layer?.('sleeve')
          draw(back, left, top, w, h, 0, 0, 0, mirrored)
          b.layer?.('body')
        }
        return () => {}
      }
      if (wingPass === 'primaries') {
        const base = prop === 'shield' || prop === 'lantern' || prop === 'torch' ? 0 : p.both ? 2 : 6
        const fan=birds.fans[base+Number(!forward)]
        const wide=fan[0].length
        const root = prop === 'shield' ? x + (forward ? -2 : 2) : forward ? Math.min(x + 6, cx - 14) : Math.max(x - 4, cx + 14)
        const level=prop==='shield'?Math.min(y,63):Math.min(60,y+1)
        draw(fan,root-(forward?wide-5:4),level,wide,fan.length,0,0,0)
        if (extended && !tucked) {
          b.layer?.('sleeve')
          draw(back, left, top, w, h, 0, 0, 0, mirrored)
          b.layer?.('body')
        }
        return () => {}
      }
      if (!extended && !tucked && !(braced && forward && !folded)) {
        b.layer?.('sleeve')
        draw(back, left, top, w, h, 0, 0, 0, mirrored)
      }
      return () => draw(fingers, left, top, w, h, 0, 0, 0, mirrored)
    }
    // Fit the cover below the chin and close to the resting wrist. Move
    // the sleeve with the book, keeping the Goblin's approved grip intact.
    const bookTop = (y: number, height: number) => Math.min(y + 5, 92 - height)
    const bookGrip = (y: number, h: number, wrist: number) => {
      if (id === 'goblin') return y
      const desired = clamp(pose.face.chin + 3, wrist + 1 - h, wrist + 6 - Math.min(20, h))
      return y + clamp(desired - bookTop(y, h), 0, 7)
    }
    if (behind && !(fitted && p.both && p.right && braces[p.right] && !sideCarry(p, id))) return
    if (p.both) b.onHand?.(true)
    if (p.right && sideCarry(p, id)) {
      const item = p.right
      const [slot, width, u, v] = resting[item]!
      const tile = upright[slot]
      const w = Math.round(width * size)
      const h = Math.round(w * tile.length / tile[0].length)
      const [index, reach, raise] = stance.rest
      const dx = Math.round(w * u)
      const dy = Math.round(h * v)
      const aim = fitted && item !== 'focus' ? beside(true, reach + 2) : near.x - reach
      const x = fitted && item !== 'focus' ? aim - dx : clamp(aim - dx, 1, 95 - w)
      const book = item === 'focus' && !b.bestiary
      const anchor = clamp(near.y - raise - (item === 'staff' || item === 'focus' ? 6 : item === 'shield' ? 3 : 0) - dy, -20, 92 - h)
      const y = book ? bookGrip(anchor, h, near.y) : anchor
      const point: Point = [x + dx, y + dy]
      const close = hand(index, point, true)
      if (wingPass === 'primaries') return
      b.layer?.('equipment')
      if (item === 'shield' && b.shieldSlot) b.shieldSlot(x, y, w, h)
      else (item === 'staff' && lightPaint ? lightPaint : draw)(tile, book ? x + 3 : x, book ? bookTop(y, h) : y, w, h, 0, 0, 0, false, undefined, b.weapon && { item, right: true })
      b.grips?.([point])
      if (item !== 'shield' && !book) close()
      return
    }
    const pair = p.both && p.right
    const hold = pair && braces[pair]
    if (hold) {
      const [slot, [u, v], [secondX, secondY], arms, reach, level] = hold
      const [front, rear, dx = 0, dy = 0] = (pair && stance.carry?.[pair]) || arms
      const tile = gestures[slot]
      // Keep the illustrated weapon rigid, including both painted handles.
      // Widen its span around the midpoint, never the anatomy or the torso.
      const extended = fitted && pair !== 'instrument'
      const span = extended ? size * (pair === 'bow' ? 1.18 : 1.14) : size
      const w = Math.round(tile[0].length * span),
        h = Math.round(tile.length * span)
      const archery = pair === 'bow'
      const advance = fitted && (pair === 'gun' || pair === 'crossbow') ? 4 : 0
      const lead = cx + reach * size + (archery ? stance.draw : stance.brace) + dx - advance
      const offset = (secondX - u) * (span - size) / 2
      const minX = fitted && archery ? near.sx - shoulderReach(true) - Math.round(u * span) : -Infinity
      const x = clamp(lead - offset - u * span, fitted ? minX : 2, fitted ? Infinity : 94 - w)
      const y = clamp(shoulder + (level - v) * span + lift + dy, pose.face.chin + 4 - v * span, 91 - h)
      const a: Point = [x + Math.round(u * span), y + Math.round(v * span)]
      const z: Point = [x + Math.round(secondX * span), y + Math.round(secondY * span)]
      if (behind) {
        hand(front, a, true)
        return
      }
      const closeFar = hand(rear, z, false),
        closeNear = hand(front, a, true)
      if (wingPass === 'primaries') return
      b.layer?.('equipment')
      draw(tile, x, y, w, h, 0, 0, 0, false, undefined, b.weapon && { item: pair, right: true, braced: true })
      b.grips?.([a, z])
      closeFar()
      closeNear()
      return
    }
    if (pair === 'focus') {
      const tile = upright[16]
      const w = Math.round(29 * size),
        h = Math.round((w * tile.length) / tile[0].length)
      const x = Math.round(cx - w / 2 - 2),
        y = Math.min(91 - h, pose.face.chin + 2)
      const a: Point = [x + Math.round(w * 0.13), y + Math.round(h * 0.46)]
      const z: Point = [x + Math.round(w * 0.87), y + Math.round(h * 0.42)]
      const closeFar = hand(13, z, false),
        closeNear = hand(12, a, true)
      if (wingPass === 'primaries') return
      b.layer?.('equipment')
      draw(tile, x, b.bestiary ? y : bookTop(y, h), w, h, 0, 0, 0, false, undefined, b.weapon && { item: pair, right: true, braced: true })
      b.grips?.([a, z])
      if (b.bestiary) {
        closeFar()
        closeNear()
      }
      return
    }
    function single(item: Prop, right: boolean) {
      b.onHand?.(right)
      // Some cloaks conceal the resting wrist. At contact reveal only the
      // matching illustrated bent arm, exactly as for a low weapon grip.
      if (item === 'fist' && b.punch === (right ? 'right' : 'left')) {
        const wrist = right ? near : far
        const socket: Point = [wrist.x, wrist.y]
        hand(right ? 12 : 13, socket, right)()
        if (wingPass !== 'primaries') b.grips?.([socket])
        return
      }
      if (b.grapple && b.bareHand === (right ? 'right' : 'left')) {
        // Use the fitted, bent forearm and its own closed fist, without a prop.
        const wrist = right ? near : far
        const drop = Math.round(14 * arm)
        const socket: Point = [wrist.sx + (right ? -drop : drop), shoulder + drop + lift]
        hand(11, socket, right, !right)
        if (wingPass !== 'primaries') b.grips?.([socket])
        return
      }
      const [slot, width, u, v, a, z] = singles[item]
      const light = item === 'torch' || item === 'lantern'
      const source = light ? b.litHands?.[right ? 'right' : 'left'] : undefined
      // The short arm and projecting muzzle need a separate painted
      // view. The flame stays upright above the sloping handle.
      const lowTorch = stance.angledTorch && right && item === 'torch'
      const outward = lowTorch || (fitted && item === 'torch')
      const tone = b.handLight?.[right ? 'right' : 'left']
      const lights = outward ? angledLights : lightTiles
      const plate = item === 'torch' ? 0 : 1
      const tile = source !== undefined && tone && tone !== 'off'
        ? lights[tone][plate]
        : outward ? angled[Number(source === undefined)] : upright[light && source === undefined ? slot + 2 : slot]
      const heavy = item === 'axe' || item === 'hammer' || item === 'club'
      const ready = item === 'sword'
      const side = right ? -1 : 1
      const wrist = right ? near : far
      const reach = !right && (item === 'spear' || item === 'bow' || item === 'staff') && stance.farReach
      // A raised flame must clear the hair and both ears. Register the
      // illustrated extended sleeve to its own shoulder on this base.
      const extendedLight = light && stance.lightReach
      const lamp = folded && light
      const index = lowTorch ? 9 : extendedLight ? 8 : lamp ? (right ? 8 : 6) : reach ? 8 : (ready ? stance.ready : heavy ? stance.heavy : [a, z])[right ? 0 : 1]
      const distance =
        item === 'knife' || item === 'focus' || item === 'cards'
          ? -2
          : item === 'shield'
            ? -1
            : item === 'spear' || item === 'staff' || item === 'bow'
              ? 5
              : heavy
                ? 2
                : 1
      const w = Math.round((outward ? 20 : width) * size),
        h = Math.round((tile.length * w) / tile[0].length)
      const reverse = ['crossbow', 'gun', 'whip', 'bow'].includes(item)
        ? right || (!!b.aimLeft && (item === 'gun' || item === 'crossbow'))
        : (slot >= 20 || item === 'fist') && !right
      const grip = outward ? .76 : u
      const dx = Math.round((reverse ? 1 - grip : grip) * w),
        dy = Math.round((outward ? .81 : v) * h)
      const aim = extendedLight
        ? wrist.sx + side * (lowTorch ? 16 : extendedLight[right ? 0 : 1])
        : wrist.x + (reach ? reach[0] : 0) + side * (distance + (right ? stance.lead : stance.guard) + (lamp ? (right ? 16 : 9) : 0))
      const pole = item === 'spear' || item === 'staff'
      const atReach = extendedLight || pole
      const target = fitted && atReach
        ? wrist.sx + side * Math.min(side * (aim - wrist.sx), shoulderReach(right))
        : aim
      // The short Laurewind cuff otherwise meets the spear arm at one pixel.
      const inset = !right && p.right && item === 'spear' && id === 'flame-kindled' &&
        p.gender === 'feminine' && outfit === 'laurewind' ? 2 : 0
      // Weapons can project past the cell. The muzzle, blade and axe head
      // have no bearing on the location of the wrist.
      const broad = id === 'orc' || id === 'golem'
      const spread = heavy || ready ? 4 : item === 'shield' ? 3 : item === 'gun' || item === 'crossbow' ? (broad ? 4 : 2) : 0
      const free = fitted && (spread || atReach || light)
      const tightCuff = (id === 'centaur' && right) || (id === 'goblin' && !right && outfit === 'habit')
      const extra = pole && !tightCuff ? 2 : 0
      const gripX = spread ? beside(right, spread + (right ? 1 : 0)) : target - inset + side * extra
      const x = free ? gripX - dx : clamp(target - inset - dx, outward ? 1 : 2, 94 - w)
      const drop = [0, 9, 1, -6, 0, 8, 0, 0, 0, 10, 7, 10, 6, 6, 2, 10][index]
      // Allow the whole fist to clear the jaw, just as on a braced hold.
      const clearance = !b.bestiary && !b.grapple && !light && item !== 'focus'
        ? pose.face.chin + 5 - dy : -20
      const weight = fitted && heavy && broad ? 3 : 0
      const anchor = clamp(
        shoulder + lift + weight + (lowTorch ? 13 : extendedLight ? stance.lightDrop ?? 0 : reach ? reach[1] : drop * arm) + (!right && p.right && !extendedLight ? 3 : 0) - dy,
        clearance,
        (item === 'lantern' ? stance.lampBottom ?? 92 : 92) - h,
      )
      const book = item === 'focus' && !b.bestiary
      const y = book ? bookGrip(anchor, h, wrist.y) : anchor
      const socket: Point = [x + dx, y + dy]
      const close = hand(index, socket, right, !!reach || (!!extendedLight && !right))
      if (wingPass === 'primaries') return
      b.layer?.('equipment')
      const paint = (light || (fitted && (pole || heavy || ready))) && lightPaint ? lightPaint : draw
      const luminous = source !== undefined && b.luminous ? { source, mask: lights.mask[plate] } : undefined
      paint(tile, book ? x - side * 3 : x, book ? bookTop(y, h) : y, w, h, 0, 0, 0, reverse, undefined, luminous ?? (!light && b.weapon ? { item, right } : undefined))
      if (source !== undefined) {
        const [cx, cy] = lightPixel[outward ? 'angled' : item === 'torch' ? 'torch' : 'lantern']
        const uLight = cx / tile[0].length
        b.emitter?.(source, x + w * (reverse ? 1 - uLight : uLight), y + h * cy / tile.length, ...socket)
      }
      b.grips?.([socket])
      if (item !== 'shield' && item !== 'fist' && !book) close()
    }
    if (p.left) single(p.left, false)
    if (p.right) single(p.right, true)
  }
}
