import type { Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import type { Tile, Paint } from './miniature'
import type { HeadFit } from './additions'
import type { Pose } from './registration'
import book from './atlas/harpy-poses.json'

// The sheet and the encounter each supply explicit flight state.
export const planted = (p: Portrait) => p.airborne !== true
const hover = 9

// Per-outfit cut lines on the original extended wings. Coordinates start
// six columns before each wrist. The resting fist occupies the outer edge
// above the unbroken row of feathers. Only release the hand taking a grip.
const wristEdges: Record<keyof typeof book.bodies, [string, string][]> = {
  laurewind: [['55566666666','76665555444'], ['55556666666','76555444444']],
  scarf: [['55556666666','76665554443'], ['55666666666','77665555444']],
  mantle: [['45556666666','77766665544'], ['55556666666','76655554443']],
  vest: [['44455556666','76666555444'], ['44455556666','76666555444']],
  robe: [['55556666666','77766555444'], ['55556666666','77766555444']],
  sky: [['55556666666','76665555444'], ['55566666666','76665555444']],
  'light-armor': [['55556666666','77665555444'], ['55556666666','77665555444']],
  'medium-armor': [['55556666666','77665554443'], ['55556666666','77665554443']],
  'heavy-armor': [['55556666666','76655554443'], ['55556666666','77665555444']],
}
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
      // Cache the four possible wrist combinations. Only the ten rows around
      // each occupied grip differ. All other rows are the source plate.
      const holds = cells.slice(0, 2).map((body, sex) => {
        function release(hands: number) {
          const panel = body.slice()
          pair.wrists[sex].forEach(([dx, dy], side) => {
            if (!(hands & (1 << side))) return
            const x = pair.socket[sex] + dx - 6, y = panel.length + dy - 5
            const cut = wristEdges[outfit as keyof typeof book.bodies][sex][side]
            for (let k = 0; k < 10; k++) {
              const row = panel[y + k].slice()
              for (let j = 0; j < cut.length; j++) {
                const edge = Number(cut[j]), v = row[x + j]
                if (v === 255 || (v >= 58 && v <= 61)) continue
                if (k < edge) row[x + j] = 255
                else if (k < edge + 2 || (v >= 55 && v <= 57)) row[x + j] = 0
              }
              panel[y + k] = row
            }
          })
          return panel
        }
        return [body, release(1), release(2), release(3)]
      })
      return [outfit, { socket: pair.socket, wrists: pair.wrists, cells, holds }] as const
    }),
  )
  function select(outfit: Appearance['outfit'], feminine: boolean, p: Portrait, cut: number) {
    const suit = outfits.get(outfit === 'skyScout' || outfit === 'skyDancer' ? 'sky' : outfit)
    if (!suit) throw new Error('Missing Harpy pose for ' + outfit)
    const down = planted(p)
    const i = Number(feminine) + (down ? 2 : 0)
    const nearHeld = !!(p.right || p.both), farHeld = !!(p.left || p.both)
    const body = down ? suit.cells[i] : suit.holds[i][Number(nearHeld) + Number(farHeld) * 2]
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
          pose.near = { x: x + (nearHeld ? -15 : lx), y: nearHeld ? y + 17 : toes + ly, sx: x - 11, sy: y + 7 }
          pose.far = { x: x + (farHeld ? 15 : rx), y: farHeld ? y + 17 : toes + ry, sx: x + 11, sy: y + 5 }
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
        paint(body, x - suit.socket[i], pose.foot - (down ? 0 : hover), body[0].length, body.length, 0, 0, 1)
        if (nearFree) foldedArm(16, wrists[0])
        if (farFree) foldedArm(17, wrists[1])
      },
    }
  }
  return { arms, lights, sockets, select, fans }
}
