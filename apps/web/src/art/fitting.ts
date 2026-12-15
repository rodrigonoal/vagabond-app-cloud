import type { Appearance, Origin } from '@vagabond/domain/appearance'

// Pixel coordinates in the 96px canvas. Hair, ears and horns are integral to each
// head, so they move with its bottom center. The side anchor seats rings.
export type Head = [
  x: number,
  bottom: number,
  width: number,
  height: number,
  eyeX: number,
  eyeY: number,
  sideX: number,
  sideY: number
]
export const heads: Record<Origin, [Head, Head, Head, Head, Head, Head, Head, Head]> = {
  dwarf: [
    [46, 81, 62, 75, 45, 42, 65, 48],
    [44, 81, 56, 65, 44, 41, 62, 47],
    [46.5, 81, 59, 72, 45, 43, 65, 50],
    [48.5, 83, 61, 83, 45, 43, 64, 50],
    [47.5, 61, 57, 47, 46, 46, 61, 52],
    [49, 61, 54, 47, 45, 45, 62, 51],
    [48, 61, 56, 45, 45, 45, 63, 51],
    [50.5, 61, 55, 50, 45, 46, 62, 52],
  ],
  goblin: [
    [48, 63, 74, 49, 48, 48, 68, 54],
    [49, 63, 74, 49, 47, 48, 69, 54],
    [50, 63, 74, 39, 47, 46, 68, 54],
    [50, 63, 74, 49, 46, 45, 68, 54],
    [48, 60, 72, 48, 48, 45, 69, 51],
    [49, 60, 72, 48, 47, 46, 68, 52],
    [48, 60, 72, 48, 47, 41, 67, 48],
    [51, 60, 72, 48, 46, 46, 68, 51],
  ],
  halfling: [
    [48, 64, 54, 51, 46, 48, 60, 55],
    [47.5, 61, 51, 48, 45, 46, 63, 51],
    [48, 62, 52, 49, 43, 47, 61, 55],
    [47.5, 61, 55, 48, 45, 46, 63, 51],
    [47.5, 61, 55, 42, 46, 47, 63, 52],
    [50.5, 61, 61, 41, 46, 47, 63, 53],
    [47, 62, 54, 48, 44, 47, 62, 55],
    [47.5, 72, 55, 57, 45, 45, 60, 51],
  ],
  orc: [
    [48.5, 61, 59, 66, 48, 39, 69, 40],
    [48.5, 61, 53, 45, 47, 39, 67, 42],
    [45.5, 61, 63, 53, 46, 39, 69, 41],
    [49, 61, 54, 43, 47, 40, 67, 43],
    [45.5, 77, 63, 72, 48, 37, 67, 45],
    [47, 72, 64, 71, 47, 41, 66, 44],
    [43.5, 62, 65, 57, 49, 40, 66, 43],
    [48.5, 70, 63, 66, 46, 43, 66, 46],
  ],
  fiend: [
    [50, 61, 64, 54, 42, 45, 66, 49],
    [49, 61, 64, 54, 42, 45, 64, 49],
    [49, 61, 68, 53, 43, 48, 65, 49],
    [49, 61, 64, 55, 43, 46, 65, 48],
    [49, 66, 68, 59, 44, 46, 65, 47],
    [48.5, 62, 61, 53, 42, 46, 57, 47],
    [51, 74, 64, 67, 41, 46, 63, 47],
    [52, 63, 66, 57, 41, 47, 62, 47],
  ],
  draken: [
    [46, 61, 62, 55, 45, 47, 66, 49],
    [54, 61, 66, 58, 45, 47, 65, 47],
    [47.5, 61, 59, 61, 45, 46, 65, 45],
    [46.5, 61, 61, 52, 45, 47, 67, 48],
    [45.5, 74, 59, 65, 46, 47, 67, 48],
    [46.5, 61, 63, 48, 46, 47, 63, 49],
    [50, 67, 62, 60, 45, 48, 62, 46],
    [48, 61, 62, 50, 45, 47, 65, 49],
  ],
  kobold: [
    [45, 64, 64, 48, 45, 47, 60, 49],
    [45, 64, 64, 48, 44, 46, 61, 50],
    [45, 64, 64, 48, 42, 42, 62, 47],
    [45, 64, 64, 48, 44, 45, 59, 46],
    [30.5, 55, 61, 55, 25, 37, 40, 38],
    [30.5, 56, 61, 56, 26, 36, 41, 37],
    [32.5, 46, 65, 46, 26, 28, 41, 29],
    [30.5, 53, 61, 53, 26, 36, 41, 37],
  ],
  grimalkin: [
    [45, 59, 61, 51, 44, 43, 62, 36],
    [45, 59, 61, 51, 46, 43, 63, 35],
    [45, 60, 61, 51, 44, 40, 62, 31],
    [45, 60, 61, 51, 43, 41, 61, 34],
    [45, 58, 60, 48, 45, 41, 63, 32],
    [45, 58, 60, 48, 46, 40, 63, 33],
    [45, 58, 60, 48, 46, 42, 62, 32],
    [45, 58, 60, 48, 45, 40, 63, 33],
  ],
  lepus: [
    [47, 63, 49, 60, 49, 48, 60, 34],
    [50, 63, 49, 60, 48, 48, 58, 32],
    [48, 63, 49, 60, 48, 49, 60, 33],
    [51, 63, 70, 40, 47, 49, 65, 44],
    [47, 62, 48, 59, 49, 46, 58, 32],
    [49, 62, 48, 59, 49, 47, 57, 31],
    [49, 62, 48, 59, 49, 47, 56, 31],
    [50, 62, 70, 40, 48, 48, 61, 35],
  ],
  centaur: [
    [35, 45, 54, 45, 33, 31, 40, 12],
    [38.5, 45, 49, 45, 33, 31, 40, 12],
    [35.5, 54, 45, 53, 32, 31, 42, 12],
    [37.5, 45, 47, 47, 32, 31, 41, 13],
    [38.5, 48, 59, 46, 31, 32, 39, 12],
    [37, 47, 48, 49, 32, 31, 37, 13],
    [36, 56, 46, 56, 32, 31, 42, 10],
    [34.5, 45, 51, 43, 32, 32, 39, 13],
  ],
  harpy: [
    [29, 47, 58, 47, 21, 35, 32, 31],
    [27, 51, 54, 51, 23, 40, 34, 35],
    [29.5, 54, 59, 54, 22, 43, 33, 38],
    [27, 46, 54, 46, 24, 35, 35, 30],
    [30.5, 48, 61, 48, 24, 37, 35, 32],
    [28.5, 51, 57, 51, 24, 40, 35, 36],
    [31.5, 47, 63, 47, 24, 31, 35, 26],
    [27, 51, 54, 51, 23, 40, 34, 37],
  ],
  changeling: [
    [51, 61, 58, 56, 47, 47, 59, 49],
    [49, 52, 63, 46, 48, 38, 63, 39],
    [50.5, 61, 55, 54, 47, 46, 61, 51],
    [53, 52, 63, 46, 47, 40, 62, 41],
    [47, 60, 61, 46, 51, 38, 66, 39],
    [48.5, 64, 61, 48, 47, 46, 55, 49],
    [48, 53, 61, 46, 49, 35, 64, 36],
    [49.5, 66, 61, 57, 46, 47, 59, 51],
  ],
  golem: [
    [49, 50, 59, 43, 47, 29, 62, 30],
    [49, 50, 59, 43, 47, 27, 62, 28],
    [50, 50, 59, 43, 38, 30, 53, 31],
    [49, 50, 59, 43, 48, 30, 63, 31],
    [49, 49, 54, 42, 45, 31, 60, 32],
    [49, 49, 54, 42, 44, 31, 59, 32],
    [51, 49, 54, 42, 42, 34, 57, 35],
    [50, 49, 54, 42, 45, 31, 60, 32],
  ],
  'flame-kindled': [
    [47, 62, 50, 61, 40, 49, 55, 50],
    [58, 61, 70, 45, 42, 48, 55, 54],
    [49.5, 61, 53, 65, 43, 46, 59, 52],
    [59, 61, 68, 51, 42, 48, 57, 52],
    [48.5, 62, 49, 61, 40, 49, 57, 50],
    [55, 61, 66, 49, 41, 48, 55, 52],
    [48.5, 61, 59, 63, 41, 46, 58, 51],
    [53, 61, 68, 55, 41, 48, 58, 53],
  ],
  'water-kindled': [
    [48, 57, 61, 52, 50, 44, 65, 45],
    [51, 57, 61, 52, 46, 44, 61, 45],
    [49, 57, 61, 52, 47, 44, 62, 45],
    [51, 57, 61, 52, 47, 44, 62, 45],
    [48, 56, 60, 50, 49, 39, 64, 40],
    [49, 56, 60, 50, 49, 39, 64, 40],
    [49, 56, 60, 50, 48, 40, 63, 41],
    [50, 56, 60, 50, 47, 42, 62, 43],
  ],
  'acid-kindled': [
    [31, 55, 62, 55, 28, 40, 38, 41],
    [29, 50, 58, 50, 27, 36, 37, 37],
    [27.5, 53, 55, 53, 21, 38, 31, 39],
    [29.5, 55, 59, 55, 30, 36, 40, 37],
    [34.5, 58, 69, 58, 26, 43, 36, 44],
    [30.5, 51, 61, 51, 34, 33, 44, 34],
    [28.5, 55, 57, 55, 29, 30, 39, 31],
    [32.5, 56, 65, 56, 28, 36, 38, 37],
  ],
  'air-kindled': [
    [54, 62, 68, 50, 41, 48, 56, 53],
    [57.5, 61, 71, 47, 41, 48, 55, 50],
    [56, 61, 66, 55, 41, 48, 56, 52],
    [56.5, 61, 69, 55, 41, 48, 55, 52],
    [57, 64, 66, 50, 41, 48, 60, 53],
    [58, 63, 72, 46, 41, 47, 57, 51],
    [54.5, 64, 65, 52, 41, 48, 56, 51],
    [60, 64, 72, 54, 41, 48, 56, 51],
  ],
  'frost-kindled': [
    [45.5, 54, 61, 55, 40, 38, 58, 44],
    [45.5, 61, 59, 60, 40, 44, 58, 50],
    [46, 61, 58, 59, 41, 45, 61, 50],
    [48, 61, 56, 60, 40, 44, 60, 50],
    [47.5, 76, 55, 70, 41, 45, 59, 50],
    [50.5, 65, 61, 63, 42, 45, 61, 49],
    [47.5, 65, 65, 58, 41, 46, 58, 51],
    [47.5, 64, 55, 66, 41, 37, 56, 43],
  ],
  'spark-kindled': [
    [45.5, 62, 57, 60, 44, 49, 57, 49],
    [50.5, 61, 55, 61, 45, 47, 59, 49],
    [56, 62, 64, 57, 43, 50, 56, 51],
    [54, 62, 58, 61, 45, 48, 59, 50],
    [46.5, 64, 59, 59, 44, 49, 58, 51],
    [49, 63, 62, 58, 48, 48, 62, 48],
    [56.5, 65, 65, 58, 43, 49, 56, 52],
    [50, 71, 54, 67, 45, 48, 59, 50],
  ],
  human: [
    [46.5, 62, 59, 57, 43, 47, 60, 53],
    [46.5, 61, 59, 54, 43, 43, 61, 50],
    [46, 61, 56, 56, 43, 43, 61, 51],
    [46, 61, 46, 48, 41, 42, 61, 50],
    [46.5, 62, 59, 54, 43, 48, 59, 52],
    [48, 62, 60, 48, 44, 47, 60, 53],
    [50.5, 61, 55, 48, 43, 46, 60, 53],
    [56.5, 61, 67, 56, 43, 45, 59, 51],
  ],
  elf: [
    [47, 49, 58, 49, 43, 34, 59, 36],
    [47, 62, 60, 50, 42, 49, 57, 50],
    [50, 61, 56, 46, 43, 49, 57, 49],
    [50, 61, 54, 52, 43, 49, 60, 49],
    [52.5, 49, 59, 47, 43, 32, 61, 33],
    [46, 61, 56, 45, 42, 49, 55, 50],
    [49, 73, 52, 52, 43, 51, 60, 49],
    [54.5, 64, 61, 50, 43, 50, 60, 50],
  ],
}

