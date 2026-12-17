import type { CombatEffect, SpatialEffect, WeaponFlight } from '@vagabond/domain/gm-combat-effect'
import { weaponCanvas, weaponGlow } from '../art/weapon-light'
import { projectedGround, tempo } from './gm-travel'
export { tempo } from './gm-travel'

type Center = { x: number; y: number; size: number; marker: HTMLElement; material?: string }
type Kind = CombatEffect['damageType']
const ink = (type: Kind) => weaponGlow(type === 'untyped' ? 'blunt' : type)

const unit = (grid: HTMLElement) => parseFloat(grid.style.getPropertyValue('--gm-cell')) || 40
const tint: Record<Kind, string> = {
  fire: '#fff091',
  cold: '#d4ffff',
  acid: '#e9ff9d',
  shock: '#fff1ff',
  magic: '#fac5ff',
  poison: '#91ffe1',
  blunt: '#eab883',
  pierce: '#edfcff',
  slash: '#f2faff',
  untyped: '#ecd9bb',
}

function transient(grid: HTMLElement, node: HTMLElement, ms: number) {
  node.setAttribute('aria-hidden', 'true')
  node.dataset.transient = 'true'
  const peers = grid.querySelectorAll('[data-transient]')
  if (peers.length >= 72) peers[0].remove()
  grid.append(node)
  window.setTimeout(() => node.remove(), ms + 60)
}

export function throwPlate(grid: HTMLElement, flight: WeaponFlight, a: Center, b: Center, miss: boolean) {
  const east = b.x >= a.x,
    blade = weaponCanvas(flight.prop, flight.element, east)
  if (!blade) return 0
  const factor = tempo(grid),
    cell = unit(grid)
  // The unmirrored painting holds its right-hand prop on the viewer's left.
  // Token facing and the pane's actual reflected pose can differ.
  const mirrored = a.marker.querySelector('canvas.pixel-sprite')?.getAttribute('data-mirrored') === 'true'
  const side = (flight.hand === 'left' ? 1 : -1) * (mirrored ? -1 : 1)
  const x = a.x + side * a.size * 0.39,
    y = a.y + a.size * 0.1
  const dx = b.x - x,
    dy = b.y - y - (miss ? b.size * 0.62 : 0)
  const distance = Math.hypot(dx, dy)
  const travel = Math.min(500, 180 + (distance / cell) * 37) * factor
  const release = 126 * factor
  const hit = travel + release
  const duration = hit + (flight.returning ? travel + 88 * factor : 0)
  const width = Math.max(9, Math.min(cell * 0.86, (cell * blade.width) / 70))
  const angle = Math.atan2(dy, dx) + (east ? 0.33 : 0.67) * Math.PI
  const spin = ['knife', 'spear'].includes(flight.prop) ? 0 : Math.PI * 2
  blade.className = 'gm-projectile'
  blade.dataset.prop = flight.prop
  blade.dataset.hand = flight.hand
  blade.dataset.returning = String(flight.returning)
  if (flight.element) blade.dataset.element = flight.element
  Object.assign(blade.style, {
    left: x + 'px',
    top: y + 'px',
    width: width + 'px',
    filter: flight.element ? 'drop-shadow(0 0 3px ' + ink(flight.element) + ')' : 'none',
  })
  const pose = (t: number, p: number, lift: number, turn: number, opacity = 1) => ({
    offset: t / duration,
    opacity,
    transform: 'translate(' + dx * p + 'px,' + (dy * p - cell * lift) + 'px) rotate(' + (angle + turn) + 'rad)',
  })
  const frames = [
    pose(0, 0, 0, 0, flight.returning ? 0 : 1),
    pose(release * 0.96, 0, 0.09, 0, flight.returning ? 0 : 1),
    pose(release, 0, 0.09, 0),
    pose(release + travel * 0.5, 0.5, 0.49, spin * 0.5),
    pose(hit, 1, 0, spin),
  ]
  if (flight.returning)
    frames.push(
      pose(duration - travel, 1, 0, spin),
      pose(duration - travel * 0.5, 0.5, -0.17, spin * 0.5),
      pose(duration, 0, 0, 0),
    )
  transient(grid, blade, duration)
  blade.animate(frames, { duration }).onfinish = () => blade.remove()
  if (flight.returning)
    window.setTimeout(() => {
      if (blade.isConnected)
        a.marker.dispatchEvent(new CustomEvent('gm-release', { detail: { ...flight, duration: duration - release } }))
    }, release)
  return hit
}

