import { icemarkCenter, icemarkPageSize } from './icemark-geometry'
import type { IcemarkHex } from './icemark-geometry'
import type { Text } from './catalog'

export const territories = {
  dwarf: ['Domínio dos Anões', 'Dwarven territory'],
  fey: ['Domínio dos Fey', 'Fey territory'],
  iceguard: ['Império Gelado', 'Frozen Empire'],
  giant: ['Domínio dos Gigantes', 'Giant territory'],
  barbarian: ['Domínio dos Bárbaros', 'Barbarian territory'],
} satisfies Record<string, Text>

export type Territory = keyof typeof territories
type Point = readonly [number, number]

// Approximate traces of the dotted borders on the colour map rendered at 1350 px high.
const tripleNorth: Point = [421, 469]
const tripleWest: Point = [301, 694]
const tripleSouth: Point = [404, 928]
const north: Point[] = [[350, 0], [350, 45], [358, 90], [344, 110], [344, 143], [370, 175], [360, 202],
  [376, 237], [373, 259], [387, 292], [388, 324], [406, 349], [379, 389], [396, 414], [391, 441], [406, 448], tripleNorth]
const east: Point[] = [tripleNorth, [450, 455], [494, 458], [523, 458], [550, 467], [580, 455],
  [600, 471], [619, 506], [640, 529], [665, 565], [699, 588], [718, 602], [738, 629], [770, 637],
  [783, 650], [822, 654], [862, 651], [890, 648], [956, 651]]
const middleWest: Point[] = [tripleNorth, [400, 498], [380, 500], [363, 531], [365, 564], [346, 583],
  [328, 613], [316, 638], [324, 659], [309, 676], tripleWest]
const west: Point[] = [[0, 696], [79, 695], [108, 700], [127, 694], [166, 699], [222, 700], [243, 691], [275, 697], tripleWest]
const lowerWest: Point[] = [tripleWest, [281, 731], [290, 757], [298, 784], [310, 805], [298, 832],
  [308, 855], [324, 887], [348, 907], [371, 907], [395, 918], tripleSouth]
const lowerEast: Point[] = [tripleSouth, [431, 920], [468, 923], [498, 925], [543, 928], [583, 929], [616, 936],
  [652, 933], [677, 940], [716, 944], [759, 939], [793, 951], [824, 953], [861, 949], [896, 958], [956, 957]]
const south: Point[] = [tripleSouth, [395, 951], [367, 984], [347, 1007], [326, 1026], [310, 1055], [282, 1066],
  [267, 1092], [263, 1123], [280, 1147], [296, 1167], [327, 1163], [349, 1173], [337, 1200], [345, 1220],
  [360, 1260], [366, 1288], [351, 1314], [354, 1351]]

const regions: [Territory, Point[]][] = [
  ['giant', [[0, 0], ...north, ...middleWest, ...[...west].reverse()]],
  ['iceguard', [...north, ...east, [956, 0]]],
  ['dwarf', [...middleWest, ...lowerWest, ...lowerEast, ...[...east].reverse()]],
  ['barbarian', [...west, ...lowerWest, ...south, [0, 1351]]],
  ['fey', [...south, [956, 1351], ...[...lowerEast].reverse()]],
]
const borders = [north, east, middleWest, west, lowerWest, lowerEast, south]

function inside(x: number, y: number, polygon: readonly Point[]) {
  let contained = false
  for (let index = 0; index < polygon.length; index++) {
    const [ax, ay] = polygon[index]!
    const [bx, by] = polygon[(index + 1) % polygon.length]!
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) contained = !contained
  }
  return contained
}

function closeToBorder(x: number, y: number, points: readonly Point[]) {
  return points.slice(1).some(([bx, by], index) => {
    const [ax, ay] = points[index]!
    const dx = bx - ax
    const dy = by - ay
    const projection = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(x - ax - projection * dx, y - ay - projection * dy) <= 8
  })
}

export function icemarkTerritory(hex: IcemarkHex): Territory | undefined {
  // The mapped campaign destination on the Fey side of Thoriel (book p. 264).
  if (hex.column === 30 && hex.row === 56) return 'fey'
  const center = icemarkCenter(hex)
  const x = center.x * 1350 / icemarkPageSize.height
  const y = center.y * 1350 / icemarkPageSize.height
  if (borders.some(border => closeToBorder(x, y, border))) return
  return regions.find(([, points]) => inside(x, y, points))?.[0]
}
