import { useLayoutEffect, useState, type RefObject } from 'react'
import { GmMapArea } from './GmMapArea'
import type { GmArea } from './gm-map-geometry'
import type { Ground } from './GmRelief'
import type { GmPoint } from '@vagabond/domain/gm-grid'

// Never re-render the desk, run sight checks or publish half-completed
// gestures on pointer motion. Confirmation still uses the mechanical grid.
export function GmAimPreview({ grid, area, ground, pointAt, columns, rows }: {
  grid: RefObject<HTMLDivElement | null>
  area: Omit<GmArea,'origin'> & { origin?: GmPoint }
  ground: Ground
  pointAt: (event: PointerEvent) => GmPoint
  columns: number
  rows: number
}) {
  const [pointer, setPointer] = useState<GmPoint>()
  useLayoutEffect(() => {
    const viewport = grid.current?.parentElement
    if (!viewport) return
    let frame = 0
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const {x,y} = pointAt(event)
        setPointer({x:Math.min(columns-.001,Math.max(0,x)), y:Math.min(rows-.001,Math.max(0,y))})
      })
    }
    const leave = () => { cancelAnimationFrame(frame); setPointer(undefined) }
    viewport.addEventListener('pointermove', move)
    viewport.addEventListener('pointerdown', move)
    viewport.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('pointermove', move)
      viewport.removeEventListener('pointerdown', move)
      viewport.removeEventListener('pointerleave', leave)
    }
  }, [grid, pointAt, columns, rows])
  if (!pointer) return null
  const cell = {x:Math.floor(pointer.x), y:Math.floor(pointer.y)}
  const center = {x:pointer.x-.5, y:pointer.y-.5}
  const directed = area.tool === 'cone' || area.tool === 'line'
  const origin = directed ? area.origin : area.tool === 'cube' ? cell : center
  if (!origin) return null
  return <GmMapArea variant="preview" ground={ground} liftAt={directed ? origin : cell}
    area={{...area, origin, end:directed ? center : undefined}} />
}
