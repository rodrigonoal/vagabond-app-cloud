import { memo, useLayoutEffect, useRef } from 'react'
import { density, paintLightFilm } from './gm-light-film'
import type { Film } from './gm-light-film'
import { extent, marginX, marginY } from './gm-perimeter'

export const GmLightFalloff = memo(function GmLightFalloff(film: Film & { extended?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { columns, rows, extended } = film
  const w = columns * density,
    h = rows * density
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
    paintLightFilm(film, image.data, extended ? marginX : 0, extended ? marginY : 0)
    ctx.putImageData(image, 0, 0)
  }, [film, w, h, extended])
  if (!extended) return <canvas aria-hidden="true" ref={ref} className="gm-light-falloff" width={w} height={h} />
  const area = extent(columns, rows)
  return (
    <svg
      aria-hidden="true"
      className="gm-light-apron"
      viewBox={'0 0 ' + columns + ' ' + rows}
      preserveAspectRatio="none"
    >
      <foreignObject {...area}>
        <canvas ref={ref} className="gm-light-falloff" width={area.width * density} height={area.height * density} />
      </foreignObject>
    </svg>
  )
})
