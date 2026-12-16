import type { Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import type { Tile, Paint } from './miniature'
import type { HeadFit } from './additions'
import type { Pose } from './registration'
import book from './atlas/harpy-poses.json'

// Only visible props select the planted pose. Armor, storage, and the
// number of slots in the inventory have no bearing on the silhouette.
export const planted = (p: Portrait) => !!(p.left || p.right)
type Pair = { socket: number[]; plates: string }
export function harpyWardrobe(decode: (s: string) => Tile[]) {
  const arms = decode(book.arms)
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
      return [outfit, { socket: pair.socket, cells }] as const
    }),
  )
  function select(outfit: Appearance['outfit'], feminine: boolean, p: Portrait, cut: number) {
    const suit = outfits.get(outfit === 'skyScout' || outfit === 'skyDancer' ? 'sky' : outfit)
    if (!suit) throw new Error('Missing Harpy pose for ' + outfit)
    const down = planted(p)
    const i = Number(feminine) + (down ? 2 : 0)
    const body = suit.cells[i]
    // The original eight glide heads were illustrated in flight. All
    // twelve have upright plates. The later four have new flight plates.
    const index = cut < 4 ? (down ? cut + Number(feminine) * 4 : -1) : (down ? 8 : 12) + Number(feminine) * 2 + cut - 4
    const fit = fits[index]
    return {
      head: heads[index],
      fit,
      lift: down ? 0 : 2,
      // Broad trailing locks pass behind the two raised wrists. The face
      // and the nape always remain in front of the shirt.
      behindWrist(x: number, y: number) {
        return !down && ((x >= 59 && y >= 37) || (x <= 31 && y >= 51))
      },
      register(pose: Pose) {
        const x = pose.neck[0],
          y = pose.neck[1]
        if (fit) {
          pose.face.cheekX = x - fit.neck[0] + fit.cheek[0]
          pose.face.cheekY = pose.face.chin - fit.neck[1] + fit.cheek[1]
        }
        const span = down ? 15 : 22
        pose.near = { x: x - span, y: y + (down ? 17 : 13), sx: x - 11, sy: y + (down ? 7 : 2) }
        pose.far = { x: x + span, y: y + (down ? 17 : 5), sx: x + 11, sy: y + (down ? 7 : 2) }
      },
      draw(pose: Pose, paint: Paint, garmentOnly: boolean) {
        const x = pose.neck[0]
        if (down && !p.both && !garmentOnly) {
          for (const [index, hand] of [
            [16, p.right],
            [17, p.left],
          ] as const) {
            if (hand) continue
            const tile = arms[index]
            const at = index === 16 ? pose.near : pose.far
            const [dx, dy] = sockets[index]
            paint(tile, at.x - dx, at.y - dy, tile[0].length, tile.length, 0, 0, 0)
          }
        }
        paint(body, x - suit.socket[i], pose.foot - (down ? 0 : 9), body[0].length, body.length, 0, 0, 1)
      },
    }
  }
  return { arms, lights, sockets, select, fans }
}
