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
  // Composite a moving natural emitter into the low-resolution floor film.
  // Read the same animation clock as the marker, never mutate the cached endpoint.
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    const grid = ctx?.canvas.closest('.gm-grid')
    const endpoint = painted.current && rasters.current.get(painted.current.key)
    if (!ctx || !grid || !endpoint || !grid.querySelector('[data-creature-light]')) return
    type Trip = {
      id: number
      samples: ReturnType<typeof import('./gm-travel').travelFrames>['samples']
      animation: Animation
    }
    const moving = new Map<number, Trip>()
    let frame = 0,
      last = -Infinity
    const scratch = ctx.createImageData(endpoint.width, endpoint.height)
    const tick = (now: number) => {
      frame = 0
      if (now - last >= 72) {
        const offsets = new Map(film.offsets)
        const lights = film.lights?.map((lamp) => {
          const trip = moving.get(lamp.id)
          if (!trip) return lamp
          const t = trip.animation.effect?.getComputedTiming().progress
          if (t == null || t === 1) {
            moving.delete(lamp.id)
            return lamp
          }
          const { samples } = trip
          const i = Math.max(
            1,
            samples.findIndex((s) => s.offset >= t),
          )
          const a = samples[i - 1],
            b = samples[i],
            k = (t - a.offset) / (b.offset - a.offset || 1)
          const dx = a.x + (b.x - a.x) * k,
            dy = (a.y + (b.y - a.y) * k) / film.ground.pitch
          const p = offsets.get(lamp.index)
          if (p) offsets.set(lamp.index, { x: p.x + dx, y: p.y + dy })
          return { ...lamp, x: lamp.x + dx, y: lamp.y + dy }
        })
        if (!moving.size) {
          ctx.putImageData(endpoint, 0, 0)
          return
        }
        scratch.data.fill(0)
        paintLightFilm({ ...film, lights, offsets }, scratch.data, extended ? marginX : 0, extended ? marginY : 0)
        ctx.putImageData(scratch, 0, 0)
        last = now
      }
      frame = requestAnimationFrame(tick)
    }
    const start = (event: Event) => {
      const trip = (event as CustomEvent<Trip>).detail
      moving.set(trip.id, trip)
      if (!frame) tick(performance.now())
    }
    grid.addEventListener('gm-light-trip', start)
    return () => {
      grid.removeEventListener('gm-light-trip', start)
      cancelAnimationFrame(frame)
      if (moving.size) ctx.putImageData(endpoint, 0, 0)
    }
  }, [film, extended])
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
