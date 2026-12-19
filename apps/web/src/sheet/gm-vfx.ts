import { discharge } from './gm-discharge'
import { fieldInk } from './gm-field-ink'
import { sourcePlate } from '../art/map-fit'
import { impactPose, waveContacts, type Pose } from './gm-impact-pose'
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
export const rows = { fire: 0, shock: 1, cold: 2, acid: 3, slash: 4, blunt: 5, pierce: 6, poison: 7, magic: 8, untyped: 9 }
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
export function magicFrame(c: HTMLCanvasElement, type: Kind, flash = false) {
  // Use the centered travelling details. The first atlas columns are ground impacts.
  const [col, row] = flash ? [6, rows.slash] : type === 'fire' ? [8, rows.fire]
    : type === 'cold' ? [6, rows.cold] : type === 'acid' ? [7, rows.acid]
    : type === 'magic' ? [8, rows.magic] : [1, rows[type]]
  c.width = c.height = 96
  if (atlas?.naturalWidth) c.getContext('2d')!.drawImage(inkAtlas(), col * 96, row * 96, 96, 96, 0, 0, 96, 96)
}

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
      inkAtlas(),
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

export function strike(
  element: HTMLElement,
  event: CombatEffect,
  angle: number,
  delay: number,
  duration: number,
  target: Pose,
  grid: HTMLElement,
) {
  const canvas = element.appendChild(document.createElement('canvas'))
  canvas.width = canvas.height = 144
  const { damageType: type, result } = event
  const dx = target.chest.x - target.x,
    dy = target.chest.y - target.y
  canvas.style.translate = dx + 'px ' + dy + 'px'
  if (grid.hasAttribute('data-diorama') && target.depth) element.style.zIndex = String(target.depth)
  if (result !== 'miss' && event.delivery !== 'wave') {
    const lighting = event.visual === 'frostburn' ? 'cold' : type
    glimmer(grid, target, lighting, delay, duration)
    if (type === 'magic' || type === 'fire' || type === 'shock' || type === 'cold') {
      const view = grid.getBoundingClientRect()
      const around = grid.querySelectorAll<HTMLElement>('.gm-marker[data-token]:not([data-fallen])')
      let lit = 0
      for (const m of around) {
        if (lit >= 6) break
        if (
          m === target.marker ||
          !m.querySelector('.pixel-sprite') ||
          Math.hypot(
            Number(m.dataset.x) - Number(target.marker.dataset.x),
            Number(m.dataset.y) - Number(target.marker.dataset.y),
          ) > 2
        )
          continue
        edgeLight(grid, impactPose(m, view, type), target.chest.x, target.chest.y, lighting, delay, duration)
        lit++
      }
    }
    edgeLight(grid, target, target.x, target.foot, lighting, delay, duration)
    if (type === 'acid' || type === 'cold') {
      const side = target.size * 1.52
      const c = layer(
        grid,
        target.chest.x - side / 2,
        target.foot - side * 0.39,
        side,
        side * 0.78,
        target.depth - 1,
        duration + delay + 300,
      )
      animator(
        c,
        duration + 300,
        delay,
      )((p, draw) => {
        if (p > 0.2)
          draw(
            rows[type],
            type === 'acid' ? 8 : 7,
            c.width / 2,
            c.height * (type === 'acid' ? 0.5 : 0.23),
            c.width,
            c.height * 0.88,
            0,
            false,
            Math.min(1, (1 - p) * 3),
          )
      })
    }
  }
  const response = responses[result]
  const beats =
    response < 0 && type !== 'acid' ? [0, ...cuts[type]].map((t) => (duration * t) / rhythm[type]) : undefined
  animator(
    canvas,
    duration,
    delay,
    beats,
  )((p, draw) => {
    strikeFrame(event, angle, target, p, draw)
  })
}

