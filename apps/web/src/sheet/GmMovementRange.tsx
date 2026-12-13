
import { memo } from 'react'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmMapCells } from './gm-map-geometry'
import './gm-movement-range.css'

export const GmMovementRange = memo(function GmMovementRange({ cells }: { cells: readonly GmPoint[] }) {
  return <>{cells.map(({ x, y }) => <span className="gm-tactical-cell" data-tactical="movement" data-x={x} data-y={y}
    key={x + ',' + y} aria-hidden="true" style={{ left: gmMapCells(x), top: gmMapCells(y) }} />)}</>
})
