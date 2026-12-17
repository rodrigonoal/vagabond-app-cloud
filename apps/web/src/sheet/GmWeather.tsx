import { memo, useLayoutEffect, useRef } from 'react'
import type { GmEncounter } from '@vagabond/domain/gm-table'

// The SVG can bleed into the scenery without enlarging the scrollable floor.
// Only the shelter mask uses world coordinates. No animation redraws the map.
export const GmWeather = memo(function GmWeather({
  weather,
  columns,
  rows,
}: {
  weather?: GmEncounter['weather']
  columns: number
  rows: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { snow, rain, fog, sheltered } = weather ?? {}
  useLayoutEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    const grid = canvas?.closest<HTMLElement>('.gm-grid')
    const view = grid?.closest<HTMLElement>('.gm-map-scroll,.gm-public-viewport')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !host || !grid || !view || !ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      last = -100,
      w = 0,
      h = 0,
      mask: Path2D | undefined
    let seed = 21771
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const dust = Array.from({ length: 1800 }, () => ({ x: rng(), y: rng(), z: rng() }))
    const vapor = document.createElement('canvas')
    if (fog) {
      vapor.width = 320
      vapor.height = 160
      const c = vapor.getContext('2d')!
      for (let i = 0; i < 36; i++) {
        const x = 60 + 200 * rng(),
          y = 52 + 56 * rng(),
          radius = 24 + 28 * rng()
        const cloud = c.createRadialGradient(x, y, 0, x, y, radius)
        cloud.addColorStop(0, 'rgba(226,237,251,.12)')
        cloud.addColorStop(1, 'rgba(175,200,226,0)')
        c.fillStyle = cloud
        c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
      }
    }
    const draw = (now: number) => {
      if (!motion.matches) frame = requestAnimationFrame(draw)
      if (now - last < (snow || rain ? 40 : 85) && !motion.matches) return
      last = now
      const t = motion.matches ? 0 : now / 1000
      ctx.clearRect(0, 0, w, h)
      if (fog) {
        ctx.globalAlpha = 0.28
        for (let i = 0; i < 21; i++) {
          const { x, y, z } = dust[i]
          const width = w * (0.46 + 0.64 * z),
            height = h * (0.26 + 0.41 * z)
          const left = ((x + t * (0.006 + 0.008 * z)) % 1) * w - width * 0.5
          const top = (y + 0.05 * Math.sin(t * 0.16 + i)) * h - height * 0.5
          ctx.drawImage(vapor, left, top, width, height)
          if (left < 0) ctx.drawImage(vapor, left + w, top, width, height)
          if (left + width > w) ctx.drawImage(vapor, left - w, top, width, height)
        }
      }
      if (!snow && !rain) return
      ctx.save()
      if (mask) ctx.clip(mask, 'evenodd')
      const count = Math.min(dust.length, Math.max(64, Math.ceil((w * h) / 1550)))
      ctx.fillStyle = '#f8fdff'
      ctx.strokeStyle = '#d5ecff'
      for (let i = 0; i < count; i++) {
        const p = dust[i]
        if (snow) {
          const speed = 18 + p.z * 39
          const x = ((p.x * w + speed * 0.28 * t + Math.sin(t * 1.35 + p.y * 17) * speed * 0.18 + w) % (w + 8)) - 4
          const y = ((p.y * h + t * speed) % (h + 8)) - 4
          ctx.globalAlpha = 0.42 + p.z * 0.51
          ctx.beginPath()
          ctx.arc(x, y, 0.62 + p.z * p.z * 1.53, 0, 2 * Math.PI)
          ctx.fill()
        }
        if (rain) {
          const speed = 290 + p.z * 192
          const x = ((p.y * w + speed * 0.16 * t) % (w + 10)) - 5
          const y = ((p.x * h + t * speed) % (h + 32)) - 16
          const length = 6 + p.z * 9
          ctx.globalAlpha = 0.18 + p.z * 0.27
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + 0.16 * length, y + length)
          ctx.stroke()
        }
      }
      ctx.restore()
    }
    const start = () => {
      cancelAnimationFrame(frame)
      last = -100
      draw(performance.now())
    }
    const sync = () => {
      const v = view.getBoundingClientRect(),
        g = grid.getBoundingClientRect()
      const x = v.left + view.clientLeft - g.left,
        y = v.top + view.clientTop - g.top
      host.setAttribute('x', String(x))
      host.setAttribute('y', String(y))
      const resize = w !== view.clientWidth || h !== view.clientHeight
      if (resize) {
        w = view.clientWidth
        h = view.clientHeight
        host.setAttribute('width', String(w))
        host.setAttribute('height', String(h))
        const scale = Math.min(1, 1920 / Math.max(w, h))
        canvas.width = Math.ceil(w * scale)
        canvas.height = Math.ceil(h * scale)
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
      }
      if (sheltered?.length) {
        const dx = g.width / columns,
          dy = g.height / rows
        mask = new Path2D()
        mask.rect(-1, -1, w + 2, h + 2)
        for (const cell of sheltered) mask.rect(cell.x * dx - x, cell.y * dy - y, dx, dy)
      }
      if (resize || mask) start()
    }
    const observer = new ResizeObserver(sync)
    observer.observe(view)
    observer.observe(grid)
    view.addEventListener('scroll', sync, { passive: true })
    motion.addEventListener('change', start)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      view.removeEventListener('scroll', sync)
      motion.removeEventListener('change', start)
    }
  }, [snow, rain, fog, sheltered, columns, rows])
  if (!snow && !rain && !fog) return null
  return (
    <svg
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
        zIndex: 9000,
        pointerEvents: 'none',
      }}
    >
      <foreignObject>
        <canvas
          ref={ref}
          className="gm-weather"
          data-snow={snow || undefined}
          data-rain={rain || undefined}
          data-fog={fog || undefined}
          style={{ display: 'block', width: '100%', height: '100%' }}
        />
      </foreignObject>
    </svg>
  )
})
