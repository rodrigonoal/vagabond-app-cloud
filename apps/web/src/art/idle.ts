import { options as preferences } from '../battlefield/view-options'
import { harpyStroke, idleClock, idleProfile, isBeat, variation, type Idle } from './idle-profile'
import { idleFrame, beatFrame, type Anatomy } from './idle-frames'
import { harpyBeat } from './harpy-beats'
import type { PlayerRig } from '../marionette/player'

// The study uses these same production poses. No alternate animation loop.
let study: 'A' | 'B' | 'C' | 'D' = 'D'
export function idleTreatment(t: typeof study) {
  study = t
  restart()
}
const blocked =
  '[data-idle-stop],[data-grappled-by],[data-held-by],[data-grappling],[data-carry],[data-zero-hp=true],[data-fallen],[data-gesture],[data-dragging=true]'
type Job = { tick: (now: number) => number; reset: () => void }
const jobs = new Map<Element, Job>(),
  visible = new Set<Job>()
const interrupted = new WeakMap<Element, number>()
let observer: IntersectionObserver | undefined,
  media: MediaQueryList | undefined,
  timer = 0
function schedule(delay: number) {
  clearTimeout(timer)
  if (document.hidden || media?.matches || !preferences.motion || study === 'A') {
    // Media can change between the start of a tick and its next timeout.
    // Always return each canvas to the original raster before suspending.
    for (const job of jobs.values()) job.reset()
    return
  }
  if (visible.size) timer = window.setTimeout(update, delay)
}
function update() {
  if (document.hidden || media?.matches || !preferences.motion || study === 'A') {
    schedule(0)
    return
  }
  const now = performance.now()
  let delay = Infinity
  for (const job of visible) delay = Math.min(delay, job.tick(now))
  if (Number.isFinite(delay)) schedule(Math.max(18, delay))
}
function refreshMotion(event: Event) {
  if ((event as CustomEvent).detail.preferences) restart()
}
function restart() {
  for (const job of visible) job.reset()
  schedule(0)
}
export function interruptIdle(marker: Element, duration: number) {
  interrupted.set(marker, Math.max(interrupted.get(marker) ?? 0, performance.now() + duration))
  const sprite = marker.querySelector('canvas.pixel-sprite')
  jobs.get(sprite ?? marker)?.reset()
}
function observe(canvas: Element, job: Job) {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const target = jobs.get(entry.target)
        if (!target) continue
        if (entry.isIntersecting) visible.add(target)
        else {
          visible.delete(target)
          target.reset()
        }
      }
      schedule(0)
    })
    media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', restart)
    document.addEventListener('visibilitychange', restart)
    window.addEventListener('battlefield-atmosphere', refreshMotion)
    switches?.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-idle-off',
        'data-idle-stop',
        'data-dragging',
        'data-airborne',
        'data-gesture',
        'data-held-by',
        'data-grappled-by',
        'data-carry',
        'data-grappling',
      ],
    })
  }
  jobs.set(canvas, job)
  observer.observe(canvas)
  return () => {
    job.reset()
    visible.delete(job)
    jobs.delete(canvas)
    observer?.unobserve(canvas)
    if (!jobs.size) {
      clearTimeout(timer)
      observer?.disconnect()
      observer = undefined
      media?.removeEventListener('change', restart)
      document.removeEventListener('visibilitychange', restart)
      window.removeEventListener('battlefield-atmosphere', refreshMotion)
      switches?.disconnect()
    }
  }
}
const switches =
  typeof MutationObserver === 'undefined'
    ? undefined
    : new MutationObserver((changes) => {
        for (const change of changes) {
          if (change.attributeName === 'data-idle-off') {
            restart()
            return
          }
          if (change.target instanceof HTMLElement) interruptIdle(change.target, 380)
        }
        schedule(0)
      })