// Body and clothing share a silhouette. The last four offsets correct the
// horizontal neck position for each of the four outfit slots, in catalog order.
type Body = [width: number, height: number, center: number, number, number, number, number]
export const bodies: Record<Origin, [Body, Body]> = {
  dwarf: [
    [74, 37, 48, 0, 0, 0, 0],
    [67, 40, 48, 0, 0, 0, 0],
  ],
  goblin: [
    [53, 35, 48, 0, 0, 0, 0],
    [50, 38, 48, 0, 0, 0, 0],
  ],
  halfling: [
    [55, 34, 48, 0, 0, 0, 0],
    [51, 36, 48, 0, 0, 0, 0],
  ],
  orc: [
    [78, 45, 48, 0, 0, 0, 0],
    [69, 47, 48, 0, 0, 0, 0],
  ],
  fiend: [
    [70, 43, 45, 0, 0, 0, 0],
    [67, 46, 45, 0, 0, 0, 0],
  ],
  draken: [
    [72, 44, 45, 0, 0, 0, 0],
    [70, 46, 45, 0, 0, 0, 0],
  ],
  kobold: [
    [65, 36, 45, 0, 0, 0, 0],
    [63, 37, 45, 0, 0, 0, 0],
  ],
  grimalkin: [
    [72, 40, 45, 0, 0, 0, 0],
    [70, 41, 45, 0, 0, 0, 0],
  ],
  lepus: [
    [55, 36, 48, 0, 0, 0, 0],
    [51, 38, 48, 0, 0, 0, 0],
  ],
  centaur: [
    [80, 54, 32, 0, 0, 0, 0],
    [78, 55, 32, 0, 0, 0, 0],
  ],
  harpy: [
    [96, 62, 48, 0, 0, 0, 0],
    [96, 62, 48, 0, 0, 0, 0],
  ],
  changeling: [
    [59, 47, 48, 0, 0, 0, 0],
    [54, 48, 48, 0, 0, 0, 0],
  ],
  golem: [
    [80, 49, 48, 0, 0, 0, 0],
    [73, 50, 48, 0, 0, 0, 0],
  ],
  'flame-kindled': [
    [63, 42, 48, 0, 0, 0, 0],
    [57, 44, 48, 0, 0, 0, 0],
  ],
  'water-kindled': [
    [59, 42, 48, 0, 0, 0, 0],
    [55, 44, 48, 0, 0, 0, 0],
  ],
  'acid-kindled': [
    [96, 62, 48, 0, 0, 0, 0],
    [96, 62, 48, 0, 0, 0, 0],
  ],
  'air-kindled': [
    [65, 45, 48, 6, 0, 6, 6],
    [62, 47, 48, 6, 6, 6, 6],
  ],
  'frost-kindled': [
    [66, 44, 48, 0, 0, 0, 0],
    [61, 46, 48, 0, 0, 0, 0],
  ],
  'spark-kindled': [
    [49, 48, 48, 0, 0, 0, 0],
    [46, 50, 48, 0, 0, 0, 0],
  ],
  human: [
    [62, 44, 48, 1, 0, 0, 0],
    [57, 47, 48, 3, 0, 0, 0],
  ],
  elf: [
    [54, 49, 48, 0, 0, 0, 0],
    [48, 52, 48, 1, 1, 1, 0],
  ],
}

