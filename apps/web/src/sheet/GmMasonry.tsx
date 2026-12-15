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
  const occupied = new Set<string>()
  const pieces = new Map<number, { type: 'wall' | 'arch' | 'door'; points: GmPoint[] }>()
  for (const token of tokens) {
    if (token.kind !== 'object' || token.scenery || token.surface || token.spellIce) continue
    const solid = token.terrain === 'wall' || !token.terrain && token.symbol === 'wall'
    const gate = token.symbol === 'door' || token.mapRole === 'opening'
    if (!gate && (!solid || token.mapRole === 'obstacle')) continue
    const position = moving?.get(token.id) ?? token
    const points = gmFootprintCells({ ...token, x: 0, y: 0 })
    pieces.set(token.id, { type: gate ? solid ? 'door' : 'arch' : 'wall', points })
    if (!gate) for (const {x, y} of points) occupied.add(`${position.x+x},${position.y+y}`)
  }
  return { pieces, occupied }
}

export function GmMasonry({ layout, id, point }: {
  layout: ReturnType<typeof masonryLayout>; id: number; point: GmPoint
}) {
  const piece = layout.pieces.get(id)
  if (!piece) return null
  const { occupied } = layout
  return <>{piece.points.map(({ x, y }) => {
    const col = point.x + x, row = point.y + y
    const connected = (dx: number, dy: number) => occupied.has(`${col+dx},${row+dy}`)
    const tile = piece.type === 'wall' && connected(0, 1) ? 'cap' : piece.type
    const joins = piece.type === 'wall' ? [
      connected(-1, 0) && 'west', connected(1, 0) && 'east',
      connected(0, -1) && 'north', connected(0, 1) && 'south',
    ].filter(Boolean).join(' ') : undefined
    return <span key={x + ',' + y} aria-hidden="true" className="gm-masonry" data-piece={tile} data-joins={joins}
      style={{ left: cells(x), top: cells(y), zIndex: sceneDepth(row, 1, 'object') }}>
      <img alt="" draggable={false} src={`/environment/${tile}.png`} />
    </span>
  })}</>
}