export function installIdle(ctx: CanvasRenderingContext2D, id: string, meta: Anatomy = { eyes: [] }, pad = 0, player?: PlayerRig,
  native?: { marker: HTMLElement; update: (lift: number) => void }) {
  const canvas = ctx.canvas
  const marker = native?.marker ?? canvas.closest<HTMLElement>('.gm-grid .gm-marker')
  if (!marker || !marker.closest('.gm-workspace, .gm-public-map')) return
  const seed = Number(marker.dataset.token)
  const east = canvas.dataset.mirrored === 'true'
  const art = canvas.dataset.art ?? ''
  let profile: Idle = 'still',
    period = 0,
    offset = 0
  const closed = 140
  let blinkIndex = 7
  const interval = () => 3000 + variation(seed, blinkIndex++) * 4000
  let nextBlink = performance.now() + interval()
  let state = '',
    current = ''
  let base: ImageData | undefined
  const frames = new Map<string, ImageData>()
  const masks = Array.from(marker.querySelectorAll<HTMLElement>(':scope > .gm-hand-emission'))
  function reset() {
    if (!current) return
    if (base) ctx.putImageData(base, 0, 0)
    current = ''
    canvas.style.removeProperty('translate')
    for (const mask of masks) mask.style.removeProperty('translate')
    delete canvas.dataset.idlePose
    native?.update(0)
  }
  return observe(native?.marker ?? canvas, {
    reset,
    tick(now) {
      if (marker.closest('[data-idle-off]')) {
        reset()
        return Infinity
      }
      if (marker.matches(blocked) || marker.querySelector('.form-smoke') || now < (interrupted.get(marker) ?? 0)) {
        reset()
        return 350
      }
      const flight = marker.hasAttribute('data-airborne') || canvas.hasAttribute('data-flight')
      const key = study + Number(flight)
      if (state !== key) {
        state = key
        reset()
        frames.clear()
        profile = idleProfile(id, flight, !!meta.waist)
        if (study !== 'D' && profile !== 'still') profile = 'breath'
        ;({ period, offset } = idleClock(seed, profile))
      }
      if (profile === 'still') return Infinity
      const phase = ((performance.timeOrigin + now + offset) % period) / period
      const beats = isBeat(profile),
        hover = profile === 'hover'
      const up = beats ? phase < 0.25 : phase < 0.32
      const down = beats && phase >= 0.5 && phase < 0.75
      const blinkable = meta.eyes.length > 3 && study !== 'B' && !beats && profile === 'breath'
      if (now >= nextBlink + closed) nextBlink = now + interval()
      const blink = blinkable && now >= nextBlink
      const stroke = beats && id === 'harpy' && meta.wings ? harpyStroke(phase) : undefined
      const pose = stroke ? 'wing-' + stroke.pose : (up ? 'up' : down ? 'down' : '') + (blink ? 'blink' : '')
      const next = stroke ? (stroke.end - phase) * period : beats ? ((1 - ((phase * 4) % 1)) * period) / 4 : (phase < 0.32 ? 0.32 - phase : 1 - phase) * period
      if (pose !== current) {
        if (!pose) reset()
        else {
          const shift = stroke ? (-100 * stroke.lift / canvas.height) + '%' : hover ? '-1.7%' : beats ? (down ? '-1.15%' : '0%') : '0%'
          if (!hover) {
            base ??= ctx.getImageData(0, 0, canvas.width, canvas.height)
            let frame = frames.get(pose)
            if (!frame) {
              if (player && !beats) {
                if (up) player.paint(ctx, 'Breathe', .5)
                frame = up ? ctx.getImageData(0, 0, canvas.width, canvas.height) : base
                if (blink) frame = idleFrame(frame, profile, false, true, {
                  ...meta, eyes: meta.eyes.map(index => index - (up ? 2 * canvas.width : 0)),
                })
              } else frame = beats
                ? stroke && meta.wings
                  ? player?.flight ? player.flight(stroke.pose) : harpyBeat(base, east, stroke.pose, meta.wings)
                  : beatFrame(base, id, art, east, up, pad)
                : idleFrame(base, profile, up, blink, meta)
              frames.set(pose, frame)
            }
            ctx.putImageData(frame, 0, 0)
          }
          if (shift === '0%') canvas.style.removeProperty('translate')
          else canvas.style.translate = '0 ' + shift
          for (const mask of masks)
            mask.style.translate = '0 ' + (meta.waist && up && !beats && !hover ? '-0.8333%' : shift)
          canvas.dataset.idlePose = profile + '-' + pose
          current = pose
          native?.update(parseFloat(shift) / 100)
        }
      }
      return Math.min(next, blinkable ? nextBlink + (blink ? closed : 0) - now : Infinity)
    },
  })
}
