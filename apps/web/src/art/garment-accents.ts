import type { Origin } from '@vagabond/domain/appearance'
import { harpyTalons } from './fitting'
import type { Tile } from './miniature'

// Coordinates are inclusive, on the isolated source plate before fitting.
// Slots 0–7 are civilian, 8–13 armored and 14 the additional traveler outfit.
// Keep the belt hardware out of the accent even when the hem uses the same keys.
type Box = [left: number, top: number, right: number, bottom: number]
type Slots<T> = Partial<Record<Origin, Partial<Record<number, T>>>>

// prettier-ignore
const buckles: Slots<Box> = {
  elf: {
    0: [25, 26, 34, 33], 1: [28, 25, 36, 32], 3: [22, 22, 38, 27],
    4: [23, 24, 32, 30], 5: [28, 20, 35, 26], 7: [24, 20, 34, 25],
  },
  dwarf: {
    0: [23, 24, 35, 33], 1: [24, 22, 33, 30], 2: [22, 21, 31, 29],
    4: [28, 21, 39, 29], 5: [25, 20, 36, 28], 6: [24, 19, 34, 27],
  },
  goblin: {
    0: [23, 26, 34, 34], 1: [25, 24, 35, 31], 2: [22, 23, 32, 31],
    4: [22, 24, 33, 32], 5: [29, 26, 40, 33], 6: [24, 24, 34, 31], 7: [23, 25, 33, 32],
  },
  halfling: {
    0: [20, 29, 30, 37], 1: [28, 24, 33, 31], 2: [25, 26, 34, 33],
    4: [17, 22, 26, 29], 5: [22, 20, 31, 28], 6: [24, 20, 33, 27],
  },
  orc: {
    0: [29, 24, 42, 31], 2: [28, 25, 40, 32],
    4: [26, 20, 36, 25], 5: [27, 19, 37, 25], 6: [26, 19, 36, 25], 7: [26, 20, 36, 25],
  },
  fiend: {
    0: [19, 27, 28, 34], 1: [18, 23, 27, 30], 2: [20, 21, 28, 28],
    4: [18, 25, 27, 31], 5: [15, 23, 30, 28], 6: [20, 20, 28, 26], 7: [17, 22, 27, 27],
  },
  draken: {
    0: [18, 20, 27, 26], 1: [18, 22, 26, 27], 2: [12, 21, 22, 28], 3: [17, 21, 27, 27],
    4: [14, 19, 23, 25], 5: [16, 19, 24, 25], 6: [12, 19, 21, 25], 7: [15, 19, 24, 24],
  },
  kobold: {
    1: [20, 24, 29, 31], 2: [20, 25, 27, 32], 3: [20, 25, 29, 32],
    5: [18, 22, 27, 29], 6: [18, 21, 27, 27], 7: [19, 22, 27, 28],
  },
  grimalkin: {
    0: [22, 33, 32, 40], 1: [21, 32, 30, 38], 2: [24, 32, 31, 38], 3: [20, 26, 30, 32],
    4: [21, 28, 29, 34], 5: [22, 28, 30, 34], 6: [19, 27, 28, 34], 7: [18, 22, 28, 29],
  },
  lepus: {
    0: [21, 27, 29, 35], 1: [18, 22, 27, 29], 2: [19, 25, 28, 32],
    4: [18, 25, 25, 31], 5: [16, 22, 24, 27], 6: [18, 22, 25, 27],
  },
  centaur: {
    0: [13, 23, 20, 28], 1: [11, 21, 21, 28], 2: [13, 22, 20, 27], 3: [10, 21, 19, 28],
    4: [12, 20, 20, 27], 5: [10, 20, 19, 27], 6: [13, 20, 20, 23], 7: [9, 20, 18, 26],
    8: [26, 26, 32, 29], 9: [25, 26, 31, 29], 10: [26, 26, 31, 29], 11: [26, 25, 31, 28], 12: [26, 24, 31, 27],
  },
  harpy: { 2: [41, 22, 49, 28], 3: [41, 22, 49, 28], 6: [40, 22, 48, 27] },
  changeling: {
    0: [25, 28, 35, 35], 1: [22, 25, 31, 31], 2: [22, 28, 31, 35], 3: [23, 27, 32, 33],
    4: [20, 20, 29, 29], 5: [20, 17, 28, 24], 6: [18, 23, 26, 26], 7: [20, 21, 30, 26],
  },
  golem: {
    0: [24, 25, 34, 33], 1: [23, 20, 34, 28], 2: [24, 23, 33, 31],
    4: [18, 24, 36, 33], 5: [21, 22, 36, 28], 6: [30, 22, 39, 28],
  },
  'flame-kindled': {
    0: [22, 24, 32, 32], 3: [25, 22, 35, 30],
    4: [19, 24, 28, 32], 5: [18, 22, 30, 26], 7: [18, 23, 31, 29],
  },
  'water-kindled': {
    2: [24, 24, 35, 29], 3: [21, 20, 31, 26],
    4: [18, 24, 29, 29], 6: [24, 21, 36, 28], 7: [19, 21, 28, 26],
  },
  'acid-kindled': {
    0: [23, 23, 35, 32],
    4: [19, 19, 33, 24], 5: [17, 17, 27, 26], 6: [17, 18, 29, 25], 7: [15, 19, 24, 27],
  },
  'air-kindled': {
    0: [20, 25, 29, 31], 1: [24, 26, 35, 32], 2: [20, 25, 28, 31], 3: [19, 25, 28, 31],
    4: [18, 15, 30, 19], 6: [17, 17, 29, 22],
  },
  'frost-kindled': {
    0: [22, 29, 33, 36], 2: [20, 29, 30, 37], 3: [21, 31, 31, 38],
    4: [21, 23, 30, 30], 5: [20, 23, 30, 29], 6: [24, 25, 35, 30], 7: [21, 22, 28, 26],
  },
  'spark-kindled': {
    0: [15, 20, 23, 25], 1: [19, 21, 26, 26], 2: [18, 19, 25, 25], 3: [17, 21, 24, 26],
    4: [18, 18, 24, 23], 5: [16, 20, 23, 24], 6: [15, 19, 22, 24], 7: [15, 18, 21, 23],
  },
  human: {
    0: [22, 30, 32, 37], 1: [22, 27, 32, 35], 3: [22, 29, 31, 36],
    4: [18, 26, 27, 32], 5: [22, 23, 32, 31], 6: [21, 20, 29, 26],
  },
}

