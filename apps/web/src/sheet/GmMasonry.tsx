import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'
import { gmMapCells as cells } from './gm-map-geometry'
import { sceneDepth } from './gm-environment'

// Join across marker boundaries. A continuous occupied run shows its top
// plane until the last cell, which exposes the painted vertical face.
type MasonryToken = Pick<GmToken, 'id' | 'scenery' | 'surface' | 'spellIce' | 'terrain' | 'symbol' | 'mapRole'
  | 'x' | 'y' | 'width' | 'height' | 'footprint'> & { kind: string }

export function masonryLayout(tokens: MasonryToken[], moving?: Map<number, GmPoint>) {
  const rails = new Map<string, 'fence' | 'palisade'>()
  const decks = new Map<string, number>()
  const openings = new Set<string>()
  const occupied = new Set<string>()
  const pieces = new Map<number, { type: 'wall' | 'arch' | 'door'; points: GmPoint[] }>()
  for (const token of tokens) {
    const position = moving?.get(token.id) ?? token
    const key = position.x + ',' + position.y
    if (token.scenery === 'fence' || token.scenery === 'palisade') rails.set(key, token.scenery)
    if (token.scenery === 'bridge' || token.scenery === 'footbridge' || token.scenery === 'deck') {
      for (const cell of gmFootprintCells({ ...token, ...position })) decks.set(cell.x + ',' + cell.y, token.id)
    }
    if (token.kind !== 'object' || token.scenery || token.surface || token.spellIce) continue
    const solid = token.terrain === 'wall' || !token.terrain && token.symbol === 'wall'
    const gate = token.symbol === 'door' || token.mapRole === 'opening'
    if (!gate && (!solid || token.mapRole === 'obstacle')) continue
    const points = gmFootprintCells({ ...token, x: 0, y: 0 })
    pieces.set(token.id, { type: gate ? solid ? 'door' : 'arch' : 'wall', points })
    for (const {x, y} of points) (gate ? openings : occupied).add(`${position.x+x},${position.y+y}`)
  }
  return { pieces, occupied, openings, rails, decks }
}

