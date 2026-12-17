import type { Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import type { Tile, Paint } from './miniature'
import type { HeadFit } from './additions'
import type { Pose } from './registration'
import book from './atlas/harpy-poses.json'

// Only visible props select the planted pose. Armor, storage, and the
// number of slots in the inventory have no bearing on the silhouette.
export const planted = (p: Portrait) => !!((p.left && p.left !== 'fist') || (p.right && p.right !== 'fist'))
const hover = 9
type Pair = { socket: number[]; wrists: number[][][]; plates: string }
export function harpyWardrobe(decode: (s: string) => Tile[]) {
  const arms = decode(book.arms)
  // Keep the hanging feathers under the coat, but bring the painted cuff,
  // fist and their ink edge in front of wide skirts.
  const wrists = arms.slice(16, 18).map(tile => {
    const wrist = (v: number) => (v >= 55 && v <= 57) || v === 14 || v === 15
    return tile.map((row, y) => row.map((v, x) =>
      wrist(v) || (v === 0 && (wrist(row[x-1]) || wrist(row[x+1]) ||
        wrist(tile[y-1]?.[x]) || wrist(tile[y+1]?.[x]))) ? v : 255))
  })
  const heads = decode(book.heads)
  const fits = book.fits as (HeadFit & { cheek: [number, number] })[]
  const fans = decode(book.fans)
  const lights = decode(book.lights)
  const sockets = book.sockets as [number, number][]
  const outfits = new Map(
    Object.entries(book.bodies).map(([outfit, pair]: [string, Pair]) => {
      const cells = decode(pair.plates)
      for (const tile of cells)
        for (const row of tile)
          for (let x = 0; x < row.length; x++) {
            const n = row[x]
            if (n >= 62 && n <= 64) row[x] = n - 62 + 73
            if (n >= 10 && n <= 12) row[x] = n - 10 + 78
          }
      return [outfit, { socket: pair.socket, wrists: pair.wrists, cells }] as const
    }),
  )
  function select(outfit: Appearance['outfit'], feminine: boolean, p: Portrait, cut: number) {
    const suit = outfits.get(outfit === 'skyScout' || outfit === 'skyDancer' ? 'sky' : outfit)
    if (!suit) throw new Error('Missing Harpy pose for ' + outfit)
    const down = !!(p.left || p.right)
    const i = Number(feminine) + (down ? 2 : 0)
    const body = suit.cells[i]
    // The original eight glide heads were illustrated in flight. All
    // twelve have upright plates. The later four have new flight plates.
    const index = cut < 4 ? (down ? cut + Number(feminine) * 4 : -1) : (down ? 8 : 12) + Number(feminine) * 2 + cut - 4
    const fit = fits[index]
    return {
      head: heads[index],
      fit,
      lift: down ? 0 : hover,
      // Broad trailing locks pass behind the two raised wrists. The face
      // and the nape always remain in front of the shirt.
      behindWrist(x: number, y: number) {
        return !down && ((x >= 59 && y >= 30) || (x <= 31 && y >= 44))
      },
      register(pose: Pose) {
        const x = pose.neck[0],
          y = pose.neck[1]
        if (fit) {
          pose.face.cheekX = x - fit.neck[0] + fit.cheek[0]
          pose.face.cheekY = pose.face.chin - fit.neck[1] + fit.cheek[1]
        }
        if (down) {
          pose.near = { x: x - 15, y: y + 17, sx: x - 11, sy: y + 7 }
          pose.far = { x: x + 15, y: y + 17, sx: x + 11, sy: y + 7 }
        } else {
          const [[lx, ly], [rx, ry]] = suit.wrists[i]
          const toes = pose.foot - hover
          pose.near = { x: x + lx, y: toes + ly, sx: x - 11, sy: y + 7 }
          pose.far = { x: x + rx, y: toes + ry, sx: x + 11, sy: y + 5 }
        }
      },
      draw(pose: Pose, paint: Paint, garmentOnly: boolean) {
        const x = pose.neck[0]
        const free = down && !p.both && !garmentOnly && !(p.left && p.right)
          ? p.right ? 17 : 16
          : undefined
        const foldedArm = (index: number, tile: Tile) => {
          const at = index === 16 ? pose.near : pose.far
          const [dx, dy] = sockets[index]
          paint(tile, at.x - dx + (index === 16 ? 1 : -1), at.y - dy + 3, tile[0].length, tile.length, 0, 0, 0)
        }
        if (free !== undefined) foldedArm(free, arms[free])
        paint(body, x - suit.socket[i], pose.foot - (down ? 0 : hover), body[0].length, body.length, 0, 0, 1)
        if (free !== undefined) foldedArm(free, wrists[free - 16])
      },
    }
  }
  return { arms, lights, sockets, select, fans }
}
