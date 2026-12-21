import type { Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import type { Tile, Paint } from './miniature'
import type { HeadFit } from './additions'
import type { Pose } from './registration'
import book from './atlas/harpy-poses.json'
import hovering from './atlas/harpy-beats.json'
import { flightParts, flightInset, flightRise } from './harpy-beats'

// The sheet and the encounter each supply explicit flight state.
export const planted = (p: Portrait) => p.airborne !== true
const hover = 9

// Order on both illustrated costume sheets. The socket is the center of
// the open neck, deliberately off-center on windblown skirts.
const clothes = ['scarf', 'mantle', 'vest', 'robe', 'light-armor', 'medium-armor', 'heavy-armor', 'sky', 'laurewind']
export type HarpyHead = { head: Tile; fit: HeadFit & { cheek: [number, number] } }
const collars = [13, 16, 15, 14, 15, 13, 15, 14, 14, 12, 14, 14, 13, 14, 12, 14, 13, 13]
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
  const moving = decode(hovering.flight.join('\n\n'))
  const outfits = new Map(
    Object.entries(book.bodies).map(([outfit, pair]) => {
      const slot = clothes.indexOf(outfit)
      const airborne = [slot, slot + clothes.length]
      const landing = pair.plates.split('\n\n').slice(2)
      const cells = decode([...airborne.map(i => hovering.clothes[i]), ...landing].join('\n\n'))
      for (const tile of cells)
        for (const row of tile)
          for (let x = 0; x < row.length; x++) {
            const n = row[x]
            if (n >= 62 && n <= 64) row[x] = n - 62 + 73
            if (n >= 10 && n <= 12) row[x] = n - 10 + 78
          }
      const socket = [...airborne.map(i => collars[i]), ...pair.socket.slice(2)]
      return [outfit, { socket, cells }] as const
    }),
  )
  function select(outfit: Appearance['outfit'], feminine: boolean, p: Portrait, cut: number, registered?: HarpyHead) {
    const suit = outfits.get(outfit === 'skyScout' || outfit === 'skyDancer' ? 'sky' : outfit)
    if (!suit) throw new Error('Missing Harpy pose for ' + outfit)
    const down = planted(p)
    const i = Number(feminine) + (down ? 2 : 0)
    const body = suit.cells[i]
    // The original eight glide heads were illustrated in flight. All
    // twelve have upright plates. The later four have new flight plates.
    const index = cut < 4 ? (down ? cut + Number(feminine) * 4 : -1) : (down ? 8 : 12) + Number(feminine) * 2 + cut - 4
    const fit = registered?.fit ?? fits[index]
    return {
      head: registered?.head ?? heads[index],
      fit,
      lift: down ? 0 : hover,
      flight(paint: Paint) {
        for (const [part, left, top] of flightParts(2)) {
          const tile = moving[part]
          paint(tile, left - flightInset, top - flightRise, tile[0].length, tile.length, 0, 0, 0)
        }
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
          // In flight these mark the leading edges of the wings.
          pose.near = { x: 21, y: 40, sx: x - 11, sy: y + 7 }
          pose.far = { x: 76, y: 39, sx: x + 11, sy: y + 5 }
        }
      },
      draw(pose: Pose, paint: Paint) {
        const x = pose.neck[0]
        const nearFree = down && !p.both && !p.right
        const farFree = down && !p.both && !p.left
        const foldedArm = (index: number, tile: Tile) => {
          const at = index === 16 ? pose.near : pose.far
          const [dx, dy] = sockets[index]
          paint(tile, at.x - dx + (index === 16 ? 1 : -1), at.y - dy + 3, tile[0].length, tile.length, 0, 0, 0)
        }
        if (nearFree) foldedArm(16, arms[16])
        if (farFree) foldedArm(17, arms[17])
        paint(body, x - suit.socket[i], pose.foot - (down ? 0 : hover + 11), body[0].length, body.length, 0, 0, 1)
        if (nearFree) foldedArm(16, wrists[0])
        if (farFree) foldedArm(17, wrists[1])
      },
    }
  }
  return { arms, lights, sockets, select, fans }
}
