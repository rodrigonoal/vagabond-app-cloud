import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Pose } from './registration'
import type { Tile } from './miniature'

type Anchor = 'cheek' | 'side' | 'eye' | 'nose'
type Socket = [design: number, anchor: Anchor, dx: number, dy: number, width?: number]
// Anchors measured against the actual iris on ram, upright and swept sets.
// The bob hides the ear, so the ring follows its visible side lock.
const infernalHoops = [[20,7], [19,7], [17,6], [19,6], [19,5], [14,6], [18,6], [17,5]]
type Fittings = Partial<Record<Appearance['detail'], Socket>>
// Native offsets follow the painted head, including alternate hairstyles.
// Numbers index the isolated accessories in illustrated/hill-tokens.png.
const fittings: Record<Origin, Fittings> = {
  fiend: {
    paint: [6, 'eye', 6, 2, 8],
    scar: [8, 'eye', 5, 1],
  },
  centaur: {
    freckles: [9, 'eye', 1, 3, 8],
    paint: [5, 'eye', 2, 4, 8],
  },
  human: {
    freckles: [9, 'eye', 7, 4, 7],
    scar: [8, 'eye', 5, 1],
    paint: [4, 'eye', 5, 2, 7],
    jewel: [3, 'side', 0, 2],
  },
  dwarf: {
    freckles: [9, 'nose', 1, -3],
    scar: [8, 'eye', 6, -1, 7],
    rings: [1, 'side', 0, 2],
  },
  changeling: {
    sparks: [12, 'eye', 8, -16],
    paint: [11, 'eye', -3, -7, 7],
    jewel: [13, 'side', -2, 3],
  },
  harpy: {
    jewel: [3, 'side', 0, 2],
    paint: [6, 'eye', 8, 1, 6],
    freckles: [9, 'eye', -5, 1, 6],
  },
  elf: {
    jewel: [0, 'side', 0, 3],
    rings: [1, 'side', 0, 3],
    paint: [6, 'eye', 0, 5, 8],
  },
  orc: {
    scar: [8, 'eye', 9, 1, 8],
    paint: [4, 'eye', 9, 3, 9],
    rings: [1, 'side', 0, 3],
  },
  goblin: {
    scar: [8, 'eye', 4, 8, 7],
    paint: [5, 'eye', 4, 5, 8],
    rings: [1, 'side', 0, 3],
  },
  kobold: {
    scar: [8, 'eye', -13, -3, 10],
    rings: [1, 'nose', 0, 4],
  },
  draken: {
    paint: [9, 'eye', 0, 6, 9],
    scar: [8, 'eye', -7, 4, 8],
    rings: [1, 'side', 0, 3],
  },
  grimalkin: {
    rings: [1, 'side', 1, 0],
    jewel: [3, 'side', 1, 1],
  },
  lepus: {
    rings: [1, 'side', 4, 1],
    paint: [6, 'eye', 7, 4, 8],
  },
  golem: {
    paint: [6, 'eye', 3, 9, 14],
    jewel: [13, 'eye', 17, 11, 8],
    sparks: [10, 'eye', 2, 9, 10],
  },
  'acid-kindled': {
    spots: [9, 'eye', 5, 5, 7],
    jewel: [13, 'eye', 8, 3],
    sparks: [12, 'eye', 8, -8, 8],
  },
  'water-kindled': {
    spots: [9, 'eye', 9, 1, 9],
    sparks: [12, 'eye', 9, 0, 9],
    jewel: [13, 'eye', 13, 1, 8],
  },
  'air-kindled': {
    sparks: [12, 'eye', 14, -9, 9],
    jewel: [3, 'side', 0, 2],
    freckles: [9, 'eye', 2, 6, 8],
  },
  'frost-kindled': {
    jewel: [13, 'side', 0, 3, 8],
    freckles: [9, 'eye', 4, 6, 8],
    paint: [10, 'eye', 5, 4, 8],
  },
  'flame-kindled': {
    sparks: [12, 'eye', 10, -17, 9],
    paint: [6, 'eye', 4, 7, 9],
    jewel: [2, 'side', 0, 2],
  },
  'spark-kindled': {
    sparks: [12, 'eye', 6, -20, 9],
    paint: [7, 'eye', 5, 3, 7],
    jewel: [3, 'side', 0, 3],
  },
  halfling: {
    freckles: [9, 'cheek', 1, -1],
    paint: [4, 'cheek', 1, -1],
    jewel: [0, 'side', 0, 2],
  },
}

const feminine: Partial<Record<Origin, Fittings>> = {
  'spark-kindled': {
    sparks: [12, 'eye', 9, -15, 9],
    paint: [7, 'eye', -7, -1, 7],
    jewel: [13, 'side', 1, 0, 6],
  },
  'flame-kindled': { sparks: [12, 'eye', 9, -11, 9], paint: [6, 'eye', 3, 6, 9] },
  'frost-kindled': { paint: [10, 'eye', 3, 6, 8], freckles: [9, 'eye', 3, 6, 8] },
  'air-kindled': { sparks: [12, 'eye', 6, -13, 9], freckles: [9, 'eye', 3, 6, 8] },
  'water-kindled': { spots: [9, 'eye', 14, 3, 9], sparks: [12, 'eye', 12, 2, 9], jewel: [13, 'eye', 14, 3, 8] },
  golem: { paint: [6, 'eye', -2, 9, 14], sparks: [10, 'eye', -1, 9, 10] },
  kobold: { scar: [8, 'eye', -12, -1, 10] },
  goblin: { paint: [5, 'eye', 3, 5, 8] },
  orc: { scar: [8, 'eye', 9, 3, 8], paint: [4, 'eye', 9, 4, 8] },
  harpy: { paint: [6, 'eye', 2, 5, 6], freckles: [9, 'eye', 1, 5, 7] },
  changeling: { paint: [11, 'eye', -6, 9, 7] },
  dwarf: { freckles: [9, 'eye', 2, 5, 7], scar: [8, 'eye', 3, 4, 7] },
  human: {
    freckles: [9, 'eye', 2, 5, 7],
    paint: [4, 'eye', 2, 5, 7],
  },
}

