import type { ReactNode } from 'react'
import type { GmFacing } from '@vagabond/domain/gm-facing'
import { gmFootprintFamilies } from '@vagabond/domain/gm-footprint'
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
  const center = children && cells.reduce((best, cell) => centerRank(cell) < centerRank(best) ? cell : best)
  const projection = ({ x, y }: GmPoint) => facing === 'north' ? -y : facing === 'south' ? y : facing === 'west' ? -x : x
  const leading = facing && Math.max(...cells.map(projection))
  const frontCells = facing ? cells.filter((cell) => projection(cell) === leading) : []
  const rounded = gmFootprintFamilies.some((family) => family === footprint.archetype)
  let front = frontCells.reduce<GmPoint | undefined>((best, cell) => !best || centerRank(cell) < centerRank(best) ? cell : best, undefined)
  if (rounded && front) {
    const axis = facing === 'north' || facing === 'south' ? 'x' : 'y'
    const edge = frontCells.map((cell) => cell[axis])
    front = { ...front, [axis]: (Math.min(...edge) + Math.max(...edge)) / 2 }
  }
  return <span className="gm-footprint-body" data-rounded={rounded || undefined} aria-hidden="true">
    {cells.map((cell) => {
      const { x, y } = cell
      return <span className="gm-footprint-cell" key={key(x, y)} data-x={x} data-y={y}
        data-front={facing && projection(cell) === leading ? facing : undefined}
        data-top={!filled.has(key(x, y - 1)) || undefined} data-right={!filled.has(key(x + 1, y)) || undefined}
        data-bottom={!filled.has(key(x, y + 1)) || undefined} data-left={!filled.has(key(x - 1, y)) || undefined}
        style={cellStyle(cell)} />
    })}
    {center && <span className="gm-footprint-health" style={cellStyle(center)}>{children}</span>}
    {front && facing && <span className="gm-footprint-front" data-facing={facing} style={cellStyle(front)}>{direction[facing]}</span>}
  </span>
}
