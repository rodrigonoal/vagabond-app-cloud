import type { CombatEffect, SpatialEffect } from '@vagabond/domain/gm-combat-effect'
import sheet from '../assets/combat-vfx.png'
import { sceneDepth } from './gm-environment'
import { wavePlan } from './gm-wave'
import { transient, unit } from './gm-living'
import { projectedGround, tempo } from './gm-travel'

type Kind = CombatEffect['damageType']
export const rhythm = {
  slash: 460,
  blunt: 520,
  pierce: 410,
  fire: 810,
  acid: 870,
  shock: 660,
  cold: 805,
  poison: 770,
  magic: 740,
  untyped: 485,
} satisfies Record<Kind, number>

const feedbackRow = 10
const rows = { fire: 0, shock: 1, cold: 2, acid: 3, slash: 4, blunt: 5, pierce: 6, poison: 7, magic: 8, untyped: 9 }
const cuts: Record<Kind, number[]> = {
  fire: [75, 155, 255, 410, 590],
  shock: [66, 112, 185, 267, 395],
  cold: [80, 160, 287, 493, 645],
  acid: [112, 200, 320, 468, 638],
  slash: [46, 93, 135, 205, 296],
  blunt: [65, 117, 166, 240, 345],
  pierce: [52, 96, 132, 215, 298],
  poison: [100, 185, 298, 423, 566],
  magic: [78, 151, 248, 367, 518],
  untyped: [62, 110, 153, 242, 320],
}
const atlas = typeof Image === 'undefined' ? undefined : new Image()
if (atlas) atlas.src = sheet
function frame(type: Kind, elapsed: number) {
  const k = cuts[type].findIndex((t) => elapsed < t)
  return k < 0 ? 5 : k
}

