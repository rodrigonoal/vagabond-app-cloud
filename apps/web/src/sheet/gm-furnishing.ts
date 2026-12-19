import { gmScenery } from '@vagabond/domain/gm-scenery'
import type { GmSceneryId } from '@vagabond/domain/gm-scenery'
import type { GmToken } from '@vagabond/domain/gm-table'
import { tableSupport } from '@vagabond/domain/gm-scenery-roles'
import { gmFootprintHasCell } from '@vagabond/domain/gm-grid'

// Derive orientation from the actual neighbours after edits and drags.
// Width and ground contact are independent of the mechanical rectangle.
type Furniture = Pick<GmToken, 'scenery' | 'facing' | 'x' | 'y' | 'height' | 'width' | 'mirrored' | 'footprint'> & {id?:number}
export function furnishing(token: Furniture, furniture: readonly Furniture[], walls?: ReadonlySet<string>) {
  const { x, y, scenery, width = 1, height = 1 } = token
  const near = (dx: number, dy: number, id: GmSceneryId) =>
    furniture.some((other) => other.scenery === id && gmFootprintHasCell(other, { x: x + dx, y: y + dy }))
  const against = (side: 'north' | 'south' | 'east' | 'west') => {
    const horizontal = side === 'south' || side === 'north'
    for (let i = 0; i < (horizontal ? width : height); i++) {
      const u = x + (horizontal ? i : side === 'west' ? -1 : width)
      const v = y + (!horizontal ? i : side === 'north' ? -1 : height)
      if (walls?.has(u + ',' + v)) return true
    }
    return false
  }
  const alongWall = () =>
    token.facing ??
    (against('north')
      ? 'south'
      : against('south')
        ? 'north'
        : against('west')
          ? 'east'
          : against('east')
            ? 'west'
            : undefined)
  const plate = (
    name: string,
    width: number,
    ratio: number,
    mirrored = !!token.mirrored,
    offset = 0,
    clutter = false,
  ) => ({ name, width, height: width * ratio, mirrored, offset, clutter })
  // Adjacent outcrops and stands share a palette but vary in crown
  // height. Keep the trunk and the surveyed footprint fixed.
  if (scenery && ['pine', 'snow-pine', 'oak', 'ridge', 'butte', 'mangrove'].includes(scenery)) {
    const art = gmScenery[scenery]
    const scale = 0.86 + 0.035 * ((x * 7 + y * 11 + x * y) % 5)
    return plate(scenery, art.width * scale, art.height / art.width, !!token.mirrored)
  }
  if (scenery === 'ledge' && height > 1) return plate(width === 3 ? 'crag' : 'ledge', width + 0.55, 0.46)
  if ((scenery === 'glacier' || scenery === 'grotto' || scenery === 'serac') && width >= 2)
    return plate(scenery, width + 0.4, gmScenery[scenery].height / gmScenery[scenery].width)
  if (scenery === 'chair') {
    // Prefer a table touching the actual seat. A diagonal, a hidden marker
    // or a ring on the far side of the room cannot turn it away from dinner.
    const options = [
      ['north', 0, -1],
      ['south', 0, 1],
      ['east', 1, 0],
      ['west', -1, 0],
    ] as const
    let facing = token.facing
    let pull = 0
    for (const id of ['table', 'ledger', 'toolBench', 'toyBench', 'counter', 'lectern'] as const) {
      // In a staggered pair of dining groups a seat can touch two tables.
      // Prefer the opposing chair across the table, then the short end.
      const target =
        id === 'table'
          ? options
              .flatMap((option) => {
                const [, dx, dy] = option
                const table = furniture.find(
                  (t) => t.scenery === 'table' && gmFootprintHasCell(t, { x: x + dx, y: y + dy }),
                )
                if (!table) return []
                const length = (dx ? table.width : table.height) ?? 1
                const breadth = (dx ? table.height : table.width) ?? 1
                const paired = near(dx * (length + 1), dy * (length + 1), 'chair')
                return [{ option, rank: (paired ? 2 : 0) + (length > breadth ? 1 : 0) }]
              })
              .sort((a, b) => b.rank - a.rank)[0]?.option
          : options.find(([, dx, dy]) => near(dx, dy, id))
      if (target) {
        facing = target[0]
        pull = id === 'table' ? 0.3 : 0.2
        break
      }
    }
    if (!pull) {
      const ring = furniture.find(
        (t) =>
          t.scenery === 'circusRing' &&
          x >= t.x - 3 &&
          x < t.x + (t.width ?? 1) + 3 &&
          y >= t.y &&
          y < t.y + (t.height ?? 1),
      )
      if (ring && !facing) facing = x > ring.x ? 'west' : 'east'
    }
    if (facing === 'east' || facing === 'west')
      return plate('seat-side', 0.51, 40 / 31, facing === 'west', facing === 'west' ? -pull : pull)
    if (facing === 'north') return plate('seat-back', 0.46, 40 / 28)
    return plate('chair', 0.45, 40 / 27)
  }
  if (scenery === 'bookshelf' || scenery === 'cabinet' || scenery === 'plushSeat') {
    const art = gmScenery[scenery]
    let facing = alongWall()
    if (scenery === 'plushSeat' && !token.facing) {
      const table = furniture.find(
        (t) => t.scenery === 'table' && Math.abs(t.y - y) <= 3 && x < t.x + (t.width ?? 1) && t.x < x + width,
      )
      if (table && table.y !== y) facing = table.y > y ? 'south' : 'north'
    }
    if (facing === 'north') return plate(scenery + '-back', art.width, art.height / art.width)
    if (facing === 'east' || facing === 'west') {
      const ratio = scenery === 'bookshelf' ? 90 / 49 : scenery === 'cabinet' ? 88 / 52 : 68 / 47
      return plate(scenery + '-side', art.height / ratio, ratio, facing === 'west')
    }
  }
  if (scenery === 'tent') {
    const fire = furniture
      .filter((t) => t.scenery === 'fire' && Math.hypot(t.x - x, t.y - y) <= 7)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
    const dx = fire ? fire.x + 0.5 - x - width / 2 : 0
    const dy = fire ? fire.y + 0.5 - y - height / 2 : 0
    const facing = token.facing ?? (dy < 0 ? 'north' : Math.abs(dx) > dy ? (dx > 0 ? 'east' : 'west') : 'south')
    if (facing === 'north') return plate('tent-back', 1.94, 0.94)
    if (facing !== 'south') return plate('tent-side', 1.94, 0.94, facing === 'west')
  }
  if (scenery === 'bed') return height > width ? plate('bed-end', 0.88, 72 / 42) : plate('bed', 1.6, 51 / 76)
  if (scenery === 'bench' && height > width) return plate('bench-end', 0.52, 58 / 25)
  if (scenery === 'table') {
    const laid = token.id===undefined ? (x*3+y*5+x*y)%7<4 : token.id%2===0
    if (height > width) return plate(laid ? 'feast-end' : 'table-end', 0.81, (laid ? 64 : 62) / 35)
    return laid ? plate('feast', tableSupport.width, 39 / 76, token.mirrored ?? (token.id ?? x+y) % 2 === 0) : plate('table', tableSupport.width, 38 / 76)
  }
  if (scenery === 'counter') {
    if (height > width) return plate('bar-end', 0.72, 77 / 32)
    const joined = near(-1, 0, 'counter') || near(width, 0, 'counter')
    const back = token.facing === 'north' || (!token.facing && against('south') && !against('north'))
    return plate(
      back ? 'counter-back' : 'counter',
      joined ? 2.045 : 1.94,
      48 / 88,
      !!token.mirrored,
      0,
      !back && joined && !near(-1, 0, 'counter'),
    )
  }
  if (scenery === 'stairs' || scenery === 'stoneSteps') {
    const side = token.facing === 'east' || token.facing === 'west' || (!token.facing && width > height)
    if (side)
      return plate(
        scenery + '-side',
        width,
        scenery === 'stairs' ? 50 / 85 : 68 / 92,
        token.facing ? token.facing === 'west' : !!token.mirrored,
      )
  }
  if (scenery === 'barrel') return plate('barrel', 0.63, 58 / 53)
}
