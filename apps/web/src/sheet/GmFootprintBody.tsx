import type { ReactNode } from 'react'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import type { GmFootprintDefinition } from '@vagabond/domain/gm-footprint'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapCells } from './gm-map-geometry'
import './gm-footprint.css'

const direction = { north: '▲', east: '▶', south: '▼', west: '◀' }
const key = (x: number, y: number) => `${x},${y}`
const cellStyle = ({ x, y }: GmPoint) => ({ left: gmMapCells(x), top: gmMapCells(y) })

export function GmFootprintBody({ footprint, width, height, facing, children }: {
  footprint: GmFootprintDefinition; width: number; height: number; facing?: GmFacing; children?: ReactNode
}) {
  const cells = footprint.cells
  const filled = new Set(cells.map(({ x, y }) => key(x, y)))
  const cx = (width - 1) / 2
  const cy = (height - 1) / 2
  const centerRank = ({ x, y }: GmPoint) => Math.hypot(x - cx, y - cy)
  const center = cells.reduce((best, cell) => centerRank(cell) < centerRank(best) ? cell : best)
  const edgeRank = ({ x, y }: GmPoint) => {
    if (facing === 'north' || facing === 'south') return (facing === 'north' ? y : -y) * width + Math.abs(x - cx)
    return (facing === 'west' ? x : -x) * height + Math.abs(y - cy)
  }
  const front = facing && cells.reduce((best, cell) => edgeRank(cell) < edgeRank(best) ? cell : best)
  return <span className="gm-footprint-body" aria-hidden="true">
    {cells.map((cell) => {
      const { x, y } = cell
      return <span className="gm-footprint-cell" key={key(x, y)} data-x={x} data-y={y}
        data-top={!filled.has(key(x, y - 1)) || undefined} data-right={!filled.has(key(x + 1, y)) || undefined}
        data-bottom={!filled.has(key(x, y + 1)) || undefined} data-left={!filled.has(key(x - 1, y)) || undefined}
        style={cellStyle(cell)} />
    })}
    {children && <span className="gm-footprint-glyph" style={cellStyle(center)}>{children}</span>}
    {front && facing && <span className="gm-footprint-front" data-facing={facing} style={cellStyle(front)}>{direction[facing]}</span>}
  </span>
}