// Extend the foreground to the pointed ear. Hold a tall crystal beyond
// its tip, measuring the angle and optional pivot at the native grip.
export const earClearance: Partial<Record<Origin, { angle: number; pivot?: number; nearAngle?: number; curl?: [number, number] }>> = {
  goblin: { angle: 0.32, pivot: 0.88 },
  halfling: { angle: 0.3 },
  lepus: { angle: 0.32, pivot: 0.86 },
  elf: { angle: 0.32, curl: [45, 40] },
  fiend: { angle: 0.32 },
  'spark-kindled': { angle: 0.38, nearAngle: 0.50, curl: [50, 29] },
  draken: { angle: 0.35, curl: [61, 27] },
}

// Native iris coordinates and, where needed, the trailing lock on each
// illustrated horn variant. A full portrait keeps the hairline continuous.
export const infernalFaces: [number, number, [number, number]?][] = [
  [22,44], [24,42], [21,48], [23,48], [26,44,[47,48]], [23,41], [20,45], [20,46,[43,37]],
  [20,39], [25,37], [21,43], [21,38], [28,43,[49,47]], [25,40], [20,43], [21,44,[45,34]],
]

// Mouth relative to the painted iris on the upright and swept sets.
// The separate portraits have different smiles even with their eyes aligned.
export const infernalMouth: Record<number, [number, number]> = {
  0: [1, 8], 1: [1, 7], 2: [1, 6], 3: [1, 7],
  8: [2, 7], 9: [1, 7], 10: [3, 6], 11: [1, 6],
}