// Round collar pins and diamond fasteners share the gold of the edging.
const drakenPins: Partial<Record<number, Box>> = {
  1: [20, 12, 25, 16], 3: [20, 11, 24, 15], 5: [18, 11, 23, 14], 7: [19, 9, 24, 12],
}

// The six armor plates share a native frame, but have different waist heights.
// Each pair is the first and last row of the closure. An absent pair means no buckle.
// prettier-ignore
const armorBelts: Partial<Record<Origin, Array<[number, number] | null>>> = {
  elf: [[34, 38], [35, 39], [35, 39], [28, 31], [28, 31], [28, 31]],
  dwarf: [[42, 45], [42, 46], null, [38, 42], [38, 42], [38, 42]],
  goblin: [[45, 48], [45, 48], [46, 48], [39, 41], [39, 41], [39, 41]],
  halfling: [[44, 47], [44, 47], [44, 47], [41, 44], [41, 44], [41, 44]],
  orc: [[38, 43], null, null, [31, 35], null, [33, 38]],
  draken: [[35, 38], [35, 38], [37, 40], [32, 35], [32, 35], [32, 35]],
  grimalkin: [[42, 45], [42, 45], [42, 44], [35, 37], [35, 37], [35, 37]],
  lepus: [[43, 45], [43, 45], [42, 45], [38, 39], [38, 39], [38, 40]],
  changeling: [[36, 39], [36, 40]],
  'flame-kindled': [[36, 40], [38, 41], [37, 41], [31, 33], [30, 32], [31, 34]],
  'water-kindled': [[40, 42], [38, 41], [37, 43], [31, 33], [31, 34], [33, 36]],
  'acid-kindled': [[40, 42], [40, 42], [43, 46], [34, 36], [34, 36], [36, 38]],
  'air-kindled': [[38, 40], [38, 40], [38, 40], [29, 31], [29, 31], [30, 31]],
  'frost-kindled': [[38, 41], [40, 43], [40, 43], [33, 36], [34, 37], [34, 37]],
  'spark-kindled': [[33, 36], [33, 36], [33, 36], [34, 37], [30, 33], [29, 32]],
  human: [[38, 42], [37, 40], null, [34, 38], [35, 38], [35, 38]],
}