// Step through complete cels. Never interpolate colors or stretch a still to
// simulate the missing frames of a moving silhouette.
function animator(canvas: HTMLCanvasElement, duration: number, delay = 0, beats?: number[]) {
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const stamp = (
    row: number,
    index: number,
    x: number,
    y: number,
    w: number,
    h = w,
    angle = 0,
    mirror = false,
    alpha = 1,
  ) => {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    if (angle) ctx.rotate(angle)
    if (mirror) ctx.scale(-1, 1)
    ctx.globalAlpha = alpha
    ctx.drawImage(
      atlas!,
      index * 96,
      row * 96,
      96,
      96,
      -Math.round(w / 2),
      -Math.round(h / 2),
      Math.round(w),
      Math.round(h),
    )
    ctx.restore()
  }
  return (paint: (progress: number, draw: typeof stamp) => void) => {
    const start = performance.now() + delay
    let last = -50,
      beat = 0
    const tick = (now: number) => {
      if (!canvas.isConnected) return
      const elapsed = now - start
      if (elapsed >= duration) {
        canvas.remove()
        return
      }
      if (elapsed >= 0 && elapsed - last >= 32 && atlas?.naturalWidth && (!beats || elapsed >= beats[beat])) {
        if (beats) while (beat < beats.length && elapsed >= beats[beat]) beat++
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        paint(elapsed / duration, stamp)
        last = elapsed
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
}

export function strike(element: HTMLElement, event: CombatEffect, angle: number, delay: number, duration: number) {
  const canvas = element.appendChild(document.createElement('canvas'))
  canvas.width = canvas.height = 144
  const { damageType: type, result } = event
  const response = { miss: 0, resist: 1, weak: 2, immune: 3, absorb: 4, damage: -1, contact: -1 }[result]
  const beats =
    response < 0 && type !== 'acid' ? [0, ...cuts[type]].map((t) => (duration * t) / rhythm[type]) : undefined
  animator(
    canvas,
    duration,
    delay,
    beats,
  )((p, draw) => {
    const slot = frame(type, p * rhythm[type])
    const tilt = ['pierce', 'slash', 'shock'].includes(type) ? angle : 0
    const guarded = result === 'immune' || result === 'resist'
    const scale =
      (type === 'poison' || type === 'magic' ? 0.81 : 1) *
      (result === 'absorb' ? 1 - p : guarded ? 0.68 : result === 'weak' ? 1.1 : 1) *
      (event.delivery === 'wave' ? 0.71 : 1)
    const upright = type === 'fire' || type === 'acid' || type === 'cold'
    const shift = type === 'pierce' ? (slot - 2) * 9 : upright ? -31 : type === 'poison' || type === 'magic' ? -20 : 0
    if (result !== 'miss' && (!guarded || p < 0.52)) {
      const y = type === 'acid' && slot === 0 ? 36 + p * 155 : upright ? 84 : 72
      draw(
        rows[type],
        slot,
        72 + shift * Math.cos(angle),
        y + (upright ? shift * 0.4 : shift) * Math.sin(angle),
        (upright ? 84 : 102) * scale,
        (upright ? 84 : 102) * scale,
        tilt,
      )
    }
    if (response >= 0 && p > 0.08) {
      const x = result === 'miss' ? 38 + p * 69 : 93
      const badge = p > 0.78 && result === 'weak' ? 7 : p > 0.76 && result === 'absorb' ? 8 : response
      draw(feedbackRow, badge, x, result === 'miss' ? 33 : 40, result === 'miss' ? 85 : 63)
    }
  })
}

const lights = { fire: '#ff8b23', shock: '#8d8aff', cold: '#68cdff' }
// The light pass is independent of the ink. Paint once, then let the
// compositor pulse the reflected light underneath the cels.
function flash(
  grid: HTMLElement,
  canvas: HTMLCanvasElement,
  layout: ReturnType<typeof wavePlan>,
  type: keyof typeof lights,
  q: number,
  factor: number,
) {
  const light = document.createElement('canvas')
  light.className = 'gm-flash'
  light.style.cssText = canvas.style.cssText
  light.width = Math.ceil(canvas.width / 4)
  light.height = Math.ceil(canvas.height / 4)
  const ctx = light.getContext('2d')!
  const { left, top, plan, spans, line } = layout
  const sources = line ? spans : plan.filter((c) => c.primary)
  for (const point of sources) {
    const x = ((point.x - left) * q) / 4,
      y = ((point.y - top - 0.43) * q) / 4,
      r = (q * (line ? 2.1 : 3.1)) / 4
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, lights[type])
    light.addColorStop(1, lights[type] + '00')
    ctx.fillStyle = light
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const duration = (type === 'shock' ? 398 : 690) * factor
  const peak = type === 'cold' ? 0.24 : 0.63
  transient(grid, light, duration)
  light.animate(
    { opacity: type === 'shock' ? [0, 0, peak, 0.12, 0.43, 0, 0] : [0, 0.05, peak, peak * 0.65, 0] },
    { duration, fill: 'both' },
  )
}

function suspendGuide(grid: HTMLElement, { origin, shape }: SpatialEffect, duration: number) {
  const tool = shape === 'wall' ? 'line' : shape
  const guide = '.gm-map-area[data-cast="' + tool + ',' + origin.x + ',' + origin.y + '"]'
  for (const layer of grid.querySelectorAll(guide)) {
    layer.animate([{ opacity: 0 }, { opacity: 0, offset: 0.91 }, {}], { duration })
  }
}

export function spread(grid: HTMLElement, field: SpatialEffect, type: Kind, actor: number) {
  const ground = projectedGround.get(grid)
  if (!ground || !field.cells.length) return
  const layout = wavePlan(field, ground)
  const { left, top, width, height, plan, spans, aura, line, angle } = layout
  const q = Math.min(
    75,
    Math.max(22, unit(grid) * 1.2),
    1200 / Math.max(width, height),
    Math.sqrt(600000 / (width * height)),
  )
  const canvas = document.createElement('canvas')
  canvas.className = 'gm-wave'
  canvas.dataset.shape = field.shape
  canvas.dataset.cells = String(field.cells.length)
  canvas.dataset.hit = type
  if (grid.hasAttribute('data-diorama') && type !== 'shock' && field.shape !== 'glyph')
    canvas.style.zIndex = String(sceneDepth(Math.max(0, field.origin.y - 2), 1, 'object'))
  if (actor && aura) canvas.dataset.aura = String(actor)
  canvas.width = Math.ceil(width * q)
  canvas.height = Math.ceil(height * q)
  const cell = (n: number) => 'calc(var(--gm-cell) * ' + n + ')'
  Object.assign(canvas.style, { left: cell(left), top: cell(top), width: cell(width), height: cell(height) })
  const factor = tempo(grid)
  const film = type === 'acid' || type === 'cold'
  const life = rhythm[type]
  const lastStart = Math.max(0, ...plan.map((c) => c.start))
  const echo = aura ? Math.max(800, life) : 0
  const end = lastStart + life + echo
  // Schedule redraws only at a change of pose. The falling drop and
  // settling film need their own motion and opacity between poses.
  const beats = film
    ? undefined
    : [...plan, ...spans]
        .flatMap((c) => {
          const phases = [0, ...cuts[type], life]
          if (type === 'shock') phases.push(400)
          if (aura)
            phases.push(
              life * 0.78,
              echo + life * 0.15,
              echo + life * 0.42,
              echo + life * 0.7,
              echo + life * 0.9,
              echo + life,
            )
          return phases.map((ms) => (c.start + ms) * factor)
        })
        .sort((a, b) => a - b)
  const duration = (end + (film && !aura ? 480 : 0)) * factor
  transient(grid, canvas, duration)
  suspendGuide(grid, field, end * factor)
  canvas.dataset.playing = 'true'
  if (film && !aura) window.setTimeout(() => delete canvas.dataset.playing, end * factor)
  if (!aura && grid.dataset.lightLevel !== 'off' && (type === 'fire' || type === 'shock' || type === 'cold'))
    flash(grid, canvas, layout, type, q, factor)
  const row = rows[type]
  animator(
    canvas,
    duration,
    0,
    beats,
  )((progress, draw) => {
    const now = (progress * duration) / factor
    for (const [i, s] of spans.entries()) {
      const t = now - s.start
      if (t < 0 || t >= life) continue
      const slot = frame(type, t)
      const x = (s.x - left) * q,
        y = (s.y - top) * q
      const length = s.length * q * 1.17
      if (type === 'shock') {
        const k = field.shape === 'wall' && i % 2 ? [7, 2, 4, 2, 3, 7][slot] : [7, 2, 3, 3, 4, 7][slot]
        const wide = slot === 5 ? 0.38 : slot === 0 ? 0.52 : 0.94
        draw(row, k, x, y, length, q * 2.45 * wide, s.angle + (i % 2 ? Math.PI : 0), !!(i % 2))
      } else if (type === 'fire' && slot > 0 && slot < 5) {
        draw(
          row,
          7,
          x + Math.sin(s.angle) * q * 0.48,
          y - Math.cos(s.angle) * q * 0.48,
          length,
          q * 1.36,
          s.angle,
          !!(i % 2),
        )
      } else if (film && slot >= 1) {
        const rise = type === 'cold' ? 0.5 * q : 0
        draw(
          row,
          type === 'cold' ? 7 : 8,
          x + rise * Math.sin(s.angle),
          y - rise * Math.cos(s.angle),
          length,
          q * 1.25,
          s.angle,
          false,
          0.84,
        )
      } else if (!film && type !== 'fire' && slot < 5) {
        const panel = type === 'magic' || type === 'poison' ? 6 : slot
        draw(row, panel, x, y, length, q * 1.12, s.angle)
      }
    }
    for (const c of plan) {
      const t = now - c.start
      if (t < 0) continue
      const slot = frame(type, t)
      const { variant: v, mirror } = c
      const main = c.primary || aura || field.shape === 'line'
      const lobe = !layout.directed && !main && c.distance <= 3 && (type === 'fire' || type === 'acid')
      // Pull the roots of the outer crests into the central mass. At the
      // break the embers and splatter carry out to the receiving surface.
      const reach = lobe ? [0.31, 0.42, 0.55, 0.67, 0.84, type === 'acid' ? 0.83 : 1][slot] : 1
      const drift = lobe ? [0.29, -0.18, 0.08][v] : 0
      const x = (layout.ox + (c.x - layout.ox) * reach + drift - left) * q
      const turn = lobe ? (c.x - layout.ox) * 0.115 : 0
      const y = (layout.oy + (c.y - layout.oy) * reach + drift * 0.31 + turn - top) * q
      const w = q * c.size * (lobe ? 1.38 : 1)
      if (film && !aura && slot >= 2) {
        const age = Math.max(0, t - life)
        const alpha = Math.max(0, 0.84 - age / (main ? 570 : 370 + v * 60))
        const size = w * (main ? 1 : 0.7 + v * 0.135)
        const frost = type === 'cold'
        draw(row, frost ? 7 : 8, x, y - size * (frost ? 0.4 : 0), size, size, frost ? 0 : turn, mirror, alpha)
      }
      if (aura && t >= echo) {
        const beat = (t - echo) / life
        if (beat < 0.15 || beat > 0.9) continue
        const part = beat < 0.42 ? 1 : beat < 0.7 ? (v === 1 ? 6 : 4) : 5
        draw(row, part, x, y - w * 0.28, w * 0.78, w * 0.78, 0, !mirror)
        continue
      }
      if (t >= life || (aura && t > life * 0.78)) continue
      if (aura && v !== 0) {
        const k = (type === 'fire' || type === 'cold') && v === 1 ? 6 : 6 + v
        if (slot >= 1 && slot < 5) draw(row, k, x, y - w * (k === 6 ? 0.4 : 0.18), w, w, 0, mirror)
        continue
      }
      if (type === 'fire') {
        const k = main
          ? slot
          : [
              [0, 1, 7, 6, 4, 8],
              [0, 7, 7, 7, 5, 8],
              [0, 1, 2, 6, 5, 8],
            ][v][slot]
        draw(row, k, x, y - w * (k === 8 ? 0.82 : slot === 5 ? 0.73 : 0.45), w, w, 0, mirror)
        if (main && !aura && slot >= 2 && slot <= 4) draw(row, 8, x, y - w * 0.78, w * 1.15, w, 0, !mirror)
      } else if (type === 'shock') {
        if (line) {
          if (t < 400) draw(row, slot < 4 && (c.primary || v === 0) ? 6 : 8, x, y, w, w, angle, mirror)
        } else {
          draw(row, main ? slot : v === 1 ? 7 : 6, x, y, w, w, Math.atan2(c.y - layout.oy, c.x - layout.ox), false)
        }
      } else if (type === 'cold') {
        const k = main
          ? slot
          : [
              [0, 1, 6, 3, 4, 5],
              [0, 1, 2, 6, 4, 5],
              [0, 1, 6, 6, 4, 5],
            ][v][slot]
        const lean = layout.directed ? Math.sin(angle) * 0.51 + c.across * 0.09 : 0
        draw(row, k, x + w * 0.44 * Math.sin(lean), y - w * 0.44 * Math.cos(lean), w, w, lean, mirror)
        if (slot === 4 || slot === 5)
          draw(row, 8, x + w * (mirror ? -0.43 : 0.43), y - w * 0.61, w * 0.74, w * 0.74, lean, mirror)
      } else if (type === 'acid') {
        if (slot === 0) {
          if (main) draw(row, 0, x, y - w * (0.89 - t * 0.006), w, w)
        } else {
          const k = main
            ? slot
            : [
                [0, 1, 2, 6, 4, 5],
                [0, 1, 6, 4, 5, 5],
                [0, 1, 2, 3, 4, 5],
              ][v][slot]
          draw(row, k, x, y - w * 0.445, w, w, 0, lobe ? !mirror : mirror)
          if (lobe && slot === 3)
            draw(row, 7, x + (mirror ? -1 : 1) * w * 0.36, y - w * 0.62, w * 0.61, w * 0.61, 0, !mirror)
        }
      } else {
        const travel = type === 'pierce' || type === 'slash'
        const k = main || slot < 2 || slot >= 4 ? slot : 6 + v
        draw(row, k, x, y, w, w, travel ? angle : 0, travel ? false : mirror)
      }
    }
  })
}
