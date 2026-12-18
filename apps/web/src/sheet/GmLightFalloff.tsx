import { memo, useLayoutEffect, useRef } from 'react'
import { density, floorLightKey, paintLightFilm } from './gm-light-film'
import { plateFilm, type LitScene, type PlateCache, type Shift } from './gm-plate-film'
import { extent, marginX, marginY } from './gm-perimeter'

export const GmLightFalloff = memo(function GmLightFalloff(film: LitScene) {
  const ref = useRef<HTMLCanvasElement>(null)
  const painted = useRef<{ canvas: HTMLCanvasElement; key: string } | null>(null)
  // One reversible change (lamp on/off or previous scene). At the largest
  // supported grid with margins the two RGBA buffers total under 2.4 MiB.
  const rasters = useRef(new Map<string, { image: ImageData; plates: PlateCache }>())
  const { columns, rows, extended } = film
  const w = columns * density,
    h = rows * density
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const key = (extended ? 'extended:' : 'local:') + floorLightKey(film)
    if (painted.current?.canvas === ctx.canvas && painted.current.key === key) return
    const cache = rasters.current
    let entry = cache.get(key)
    if (entry) cache.delete(key)
    else {
      const image = ctx.createImageData(ctx.canvas.width, ctx.canvas.height)
      paintLightFilm(film, image.data, extended ? marginX : 0, extended ? marginY : 0)
      entry = { image, plates: new Map() }
      if (cache.size === 2) cache.delete(cache.keys().next().value!)
    }
    cache.set(key, entry)
    ctx.putImageData(entry.image, 0, 0)
    painted.current = { canvas: ctx.canvas, key }
  }, [film, w, h, extended])
  // Animate both the receivers and the source. Only moving lamps affect the floor.
  // Read the same animation clock as the marker, never mutate the cached endpoint.
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext('2d')
    const grid = ctx?.canvas.closest('.gm-grid')
    const entry = painted.current && rasters.current.get(painted.current.key)
    if (!ctx || !grid || !entry) return
    const { image: endpoint, plates: platesById } = entry
    type Trip = {
      id: number
      samples: ReturnType<typeof import('./gm-travel').travelFrames>['samples']
      animation: Animation
    }
    const moving = new Map<number, Trip>()
    let frame = 0,
      last = -Infinity
    let plates = plateFilm(grid, film, platesById)
    let layout = 0
    const refresh = (event: Event) => {
      if (layout || (event.type === 'load' && !(event.target instanceof HTMLImageElement))) return
      layout = requestAnimationFrame(() => {
        layout = 0
        if (!moving.size) plates = plateFilm(grid, film, platesById)
      })
    }
    grid.addEventListener('load', refresh, true)
    grid.addEventListener('gm-ink', refresh)
    let dirty = false
    let lastMotion = new Map<number, Shift>()
    const tick = (now: number) => {
      frame = 0
      if (now - last >= 64) {
        const motion = new Map<number, Shift>()
        for (const [id, trip] of moving) {
          const t = trip.animation.effect?.getComputedTiming().progress
          if (t == null || t === 1) {
            moving.delete(id)
            continue
          }
          const { samples } = trip
          const i = Math.max(
            1,
            samples.findIndex((s) => s.offset >= t),
          )
          const a = samples[i - 1],
            b = samples[i],
            k = (t - a.offset) / (b.offset - a.offset || 1)
          motion.set(id, {
            x: a.x + (b.x - a.x) * k,
            y: a.worldY + (b.worldY - a.worldY) * k,
            projected: (a.y + (b.y - a.y) * k) / film.ground.pitch,
          })
        }
        if (
          motion.size &&
          motion.size === lastMotion.size &&
          [...motion].every(([id, d]) => {
            const prev = lastMotion.get(id)
            return prev && prev.x === d.x && prev.y === d.y && prev.projected === d.projected
          })
        ) {
          frame = requestAnimationFrame(tick)
          return
        }
        lastMotion = motion
        plates(motion)
        if (dirty) ctx.putImageData(endpoint, 0, 0)
        dirty = false
        if (!moving.size) return
        const offsets = new Map(film.offsets)
        const mx = extended ? marginX : 0,
          my = extended ? marginY : 0
        let x = endpoint.width,
          y = endpoint.height,
          right = 0,
          bottom = 0
        const lights = film.lights?.map((lamp) => {
          const delta = motion.get(lamp.id)
          if (!delta) return lamp
          const point = offsets.get(lamp.index)
          if (point) offsets.set(lamp.index, { x: point.x + delta.x, y: point.y + delta.projected })
          const next = { ...lamp, x: lamp.x + delta.x, y: lamp.y + delta.y }
          for (const pos of [lamp, next]) {
            const r = lamp.radius + 1.6
            x = Math.min(x, Math.floor((pos.x + mx - r) * density))
            y = Math.min(y, Math.floor((pos.y + my - r) * density))
            right = Math.max(right, Math.ceil((pos.x + mx + r) * density))
            bottom = Math.max(bottom, Math.ceil((pos.y + my + r) * density))
          }
          return next
        })
        if (right && bottom) {
          x = Math.max(0, x)
          y = Math.max(0, y)
          const width = Math.min(right, endpoint.width) - x,
            height = Math.min(bottom, endpoint.height) - y
          const scratch = ctx.createImageData(width, height)
          paintLightFilm({ ...film, lights, offsets }, scratch.data, mx, my, { x, y, width, height })
          ctx.putImageData(scratch, x, y)
          dirty = true
        }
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
      grid.removeEventListener('load', refresh, true)
      grid.removeEventListener('gm-ink', refresh)
      cancelAnimationFrame(layout)
      grid.removeEventListener('gm-light-trip', start)
      cancelAnimationFrame(frame)
      if (moving.size) {
        plates(new Map())
        ctx.putImageData(endpoint, 0, 0)
      }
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
        <canvas
          ref={ref}
          className="gm-light-falloff"
          width={area.width * density}
          height={area.height * density}
        />
      </foreignObject>
    </svg>
  )
})