const responses = { miss: 0, resist: 1, weak: 2, immune: 3, absorb: 4, damage: -1, contact: -1 }
type Stamp=Parameters<Parameters<ReturnType<typeof animator>>[0]>[1]
export function strikeFrame(event:CombatEffect,angle:number,target:Pick<Pose,'height'|'size'|'foot'|'chest'|'id'>,p:number,draw:Stamp){
    const {damageType:type,result}=event
    const response=responses[result]
    const slot = frame(type, p * rhythm[type])
    const tilt = ['pierce', 'slash', 'shock'].includes(type) ? angle : 0
    const guarded = result === 'immune' || result === 'resist'
    const scale =
      (type === 'poison' || type === 'magic' ? 0.81 : 1) *
      (result === 'absorb' ? 1 - p : guarded ? 0.68 : result === 'weak' ? 1.1 : 1) *
      (event.delivery === 'wave' ? 0.45 : 1)
    const upright = type === 'fire' || type === 'acid' || type === 'cold'
    const stance = upright ? Math.max(0.54, Math.min(1, (target.height / target.size) * 0.78)) : 1
    const width = (upright ? (type === 'fire' ? 59 : 68) : 102) * scale * stance
    const shift = type === 'pierce' ? (slot - 2) * 9 : type === 'slash' ? (slot - 2) * 6 : 0
    if (result !== 'miss' && (!guarded || p < 0.52)) {
      const y =
        type === 'acid' && slot === 0
          ? 36 + p * 155
          : upright
            ? Math.min(115, 72 + (80 * (target.foot - target.chest.y)) / target.size) - width * 0.42
            : type === 'blunt' && slot >= 4
              ? 72 + (slot - 3) * 16
              : 72
      draw(
        rows[type],
        event.delivery === 'wave' && slot === 3 ? 6 : slot,
        72 + shift * Math.cos(angle) + (upright ? (target.id % 2 ? 1 : -1) * width * 0.12 : 0),
        y + (upright ? shift * 0.4 : shift) * Math.sin(angle),
        width,
        width,
        tilt,
      )
    }
    if (response >= 0 && p > 0.08) {
      const x = result === 'miss' ? 38 + p * 69 : 93
      const badge = p > 0.78 && result === 'weak' ? 7 : p > 0.76 && result === 'absorb' ? 8 : response
      draw(feedbackRow, badge, x, result === 'miss' ? 33 : 40, result === 'miss' ? 85 : 63)
    }
}

// Preserve the illustrated pixel clusters. Only the alpha channel of a
// temporary, shared copy changes, once per atlas load.
let treated: HTMLCanvasElement | ImageBitmap | undefined
if (atlas)
  atlas.onload = () => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => inkAtlas())
    else setTimeout(inkAtlas, 0)
  }
export function pigment(row: number, slot: number, r: number, g: number, b: number) {
  if (row === 0) return g >= 168 && r > 230 ? 1 : 0.79
  if (row === 1) return r > 205 && g > 194 && b > 215 ? 1 : 0.77
  if (row === 2) return 0.93
  if (row === 3) return slot === 8 ? 0.55 : 0.85
  if (row === 7) return 0.55
  if (row === 8) return 0.83
  return 1
}
export async function combatAtlas(){
  await atlas!.decode()
  return inkAtlas()
}
function inkAtlas() {
  if (treated) return treated
  const c = document.createElement('canvas')
  c.width = atlas!.naturalWidth
  c.height = atlas!.naturalHeight
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(atlas!, 0, 0)
  const image = ctx.getImageData(0, 0, c.width, c.height),
    d = image.data
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3])
      d[i + 3] *= pigment(
        Math.floor(i / 4 / c.width / 96),
        Math.floor(((i / 4) % c.width) / 96),
        d[i],
        d[i + 1],
        d[i + 2],
      )
  ctx.putImageData(image, 0, 0)
  treated = c
  if (typeof createImageBitmap === 'function') {
    // All contact canvases can share an immutable texture across frames.
    createImageBitmap(image).then(
      (bitmap) => {
        treated = bitmap
      },
      () => {
        /* Keep the canvas fallback. */
      },
    )
  }
  return c
}