// Draken complete crown variants. Each tuple is the center of the iris,
// the earring socket and, if needed, the start of the rear hair layer.
// Four male heads, four female heads and the traveling ringlets per sheet.
// prettier-ignore
export const drakenFaces: [number, number, number, number, [number, number]?][] = [
  [28,38,47,41], [24,45,43,48,[61,19]], [28,47,48,50], [30,36,49,39],
  [28,35,48,39,[0,51]], [28,32,45,36], [27,41,46,45,[44,47]], [27,36,46,39], [29,37,52,40,[41,45]],
  [29,43,47,46], [24,45,42,48,[48,27]], [25,47,43,50], [28,41,47,44],
  [27,38,47,41,[0,53]], [27,35,45,38], [26,42,45,46,[43,48]], [28,39,47,42], [30,39,52,43,[41,48]],
]

// Top left in each Raijin head, with the original painted cup
// on the near iris and its strap rising toward the far temple.
export const raijinPatch: Partial<Record<Appearance['hair'], [number, number]>>[] = [
  { crop: [9, 40], crest: [4, 41], tied: [2, 38], braids: [1, 40] },
  { crop: [9, 37], crest: [12, 36], tied: [1, 35], braids: [4, 37], streak: [10, 38] },
]

// Origins of rear locks in the unscaled head plate.
export const rearLocks: Partial<Record<Origin, Record<number, [number, number]>>> = {
  fiend: { 4: [51, 43], 7: [44, 32] },
  changeling: { 4: [35, 42] },
  draken: { 1: [52, 18], 4: [0, 56], 6: [0, 58] },
  elf: { 0: [32, 41], 4: [30, 35], 7: [39, 38] },
  'water-kindled': { 7: [37, 54] },
  'frost-kindled': { 6: [36, 44], 7: [0, 57] },
  'air-kindled': { 4: [30, 32], 5: [31, 35], 6: [31, 40], 7: [28, 42] },
  harpy: { 6: [0, 42] },
  orc: { 4: [0, 62], 5: [34, 54] },
  centaur: { 2: [25, 45], 4: [27, 38], 6: [21, 43] },
}