// Map the illustrated material from dark to light. Keep shadow, midtone and
// highlight separate. Regions further restrict pigments shared by other pieces.
const inks = {
  trim: ['D', 'E', 'F'],
  braid: ['hHD', '7E', '8IWF'],
  filigree: ['6hHD', '7EV', '8WF'],
  embroidery: ['6hHUD', '7EVI', '8WF9G'],
  pelt: ['7I', '8J9', 'GK'],
  scarf: ['kA', 'lB', 'C'],
  silk: ['5f6gkA', 'lB', 'C'],
  cord: ['h7', '8', 'I'],
  violet: ['Y', 'Z', 'ab'],
  leather: ['5f', '6g', 'h78'],
  fleece: ['I', 'J9', 'GK'],
  mantle: ['HU', 'V', 'WX'],
  cape: ['U', 'V', 'WX'],
  blue: ['c', 'd', 'e'],
  cloth: ['o', 'pq', 'r'],
  steel: ['L', 'M', 'NO'],
  hide: ['5fH', '6gh', '78'],
  satin: ['IMN', 'JO9', 'GK'],
  plate: ['L', 'M', 'NOJK'],
}
type Material = keyof typeof inks
type Selection = Material | [Material, ...Box[]]
// Unlisted plates use the illustrated trim (gold, plus ochre on older coats).
const materials: Slots<Selection> = {
  elf: {
    // The cloak panels fold behind the shirt, then meet below the elbow.
    0: ['cloth', [0, 0, 63, 15], [0, 16, 29, 16], [0, 17, 26, 17], [0, 18, 24, 18], [0, 19, 20, 21],
      [38, 16, 63, 33], [46, 34, 63, 35], [48, 36, 63, 36], [49, 37, 63, 47]],
    1: 'fleece',
    2: ['embroidery', [0, 0, 63, 33], [0, 34, 27, 45], [28, 34, 28, 34], [34, 34, 63, 45]],
    3: ['embroidery', [0, 0, 63, 29], [0, 30, 26, 47], [35, 30, 63, 47],
      [27, 30, 28, 34], [33, 30, 34, 34]],
    4: ['cloth', [0, 0, 57, 14], [0, 15, 28, 16], [0, 17, 24, 17], [0, 18, 22, 18],
      [0, 19, 20, 21], [36, 15, 57, 30], [40, 31, 57, 32], [41, 33, 57, 41], [37, 42, 57, 51]],
    5: ['fleece', [0, 0, 63, 25], [35, 26, 42, 43]],
    6: ['embroidery', [0, 0, 63, 34], [0, 35, 26, 48], [34, 35, 63, 48], [27, 35, 28, 39]],
    7: ['embroidery', [0, 0, 63, 31], [0, 32, 21, 51], [35, 32, 63, 53], [22, 32, 27, 35],
      [28, 32, 28, 32], [33, 32, 34, 32], [34, 33, 34, 34], [22, 36, 24, 36], [22, 37, 22, 37]],
    8: ['trim', [0, 41, 95, 51]],
    9: ['trim', [0, 41, 95, 52]],
    10: ['trim', [0, 41, 95, 54]],
    11: ['trim', [0, 32, 95, 49]],
    12: ['trim', [0, 33, 95, 49]],
    13: ['trim', [0, 33, 95, 50]],
    14: 'fleece',
  },
  dwarf: {
    0: ['cloth', [0, 0, 63, 16], [13, 17, 46, 19], [16, 20, 43, 21], [20, 22, 39, 23]],
    1: ['embroidery', [0, 0, 63, 21], [0, 30, 63, 44]],
    2: ['leather', [0, 0, 31, 8], [32, 0, 63, 12], [15, 16, 23, 20], [32, 19, 40, 22],
        [32, 24, 52, 29], [32, 30, 39, 34], [45, 30, 52, 34], [32, 35, 52, 38], [12, 29, 20, 35]],
    3: ['embroidery', [21, 21, 33, 22], [0, 23, 63, 46]],
    4: ['cloth', [0, 0, 63, 10], [16, 11, 63, 13], [19, 14, 44, 16], [23, 17, 38, 19]],
    5: ['embroidery', [0, 0, 63, 19], [0, 28, 63, 48]],
    6: ['leather', [0, 0, 31, 8], [32, 0, 63, 9], [17, 17, 23, 19], [35, 17, 42, 24],
        [34, 26, 51, 30], [33, 31, 40, 35], [47, 31, 52, 35], [34, 36, 52, 41], [11, 26, 20, 32]],
    7: ['embroidery', [0, 29, 63, 45]],
    8: ['hide', [0, 0, 95, 40], [0, 46, 54, 55], [55, 45, 95, 53]],
    9: ['cloth', [0, 41, 95, 63]],
    10: ['plate', [0, 21, 30, 34], [31, 21, 35, 29], [55, 21, 95, 32], [56, 33, 95, 35]],
    11: ['trim', [0, 0, 95, 29], [0, 43, 95, 63]],
    12: ['trim', [0, 44, 95, 63]],
    13: ['trim', [0, 44, 95, 63]],
  },
  goblin: {
    0: ['silk', [0, 0, 63, 25]],
    1: ['braid', [0, 17, 63, 42], [36, 14, 63, 16]],
    2: ['leather', [0, 0, 63, 22], [14, 23, 20, 28], [33, 23, 63, 42]],
    3: ['pelt', [0, 0, 63, 11], [0, 12, 36, 22], [48, 12, 63, 22], [23, 23, 55, 42]],
    4: 'violet',
    5: 'braid',
    6: ['leather', [0, 0, 63, 22], [19, 23, 22, 26], [34, 23, 63, 31], [33, 32, 63, 44]],
    7: ['pelt', [0, 0, 63, 6], [0, 7, 32, 23], [45, 7, 63, 23], [14, 31, 51, 52]],
    8: 'leather',
    9: 'leather',
    10: 'leather',
    11: ['leather', [0, 0, 95, 51], [45, 52, 95, 58]],
    12: ['leather', [0, 0, 95, 51], [45, 52, 95, 58]],
    13: 'leather',
    14: ['cord', [36, 41, 53, 54]],
  },
  halfling: {
    0: ['silk', [0, 0, 63, 23], [54, 24, 63, 26]],
    1: ['pelt', [18, 0, 47, 15], [26, 16, 33, 24], [25, 23, 27, 24], [0, 12, 14, 24], [49, 12, 63, 24],
        [12, 29, 26, 33], [24, 25, 27, 28]],
    2: ['filigree', [0, 0, 26, 30], [27, 0, 31, 7], [32, 0, 63, 28]],
    3: ['filigree', [0, 18, 33, 38], [44, 14, 63, 27]],
    4: ['silk', [0, 0, 63, 16], [47, 17, 63, 37]],
    5: ['pelt', [15, 0, 24, 20], [35, 0, 63, 7], [32, 8, 63, 20], [7, 35, 24, 43],
        [20, 29, 24, 34], [29, 29, 35, 41]],
    6: ['filigree', [0, 0, 63, 20], [0, 21, 17, 25], [43, 21, 63, 25],
        [0, 27, 24, 45], [29, 29, 35, 39], [30, 40, 39, 46]],
    7: ['filigree', [0, 11, 32, 32], [46, 18, 63, 24], [53, 25, 63, 28],
        [0, 33, 25, 42], [26, 40, 38, 42], [21, 43, 40, 46]],
    8: ['silk', [0, 26, 95, 35], [0, 36, 49, 37], [59, 36, 95, 37], [0, 38, 45, 38], [60, 38, 95, 38]],
    9: ['mantle', [0, 0, 40, 37], [53, 0, 95, 38]],
    10: ['fleece', [0, 0, 95, 31], [0, 48, 95, 56]],
    11: ['silk', [0, 0, 95, 33], [0, 34, 48, 34], [60, 34, 95, 36]],
    12: ['mantle', [0, 0, 40, 34], [52, 0, 95, 36]],
    13: ['fleece', [0, 0, 95, 30], [36, 44, 56, 55]],
  },
  orc: {
    // Fur and bone use the same ivory shading. Keep both shoulder tusks,
    // the carved toggles, and the rivets on the steel outside the fur.
    0: ['pelt', [0, 0, 77, 9], [0, 10, 24, 10], [0, 11, 22, 19], [32, 10, 39, 19], [48, 10, 77, 10], [49, 11, 77, 19], [0, 32, 77, 39]],
    1: ['leather', [38, 0, 75, 8], [45, 9, 75, 16], [0, 16, 37, 22]],
    2: ['pelt', [35, 0, 77, 13], [45, 14, 77, 18]],
    3: ['silk', [0, 0, 77, 20]],
    4: ['pelt', [0, 0, 68, 9], [0, 10, 18, 10], [0, 11, 17, 17], [26, 10, 35, 17], [43, 10, 68, 10], [44, 11, 68, 17], [0, 27, 68, 38]],
    5: ['leather', [32, 0, 67, 8], [36, 9, 67, 11], [0, 13, 30, 18]],
    6: ['pelt', [31, 0, 68, 10], [38, 11, 68, 15], [0, 26, 68, 39]],
    7: ['silk', [0, 0, 68, 16]],
    8: ['pelt', [0, 34, 95, 55]],
    9: ['pelt', [48, 18, 76, 36]],
    10: ['pelt', [0, 17, 95, 27], [0, 28, 33, 32], [50, 28, 95, 32]],
    11: ['pelt', [26, 39, 67, 51]],
    12: ['pelt', [31, 43, 49, 51]],
    13: ['pelt', [28, 39, 65, 49]],
    14: ['leather', [34, 37, 63, 42], [50, 43, 63, 51]],
  },
  draken: { 2: ['fleece', [0, 0, 63, 40]], 6: ['fleece', [0, 0, 63, 42]] },
  kobold: {
    0: ['leather', [0, 0, 63, 11], [21, 12, 27, 17], [0, 18, 63, 44]],
    1: ['silk', [0, 0, 47, 22], [30, 23, 44, 34]],
    2: ['trim', [0, 0, 63, 14], [0, 15, 29, 24], [28, 23, 63, 27]],
    3: 'fleece',
    4: ['trim', [0, 26, 63, 54]],
    5: ['silk', [0, 0, 46, 8], [0, 9, 26, 18], [35, 9, 51, 37]],
    7: 'fleece',
    // Only the coat borders. The buckles, collar pins and pouch studs use
    // the very same gold as the hem in the source illustration.
    8: ['trim', [35, 45, 38, 45], [35, 46, 54, 54]],
    9: ['trim', [35, 46, 54, 49], [35, 50, 58, 54]],
    10: ['trim', [30, 47, 41, 54], [55, 51, 70, 55]],
    11: ['trim', [29, 44, 46, 50]],
    12: ['trim', [30, 44, 49, 51]],
    13: ['trim', [29, 49, 67, 55]],
  },
  grimalkin: { 0: ['cloth', [0, 0, 63, 31]], 4: ['cloth', [0, 0, 63, 23]] },
  lepus: { 0: 'scarf', 1: 'leather', 4: 'scarf', 5: 'leather', 8: 'scarf', 11: 'scarf' },
  centaur: {
    0: ['cloth', [0, 0, 40, 16], [11, 17, 15, 20], [20, 17, 26, 21]],
    1: ['hide', [24, 19, 46, 26], [25, 27, 35, 30],
        [43, 27, 46, 31], [27, 31, 35, 35], [36, 32, 46, 35]],
    2: ['embroidery', [0, 0, 40, 21], [0, 24, 12, 39], [21, 25, 48, 42]],
    3: ['pelt', [0, 0, 43, 9], [0, 10, 12, 18], [20, 10, 43, 19], [14, 15, 19, 19]],
    4: ['cloth', [0, 0, 39, 12]],
    5: ['hide', [24, 19, 46, 26], [19, 23, 23, 26], [23, 27, 35, 35],
        [43, 27, 46, 32], [36, 33, 45, 35]],
    6: ['embroidery', [0, 0, 39, 18], [0, 24, 15, 30], [20, 24, 49, 43]],
    7: ['pelt', [0, 0, 39, 8], [0, 9, 11, 15], [18, 9, 39, 18]],
    8: ['trim', [0, 0, 95, 18], [0, 30, 52, 48]],
    11: ['trim', [0, 0, 95, 11], [0, 29, 52, 47]],
    12: ['trim', [0, 0, 95, 11], [0, 12, 25, 16], [0, 17, 95, 55]],
    13: ['trim', [0, 0, 95, 11], [0, 17, 95, 55]],
  },
  harpy: {
    0: 'blue',
    1: ['fleece', [20, 0, 70, 11], [20, 12, 41, 19], [49, 12, 70, 19]],
    3: ['trim', [0, 0, 51, 40], [52, 16, 89, 40]],
    4: 'blue',
    5: ['fleece', [20, 0, 68, 11], [20, 12, 41, 20], [49, 12, 68, 20]],
    7: ['trim', [0, 27, 87, 41]],
    8: 'blue',
    9: 'blue',
    10: 'blue',
    11: 'blue',
    12: 'blue',
    13: 'blue',
  },
  changeling: {
    // The white checks need to follow the drape, including the pale blue
    // fold shadows. Leave the diamond pin and the exposed legs outside it.
    2: ['satin', [31, 21, 54, 27], [31, 28, 58, 52], [37, 16, 55, 20]],
    5: ['satin', [0, 7, 63, 16], [0, 17, 18, 30], [19, 25, 63, 30],
        [36, 17, 63, 24], [0, 31, 63, 42], [26, 43, 62, 48]],
    8: ['satin', [0, 26, 34, 37], [59, 25, 95, 37]],
    9: ['cloth', [0, 24, 34, 37], [59, 24, 95, 37]],
    10: ['plate', [20, 31, 31, 37], [63, 32, 75, 37]],
    11: ['satin', [39, 18, 49, 22], [0, 26, 38, 32], [0, 33, 43, 48], [60, 32, 68, 34]],
    12: ['satin', [29, 19, 40, 24], [0, 28, 42, 49], [44, 37, 59, 50], [60, 29, 69, 34]],
    13: ['satin', [45, 38, 55, 51]],
  },
  golem: {
    0: ['cloth', [0, 0, 63, 15]],
    4: ['cloth', [0, 0, 63, 22]],
    8: ['leather', [0, 0, 95, 36]],
    9: 'steel',
    10: ['steel', [0, 0, 95, 22], [0, 30, 27, 34], [66, 30, 95, 34]],
    11: ['leather', [0, 0, 95, 34]],
    12: 'steel',
    13: ['steel', [0, 0, 95, 25], [0, 27, 29, 30], [64, 27, 95, 30]],
  },
  'flame-kindled': {
    0: ['scarf', [0, 0, 63, 23], [37, 0, 63, 25]],
    4: ['scarf', [0, 0, 63, 14], [0, 32, 63, 49]],
    8: 'scarf',
  },
  'frost-kindled': { 0: 'fleece', 3: 'fleece', 4: 'fleece', 6: 'fleece' },
  'spark-kindled': {
    // The scarf and its trailing knot share the sleeves' teal pigment.
    0: ['cloth', [10, 2, 31, 9], [10, 10, 21, 11], [34, 5, 44, 12]],
    1: 'fleece',
    4: ['cloth', [12, 2, 29, 7], [12, 8, 23, 9], [30, 3, 43, 9]],
    5: 'fleece',
    14: 'fleece',
  },
  human: {
    0: ['silk', [0, 0, 63, 25], [54, 26, 63, 28]],
    1: 'leather',
    3: 'cape',
    4: ['silk', [0, 0, 63, 21], [43, 22, 63, 24]],
    5: ['leather', [0, 0, 63, 43]],
    8: 'scarf',
    9: ['cloth', [0, 0, 95, 36]],
    11: 'fleece',
    12: 'scarf',
  },
}