function layer(grid: HTMLElement, x: number, y: number, w: number, h: number, depth: number, duration: number) {
  const c = document.createElement('canvas')
  c.className = 'gm-vfx-plane'
  c.width = Math.min(220, Math.ceil(w * 1.35))
  c.height = Math.min(220, Math.ceil(h * 1.35))
  Object.assign(c.style, {
    left: x + 'px',
    top: y + 'px',
    width: w + 'px',
    height: h + 'px',
    zIndex: String(depth || 12),
  })
  transient(grid, c, duration)
  return c
}

export const lights = { fire: '#ff8b23', shock: '#a9bfff', cold: '#68cdff', magic: '#ff90df' }
function edgeLight(
  grid: HTMLElement,
  pose: Pose,
  x: number,
  y: number,
  type: Kind,
  delay: number,
  duration: number,
  crowded = false,
) {
  if (!pose.sprite || !(type in lights) || grid.dataset.lightLevel === 'off') return
  const { box, sprite } = pose
  const angle = Math.atan2(pose.chest.y - y, pose.chest.x - x)
  // Reuse the silhouette already in the compositor for small or crowded
  // figures. Append the brief, one-pixel reflection to the current shade.
  if (pose.height < 38 || crowded) {
    const color = lights[type as keyof typeof lights]
    const edge = (alpha: string) =>
      'drop-shadow(' +
      -Math.round(Math.cos(angle)) +
      'px ' +
      -Math.round(Math.sin(angle)) +
      'px 0 ' +
      color +
      alpha +
      ')'
    sprite.animate(
      { filter: [edge('00'), edge('85'), edge('43'), edge('00')] },
      { composite: 'add', delay, duration, easing: 'steps(3)' },
    )
    return
  }
  const c = layer(
    grid,
    pose.x - box.width / 2,
    pose.y - box.height / 2,
    box.width,
    box.height,
    pose.depth,
    delay + duration,
  )
  c.width = sprite.width
  c.height = sprite.height
  const ctx = c.getContext('2d')!
  const radius = Math.max(2, Math.round(c.height * 0.033))
  const plate = sourcePlate.get(sprite)
  const mirror = plate && sprite.dataset.mirrored === 'true'
  if (mirror) ctx.setTransform(-1, 0, 0, 1, c.width, 0)
  ctx.drawImage(plate ?? sprite, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.drawImage(
    plate ?? sprite,
    Math.round(radius * Math.cos(angle)) * (mirror ? -1 : 1),
    Math.round(radius * Math.sin(angle)),
  )
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = lights[type as keyof typeof lights]
  ctx.fillRect(0, 0, c.width, c.height)
  c.style.animation = 'gm-rim ' + duration + 'ms linear ' + delay + 'ms both'
}

// A smaller, independent contact cel at the actor's own depth. Its base
// follows painted feet, including hovering and the waterline.
function contact(grid: HTMLElement, p: Pose, type: Kind, start: number, factor: number, angle: number) {
  const size = Math.max(14, Math.min(p.height, unit(grid) * 2.5))
  const side = size * 1.62,
    life = rhythm[type]
  const c = layer(grid, p.chest.x - side / 2, p.foot - size * 1.32, side, side, p.depth, (life + start) * factor)
  c.dataset.contact = String(p.id)
  const w = c.width / 1.62,
    x = w * 0.81,
    y = w * 1.32,
    row = rows[type]
  const right = p.id % 2 === 0
  const drift = right ? 1 : -1
  animator(
    c,
    life * factor,
    start * factor,
    [0, ...cuts[type]].map((t) => t * factor),
  )((time, draw) => {
    const k = frame(type, life * time)
    if (!k) return
    if (type === 'fire') {
      if (k === 3) draw(row, 7, x - drift * w * 0.18, y - 0.32 * w, w * 0.83, w * 0.69, 0, !right)
      if (k < 5)
        draw(
          row,
          k === 1 ? 1 : k === 2 ? 7 : k === 3 ? 6 : 4,
          x + drift * w * (k === 3 ? 0.17 : 0.04),
          y - w * (k === 3 ? 0.35 : 0.4),
          w * (k === 3 ? 0.72 : 1.04),
          w * (k === 3 ? 0.83 : 0.9),
          0,
          right,
        )
      if (k >= 3) draw(row, 8, x - drift * w * 0.18, y - w * (0.46 + k * 0.058), w * 0.68, w * 0.59, 0, !right)
    } else if (type === 'cold') {
      draw(
        row,
        k === 5 ? 8 : k < 3 ? 1 : 6,
        x + drift * w * 0.22,
        y - w * (k === 5 ? 0.49 : 0.27),
        w * 0.69,
        w * 0.63,
        0,
        right,
      )
    } else if (type === 'acid') {
      if (k <= 3) draw(row, 6, x + drift * w * 0.15, y - w * (0.22 + k * 0.045), w * 0.7, w * 0.8, 0, right)
      if (k >= 3) draw(row, 7, x - drift * w * 0.13, y - w * (0.6 - (k - 3) * 0.21), w * 0.74, w * 0.68)
    } else if (type === 'poison' || type === 'magic') {
      draw(row, k < 4 ? 6 : k, x, y - 0.41 * w, w * 1.12, w * 0.99, 0, right)
    } else if (type === 'shock') {
      draw(row, k < 4 ? 6 : 8, x, y - 0.45 * w, w * 0.87, w * 0.83, angle, right)
    } else draw(row, k, x, y - 0.43 * w, w, w, type === 'slash' || type === 'pierce' ? angle : 0)
  })
}

// A remote bolt follows the actual casting socket and the receiver's torso.
// Keep the contact flash on the target and let its short branches detach there.
export function bolt(grid: HTMLElement, from: Pose, to: Pose, factor: number) {
  const a = from.cast,
    b = to.chest,
    u = unit(grid)
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = Math.hypot(dx, dy)
  if (d < 0.55 * u) return
  const angle = Math.atan2(dy, dx)
  const h = Math.min(u * 1.35, d * 0.68)
  const c = layer(grid, (a.x + b.x - d) / 2, (a.y + b.y - h) / 2, d, h, Math.max(from.depth, to.depth), 380 * factor)
  c.style.rotate = angle + 'rad'
  const n = Math.max(1, Math.ceil(d / u / 2.6)),
    slice = c.width / n
  animator(
    c,
    380 * factor,
    0,
    [0, 68, 138, 248, 316].map((ms) => ms * factor),
  )((time, draw) => {
    for (let i = 0; i < n; i++) {
      if (time < 0.17 && i > 0) continue
      const slot = time < 0.17 || time > 0.8 ? 7 : time < 0.36 ? 2 : time < 0.65 ? 3 : 4
      draw(
        rows.shock,
        slot,
        (i + 0.5) * slice,
        c.height * 0.48,
        slice * (i ? 1.22 : 1.04),
        c.height * 0.92,
        0,
        false,
        time > 0.8 ? 0.65 : 1,
      )
      if (i) draw(rows.shock, 8, i * slice, c.height / 2, slice * 0.48, c.height * 0.43)
    }
  })
}

function glimmer(grid: HTMLElement, pose: Pose, type: Kind, delay: number, duration: number) {
  if (grid.dataset.lightLevel === 'off' || !(type in lights)) return
  const glow = document.createElement('span')
  const size = Math.min(unit(grid) * 3, pose.height * 2.7)
  Object.assign(glow.style, {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: '3',
    left: pose.chest.x + 'px',
    top: pose.foot + 'px',
    transform: 'translate(-50%,-50%)',
    width: size + 'px',
    height: size * 0.51 + 'px',
    background: 'radial-gradient(closest-side,' + lights[type as keyof typeof lights] + ',transparent)',
  })
  transient(grid, glow, duration + delay)
  glow.animate({ opacity: [0, 0.47, 0.23, 0] }, { delay, duration, fill: 'both' })
}

// Only bend contiguous visual spans. The range stencil still owns gaps,
// cover and the end of the run. The first tip starts on the actual socket.
function attachBolt(layout: ReturnType<typeof wavePlan>, poses: ReturnType<typeof waveContacts>, pitch: number) {
  const { origin, hits, u } = poses
  if (!origin) return
  const { ox, oy, angle, spans } = layout
  const dx = Math.cos(angle),
    dy = Math.sin(angle)
  const along = (x: number, y: number) => (x - ox) * dx + (y - oy) * dy
  const launch = { x: origin.cast.x / u, y: origin.cast.y / u, d: 0 }
  const stops = hits
    .map((p) => ({
      x: p.chest.x / u,
      y: p.chest.y / u,
      d: along(
        Number(p.marker.dataset.x) + (Number(p.marker.dataset.spanX) || 1) / 2,
        oy +
          (Number(p.marker.dataset.y) -
            Number(origin.marker.dataset.y) +
            ((Number(p.marker.dataset.spanY) || 1) - 1) / 2) *
            pitch,
      ),
    }))
    .filter((p) => p.d > 0.2)
    .sort((a, b) => a.d - b.d)
  const sample = (d: number) => {
    let a = launch
    for (const b of stops) {
      if (d < b.d) {
        const t = Math.max(0, d - a.d) / (b.d - a.d)
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
      }
      a = b
    }
    return { x: a.x + (d - a.d) * dx, y: a.y + (d - a.d) * dy }
  }
  for (const s of spans) {
    const mid = along(s.x, s.y)
    const a = sample(mid - s.length / 2 < 0.68 ? 0 : mid - s.length / 2),
      b = sample(mid + s.length / 2)
    s.x = (a.x + b.x) / 2
    s.y = (a.y + b.y) / 2
    s.angle = Math.atan2(b.y - a.y, b.x - a.x)
    s.length = Math.hypot(b.x - a.x, b.y - a.y)
  }
  for (const p of layout.plan) Object.assign(p, sample(along(p.x, p.y)))
}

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
  light.style.zIndex = '3'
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

export function spread(grid: HTMLElement, field: SpatialEffect, type: Kind, actor: number, socket?: Pose['cast'], visual?: CombatEffect['visual']) {
  const ground = projectedGround.get(grid)
  if (!ground || !field.cells.length) return
  const layout = wavePlan(field, ground)
  const poses = waveContacts(grid, field, type, actor)
  if (socket && poses.origin) poses.origin.cast = socket
  if (poses.origin && (field.shape === 'line' || field.shape === 'cone')) {
    const { cast } = poses.origin
    // Include airborne sockets in the canvas without modifying the stencil.
    const extra = Math.max(0, layout.top - cast.y / poses.u + 1)
    layout.top -= extra
    layout.height += extra
  }
  if (field.shape === 'line' && type === 'shock') attachBolt(layout, poses, ground.pitch)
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
  if(visual)canvas.dataset.visual=visual
  canvas.dataset.cells = String(field.cells.length)
  canvas.dataset.hit = type
  if (grid.hasAttribute('data-diorama')) {
    const depth = sceneDepth(field.origin.y, 1, 'object')
    canvas.style.zIndex = String(
      type === 'shock'
        ? Math.max(depth + 1, ...poses.hits.map((p) => p.depth), poses.origin?.depth ?? 0)
        : Math.min(depth, ...poses.hits.map((p) => p.depth - 1)),
    )
  }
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
  const storm=type==='shock' && ['sphere','cone','aura'].includes(field.shape) ? discharge(field,layout,ground,q) : undefined
  const ink=fieldInk(field.cells,ground,field.shape==='line'?1.5:type==='fire'||type==='cold'?1.1:.42)
  const ctx=canvas.getContext('2d')!
  const tones={fire:'#ff8a0a',cold:'#88e5ff',acid:'#cbed4b',poison:'#98b532',magic:'#cf91ff',shock:'#70b8ff'}
  const tone=tones[type as keyof typeof tones]
  const radius=Math.max(...field.cells.map(c=>Math.hypot(c.x-field.origin.x,c.y-field.origin.y)))+.68
  const beats = film || storm || field.shape==='cone'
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
  if (
    !aura &&
    grid.dataset.lightLevel !== 'off' &&
    (type === 'fire' || type === 'shock' || type === 'cold' || type === 'magic')
  )
    flash(grid, canvas, layout, type, q, factor)
  if (!aura) {
    const { u, near, hits } = poses
    // Finish delivering the cast before sampling sprite alpha for its reflected light.
    if (type in lights && near.length && grid.dataset.lightLevel !== 'off') {
      requestAnimationFrame(() => {
        if (!canvas.isConnected) return
        const crowded = grid.querySelectorAll('.gm-marker .pixel-sprite').length > 12
        // In a crowd the contact art already lights each struck body. Spend
        // the additional edge highlights on the nearest unstruck neighbours.
        const receivers = crowded
          ? near
              .filter((p) => !hits.includes(p))
              .sort(
                (a, b) =>
                  Math.hypot(a.x - layout.ox * u, a.y - layout.oy * u) -
                  Math.hypot(b.x - layout.ox * u, b.y - layout.oy * u),
              )
              .slice(0, 4)
          : near.slice(0, 16)
        for (const p of receivers)
          if (p.sprite?.isConnected)
            edgeLight(grid, p, layout.ox * u, layout.oy * u, type, 34 * factor, life * 0.73 * factor, crowded)
      })
    }
    for (const p of hits.slice(0, 24)) {
      const start = Math.min(210, Math.hypot(p.chest.x / u - layout.ox, p.foot / u - layout.oy) * (line ? 32 : 52))
      contact(grid, p, type, start, factor, angle)
      if (p.material === 'water' && type in lights && grid.dataset.lightLevel !== 'off') {
        const s = Math.min(u * 1.45, p.height)
        const c = layer(grid, p.chest.x - s / 2, p.foot, s, s * 0.26, p.depth - 1, (start + life) * factor)
        c.style.transform = 'scaleY(-1)'
        animator(
          c,
          life * factor,
          start * factor,
        )((t, draw) =>
          draw(rows[type], frame(type, life * t), c.width / 2, c.height / 2, c.width, c.height, 0, false, 0.19),
        )
      }
    }
  }
  animator(
    canvas,
    duration,
    0,
    beats,
  )((progress, draw) => {
    const now = (progress * duration) / factor
    if(tone && !line && !storm && now<end){
      const size=Math.max(.24,radius*(1-Math.pow(1-Math.min(1,now/380),2)))
      ctx.save()
      ctx.translate((layout.ox-left)*q,(layout.oy-top)*q)
      ctx.scale(q,q*ground.pitch)
      const glow=ctx.createRadialGradient(0,0,0,0,0,size)
      glow.addColorStop(0,tone+(aura?'00':'6b'))
      glow.addColorStop(.64,tone+(aura?'15':'53'))
      glow.addColorStop(.85,tone+'9a')
      glow.addColorStop(1,tone+'00')
      ctx.globalAlpha=Math.min(1,(end-now)/440)
      ctx.fillStyle=glow
      ctx.fillRect(-size,-size,size*2,size*2)
      ctx.restore()
    }
    if(tone && field.shape==='cone' && !storm && now<life) {
      // A widening front carries the illustrated tips from the source out.
      const speed=1-Math.pow(1-Math.min(1,now/470),2)
      const direction=Math.atan2(Math.sin(angle)/ground.pitch,Math.cos(angle))
      const alpha=Math.min(1,now/80,(life-now)/330)
      for(let j=-3;j<=3;j++){
        const a=direction+j*.13
        const reach=radius*speed*(.74+.12*Math.cos(j*2.7))
        const x=(layout.ox-left+Math.cos(a)*reach)*q
        const y=(layout.oy-top+Math.sin(a)*ground.pitch*reach)*q
        const rotation=Math.atan2(Math.sin(a)*ground.pitch,Math.cos(a))
        const size=Math.max(1,reach*.63)*q
        const slot=type==='fire'?7:type==='cold'?6:type==='acid'?7:type==='magic'?6:3
        draw(rows[type],slot,x,y,size*1.25,size*.72,rotation+(type==='cold'?.86:type==='poison'?1.57:0),false,alpha*.85)
      }
    }
    waveFrame(field, type, layout, poses, now, q, draw, ctx, tone, !!storm)
    storm?.(ctx,now)
    ctx.save()
    ctx.globalCompositeOperation='destination-in'
    ctx.imageSmoothingEnabled=true
    ctx.drawImage(ink.mask,(ink.left-left)*q,(ink.top-top)*q,ink.width*q,ink.height*q)
    ctx.restore()
  })
}

export function waveFrame(field: SpatialEffect, type: Kind, layout: ReturnType<typeof wavePlan>,
  poses: { u: number; origin?: { cast: { x: number; y: number } } }, now: number, q: number,
  draw: Stamp, ctx?: CanvasRenderingContext2D, tone?: string, storm = false) {
    const { left, top, plan, spans, aura, line, angle } = layout
    const film = type === 'acid' || type === 'cold', life = rhythm[type], echo = aura ? Math.max(800, life) : 0, row = rows[type]
    for (const [i, s] of spans.entries()) {
      const t = now - s.start
      if (t < 0 || t >= life) continue
      const slot = frame(type, t)
      const x = (s.x - left) * q,
        y = (s.y - top) * q
      const length = s.length * q * (type === 'shock' ? (i === 0 ? 1.06 : 1.28) : 1.17)
      if(ctx && tone && t<life*.79){
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(s.angle)
        ctx.scale(length*.83,q*(field.shape==='wall'?.64:.42))
        const light=ctx.createRadialGradient(0,0,0,0,0,1)
        light.addColorStop(0,tone+'ad')
        light.addColorStop(1,tone+'00')
        ctx.fillStyle=light
        ctx.globalAlpha=Math.min(1,t/80,(life*.79-t)/180)
        ctx.fillRect(-1,-1,2,2)
        ctx.restore()
      }
      if (field.shape==='wall' && slot>0 && slot<5) {
        const n=Math.max(2,Math.ceil(length/q*1.6))
        for(let j=0;j<n;j++){
          const d=((j+.5)/n-.5)*length
          draw(row,slot,x+d*Math.cos(s.angle),y+d*Math.sin(s.angle)-.38*q,q*1.12,q*1.58,type==='shock'?-Math.PI/2:0,!!(j%2),.73)
        }
      }
      if (type === 'shock') {
        if (i && slot > 0 && slot < 5) {
          draw(
            row,
            7,
            x - Math.cos(s.angle) * length * 0.42,
            y - Math.sin(s.angle) * length * 0.42,
            q * 0.94,
            q * 0.83,
            s.angle,
          )
        }
        const k = field.shape === 'wall' && i % 2 ? [7, 2, 4, 2, 3, 7][slot] : [7, 2, 3, 3, 4, 7][slot]
        const wide = slot === 5 ? 0.38 : slot === 0 ? 0.52 : 0.94
        draw(row, k, x, y, length, q * 1.78 * wide, s.angle + (i % 2 ? Math.PI : 0), !!(i % 2))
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
      const launch =
        layout.directed && field.shape !== 'wall' && poses.origin && type !== 'shock' ? Math.max(0, 1 - c.along / 3) : 0
      const x =
        (layout.ox +
          (c.x - layout.ox) * reach +
          drift -
          left +
          launch * ((poses.origin?.cast.x ?? 0) / poses.u - layout.ox)) *
        q
      const turn = lobe ? (c.x - layout.ox) * 0.115 : 0
      const y =
        (layout.oy +
          (c.y - layout.oy) * reach +
          drift * 0.31 +
          turn -
          top +
          launch * ((poses.origin?.cast.y ?? 0) / poses.u - layout.oy)) *
        q
      const w = q * c.size * (lobe ? 1.38 : field.shape==='sphere' && main ? 1.32 : 1)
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
        if (storm) {
          if(t>120 && t<450 && (v===1 || main))draw(row,8,x,y,q*.78,q*.78,angle,mirror,.65)
        } else if (line) {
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
}