export function GmMasonry({ layout, id, point, pitch = 1, focus = [], bar }: {
  layout: ReturnType<typeof masonryLayout>; id: number; point: GmPoint; pitch?: number; focus?: GmPoint[]; bar?: GmPoint
}) {
  const piece = layout.pieces.get(id)
  if (!piece) return null
  const { occupied, openings } = layout
  if (pitch < 1) return <>{piece.points.map(({ x, y }) => {
    const col = point.x + x, row = point.y + y
    const wall = (dx: number, dy: number) => occupied.has(`${col+dx},${row+dy}`)
    const joins = (dx: number, dy: number) => wall(dx,dy) || openings.has(`${col+dx},${row+dy}`)
    const across = joins(-1,0) || joins(1,0)
    const along = joins(0,-1) || joins(0,1)
    const corner = across && along && (row >= 2 || !joins(-1,0) || !joins(1,0))
    const side = along && !across
    const inset = row === 1 && wall(0,-1) && (wall(-1,0) || wall(1,0))
    const rear = across && (row === 0 || inset || row === 1 && !joins(0,-1))
    const style = { left: cells(x), top: cells(y*pitch), zIndex: sceneDepth(row, 1, 'object') }
    const obscures = (width: number, rows: number, offset = 0) => focus.some(p =>
      p.x + 1 > col + offset && p.x < col + offset + width && p.y < row && row-p.y <= rows) || undefined
    if (piece.type !== 'wall') {
      if (x || y) return null
      const length = piece.points.length
      const open = piece.type === 'arch'
      const asset = side || open && !rear ? 'door-side' : open ? 'arch' : 'oak-door'
      return <span key="gate" aria-hidden="true" className="gm-doorway" data-side={side || undefined}
        data-open={open || undefined} data-obscures={obscures(side ? 1 : length,3)}
        style={{ ...style, zIndex: style.zIndex + (side ? 2*length : 0), width: cells(side ? 1 : length), height: cells(pitch * (side ? length : 1)) }}>
        <img alt="" src={`/environment/${asset}.png`} />
        {open && !rear && <>
          <img alt="" className="gm-jamb" src="/environment/oak-post.png" />
          <img alt="" className="gm-jamb" src="/environment/oak-post.png" />
        </>}
      </span>
    }
    // A continuous run owns one series of bays, even across token boundaries.
    // The marker buttons underneath still follow individual tactical footprints.
    const vertical = (dy: number) => wall(0,dy) && !joins(-1,dy) && !joins(1,dy)
    const startRail = side && !vertical(-1)
    let rail = 1
    if (startRail) while (vertical(rail)) rail++
    const sections = Math.max(1, Math.round(rail / 5))
    // Keep only exposed panels where a deeper wing projects into the room.
    const exposed = (dx: number) => wall(dx,0) &&
      !(row === 0 && wall(dx,1) && (wall(dx-1,1) || wall(dx+1,1)))
    if (!exposed(0)) return null
    const first = !side && !exposed(-1)
    if (!first && !startRail && !corner) return null
    let length = 1
    if (first) while (exposed(length)) length++
    const count = Math.max(1,Math.round(length / 3))
    const sign = rear && bar && bar.x >= col && bar.x < col + length
      ? Math.min(count-1,Math.floor((bar.x-col+.5) * count/length)) : -1
    const span = length / count
    return <span key={x+','+y} aria-hidden="true" className="gm-timber"
      data-section={side ? 'side' : rear ? 'rear' : 'low'}
      data-corner={corner || undefined} data-inset={inset || undefined} data-east={inset && !joins(1,0) || undefined}
      data-junction={corner && joins(0,-1) && joins(0,1) || undefined}
      style={inset && !first ? { ...style, zIndex: style.zIndex + 1 } : style}>
      {side && Array.from({length:sections}, (_,i) =>
        <img key={i} alt="" data-obscures={obscures(1,1)} src="/environment/oak-side.png"
          style={{ top: cells((i*rail/sections - .04)*pitch), height: cells((rail/sections + .2)*pitch) }} />)}
      {first && Array.from({length:count}, (_,i) =>
        <img key={i} alt="" data-obscures={obscures(span,rear ? 3 : 1,i*span)} src={`/environment/${rear ? i%2 && i!==sign ? 'oak-window' : 'oak-bay' : 'oak-sill'}.png`}
          style={{ left: cells(i*span), width: `calc(${cells(span)} + 1px)` }} />)}
      {first && sign >= 0 &&
        <img className="gm-ale-sign" style={{ left: cells((sign+.5)*span) }}
          alt="" src="/environment/ale-sign.png" />}
      {corner && <img alt="" className="gm-end-post" data-obscures={obscures(1,rear ? 3 : 2)} src="/environment/oak-post.png" />}
      {bar && rear && corner && <img className="gm-sconce" alt="" src="/environment/sconce.png" />}
    </span>
  })}</>
  return <>{piece.points.map(({ x, y }) => {
    const col = point.x + x, row = point.y + y
    const connected = (dx: number, dy: number) => occupied.has(`${col+dx},${row+dy}`)
    // A wide entrance has no internal posts. A side passage exposes the
    // stone sill at its northern edge, leaving its whole lane unobstructed.
    if (piece.type === 'arch' && piece.points.length > 1 && y > 0) return null
    const side = piece.type === 'arch' && (connected(0,-1) || piece.points.some(p => p.y > 0))
    const tile = piece.type === 'wall' && connected(0, 1) ? 'cap' : piece.type
    const joins = piece.type === 'wall' ? [
      connected(-1, 0) && 'west', connected(1, 0) && 'east',
      connected(0, -1) && 'north', connected(0, 1) && 'south',
    ].filter(Boolean).join(' ') : undefined
    return <span key={x + ',' + y} aria-hidden="true" className="gm-masonry" data-piece={tile} data-side={side || undefined}
      data-wide={tile === 'arch' && piece.points.some(p => p.x > 0) || undefined} data-joins={joins}
      style={{ left: cells(x), top: cells(y * pitch), zIndex: sceneDepth(row, 1, 'object') }}>
      <img alt="" draggable={false} src={`/environment/${tile}.png`} />
    </span>
  })}</>
}
