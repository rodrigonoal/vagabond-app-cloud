import { headroom, portraitHeight } from './pixels'

// The ground plane is a sibling so even selected markers stack above every
// shadow. Reuse the canvas fit when a creature's full-size artwork loads.
function contactStyle(canvas: HTMLCanvasElement) {
  const shadow = canvas.closest('.gm-marker')?.previousElementSibling
  if (shadow instanceof HTMLElement && shadow.classList.contains('gm-contact')) return shadow.style
}

// Ground level in the original registration space, including one contour pixel.
// Cell size supplies one common pixels-to-CSS ratio. Ink extent never enters it.
export function fitCharacter(canvas: HTMLCanvasElement) {
  canvas.dataset.grounded = 'true'
  canvas.style.setProperty('--ground-offset', (-100 * (92 + headroom)) / portraitHeight + '%')
  const contact = contactStyle(canvas)
  contact?.removeProperty('--contact-x')
  contact?.removeProperty('--contact-y')
  contact?.removeProperty('--contact-width')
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
  style.setProperty('--fit-width', String((scale * width) / (right - left)))
  style.setProperty('--fit-height', String((scale * width) / (bottom - top)))
  style.setProperty('--fit-x', (-50 * (left + right)) / width + '%')
  // A fixed contact point also keeps longer animals standing on the
  // ground. Aquatic silhouettes float about the waterline.
  const swimming = /^(shark-|whale-|sea-serpent|electric-eel|octopus-|kraken|demon-ray)/.test(
    canvas.dataset.art ?? '',
  )
  const ground = Math.min(1, (1 + scale) / 2 + y)
  style.setProperty('--fit-y', (swimming ? -50 * (top + bottom) : -100 * bottom) / height + '%')
  style.setProperty('--label-offset', swimming ? '.5' : '1')
  style.setProperty('--fit-left', 50 + 100 * (east ? -x : x) + '%')
  style.setProperty('--fit-top', (swimming ? 50 + 100 * y : 100 * ground) + '%')
  const contact = contactStyle(canvas)
  if (contact) {
    const aspect = (right - left) / (bottom - top)
    contact.setProperty('--contact-width', `calc(min(var(--gm-marker-size-x), var(--art-height) * ${aspect}) * ${scale})`)
    contact.setProperty('--contact-x', style.getPropertyValue('--fit-left'))
    contact.setProperty('--contact-y', swimming
      ? `calc(${50 + 100 * y}% - var(--label-space, 0px) / 2 + var(--contact-width) / ${2 * aspect})`
      : `calc(${100 * ground}% - var(--label-space, 0px))`)
  }
}