// Use one world-space wave. The stencil is made once from the cells that
// the range tool actually selected, with the same elevation as its overlay.
export function spread(grid: HTMLElement, field: SpatialEffect, type: Kind, actor: number) {
  const ground = projectedGround.get(grid)
  if (!ground) return
  const { shape, cells, origin } = field
  const pitch = ground.pitch
  const points = cells.map((p) => ({ x: p.x, y: p.y - ground.shift(p) }))
  const minX = Math.min(...points.map((p) => p.x)),
    minY = Math.floor(Math.min(...points.map((p) => p.y)))
  const w = Math.max(...points.map((p) => p.x)) - minX + 1,
    h = Math.ceil(Math.max(...points.map((p) => p.y))) - minY + 1
  const q = Math.min(20, Math.floor(640 / Math.max(w, h)))
  const canvas = document.createElement('canvas')
  canvas.className = 'gm-wave'
  canvas.dataset.shape = shape
  canvas.dataset.cells = String(cells.length)
  canvas.dataset.hit = type
  canvas.width = q * w
  canvas.height = q * h
  const ctx = canvas.getContext('2d')!
  const x0 = (origin.x + 0.5 - minX) * q,
    y0 = (origin.y + 0.5 - ground.shift(origin) - minY) * q
  const cell = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'
  Object.assign(canvas.style, { left: cell(minX), top: cell(minY * pitch), width: cell(w), height: cell(h * pitch) })
  const factor = tempo(grid)
  const expansion = (shape === 'line' ? 302 : shape === 'cone' ? 385 : shape === 'wall' ? 360 : 456) * factor
  const peak = 222 * factor,
    duration = expansion + peak + (type === 'shock' ? 473 : 725) * factor
  let radius = 1
  ctx.beginPath()
  for (const p of points) {
    const x = (p.x - minX) * q,
      y = Math.round((p.y - minY) * q)
    ctx.rect(x, y, q, q)
    radius = Math.max(radius, Math.hypot(x + q * 0.5 - x0, y + q * 0.5 - y0) + q * 0.63)
  }
  ctx.clip()
  const color = ink(type)
  const line = shape === 'line' || shape === 'cone'
  const center = points.reduce((best, p) =>
    Math.hypot(p.x - origin.x, p.y - origin.y) > Math.hypot(best.x - origin.x, best.y - origin.y) ? p : best,
  )
  const axis = line
    ? Math.atan2(
        points.reduce((n, p) => n + p.y + 0.5 - minY - y0 / q, 0),
        points.reduce((n, p) => n + p.x - origin.x, 0),
      )
    : 0
  const length = Math.hypot(center.x - origin.x, center.y - origin.y) * q + q
  const draw = (u: number) => {
    const pct = Math.min(1, u)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const extent = Math.max(1, pct * (line ? length : radius))
    ctx.fillStyle = color + '3a'
    if (pct > 0.84) {
      ctx.globalAlpha = (pct - 0.84) / 0.16
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1
    }
    const wash = line
      ? ctx.createLinearGradient(x0, y0, x0 + Math.cos(axis) * extent, y0 + Math.sin(axis) * extent)
      : ctx.createRadialGradient(x0, y0, 0, x0, y0, extent)
    wash.addColorStop(0, color + '68')
    wash.addColorStop(0.64, color + '98')
    wash.addColorStop(0.89, tint[type] + '86')
    wash.addColorStop(0.96, color + '9c')
    wash.addColorStop(1, color + '00')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = tint[type]
    // Broken contours interrupt the edge. Restrict each elemental mark to
    // the same coverage path as the main wash.
    const sparks = Math.min(110, Math.max(14, Math.ceil(radius * 2)))
    for (let i = 0; i < sparks; i++) {
      const n = (Math.imul(i + 7, 1738517) >>> 3) % 997
      const angle = n * 2.399
      const r = extent * (0.5 + (n % 49) * 0.01)
      const x = Math.round(x0 + Math.cos(angle) * r),
        y = Math.round(y0 + Math.sin(angle) * r)
      if (line && Math.abs(Math.cos(axis) * (x - x0) + Math.sin(axis) * (y - y0)) > extent) continue
      ctx.fillStyle = n % 3 ? color : tint[type]
      if (type === 'fire') {
        const flame = 2 + Math.floor((n % 11) * (0.32 + 0.68 * pct))
        ctx.fillRect(x - 2, y - flame / 2, 4, flame)
        ctx.fillRect(x, y - flame, 2, flame)
        ctx.fillStyle = '#ffefa8'
        ctx.fillRect(x - 1, y, 2, 3)
      } else if (type === 'cold') {
        ctx.fillRect(x - 3, y, 7, 1)
        ctx.fillRect(x, y - 3, 1, 7)
        ctx.fillRect(x - 2, y - 2, 2, 2)
      } else if (type === 'acid' || type === 'poison') {
        ctx.fillRect(x - 2, y, 4, 2)
        ctx.fillRect(x - 1, y - 1, 2, 4)
        ctx.fillStyle = '#dbffb2'
        ctx.fillRect(x - 1, y - 1, 1, 1)
      } else if (type !== 'shock') ctx.fillRect(x, y, 2, 2)
    }
    if (type === 'shock') {
      for (let arm = 0; arm < (line ? 3 : 8); arm++) {
        const theta = line ? axis : arm * Math.PI * 0.25
        ctx.strokeStyle = arm % 2 ? '#eeefff' : '#a390ff'
        ctx.lineWidth = arm === 0 ? 2 : 1
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        for (let i = 1; i <= 16; i++) {
          const r = (i * extent) / 16
          const jitter = Math.sin(arm * 17 + i * 3.7) * q * 0.36
          ctx.lineTo(
            x0 + Math.cos(theta) * r - Math.sin(theta) * jitter,
            y0 + Math.sin(theta) * r + Math.cos(theta) * jitter,
          )
        }
        ctx.stroke()
      }
    }
    // A wall has a continuous luminous crest along its length.
    if (shape === 'wall') {
      ctx.globalAlpha = 0.72 * pct
      ctx.fillStyle = tint[type]
      for (const { x, y } of points) ctx.fillRect((x - minX) * q, (y - minY + 0.36) * q, q, q * 0.42)
      ctx.globalAlpha = 1
    }
  }
  const start = performance.now()
  let last = -40
  const frame = (now: number) => {
    if (!canvas.isConnected) return
    const elapsed = now - start
    if (elapsed - last >= 30 || elapsed >= expansion) {
      draw(Math.min(1, elapsed / expansion))
      last = elapsed
    }
    if (elapsed < expansion) requestAnimationFrame(frame)
  }
  transient(grid, canvas, duration)
  requestAnimationFrame(frame)
  canvas.animate(
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 0.93, offset: (expansion + peak) / duration },
      { opacity: 0 },
    ],
    { duration, fill: 'forwards' },
  )
  if (actor && shape === 'aura') canvas.dataset.aura = String(actor)
  if (type === 'acid' || type === 'cold') {
    // Keep an irregular trace after the energy has gone. This inexpensive
    // second plane is static and shares the same clipped footprint.
    const film = document.createElement('canvas')
    film.className = 'gm-trace'
    film.style.cssText = canvas.style.cssText
    film.width = canvas.width
    film.height = canvas.height
    const f = film.getContext('2d')!
    f.fillStyle = type === 'acid' ? '#95b43e' : '#c6f7ff'
    for (const p of points) {
      const x = (p.x - minX) * q,
        y = (p.y - minY) * q
      for (let i = 1; i < 5; i++) {
        const a = Math.floor(x + (Math.abs(x * 137 + y * 47 + i * 151) % (q * 0.7)))
        const b = Math.floor(y + (Math.abs(y * 39 + x * 17 + i * 103) % (q * 0.7)))
        f.fillRect(a, b, q * 0.27, 2)
        if (type === 'cold') f.fillRect(a + 2, b - 2, 1, 6)
      }
    }
    transient(grid, film, duration + 980 * factor)
    film.animate([{ opacity: 0 }, { opacity: 0.49, offset: 0.29 }, { opacity: 0.32, offset: 0.65 }, { opacity: 0 }], {
      duration: duration + 980 * factor,
      fill: 'both',
    })
  }
}

export function residue(grid: HTMLElement, target: Center, type: Kind, delay: number, remote: boolean) {
  if (!['cold', 'acid', 'fire', 'shock', 'blunt'].includes(type) && !remote) return
  if (type === 'blunt' && ['water', 'ice', 'snow'].includes(target.material ?? '')) return
  const trace = document.createElement('i')
  trace.className = 'gm-residue'
  trace.dataset.hit = type
  if (remote) trace.dataset.remote = 'true'
  trace.style.setProperty('--ink', ink(type))
  const { x, y, size } = target
  Object.assign(trace.style, { left: x + 'px', top: y + size * 0.51 + 'px', width: size * 1.72 + 'px' })
  const duration = (type === 'cold' || type === 'acid' ? 1780 : type === 'shock' ? 530 : 780) * tempo(grid)
  transient(grid, trace, duration + delay)
  trace.animate(
    [
      { opacity: 0, scale: '.45' },
      { opacity: 0.87, scale: '1', offset: 0.19 },
      { opacity: 0.48, offset: 0.55 },
      { opacity: 0, scale: '1.15' },
    ],
    { duration, delay, fill: 'both' },
  )
}
