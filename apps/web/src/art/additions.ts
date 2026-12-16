import type { Origin } from '@vagabond/domain/appearance'
import type { Pose } from './registration'
import type { Tile } from './miniature'
import library from './atlas/additions.json'

// Coordinates refer to the unscaled illustrated crop. The base selects
// the matching skull and shoulder rig in registration.ts.
type Point = [x: number, y: number]
export interface HeadFit {
  base: number
  neck: Point
  eye: Point
  ear: Point
  mouth: Point
  back?: Point[]
  beard?: Point[]
}
interface Suit {
  base: number
  x: number
  wrists: [number, number, number, number]
  // Starting row, then the innermost pixel of each removable cuff.
  left: number[]
  right: number[]
  // Stop before a tail or other feature beyond the relaxed fingers.
  edge?: number[]
  tail?: Point
}
interface Sheet {
  heads: HeadFit[]
  suits: Suit[]
  plates: string
}
type Book = Partial<Record<Origin, Sheet>>

export function additionalPlates(decode: (s: string) => Tile[], register: (id: Origin, i: number, tile: Tile) => void) {
  const sheets = library as unknown as Book
  const loaded = new Map<Origin, Tile[]>()
  return (id: Origin) => {
    const sheet = sheets[id]
    if (!sheet) return
    let tiles = loaded.get(id)
    if (!tiles) {
      tiles = decode(sheet.plates)
      register(id, 15, tiles[4])
      register(id, 16, tiles[5])
      loaded.set(id, tiles)
    }
    return { ...sheet, tiles }
  }
}

export function fitHead(pose: Pose, fit: HeadFit, tile: Tile) {
  const f = pose.face
  const x = pose.neck[0] - fit.neck[0]
  const y = f.chin - fit.neck[1]
  const w = tile[0].length, H = tile.length
  const [ex, ey] = fit.eye, [mx, my] = fit.mouth
  Object.assign(f, {
    x: x + w / 2, bottom: y + H, w, H,
    left: x, right: x + w - 1, top: y,
    eyeX: x + ex, eyeY: y + ey, noseX: x + mx - 1, noseY: y + my - 2,
    sideX: x + fit.ear[0], sideY: y + fit.ear[1],
    cheekX: x + ex + 4, cheekY: y + ey + 4,
    mouthX: x + mx, mouthY: y + my,
    moustacheX: x + mx, moustacheY: y + my - 2,
    beardX: x + mx, beardY: y + my,
  })
}

export function hideCuff(suit: Suit, tile: Tile, x: number, y: number, near: boolean, far: boolean) {
  const u = x - suit.x
  const v = y - (91 - tile.length)
  const l = v - suit.left[0], r = v - suit.right[0]
  return (near && l >= 0 && u <= suit.left[l + 1]) || (far && r >= 0 && u >= suit.right[r + 1] && u < (suit.edge?.[r] ?? Infinity))
}