// Extra cuts share face landmarks with other heads. Follow the lower edge
// of the ear, the turn of the jaw and the underside of the chin on the mane.
type LockSteps = Partial<Record<Appearance['hair'], [left: number, top: number][]>>
export const extraLocks: Partial<Record<Origin, LockSteps>> = {
  orc: { braids: [[41, 51]], ringlets: [[40, 52], [35, 60], [0, 65]] },
}

// The last fur row above a Grimalkin paw separates it from the tail.
// Kobold scale keys already identify the full tail independently.
type TailRoot = [left: number, top: number, furEndY?: number]
// Garment-local origin and matching illustrated tail below the paw.
// The occupied upper arc and paw use the same pigment ramp.
export const grimalkinRoots: [TailRoot, number][] = [
  [[60, 68, 73], 16], [[60, 67, 73], 17], [[61, 67, 72], 18], [[58, 67, 72], 16],
  [[54, 60, 67], 19], [[54, 60, 68], 20], [[54, 58, 66], 21], [[53, 60, 68], 19],
]
export const armorRoots: Partial<Record<Origin, TailRoot[]>> = {
  grimalkin: [[57, 64, 69], [56, 64, 69], [58, 64, 69], [51, 58, 63], [51, 58, 63], [51, 58, 63]],
  kobold: [[58, 64], [58, 64], [58, 64], [55, 64], [55, 64], [55, 64]],
}

