import { useLayoutEffect, useRef } from 'react'
import { fitMiniature } from './map-fit'
import { pixels } from './pixels'
import { creature, creatureCanvas } from './creatures'

export default function CreatureSprite({ id, east }: { id: string; east: boolean }) {
  const [width, height] = creatureCanvas(id)
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const brush = pixels(ctx)
    creature(brush, id)
    const bounds = brush.finish(east)
    if (ctx.canvas.closest('.gm-marker'))
      fitMiniature(ctx.canvas, bounds, east, { scale: width > height ? 0.98 : 0.95 })
  }, [id, east])
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={width}
      height={height}
      data-miniature={width === 96 || undefined}
      data-wide={width > height || undefined}
      className="pixel-sprite"
    />
  )
}
