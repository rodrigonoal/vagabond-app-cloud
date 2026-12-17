import { headroom, portraitHeight } from './pixels'

type Ink = { left: number; top: number; right: number; bottom: number }

// Reuse the decoded plate for light masks without reading the displayed canvas back.
export const carryForeground = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
export const sourcePlate = new WeakMap<HTMLCanvasElement, HTMLImageElement>()
export const visibleInk = new WeakMap<HTMLCanvasElement, Ink>()
export const castingTips = new WeakMap<HTMLCanvasElement, { x: number; y: number; element?: string; staff: boolean }[]>()

// A confirmed death can commit before the corresponding visual event.
// Share only the unmounted pose with the next layout effect on this marker.
const departing = new WeakMap<HTMLElement, { ink: HTMLCanvasElement; box: DOMRect; origin: DOMRect }>()
export function keepDepartingInk(ink: HTMLCanvasElement) {
  const marker = ink.closest<HTMLElement>('.gm-marker')
  if (!marker || !ink.width || !ink.height || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const pose = { ink, box: ink.getBoundingClientRect(), origin: marker.getBoundingClientRect() }
  departing.set(marker, pose)
  queueMicrotask(() => { if (departing.get(marker) === pose) departing.delete(marker) })
}

export function holdDepartingInk(marker: HTMLElement) {
  const pose = departing.get(marker)
  if (!pose) return
  const { ink, box, origin } = pose
  const hold = document.createElement('canvas')
  hold.className = 'pixel-sprite gm-impact-hold'
  hold.width = ink.width
  hold.height = ink.height
  hold.setAttribute('aria-hidden', 'true')
  hold.getContext('2d')?.drawImage(ink, 0, 0)
  Object.assign(hold.style, {
    position:'absolute', left:box.left-origin.left+'px', top:box.top-origin.top+'px',
    width:box.width+'px', height:box.height+'px', transform:'none', translate:'none', pointerEvents:'none',
  })
  marker.prepend(hold)
  return hold
}

// Register visible pixels on the map only. A long base is centered on its
// occupied cells regardless of transparent padding or horizontal mirroring.
function registerInk(canvas: HTMLCanvasElement, bounds: Ink) {
  const marker = canvas.closest<HTMLElement>('.gm-marker')
  if (!marker) return
  visibleInk.set(canvas,bounds)
  const { left, right, top, bottom } = bounds
  const style = marker.style
  style.setProperty('--ink-margin', (100 * (canvas.height - bottom)) / canvas.height + '%')
  canvas.dispatchEvent(new Event('gm-ink', { bubbles: true }))
  style.setProperty('--ink-aspect', String(canvas.width / (bottom - top)))
  style.setProperty('--ink-x', (-50 * (left + right)) / canvas.width + '%')
  style.setProperty('--ink-y', (-50 * (top + bottom)) / canvas.height + '%')
  style.setProperty('--ink-radius', String((bottom - top) / (2 * canvas.width)))
}

// Ground level in the original registration space, including one contour pixel.
// Cell size supplies one common pixels-to-CSS ratio. Ink extent never enters it.
export function fitCharacter(canvas: HTMLCanvasElement, bounds?: Ink) {
  if (bounds) registerInk(canvas, bounds)
  canvas.dataset.grounded = 'true'
  canvas.removeAttribute('data-waterline')
  canvas.style.setProperty('--ground-offset', (-100 * (92 + headroom)) / portraitHeight + '%')
}

// The canvas is never warped to the token. These ratios constrain its one
// CSS width against both axes using the post-composition ink bounds.
export type ArtFit = { scale: number; x?: number; y?: number }
export function fitMiniature(
  canvas: HTMLCanvasElement,
  bounds: { left: number; top: number; right: number; bottom: number },
  east: boolean,
  { scale, x = 0, y = 0 }: ArtFit,
) {
  const { width, height, style } = canvas
  delete canvas.dataset.grounded
  style.removeProperty('--ground-offset')
  const { left, top, right, bottom } = bounds
  if (right <= left || bottom <= top) return
  registerInk(canvas, bounds)
  const marker = canvas.closest<HTMLElement>('.gm-marker')
  marker?.style.setProperty('--ink-fit-width', String((scale * width) / (right - left)))
  marker?.style.setProperty('--ink-fit-height', String((scale * width) / (bottom - top)))
  style.setProperty('--fit-width', String((scale * width) / (right - left)))
  style.setProperty('--fit-height', String((scale * width) / (bottom - top)))
  style.setProperty('--fit-x', (-50 * (left + right)) / width + '%')
  // A fixed contact point also keeps longer animals standing on the
  // ground. Aquatic silhouettes float about the waterline.
  const plate = canvas.dataset.art?.replace(/^facings\//, '') ?? ''
  const swimming = /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/.test(plate)
  canvas.toggleAttribute('data-waterline', swimming)
  const ground = Math.min(1, (1 + scale) / 2 + y)
  style.setProperty('--fit-y', (swimming ? -50 * (top + bottom) : -100 * bottom) / height + '%')
  style.setProperty('--label-offset', swimming ? '.5' : '1')
  style.setProperty('--fit-left', 50 + 100 * (east ? -x : x) + '%')
  style.setProperty('--fit-top', (swimming ? 50 + 100 * y : 100 * ground) + '%')
}