// At the corded robe’s two visible sleeve seams, retain the torso-side
// ink when the hanging bell sleeve is replaced by a raised forearm.
export const habitCuffs = {
  top: 65,
  nearEnd: [32, 34, 34, 34, 34, 35, 35, 34, 34, 34, 35, 34, 33, 33, 32, 31],
  farStart: [57, 56, 55, 55, 55, 55, 55, 55, 55, 55, 55, 56, 56, 57, 58, 60, 63, 64],
}

// Civilian hems share gold with Harpy talons. Armor has separate blue trim.
export const harpyTalons = [43, 43, 44, 44, 43, 43, 44, 44]

// The cuff edge is measured in the original civilian tile. The hem and
// the optional panel beneath the lifted hand use native pose coordinates.
type Cuff = { edge?: number; topY?: number; hemY?: number; lining?: [slot: number, x: number, y: number] }
export const farCuff: Partial<Record<Origin, Record<number, Cuff>>> = {
  // Slot 14 is the additional illustrated costume, already at native scale.
  // The trailing tip of the travel cloak lies beyond its cream sleeve.
  'spark-kindled': { 14: { edge: 72, lining: [16, 58, 63] } },
  // The sleeve and far hand are completely under this windblown mantle.
  elf: { 0: { edge: 0 }, 4: { edge: 0 } },
  'air-kindled': { 7: { edge: 0 } },
  'acid-kindled': { 3: { hemY: 74 }, 7: { hemY: 68 }, 10: { hemY: 72 } },
  'frost-kindled': { 2: { edge: 0 } },
  // Keep the inner tail curve just beneath each lifted Kobold wrist.
  kobold: {
    0: { hemY: 79 }, 1: { hemY: 78 }, 2: { hemY: 77 }, 3: { hemY: 79 },
    4: { hemY: 74 }, 5: { edge: 0 }, 6: { hemY: 74 }, 7: { hemY: 74 },
    8: { hemY: 77 }, 9: { hemY: 77 }, 10: { hemY: 77 },
    11: { hemY: 73 }, 12: { hemY: 73 }, 13: { hemY: 73 },
  },
  // Paw and curl use the same pigment. Limit the lifted cuff to the
  // painted paw rows so its mask cannot follow the tail up the silhouette.
  grimalkin: {
    0: { topY: 74, hemY: 81 }, 1: { topY: 74, hemY: 80 },
    2: { topY: 73, hemY: 80 }, 3: { topY: 73, hemY: 80 },
    4: { topY: 68, hemY: 73 }, 5: { topY: 69, hemY: 74 },
    6: { topY: 67, hemY: 72 }, 7: { topY: 69, hemY: 74 },
    8: { topY: 70, hemY: 77 }, 9: { topY: 70, hemY: 77 }, 10: { topY: 70, hemY: 77 },
    11: { topY: 64, hemY: 69 }, 12: { topY: 64, hemY: 69 }, 13: { topY: 64, hemY: 69 },
  },
  // The white tail starts immediately under the cuff. Slots 8–13 are the six suits.
  lepus: {
    0: { topY: 70, hemY: 77 }, 1: { hemY: 74 }, 2: { hemY: 75 }, 3: { topY: 69, hemY: 75 },
    4: { hemY: 73 }, 5: { hemY: 71 }, 6: { hemY: 72 }, 7: { topY: 65, hemY: 71 },
    8: { hemY: 75 }, 9: { hemY: 75 }, 10: { hemY: 75 },
    11: { hemY: 71 }, 12: { hemY: 71 }, 13: { hemY: 71 },
  },
  halfling: { 4: { edge: 53, topY: 68, hemY: 77, lining: [16, 54, 68] } },
  human: { 3: { edge: 55, lining: [16, 53, 67] } },
}

