import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Pose } from './registration'
import type { Tile } from './miniature'

type Anchor = 'cheek' | 'side' | 'eye' | 'nose'
type Socket = [design: number, anchor: Anchor, dx: number, dy: number, width?: number]
// Anchors measured against the actual iris on ram, upright and swept sets.
// The bob hides the ear, so the ring follows its visible side lock.
const infernalHoops = [[20,7], [19,7], [17,6], [19,6], [19,5], [14,6], [18,6], [17,5]]
type Set = Partial<Record<Appearance['detail'], Socket>>
// Native offsets follow the painted head, including alternate hairstyles.
// Numbers index the isolated accessories in illustrated/hill-tokens.png.
const fittings: Partial<Record<Origin, Set>> = {
  'fiend': {
    paint: [6, 'eye', 6, 2, 8],
    scar: [8, 'eye', 5, 1],
  },
  'centaur': {
    freckles: [9, 'eye', 1, 3, 8],
    paint: [5, 'eye', 2, 4, 8],
  },
  'human': {
    freckles: [9, 'eye', 7, 4, 7],
    scar: [8, 'eye', 5, 1],
    paint: [4, 'eye', 5, 2, 7],
    jewel: [3, 'side', 0, 2],
  },
  'dwarf': {
    freckles: [9, 'nose', 1, -3],
    scar: [8, 'eye', 6, -1, 7],
    rings: [1, 'side', 0, 2],
  },
  'changeling': {
    sparks: [12, 'eye', 8, -16],
    paint: [11, 'eye', -3, -7, 7],
    jewel: [13, 'side', -2, 3],
  },
  'harpy': {
    jewel: [3, 'side', 0, 2],
    paint: [6, 'eye', 8, 1, 6],
    freckles: [9, 'eye', -5, 1, 6],
  },
  'elf': {
    jewel: [0, 'side', 0, 3],
    rings: [1, 'side', 0, 3],
    paint: [6, 'eye', 0, 5, 8],
  },
  'orc': {
    scar: [8, 'eye', 9, 1, 8],
    paint: [4, 'eye', 9, 3, 9],
    rings: [1, 'side', 0, 3],
  },
  'goblin': {
    scar: [8, 'eye', 4, 8, 7],
    paint: [5, 'eye', 4, 5, 8],
    rings: [1, 'side', 0, 3],
  },
  'kobold': {
    scar: [8, 'eye', -13, -3, 10],
    rings: [1, 'nose', 0, 4],
  },
  'draken': {
    paint: [9, 'eye', 0, 6, 9],
    scar: [8, 'eye', -7, 4, 8],
    rings: [1, 'side', 0, 3],
  },
  halfling: {
    freckles: [9, 'cheek', 1, -1],
    paint: [4, 'cheek', 1, -1],
    jewel: [0, 'side', 0, 2],
  },
}

const feminine: Partial<Record<Origin, Set>> = {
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
const byCut: Partial<Record<Origin, Record<number, Set>>> = {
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
    2: { paint: [6, 'eye', 8, 2, 6] },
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

// Select existing planes in the illustrated head, never a new silhouette.
export function contrastingSkin(id: Origin, a: Appearance, head: number) {
  if (id === 'kobold' && a.detail === 'spots') {
    // Muzzle and brow scales share their light with the fins on two heads.
    return (x: number, y: number, key: number) => key === 57 && x < 28 && (x >= 13 || y >= 20)
  }
  if (id === 'centaur' && a.detail === 'spots') {
    const earBottom = [13, 13, 11, 18, 11, 15, 11, 12][head]
    return (_x: number, y: number) => y <= earBottom
  }
}

export function accessory(id: Origin, a: Appearance, face: Pose['face'], plates: Tile[], head: number) {
  const hoop = id === 'fiend' && a.detail === 'rings' ? infernalHoops[head] : undefined
  const local = byCut[id]?.[head]?.[a.detail]
  const alternate = head >= 4 ? feminine[id]?.[a.detail] : undefined
  const fit: Socket | undefined = hoop ? [1, 'eye', hoop[0], hoop[1]] : local ?? alternate ?? fittings[id]?.[a.detail]
  if (!fit) return
  const [design, anchor, dx, dy, width] = fit
  const tile = plates[design]
  const w = width ?? tile[0].length
  const h = Math.round(tile.length * w / tile[0].length)
  const x = face[`${anchor}X`] + dx - Math.floor(w / 2)
  const y = face[`${anchor}Y`] + dy - Math.floor(h / 2)
  return { tile, x, y, w, h, painted: design >= 4 && design <= 11 }
}
