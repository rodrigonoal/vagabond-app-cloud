import { memo, useLayoutEffect, useRef } from 'react'
import { density, floorLightKey, paintLightFilm } from './gm-light-film'
import type { Film } from './gm-light-film'
import { extent, marginX, marginY } from './gm-perimeter'

export const GmLightFalloff = memo(function GmLightFalloff(film: Film & { extended?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const painted = useRef<{ canvas: HTMLCanvasElement; key: string } | null>(null)
  // One reversible change (lamp on/off or previous scene). At the largest
  // supported grid with margins the two RGBA buffers total under 2.4 MiB.
  const rasters = useRef(new Map<string, ImageData>())
  const { columns, rows, extended } = film
  const w = columns * density,
    h = rows * density
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const key = (extended ? 'extended:' : 'local:') + floorLightKey(film)
    if (painted.current?.canvas === ctx.canvas && painted.current.key === key) return
    const cache = rasters.current
    let image = cache.get(key)
    if (image) cache.delete(key)
    else {
      image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
      paintLightFilm(film, image.data, extended ? marginX : 0, extended ? marginY : 0)
      if (cache.size === 2) cache.delete(cache.keys().next().value!)
    }
    cache.set(key, image)
    ctx.putImageData(image, 0, 0)
    painted.current = { canvas: ctx.canvas, key }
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
