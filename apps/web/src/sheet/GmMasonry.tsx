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
    if (!gate) for (const {x, y} of points) occupied.add(`${position.x+x},${position.y+y}`)
  }
  return { pieces, occupied, rails, decks }
}

export function GmMasonry({ layout, id, point, pitch = 1 }: {
  layout: ReturnType<typeof masonryLayout>; id: number; point: GmPoint; pitch?: number
}) {
  const piece = layout.pieces.get(id)
  if (!piece) return null
  const { occupied } = layout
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
    return <span key={x + ',' + y} aria-hidden="true" className="gm-masonry" data-piece={tile} data-back={pitch < 1 && row === 0 || undefined} data-side={side || undefined}
      data-wide={tile === 'arch' && piece.points.some(p => p.x > 0) || undefined} data-joins={joins}
      style={{ left: cells(x), top: cells(y * pitch), zIndex: sceneDepth(row, 1, 'object') }}>
      <img alt="" draggable={false} src={`/environment/${tile}.png`} />
    </span>
  })}</>
}