// A few locks conceal the normal attachment point on just one cut.
const byCut: Partial<Record<Origin, Record<number, Fittings>>> = {
  'spark-kindled': {
    5: { jewel: [13, 'side', 1, 2, 6] },
    7: { jewel: [13, 'side', 2, 0, 6] },
  },
  'air-kindled': {
    6: { sparks: [12, 'eye', 5, -13, 9], freckles: [9, 'eye', 2, 6, 8] },
  },
  golem: {
    2: { sparks: [10, 'eye', 6, 7, 10], jewel: [13, 'eye', 18, 12, 8] },
    3: { paint: [6, 'eye', -11, 18, 14], sparks: [10, 'eye', -7, 18, 10] },
    4: { jewel: [13, 'eye', 12, 8, 8] },
    5: { sparks: [10, 'eye', -6, 11, 10], jewel: [13, 'eye', 11, 8, 8] },
    6: { jewel: [13, 'eye', 14, 8, 8] },
    7: { sparks: [10, 'eye', 3, 8, 10], jewel: [13, 'eye', 13, 9, 8] },
  },
  lepus: {
    1: { rings: [1, 'side', 4, 2] },
    3: { rings: [1, 'side', 3, 3] },
    4: { rings: [1, 'side', 4, -2] },
    5: { rings: [1, 'side', 8, 2] },
    6: { rings: [1, 'side', 7, -4] },
    7: { rings: [1, 'side', 7, 2] },
  },
  goblin: {
    1: { scar: [8, 'eye', 7, 4, 7], paint: [5, 'eye', 6, 5, 8] },
    2: { scar: [8, 'eye', 7, 3, 7] },
    3: { scar: [8, 'eye', 5, 8, 7] },
    4: { scar: [8, 'eye', 3, 7, 7] },
    5: { scar: [8, 'eye', 6, 5, 7], paint: [5, 'eye', 6, 5, 8] },
    7: { scar: [8, 'eye', 3, 7, 6], paint: [5, 'eye', 3, 5, 6], rings: [1, 'side', -2, 2] },
  },
  harpy: {
    1: { paint: [6, 'eye', 5, 1, 6] },
    2: { paint: [6, 'eye', 6, 1, 6] },
    3: { paint: [6, 'eye', 5, -1, 6] },
  },
  changeling: {
    0: { jewel: [13, 'eye', 12, 5] },
    4: { jewel: [13, 'eye', 7, 4] },
    5: { jewel: [13, 'eye', 8, 6] },
    6: { jewel: [13, 'eye', 13, 6] },
    7: { jewel: [13, 'eye', 14, 7] },
  },
}

// Additional cuts share jaw shapes with the original rig but can uncover
// a different patch of skin. Keep their overrides separate from saved cuts.
const byStyle: Partial<Record<Origin, Record<string, Fittings>>> = {
  changeling: {
    razor: { paint: [11, 'eye', 1, -6, 6] },
    twinBuns: { jewel: [13, 'side', 0, 3, 7] },
    streamer: { jewel: [13, 'side', 0, 3, 7] },
  },
}

// The original tabby stripes share pigment 55 with the rim of the ears.
// Only the large brow and cheek planes are part of the fur pattern.
const stripes = new WeakMap<Tile, Uint8Array>()
function tabby(tile: Tile) {
  const width = tile[0].length
  let mask = stripes.get(tile)
  if (!mask) {
    mask = new Uint8Array(width * tile.length)
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] || tile[Math.floor(i / width)][i % width] !== 55) continue
      const cluster = [i]
      mask[i] = 1
      for (const point of cluster) {
        for (const step of [-width, -1, 1, width]) {
          const j = point + step
          if (mask[j] || Math.abs(j % width - point % width) > 1) continue
          if (tile[Math.floor(j / width)]?.[j % width] === 55) {
            cluster.push(j)
            mask[j] = 1
          }
        }
      }
      // On these eight plates the edge fragments are at most 15 pixels.
      if (cluster.length >= 20) for (const point of cluster) mask[point] = 2
    }
    stripes.set(tile, mask)
  }
  return (x: number, y: number) => mask[y * width + x] === 2
}

// Select existing planes in the illustrated head, never a new silhouette.
export function contrastingSkin(id: Origin, a: Appearance, head: number, tile: Tile) {
  if (id === 'lepus' && a.detail === 'spots') {
    // Peach and coral inner-ear planes. Exclude the warm muzzle glint.
    const earEnd = a.hair === 'lopEars' ? 50 : 38
    return (_x: number, y: number, key: number) => y < earEnd && (key === 7 || key === 8 || key === 12)
  }
  if (id === 'grimalkin' && a.detail === 'spots') return tabby(tile)
  if (id === 'kobold' && a.detail === 'spots') {
    // Muzzle and brow scales share their light with the fins on two heads.
    return (x: number, y: number, key: number) => key === 57 && x < 28 && (x >= 13 || y >= 20)
  }
  if (id === 'centaur' && a.detail === 'spots') {
    const ears: Record<string, number> = { maneRidge: 19, maneStream: 15, forelock: 18, angledBob: 14 }
    const earBottom = ears[a.hair] ?? [13, 13, 11, 18, 11, 15, 11, 12][head]
    return (_x: number, y: number, key: number) => y <= earBottom && key >= 55 && key <= 57
  }
}