/** Reviewed source heads where the fringe intentionally hides both eyes. */
export const concealed: Partial<Record<Origin, string[][]>> = {
  'flame-kindled': [['sweep'],[]],
}

// Each outline starts with y, followed by the first x of the resting
// fist to remove on successive rows. Preserve the edge of the stone
// shoulder, the hem of the garment and the top of each foot.
const golemCuffs = [
  [61, 80, 79, 74, 71, 70, 69, 66, 64, 64, 64, 64, 64, 64, 65, 66, 67, 67, 68, 70, 71],
  [61, 81, 79, 74, 72, 70, 67, 64, 64, 63, 64, 64, 63, 64, 64, 65, 66, 68, 70, 71, 72],
  [60, 79, 78, 75, 73, 70, 67, 64, 63, 62, 62, 62, 62, 62, 63, 64, 65, 66, 67, 68, 71, 72],
  [62, 79, 73, 72, 70, 65, 63, 63, 63, 63, 63, 64, 64, 65, 66, 68, 70, 71],
  [57, 74, 73, 70, 68, 65, 63, 61, 61, 61, 62, 63, 65, 66, 67, 70],
  [56, 74, 74, 73, 70, 68, 66, 63, 62, 62, 62, 63, 65, 66, 68, 69, 71],
  [56, 74, 74, 73, 70, 67, 65, 62, 62, 62, 62, 63, 65, 66, 68, 69],
  [58, 75, 75, 73, 69, 66, 64, 62, 62, 62, 63, 63, 65, 66, 69, 70],
  [59, 80, 77, 72, 69, 68, 64, 63, 62, 62, 62, 62, 63, 64, 64, 65, 65, 66, 68, 72],
  [59, 79, 77, 72, 70, 68, 65, 64, 63, 62, 62, 62, 63, 63, 64, 65, 65, 66, 66, 68],
  [63, 80, 71, 69, 66, 64, 64, 64, 64, 64, 65, 66, 66, 68, 69, 70, 71],
  [57, 75, 70, 67, 66, 63, 62, 62, 62, 62, 61, 63, 64, 66, 66, 67],
  [56, 73, 72, 69, 67, 65, 63, 62, 62, 62, 63, 61, 64, 66, 66, 65],
  [59, 77, 70, 67, 64, 62, 62, 62, 62, 61, 63, 64, 62, 64, 67],
]
// The diamond border and the hem of the split coat extend behind the hand.
const changelingCuffs = [
  [62, 68, 67, 66, 65, 65, 65, 65, 65, 65, 65, 65, 65, 66, 66, 68, 68],
  [68, 66, 65, 65, 64, 64, 64, 64, 65, 66, 66],
  [62, 68, 67, 66, 65, 65, 65, 65, 65, 65, 66, 66, 66, 66, 66, 68, 68],
  [71, 63, 62, 61, 61, 61, 62, 63, 64, 65],
  [57, 68, 66, 65, 64, 63, 63, 63, 63, 63, 64, 65],
  [59, 66, 65, 64, 63, 62, 62, 63, 64, 65, 68],
  [57, 62, 61, 61, 59, 58, 58, 57, 57, 58, 59, 61, 61],
  [59, 67, 65, 63, 63, 62, 62, 61, 62, 63, 64, 67, 69, 72],
  [55, 66, 64, 62, 62, 62, 62, 61, 61, 59, 58, 58, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66],
  [57, 68, 67, 66, 65, 64, 63, 62, 62, 61, 61, 61, 61, 61, 62, 63, 64, 65, 66, 67],
  [58, 69, 68, 67, 66, 65, 64, 63, 62, 61, 61, 61, 61, 62, 63, 64, 65, 66, 67, 68],
  [57, 68, 66, 65, 64, 63, 62, 61, 61, 61, 61, 61, 62, 63, 64],
  [57, 68, 66, 65, 64, 63, 62, 61, 61, 61, 61, 61, 62, 63, 64],
  [57, 68, 66, 65, 64, 63, 62, 61, 61, 61, 61, 61, 62, 63, 64],
] as const

