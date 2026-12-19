import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { GmMapArea } from './GmMapArea'
import type { GmArea } from './gm-map-geometry'
import type { Ground } from './GmRelief'
import type { GmPoint } from '@vagabond/domain/gm-grid'

// Never re-render the desk, run sight checks or publish half-completed
// gestures on pointer motion. Confirmation still uses the mechanical grid.
export function GmAimPreview({ grid, area, ground, pointAt, columns, rows, native }: {
  native?: boolean
  grid: RefObject<HTMLDivElement | null>
  area: Omit<GmArea,'origin'> & { origin?: GmPoint }
  ground: Ground
  pointAt: (event: PointerEvent) => GmPoint
  columns: number
  rows: number
}) {
  const [pointer, setPointer] = useState<GmPoint>()
  const last = useRef<PointerEvent | undefined>(undefined)
  const pointAtRef = useRef(pointAt)
  pointAtRef.current = pointAt
  const areaRef = useRef(area)
  areaRef.current = area
  useLayoutEffect(() => {
    const board = grid.current
    const viewport = board?.parentElement
    if (!board || !viewport) return
    let frame = 0
    const update = (point?: GmPoint) => {
      if (native) board.dispatchEvent(new CustomEvent('battlefield-aim',{detail:point && previewAt(areaRef.current,point)}))
      else setPointer(point)
    }
    const move = (event: PointerEvent) => {
      const sample = () => {
        const {x,y} = pointAtRef.current(event)
        update({x:Math.min(columns-.001,Math.max(0,x)), y:Math.min(rows-.001,Math.max(0,y))})
      }
      if (native) {
        last.current = event
        return sample()
      }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(sample)
    }
    const leave = () => { last.current = undefined; cancelAnimationFrame(frame); update() }
    if (native && last.current) move(last.current)
    viewport.addEventListener('pointermove', move)
    viewport.addEventListener('pointerdown', move)
    viewport.addEventListener('pointerleave', leave)
    viewport.addEventListener('pointercancel', leave)
    return () => {
      cancelAnimationFrame(frame)
      if (native) update()
      viewport.removeEventListener('pointermove', move)
      viewport.removeEventListener('pointerdown', move)
      viewport.removeEventListener('pointerleave', leave)
      viewport.removeEventListener('pointercancel', leave)
    }
  }, [grid, columns, rows, native, area.tool, area.origin?.x, area.origin?.y, area.steps, area.widthSteps, area.heightSteps, area.wall, area.sourceToken])
  const preview = !native && pointer && previewAt(area,pointer)
  return preview ? <GmMapArea variant="preview" ground={ground} {...preview} /> : null
}

function previewAt(area:Omit<GmArea,'origin'> & {origin?:GmPoint},pointer:GmPoint) {
  const cell = {x:Math.floor(pointer.x), y:Math.floor(pointer.y)}
  const center = {x:pointer.x-.5, y:pointer.y-.5}
  const directed = area.tool === 'cone' || area.tool === 'line'
  const origin = directed ? area.origin : area.tool === 'cube' ? cell : center
  if (!origin) return null
  return {liftAt:directed ? origin : cell,area:{...area,origin,end:directed ? center : undefined}}
}