// Fitted to the painted landmarks on each haircut. A head can cover
// the ear or expose a different cheek even when the underlying jaw is shared.
// The two banks use stable hairstyle ids, independent of editor order.
type Styles = Partial<Record<Appearance['hair'], Fittings>>
const byHead: Partial<Record<Origin, [Styles, Styles]>> = {
  'lepus': [
    {
      tuft: {rings: [14, 'eye', 17, -13], paint: [6, 'eye', 9, 4, 6]},
      fold: {rings: [14, 'eye', 14, -15], paint: [6, 'eye', 8, 3, 6]},
      tips: {rings: [14, 'eye', 16, -15], paint: [6, 'eye', 9, 4, 6]},
      sides: {rings: [14, 'eye', 20, -4], paint: [6, 'eye', 8, 4, 6]},
      jackrabbit: {rings: [14, 'eye', 21, -14], paint: [6, 'eye', 9, 4, 6]},
      lopEars: {rings: [14, 'eye', 22, 18], paint: [6, 'eye', 7, 4, 6]},
    },
    {
      tuft: {rings: [14, 'eye', 15, -15], paint: [6, 'eye', 8, 3, 6]},
      fold: {rings: [14, 'eye', 15, -14], paint: [6, 'eye', 7, 3, 6]},
      tips: {rings: [14, 'eye', 16, -19], paint: [6, 'eye', 8, 4, 6]},
      sides: {rings: [14, 'eye', 19, -9], paint: [6, 'eye', 8, 2, 6]},
      bunnyKnot: {rings: [14, 'eye', 16, -19], paint: [6, 'eye', 7, 1, 6]},
      velvetLoop: {rings: [14, 'eye', 12, -13], paint: [6, 'eye', 8, 1, 6]},
    },
  ],
  'grimalkin': [
    {
      tuft: {rings: [14, 'eye', 23, -10], jewel: [3, 'eye', 22, -8, 7]},
      sweep: {rings: [14, 'eye', 21, -11], jewel: [3, 'eye', 20, -9, 7]},
      tips: {rings: [14, 'eye', 23, -10], jewel: [3, 'eye', 22, -8, 7]},
      sides: {rings: [14, 'eye', 23, -11], jewel: [3, 'eye', 22, -9, 7]},
      lynxTufts: {rings: [14, 'eye', 25, -7], jewel: [3, 'eye', 24, -6, 7]},
      leonine: {rings: [14, 'eye', 22, -6], jewel: [3, 'eye', 21, -4, 7]},
    },
    {
      sweep: {rings: [14, 'eye', 22, -11], jewel: [3, 'eye', 21, -9, 7]},
      crop: {rings: [14, 'eye', 22, -10], jewel: [3, 'eye', 21, -8, 7]},
      tuft: {rings: [14, 'eye', 19, -13], jewel: [3, 'eye', 18, -11, 7]},
      curls: {rings: [14, 'eye', 21, -10], jewel: [3, 'eye', 20, -8, 7]},
      ruffPlait: {rings: [14, 'eye', 22, -8], jewel: [3, 'eye', 21, -6, 7]},
      snowCat: {rings: [14, 'eye', 22, -7], jewel: [3, 'eye', 21, -5, 7]},
    },
  ],
  'kobold': [
    {
      horns: {rings: [14, 'eye', -29, 6], scar: [8, 'eye', -14, -2, 8]},
      frill: {rings: [14, 'eye', -28, 8], scar: [8, 'eye', -12, -3, 8]},
      fins: {rings: [14, 'eye', -27, 9], scar: [8, 'eye', -12, -3, 8]},
      spines: {rings: [14, 'eye', -28, 9], scar: [8, 'eye', -12, -3, 8]},
      sailfin: {rings: [14, 'eye', -26, 10], scar: [8, 'eye', -11, -3, 7]},
      ramCurl: {rings: [14, 'eye', -26, 9], scar: [8, 'eye', -11, -3, 7]},
    },
    {
      horns: {rings: [14, 'eye', -22, 11], scar: [8, 'eye', -10, 0, 7]},
      frill: {rings: [14, 'eye', -24, 8], scar: [8, 'eye', -11, 0, 7]},
      fins: {rings: [14, 'eye', -23, 9], scar: [8, 'eye', -10, -1, 7]},
      spines: {rings: [14, 'eye', -23, 10], scar: [8, 'eye', -10, -2, 7]},
      oryx: {rings: [14, 'eye', -23, 10], scar: [8, 'eye', -10, -1, 7]},
      quills: {rings: [14, 'eye', -23, 10], scar: [8, 'eye', -10, -1, 7]},
    },
  ],
  'goblin': [
    {
      hood: {rings: [14, 'eye', 22, 10], scar: [8, 'eye', 5, 6, 6], paint: [5, 'eye', 4, 5, 6]},
      crest: {rings: [14, 'eye', 23, 10], scar: [8, 'eye', 8, 4, 7], paint: [5, 'eye', 8, 5, 7]},
      bare: {rings: [14, 'eye', 21, 10], scar: [8, 'eye', 7, 5, 7], paint: [5, 'eye', 7, 5, 7]},
      crop: {rings: [14, 'eye', 22, 11], scar: [8, 'eye', 6, 5, 6], paint: [5, 'eye', 6, 5, 6]},
      cowl: {rings: [14, 'eye', 21, 10], scar: [8, 'eye', 4, 5, 6], paint: [5, 'eye', 4, 5, 6]},
      shag: {rings: [14, 'eye', 19, 10], scar: [8, 'eye', 7, 4, 7], paint: [5, 'eye', 7, 4, 7]},
      topknot: {rings: [14, 'eye', 20, 10], scar: [8, 'eye', 8, 4, 7], paint: [5, 'eye', 8, 4, 7]},
    },
    {
      hood: {rings: [14, 'eye', 22, 9], scar: [8, 'eye', 4, 5, 6], paint: [5, 'eye', 3, 5, 6]},
      crest: {rings: [14, 'eye', 22, 10], scar: [8, 'eye', 7, 4, 7], paint: [5, 'eye', 7, 4, 7]},
      crop: {rings: [14, 'eye', 21, 9], scar: [8, 'eye', 5, 5, 6], paint: [5, 'eye', 5, 5, 6]},
      tied: {rings: [14, 'eye', 22, 7], scar: [8, 'eye', 4, 5, 5], paint: [5, 'eye', 4, 5, 5]},
      plaits: {rings: [14, 'eye', 19, 10], scar: [8, 'eye', 7, 4, 7], paint: [5, 'eye', 7, 5, 7]},
      pixie: {rings: [14, 'eye', 20, 10], scar: [8, 'eye', 7, 4, 7], paint: [5, 'eye', 7, 5, 7]},
    },
  ],
  'elf': [
    {
      sweep: {rings: [14, 'eye', 16, 3], jewel: [0, 'eye', 16, 3, 7], paint: [6, 'eye', 6, 4, 6]},
      crop: {rings: [14, 'eye', 16, 4], jewel: [0, 'eye', 16, 4, 7], paint: [6, 'eye', 6, 5, 6]},
      braids: {rings: [14, 'eye', 15, 3], jewel: [0, 'eye', 15, 3, 7], paint: [6, 'eye', 6, 4, 6]},
      tied: {rings: [14, 'eye', 18, 3], jewel: [0, 'eye', 18, 3, 7], paint: [6, 'eye', -6, 3, 6]},
      cascade: {rings: [14, 'eye', 15, 6], jewel: [0, 'eye', 15, 6, 7], paint: [6, 'eye', -5, 4, 6]},
      fan: {rings: [14, 'eye', 15, 6], jewel: [0, 'eye', 15, 6, 7], paint: [6, 'eye', 6, 5, 6]},
    },
    {
      sweep: {rings: [14, 'eye', 18, 2], jewel: [0, 'eye', 18, 2, 7], paint: [6, 'eye', -5, 3, 6]},
      crop: {rings: [14, 'eye', 14, 4], jewel: [0, 'eye', 14, 4, 7], paint: [6, 'eye', 6, 5, 6]},
      braids: {rings: [14, 'eye', 18, 1], jewel: [0, 'eye', 18, 1, 7], paint: [6, 'eye', -5, 2, 6]},
      tied: {rings: [14, 'eye', 17, 2], jewel: [0, 'eye', 17, 2, 7], paint: [6, 'eye', -5, 3, 6]},
      waves: {rings: [14, 'eye', 18, 3], jewel: [0, 'eye', 18, 3, 7], paint: [6, 'eye', -6, 4, 6]},
      chignon: {rings: [14, 'eye', 18, 4], jewel: [0, 'eye', 18, 4, 7], paint: [6, 'eye', 5, 3, 6]},
      bob: {rings: [14, 'eye', 14, 5], jewel: [0, 'eye', 14, 5, 7], paint: [6, 'eye', -6, 4, 6]},
    },
  ],
  'orc': [
    {
      crest: {rings: [14, 'eye', 20, 6], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 2, 7]},
      buzz: {rings: [14, 'eye', 19, 8], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 2, 7]},
      crop: {rings: [14, 'eye', 22, 7], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 2, 7]},
      bare: {rings: [14, 'eye', 19, 7], paint: [4, 'eye', 9, 2, 7], scar: [8, 'eye', 9, 1, 7]},
      braids: {rings: [14, 'eye', 19, 8], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 2, 7]},
      ringlets: {rings: [14, 'eye', 20, 7], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 2, 7]},
      mane: {rings: [14, 'eye', 19, 7], paint: [4, 'eye', 9, 4, 7], scar: [8, 'eye', 9, 3, 7]},
      locs: {rings: [14, 'eye', 17, 7], paint: [4, 'eye', 9, 4, 7], scar: [8, 'eye', 9, 3, 7]},
    },
    {
      braids: {rings: [14, 'eye', 19, 10], paint: [4, 'eye', 8, 3, 7], scar: [8, 'eye', 8, 3, 7]},
      crest: {rings: [14, 'eye', 19, 6], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 3, 7]},
      crop: {rings: [14, 'eye', 17, 6], paint: [4, 'eye', 8, 3, 7], scar: [8, 'eye', 8, 3, 7]},
      tied: {rings: [14, 'eye', 19, 5], paint: [4, 'eye', 10, 2, 7], scar: [8, 'eye', 10, 2, 7]},
      bob: {rings: [14, 'eye', 17, 7], paint: [4, 'eye', 9, 3, 7], scar: [8, 'eye', 9, 3, 7]},
      windswept: {rings: [14, 'eye', 15, 6], paint: [4, 'eye', 8, 2, 6], scar: [8, 'eye', 8, 2, 6]},
    },
  ],
  'draken': [
    {
      sweep: {rings: [14, 'eye', 17, 4], paint: [9, 'eye', 5, 6, 7], scar: [8, 'eye', -8, 2, 7]},
      tied: {rings: [14, 'eye', 17, 5], paint: [9, 'eye', 5, 6, 7], scar: [8, 'eye', -7, 2, 7]},
      crest: {rings: [14, 'eye', 18, 5], paint: [9, 'eye', 5, 7, 7], scar: [8, 'eye', -8, 2, 7]},
      crop: {rings: [14, 'eye', 18, 4], paint: [9, 'eye', 5, 6, 7], scar: [8, 'eye', -8, 1, 7]},
      quiff: {rings: [14, 'eye', 15, 7], paint: [9, 'eye', 5, 5, 7], scar: [8, 'eye', -8, 1, 7]},
      wolfCut: {rings: [14, 'eye', 16, 7], paint: [9, 'eye', -6, 4, 7], scar: [8, 'eye', -7, 4, 7]},
    },
    {
      braids: {rings: [14, 'eye', 20, 4], paint: [9, 'eye', -7, 3, 7], scar: [8, 'eye', -7, 2, 7]},
      sweep: {rings: [14, 'eye', 17, 5], paint: [9, 'eye', -7, 3, 7], scar: [8, 'eye', -8, 2, 7]},
      tied: {rings: [14, 'eye', 18, 3], paint: [9, 'eye', -6, 2, 7], scar: [8, 'eye', -7, 2, 7]},
      crop: {rings: [14, 'eye', 19, 5], paint: [9, 'eye', -6, 2, 7], scar: [8, 'eye', -7, 2, 7]},
      ringlets: {rings: [14, 'eye', 18, 7], paint: [9, 'eye', -6, 6, 7], scar: [8, 'eye', -7, 4, 7]},
      twinKnots: {rings: [14, 'eye', 17, 7], paint: [9, 'eye', -7, 4, 7], scar: [8, 'eye', -8, 2, 7]},
      bluntBob: {rings: [14, 'eye', 17, 7], paint: [9, 'eye', 3, 7, 7], scar: [8, 'eye', -8, 2, 7]},
    },
  ],
  'fiend': [
    {
      braids: {rings: [14, 'eye', 20, 6], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      sweep: {rings: [14, 'eye', 18, 5], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      crest: {rings: [14, 'eye', 20, 6], paint: [6, 'eye', 7, 3, 6], scar: [8, 'eye', 7, 1, 6]},
      crop: {rings: [14, 'eye', 20, 5], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      quiff: {rings: [14, 'eye', 18, 6], paint: [6, 'eye', 7, 3, 6], scar: [8, 'eye', 7, 1, 6]},
      mane: {rings: [14, 'eye', 19, 5], paint: [6, 'eye', 6, 2, 6], scar: [8, 'eye', 6, 0, 6]},
    },
    {
      curls: {rings: [14, 'eye', 21, 3], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      crop: {rings: [14, 'eye', 13, 7], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      braids: {rings: [14, 'eye', 18, 4], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      tied: {rings: [14, 'eye', 19, 4], paint: [6, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      chignon: {rings: [14, 'eye', 18, 7], paint: [6, 'eye', 7, 3, 6], scar: [8, 'eye', 7, 1, 6]},
      cascade: {rings: [14, 'eye', 16, 6], paint: [6, 'eye', 7, 2, 6], scar: [8, 'eye', 7, 0, 6]},
    },
  ],
  'dwarf': [
    {
      braids: {rings: [14, 'eye', 21, 6], freckles: [9, 'eye', 4, 4, 6], scar: [8, 'eye', 5, 0, 6]},
      bare: {rings: [14, 'eye', 19, 7], freckles: [9, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 0, 6]},
      crop: {rings: [14, 'eye', 20, 6], freckles: [9, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      tied: {rings: [14, 'eye', 19, 7], freckles: [9, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 1, 6]},
      highFan: {rings: [14, 'eye', 18, 7], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 0, 6]},
      wildWaves: {rings: [14, 'eye', 18, 7], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 0, 6]},
    },
    {
      sweep: {rings: [14, 'eye', 16, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 3, 6]},
      braids: {rings: [14, 'eye', 16, 7], freckles: [9, 'eye', 5, 5, 6], scar: [8, 'eye', 5, 3, 6]},
      curls: {rings: [14, 'eye', 20, 5], freckles: [9, 'eye', 2, 5, 6], scar: [8, 'eye', 4, 3, 6]},
      tied: {rings: [14, 'eye', 17, 5], freckles: [9, 'eye', 2, 5, 6], scar: [8, 'eye', 4, 3, 6]},
      croppedTuft: {rings: [14, 'eye', 16, 9], freckles: [9, 'eye', 4, 5, 6], scar: [8, 'eye', 5, 3, 6]},
      cloudCurls: {rings: [14, 'eye', 21, 5], freckles: [9, 'eye', 1, 5, 6], scar: [8, 'eye', 3, 4, 6]},
    },
  ],
  'human': [
    {
      crop: {jewel: [3, 'eye', 16, 7, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 4, 6]},
      curls: {jewel: [3, 'eye', 17, 9, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 4, 6]},
      buzz: {jewel: [3, 'eye', 17, 8, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 4, 6]},
      bare: {jewel: [3, 'eye', 19, 8, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 4, 6]},
      topknot: {jewel: [3, 'eye', 17, 6, 6], freckles: [9, 'eye', 6, 1, 6], scar: [8, 'eye', 5, 2, 6], paint: [4, 'eye', 6, 1, 6]},
      mane: {jewel: [3, 'eye', 16, 7, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 2, 6], paint: [4, 'eye', 6, 4, 6]},
    },
    {
      crop: {jewel: [3, 'eye', 16, 5, 6], freckles: [9, 'eye', 2, 5, 6], scar: [8, 'eye', 4, 3, 6], paint: [4, 'eye', 2, 5, 6]},
      curls: {jewel: [3, 'eye', 16, 6, 6], freckles: [9, 'eye', 3, 5, 6], scar: [8, 'eye', 4, 3, 6], paint: [4, 'eye', 3, 5, 6]},
      braids: {jewel: [3, 'eye', 17, 7, 6], freckles: [9, 'eye', 4, 5, 6], scar: [8, 'eye', 5, 3, 6], paint: [4, 'eye', 4, 5, 6]},
      tied: {jewel: [3, 'eye', 16, 8, 7], freckles: [9, 'eye', 6, 3, 6], scar: [8, 'eye', 6, 2, 6], paint: [4, 'eye', 6, 3, 6]},
      pixie: {jewel: [3, 'eye', 16, 7, 6], freckles: [9, 'eye', 6, 4, 6], scar: [8, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 4, 6]},
      puffs: {jewel: [3, 'eye', 17, 7, 6], freckles: [9, 'eye', 3, 5, 6], scar: [8, 'eye', 4, 3, 6], paint: [4, 'eye', 3, 5, 6]},
    },
  ],
  'halfling': [
    {
      crop: {jewel: [0, 'eye', 14, 8, 7], freckles: [9, 'eye', 6, 4, 6], paint: [4, 'eye', 6, 4, 6]},
      buzz: {jewel: [0, 'eye', 17, 7, 7], freckles: [9, 'eye', 6, 3, 6], paint: [4, 'eye', 6, 3, 6]},
      tied: {jewel: [0, 'eye', 17, 8, 7], freckles: [9, 'eye', 6, 3, 6], paint: [4, 'eye', 6, 3, 6]},
      curls: {jewel: [0, 'eye', 17, 7, 7], freckles: [9, 'eye', 6, 1, 6], paint: [4, 'eye', 6, 1, 6]},
      quiff: {jewel: [0, 'eye', 15, 7, 7], freckles: [9, 'eye', 6, 2, 6], paint: [4, 'eye', 6, 2, 6]},
      pageboy: {jewel: [0, 'eye', 15, 8, 7], freckles: [9, 'eye', -5, 2, 6], paint: [4, 'eye', -5, 2, 6]},
    },
    {
      sweep: {jewel: [0, 'eye', 16, 7, 7], freckles: [9, 'eye', 5, 5, 6], paint: [4, 'eye', 5, 5, 6]},
      curls: {jewel: [0, 'eye', 16, 7, 7], freckles: [9, 'eye', 6, 4, 6], paint: [4, 'eye', 6, 4, 6]},
      crop: {jewel: [0, 'eye', 17, 8, 7], freckles: [9, 'eye', 6, 5, 6], paint: [4, 'eye', 6, 5, 6]},
      braids: {jewel: [0, 'eye', 15, 7, 7], freckles: [9, 'eye', 5, 5, 6], paint: [4, 'eye', 5, 5, 6]},
      fountain: {jewel: [0, 'eye', 15, 7, 7], freckles: [9, 'eye', 5, 5, 6], paint: [4, 'eye', 5, 5, 6]},
      coronet: {jewel: [0, 'eye', 15, 7, 7], freckles: [9, 'eye', 5, 6, 6], paint: [4, 'eye', 5, 6, 6]},
    },
  ],
  'centaur': [
    {
      sweep: {freckles: [9, 'eye', 1, 4, 6], paint: [5, 'eye', 1, 4, 6]},
      tied: {freckles: [9, 'eye', 1, 4, 6], paint: [5, 'eye', 1, 4, 6]},
      braids: {freckles: [9, 'eye', 2, 4, 6], paint: [5, 'eye', 2, 4, 6]},
      crop: {freckles: [9, 'eye', 1, 4, 6], paint: [5, 'eye', 1, 4, 6]},
      maneRidge: {freckles: [9, 'eye', 2, 4, 6], paint: [5, 'eye', 2, 4, 6]},
      maneStream: {freckles: [9, 'eye', 2, 4, 6], paint: [5, 'eye', 2, 4, 6]},
    },
    {
      sweep: {freckles: [9, 'eye', 1, 5, 6], paint: [5, 'eye', 1, 5, 6]},
      tied: {freckles: [9, 'eye', 1, 4, 6], paint: [5, 'eye', 1, 4, 6]},
      braids: {freckles: [9, 'eye', 2, 4, 6], paint: [5, 'eye', 2, 4, 6]},
      crop: {freckles: [9, 'eye', 1, 5, 6], paint: [5, 'eye', 1, 5, 6]},
      forelock: {freckles: [9, 'eye', 4, 3, 6], paint: [5, 'eye', 4, 3, 6]},
      angledBob: {freckles: [9, 'eye', 3, 4, 6], paint: [5, 'eye', 3, 4, 6]},
    },
  ],
  'harpy': [
    {
      sweep: {jewel: [3, 'eye', 11, 1, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 3, 6]},
      tuft: {jewel: [3, 'eye', 11, 0, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 2, 6]},
      crest: {jewel: [3, 'eye', 10, -1, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 2, 6]},
      crown: {jewel: [3, 'eye', 11, -1, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 2, 6]},
      falconCut: {jewel: [3, 'eye', 14, 3, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 4, 6]},
      hornedOwl: {jewel: [3, 'eye', 14, 3, 6], freckles: [9, 'eye', 6, 1, 6], paint: [6, 'eye', 6, 4, 6]},
    },
    {
      sweep: {jewel: [3, 'eye', 11, 0, 6], freckles: [9, 'eye', 6, 3, 6], paint: [6, 'eye', 6, 3, 6]},
      crest: {jewel: [3, 'eye', 11, 0, 6], freckles: [9, 'eye', 6, 3, 6], paint: [6, 'eye', 6, 3, 6]},
      braids: {jewel: [3, 'eye', 10, -1, 6], freckles: [9, 'eye', 6, 2, 6], paint: [6, 'eye', 6, 2, 6]},
      crown: {jewel: [3, 'eye', 11, 1, 6], freckles: [9, 'eye', 6, 2, 6], paint: [6, 'eye', 6, 2, 6]},
      pinnedPlume: {jewel: [3, 'eye', 16, 3, 6], freckles: [9, 'eye', 5, 5, 6], paint: [6, 'eye', 5, 5, 6]},
      highPlume: {jewel: [3, 'eye', 16, 3, 6], freckles: [9, 'eye', 6, 4, 6], paint: [6, 'eye', 6, 4, 6]},
    },
  ],
  'changeling': [
    {
      sweep: {jewel: [13, 'eye', 12, 5, 6], sparks: [12, 'eye', 9, -16, 8], paint: [11, 'eye', -6, -4, 6]},
      curls: {jewel: [13, 'eye', 12, 3, 6], sparks: [12, 'eye', 7, -14, 8], paint: [11, 'eye', -5, -6, 6]},
      crop: {jewel: [13, 'eye', 12, 7, 6], sparks: [12, 'eye', 6, -14, 8], paint: [11, 'eye', -6, -4, 6]},
      tied: {jewel: [13, 'eye', 12, 3, 6], sparks: [12, 'eye', 9, -14, 8], paint: [11, 'eye', -5, -6, 6]},
      pompadour: {jewel: [13, 'eye', 12, 5, 6], sparks: [12, 'eye', 7, -12, 8], paint: [11, 'eye', -6, -4, 6]},
      razor: {jewel: [13, 'eye', 12, 6, 6], sparks: [12, 'eye', 4, -12, 8], paint: [11, 'eye', 1, -6, 6]},
    },
    {
      sweep: {jewel: [13, 'eye', 6, 3, 6], sparks: [12, 'eye', 8, -13, 8], paint: [11, 'eye', -4, 8, 6]},
      curls: {jewel: [13, 'eye', 7, 6, 6], sparks: [12, 'eye', 9, -12, 8], paint: [11, 'eye', -6, 7, 6]},
      crop: {jewel: [13, 'eye', 12, 5, 6], sparks: [12, 'eye', 7, -13, 8], paint: [11, 'eye', -8, 6, 6]},
      tied: {jewel: [13, 'eye', 14, 6, 6], sparks: [12, 'eye', 7, -12, 8], paint: [11, 'eye', -6, 7, 6]},
      twinBuns: {jewel: [13, 'eye', 14, 6, 6], sparks: [12, 'eye', 8, -12, 8], paint: [11, 'eye', -6, 7, 6]},
      streamer: {jewel: [13, 'eye', 13, 6, 6], sparks: [12, 'eye', 9, -12, 8], paint: [11, 'eye', -6, 7, 6]},
    },
  ],
  'golem': [
    {
      visor: {paint: [6, 'eye', 0, 10, 9], sparks: [10, 'eye', 0, 10, 7], jewel: [13, 'eye', 17, 10, 6]},
      mask: {paint: [6, 'eye', -3, 9, 9], sparks: [10, 'eye', -3, 9, 7], jewel: [13, 'eye', 16, 8, 6]},
      rune: {paint: [6, 'eye', -3, 8, 9], sparks: [10, 'eye', -3, 8, 7], jewel: [13, 'eye', 18, 10, 6]},
      crown: {paint: [6, 'eye', -12, 17, 9], sparks: [10, 'eye', -12, 17, 7], jewel: [13, 'eye', 17, 10, 6]},
      steps: {paint: [6, 'eye', -2, 9, 9], sparks: [10, 'eye', -2, 9, 7], jewel: [13, 'eye', 14, 9, 6]},
      crag: {paint: [6, 'eye', -10, 16, 9], sparks: [10, 'eye', -10, 16, 7], jewel: [13, 'eye', 17, 10, 6]},
    },
    {
      visor: {paint: [6, 'eye', -2, 8, 9], sparks: [10, 'eye', -2, 8, 7], jewel: [13, 'eye', 12, 7, 6]},
      mask: {paint: [6, 'eye', -3, 8, 9], sparks: [10, 'eye', -3, 8, 7], jewel: [13, 'eye', 11, 8, 6]},
      rune: {paint: [6, 'eye', -2, 9, 9], sparks: [10, 'eye', -2, 9, 7], jewel: [13, 'eye', 14, 8, 6]},
      crown: {paint: [6, 'eye', -2, 8, 9], sparks: [10, 'eye', -2, 8, 7], jewel: [13, 'eye', 13, 9, 6]},
      stoneBloom: {paint: [6, 'eye', 0, 8, 9], sparks: [10, 'eye', 0, 8, 7], jewel: [13, 'eye', 12, 8, 6]},
      sunDisc: {paint: [6, 'eye', -2, 8, 9], sparks: [10, 'eye', -2, 8, 7], jewel: [13, 'eye', 11, 8, 6]},
    },
  ],
  'water-kindled': [
    {
      wave: {spots: [9, 'eye', 8, 2, 7], jewel: [13, 'eye', 14, 2, 6], sparks: [12, 'eye', 10, 2, 7]},
      drop: {spots: [9, 'eye', 9, 2, 7], jewel: [13, 'eye', 14, 2, 6], sparks: [12, 'eye', 11, 2, 7]},
      foam: {spots: [9, 'eye', 8, 1, 7], jewel: [13, 'eye', 14, 2, 6], sparks: [12, 'eye', 10, 1, 7]},
      swirl: {spots: [9, 'eye', 9, 1, 7], jewel: [13, 'eye', 14, 2, 6], sparks: [12, 'eye', 11, 1, 7]},
      splashCrown: {spots: [9, 'eye', 8, 1, 7], jewel: [13, 'eye', 15, 3, 6], sparks: [12, 'eye', 10, 1, 7]},
      tidalCurl: {spots: [9, 'eye', 8, 2, 7], jewel: [13, 'eye', 15, 2, 6], sparks: [12, 'eye', 10, 2, 7]},
    },
    {
      wave: {spots: [9, 'eye', 9, 2, 7], jewel: [13, 'eye', 14, 3, 6], sparks: [12, 'eye', 11, 2, 7]},
      drop: {spots: [9, 'eye', 8, 2, 7], jewel: [13, 'eye', 13, 3, 6], sparks: [12, 'eye', 10, 2, 7]},
      foam: {spots: [9, 'eye', 10, 4, 7], jewel: [13, 'eye', 14, 4, 6], sparks: [12, 'eye', 12, 4, 7]},
      swirl: {spots: [9, 'eye', 9, 1, 7], jewel: [13, 'eye', 14, 2, 6], sparks: [12, 'eye', 11, 1, 7]},
      tidePools: {spots: [9, 'eye', 8, 2, 7], jewel: [13, 'eye', 13, 4, 6], sparks: [12, 'eye', 10, 2, 7]},
      waterGlobe: {spots: [9, 'eye', 9, 2, 7], jewel: [13, 'eye', 13, 3, 6], sparks: [12, 'eye', 11, 2, 7]},
    },
  ],
  'air-kindled': [
    {
      curls: {jewel: [3, 'eye', 14, 6, 6], sparks: [12, 'eye', 13, -10, 8], freckles: [9, 'eye', 5, 5, 6]},
      sweep: {jewel: [3, 'eye', 14, 4, 6], sparks: [12, 'eye', 13, -11, 8], freckles: [9, 'eye', 6, 4, 6]},
      crest: {jewel: [3, 'eye', 14, 5, 6], sparks: [12, 'eye', 13, -9, 8], freckles: [9, 'eye', 5, 5, 6]},
      tied: {jewel: [3, 'eye', 13, 5, 6], sparks: [12, 'eye', 11, -12, 8], freckles: [9, 'eye', 4, 5, 6]},
      twister: {jewel: [3, 'eye', 14, 5, 6], sparks: [12, 'eye', 10, -10, 8], freckles: [9, 'eye', 5, 5, 6]},
      breezeBraid: {jewel: [3, 'eye', 15, 5, 6], sparks: [12, 'eye', 12, -12, 8], freckles: [9, 'eye', 6, 4, 6]},
    },
    {
      curls: {jewel: [3, 'eye', 19, 6, 6], sparks: [12, 'eye', 6, -13, 8], freckles: [9, 'eye', 3, 5, 6]},
      sweep: {jewel: [3, 'eye', 15, 6, 6], sparks: [12, 'eye', 7, -12, 8], freckles: [9, 'eye', 4, 5, 6]},
      crest: {jewel: [3, 'eye', 15, 6, 6], sparks: [12, 'eye', 6, -12, 8], freckles: [9, 'eye', 4, 5, 6]},
      tied: {jewel: [3, 'eye', 15, 5, 6], sparks: [12, 'eye', 7, -13, 8], freckles: [9, 'eye', 4, 5, 6]},
      cloudBob: {jewel: [3, 'eye', 15, 6, 6], sparks: [12, 'eye', 7, -11, 8], freckles: [9, 'eye', 3, 6, 6]},
      galeTails: {jewel: [3, 'eye', 15, 5, 6], sparks: [12, 'eye', 7, -12, 8], freckles: [9, 'eye', 5, 5, 6]},
    },
  ],
  'flame-kindled': [
    {
      crest: {jewel: [2, 'eye', 16, 3, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 10, -17, 8]},
      sweep: {jewel: [2, 'eye', 13, 5, 7], paint: [6, 'eye', 3, 5, 6], sparks: [12, 'eye', 11, -16, 8]},
      crop: {jewel: [2, 'eye', 16, 5, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 10, -15, 8]},
      tied: {jewel: [2, 'eye', 14, 3, 7], paint: [6, 'eye', 4, 5, 6], sparks: [12, 'eye', 11, -14, 8]},
      triFlame: {jewel: [2, 'eye', 15, 4, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 10, -16, 8]},
      cinderRoll: {jewel: [2, 'eye', 15, 3, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 9, -14, 8]},
    },
    {
      crest: {jewel: [2, 'eye', 18, 3, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 9, -11, 8]},
      sweep: {jewel: [2, 'eye', 14, 5, 7], paint: [6, 'eye', 4, 5, 6], sparks: [12, 'eye', 10, -12, 8]},
      crop: {jewel: [2, 'eye', 17, 5, 7], paint: [6, 'eye', 6, 4, 6], sparks: [12, 'eye', 10, -12, 8]},
      tied: {jewel: [2, 'eye', 17, 5, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 9, -11, 8]},
      torchBraid: {jewel: [2, 'eye', 16, 3, 7], paint: [6, 'eye', 5, 5, 6], sparks: [12, 'eye', 10, -11, 8]},
      fireFan: {jewel: [2, 'eye', 17, 3, 7], paint: [6, 'eye', 2, 5, 6], sparks: [12, 'eye', 9, -12, 8]},
    },
  ],
  'acid-kindled': [
    {
      drop: {spots: [9, 'eye', 5, 6, 7], jewel: [13, 'eye', 10, 2, 6], sparks: [12, 'eye', 9, -9, 8]},
      swirl: {spots: [9, 'eye', 6, 5, 7], jewel: [13, 'eye', 9, 3, 6], sparks: [12, 'eye', 9, -8, 8]},
      crown: {spots: [9, 'eye', 5, 6, 7], jewel: [13, 'eye', 10, 3, 6], sparks: [12, 'eye', 9, -8, 8]},
      foam: {spots: [9, 'eye', 5, 5, 7], jewel: [13, 'eye', 9, 3, 6], sparks: [12, 'eye', 8, -9, 8]},
      resinBlock: {spots: [9, 'eye', 5, 5, 7], jewel: [13, 'eye', 10, 2, 6], sparks: [12, 'eye', 8, -8, 8]},
      globules: {spots: [9, 'eye', 5, 5, 7], jewel: [13, 'eye', 9, 3, 6], sparks: [12, 'eye', 9, -9, 8]},
    },
    {
      drop: {spots: [9, 'eye', 5, 6, 7], jewel: [13, 'eye', 10, 1, 6], sparks: [12, 'eye', 8, -8, 8]},
      swirl: {spots: [9, 'eye', 8, 6, 7], jewel: [13, 'eye', 11, 2, 6], sparks: [12, 'eye', 9, -9, 8]},
      crown: {spots: [9, 'eye', 7, 4, 7], jewel: [13, 'eye', 11, 2, 6], sparks: [12, 'eye', 9, -10, 8]},
      foam: {spots: [9, 'eye', 2, 6, 7], jewel: [13, 'eye', 9, 3, 6], sparks: [12, 'eye', 8, -8, 8]},
      jellyBuns: {spots: [9, 'eye', 5, 5, 7], jewel: [13, 'eye', 10, 3, 6], sparks: [12, 'eye', 8, -8, 8]},
      slimeSurge: {spots: [9, 'eye', 5, 5, 7], jewel: [13, 'eye', 11, 2, 6], sparks: [12, 'eye', 8, -8, 8]},
    },
  ],
  'frost-kindled': [
    {
      sweep: {jewel: [13, 'eye', 18, 7, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      crest: {jewel: [13, 'eye', 18, 8, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      sides: {jewel: [13, 'eye', 19, 6, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      crop: {jewel: [13, 'eye', 20, 8, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      iceSwell: {jewel: [13, 'eye', 16, 5, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      pineTail: {jewel: [13, 'eye', 17, 5, 6], paint: [10, 'eye', 3, 5, 6], freckles: [9, 'eye', 3, 5, 6]},
    },
    {
      braids: {jewel: [13, 'eye', 18, 6, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      tied: {jewel: [13, 'eye', 19, 6, 6], paint: [10, 'eye', 4, 4, 6], freckles: [9, 'eye', 4, 4, 6]},
      sweep: {jewel: [13, 'eye', 17, 7, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      tips: {jewel: [13, 'eye', 15, 6, 6], paint: [10, 'eye', 5, 4, 6], freckles: [9, 'eye', 5, 4, 6]},
      snowCurls: {jewel: [13, 'eye', 18, 5, 6], paint: [10, 'eye', 1, 5, 6], freckles: [9, 'eye', 1, 5, 6]},
      braidCoil: {jewel: [13, 'eye', 16, 6, 6], paint: [10, 'eye', 4, 4, 6], freckles: [9, 'eye', 4, 4, 6]},
    },
  ],
}

export function accessory(id: Origin, a: Appearance, face: Pose['face'], plates: Tile[], head: number, skull: Tile, fitted = false) {
  const hoop = id === 'fiend' && a.detail === 'rings' ? infernalHoops[head] : undefined
  const local = byStyle[id]?.[a.hair]?.[a.detail] ?? byCut[id]?.[head]?.[a.detail]
  const alternate = head >= 4 ? feminine[id]?.[a.detail] : undefined
  const fit = byHead[id]?.[Number(head >= 4)][a.hair]?.[a.detail] ??
    (hoop ? [1, 'eye', hoop[0], hoop[1]] as Socket : local ?? alternate ?? fittings[id]?.[a.detail])
  if (!fit) return
  const [design, anchor, dx, dy, width] = fit
  const tile = plates[design]
  const w = width ?? tile[0].length
  const h = Math.round(tile.length * w / tile[0].length)
  const x = (fitted ? a.detail === 'jewel' ? face.sideX : face.cheekX : face[`${anchor}X`] + dx) - Math.floor(w / 2)
  const y = (fitted ? a.detail === 'jewel' ? face.sideY : face.cheekY : face[`${anchor}Y`] + dy) - Math.floor(h / 2)
  // The front rim enters the ear. Occlude the back at the piercing
  // while leaving the open center transparent and the lower arc visible.
  const behind = design === 14
    ? (u: number, v: number) => {
        if (v >= .25 || u < .5) return false
        const localX = x + Math.floor(u*w) + .5 - face.x + face.w/2
        const localY = y + Math.floor(v*h) + .5 - face.bottom + face.H
        const row = skull[Math.floor(localY * skull.length / face.H)]
        return !!row && (row[Math.floor(localX * row.length / face.w)] ?? 255) !== 255
      }
    : undefined
  return { tile, x, y, w, h, painted: design >= 4 && design <= 11, behind }
}
