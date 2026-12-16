import { memo, useLayoutEffect, useRef } from 'react'
import { density, paintLightFilm } from './gm-light-film'
import type { Film } from './gm-light-film'

export const GmLightFalloff = memo(function GmLightFalloff(film: Film) {
  const ref = useRef<HTMLCanvasElement>(null)
  const w = film.columns * density,
    h = film.rows * density
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(w, h)
    paintLightFilm(film, image.data)
    ctx.putImageData(image, 0, 0)
  }, [film, w, h])
  return <canvas aria-hidden="true" ref={ref} className="gm-light-falloff" width={w} height={h} />
})