function contains([left, top, right, bottom]: Box, x: number, y: number) {
  return x >= left && x <= right && y >= top && y <= bottom
}

const accents = new WeakMap<Tile, Tile>()

export function registerAccent(tile: Tile, id: Origin, slot: number, alphabet: string) {
  const entry = materials[id]?.[slot] ?? 'trim'
  const [material, ...areas]: [Material, ...Box[]] = typeof entry === 'string' ? [entry] : entry
  const belt = buckles[id]?.[slot]
  const armorBelt = armorBelts[id]?.[slot - 8]
  const ochre = material === 'trim' && slot < 8 && (id === 'fiend' || id === 'changeling')
  // The last five slots of the miniature palette hold three accent shades and two legacy ochres.
  const shades = new Map<number, number>()
  inks[material].forEach((group, i) => {
    for (const key of group) shades.set(alphabet.indexOf(key), 73 + i)
  })
  if (ochre) {
    shades.set(7, 76)
    shades.set(8, 77)
  }
  // Share untouched rows with the original. Masks are compiled once, before fitting.
  const tinted = tile.slice()
  let painted = false
  for (const [y, row] of tile.entries()) {
    if (id === 'harpy' && slot < 8 && y >= harpyTalons[slot]) continue
    for (const [x, pigment] of row.entries()) {
      const lowerFleece = id === 'draken' && slot === 6 && y >= 32 && y <= 41 && x >= 31 && x <= 40
      const tone = lowerFleece && pigment === 8 ? 73 : shades.get(pigment)
      if (tone === undefined) continue
      if (belt && contains(belt, x, y)) continue
      const pin = id === 'draken' && drakenPins[slot]
      if (pin && contains(pin, x, y)) continue
      // The light barding also has a buckle on the flank.
      if (id === 'centaur' && (slot === 8 || slot === 11) && x >= 53 && y >= 36) continue
      if (armorBelt && y >= armorBelt[0] && y <= armorBelt[1] && x >= 35 && x <= 52) continue
      if (areas.length && !areas.some((box) => contains(box, x, y))) continue
      if (id === 'harpy' && slot === 7 && y >= 37 && x >= 34 && x <= 54) continue
      if (tinted[y] === row) tinted[y] = row.slice()
      tinted[y][x] = tone
      painted = true
    }
  }
  if (painted) accents.set(tile, tinted)
}

export function hasAccent(tile: Tile) {
  return accents.has(tile)
}

export function accented(tile: Tile) {
  return accents.get(tile) ?? tile
}
