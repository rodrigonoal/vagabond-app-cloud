import type { Origin } from '@vagabond/domain/appearance'
import type { Pose } from './registration'
import type { Tile } from './miniature'
import library from './atlas/additions.json'
import caravan from './atlas/laurewind.json'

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
  // The split cloak hangs in front of the forward arm. Its lining
  // becomes visible through the slit only when that hand lifts.
  drape?: number[]
  lining?: Point
  tail?: Point
  tailRoot?: Point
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

// Each illustrated pair shares the regular wardrobe's hand and neck rig.
// ABC in this book marks a second fabric. Move those indices out of the
// fixed palette once, without affecting faces, limbs or carried items.
export function laurewindPlates(decode: (s: string) => Tile[], register: (id: Origin, i: number, tile: Tile) => void) {
  const sheets = caravan as unknown as Record<Origin, Pick<Sheet, 'suits' | 'plates'>>
  const loaded = new Map<Origin, Tile[]>()
  return (id: Origin, feminine: boolean) => {
    const sheet = sheets[id]
    let tiles = loaded.get(id)
    if (!tiles) {
      tiles = decode(sheet.plates)
      for (const [index, tile] of tiles.entries()) {
        if (index >= 2 && !sheet.suits[0].lining) continue
        for (const row of tile) {
          for (let x = 0; x < row.length; x++) {
            const key = row[x]
            if (key >= 10 && key <= 12) row[x] = 78 + key - 10
          }
        }
        if (index < 2) register(id, 17 + index, tile)
      }
      loaded.set(id, tiles)
    }
    const i = Number(feminine)
    return { suit: sheet.suits[i], tile: tiles[i], tailRoot: tiles[2], lining: tiles[2 + i] }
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
  return (
    (near && l >= 0 && u <= suit.left[l + 1] && u >= (suit.drape?.[l] ?? 0)) ||
    (far && r >= 0 && u >= suit.right[r + 1] && u < (suit.edge?.[r] ?? Infinity))
  )
}