export const raisedCuffs: Partial<Record<Origin, readonly (readonly number[] | null)[]>> = {
  golem: golemCuffs,
  changeling: changelingCuffs,
  // Keep the wave trim and layered scales beneath a raised liquid forearm.
  'water-kindled': [
    [64, 67, 65, 65, 63, 62, 62, 63, 63, 64, 65, 66, 67, 68],
    [64, 68, 66, 66, 64, 63, 63, 64, 64, 65, 65, 66, 67, 69, 70, 71],
    [63, 72, 70, 66, 65, 65, 64, 63, 63, 64, 64, 66, 67, 68],
    [62, 73, 70, 67, 65, 64, 64, 64, 63, 66, 66, 66, 68, 69],
    [61, 67, 66, 64, 61, 60, 61, 62, 62, 63],
    [62, 66, 64, 62, 60, 59, 59, 61, 62, 64],
    [61, 68, 66, 63, 61, 60, 61, 62, 63, 64],
    [61, 67, 65, 63, 61, 59, 59, 60, 61, 62],
    [62, 71, 68, 65, 62, 60, 61, 62, 63, 64, 64, 64, 66],
    [62, 73, 69, 66, 63, 60, 61, 63, 64, 64, 64, 64, 66],
    [62, 72, 67, 64, 62, 61, 62, 62, 64, 64, 64, 65, 66],
    [60, 66, 64, 62, 60, 60, 60, 61, 62, 64],
    [60, 67, 65, 63, 61, 60, 61, 61, 62, 63, 66],
    [60, 67, 64, 62, 60, 60, 60, 61, 62, 63],
  ],
  // Follow the red cuff above the embroidered hem and flared armor skirt.
  'flame-kindled': [
    [69, 65, 61, 59, 58, 59, 60, 61, 61, 61, 61, 61, 62, 63, 64, 65],
    [67, 73, 69, 66, 64, 63, 64, 65, 67, 67, 68, 67, 67, 68, 69, 70, 72],
    [65, 72, 67, 66, 63, 62, 62, 63, 64, 65, 65, 64, 64, 64, 65, 66, 67, 67],
    [64, 73, 71, 68, 65, 63, 62, 62, 63, 65, 66, 66, 67, 67, 68, 68, 69, 70],
    [61, 68, 65, 62, 61, 60, 60, 60, 61, 61, 61, 61, 62],
    [61, 68, 67, 65, 63, 61, 60, 61, 62, 63, 63, 62, 63, 64],
    [61, 68, 65, 63, 62, 61, 60, 60, 62, 63, 65, 65, 64, 63],
    [64, 71, 68, 65, 62, 61, 61, 62, 62, 64, 65],
    [62, 73, 70, 68, 66, 64, 63, 64, 61, 61, 62, 63, 63, 64, 65, 66],
    [62, 73, 70, 68, 66, 64, 63, 64, 62, 61, 62, 63, 64, 65, 65, 66],
    [62, 74, 72, 70, 68, 66, 65, 65, 63, 63, 64, 65, 65, 66, 66, 66],
    null,
    null,
    [64, 71, 68, 63, 63, 64, 65, 66],
  ],
}
