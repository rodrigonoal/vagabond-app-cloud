import { useLayoutEffect, useRef } from 'react'
import type { GmToken } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { anatomy, obscures, silhouette, type Outline } from './gm-support'
import type { Contact } from './gm-contact'
import type { Ground } from './GmRelief'

type Actor = Pick<GmToken, 'id' | 'width' | 'height' | 'footprint' | 'x' | 'y' | 'movementMode'>
type Props = {
  actors: Actor[]
  ground?: Ground
  bodies: Map<number, Contact | undefined>
  contacts: ReadonlyMap<number, { y: number }>
}

const cache = new WeakMap<HTMLCanvasElement, Outline>()
const pct = (n: number) => +(100 * n).toFixed(2) + '%'
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

function read(ink: HTMLCanvasElement) {
  let shape = cache.get(ink)
  if (!shape && ink.width && ink.height) {
    const ctx = ink.getContext('2d')
    if (ctx) shape = silhouette(ctx.getImageData(0, 0, ink.width, ink.height))
    if (shape) cache.set(ink, shape)
  }
  return shape
}

function support(actor: Actor, marker: HTMLElement, ink: HTMLCanvasElement, shape: Outline, props: Props) {
  const { ground, bodies, contacts } = props
  const box = marker.getBoundingClientRect()
  const rect = ink.getBoundingClientRect()
  if (!box.width || !box.height || !rect.width) return
  const contact = bodies.get(actor.id)
  const family = anatomy(ink.dataset.profile, contact?.flight || ink.hasAttribute('data-flight'), !!marker.dataset.fallen)
  const rows = actor.height ?? 1, cols = actor.width ?? 1
  const cell = box.width / cols
  const registered = contacts.get(actor.id)
  const lips = (contact?.lip ?? 0) * cell
  const surface = (shape.bottom * rect.height + rect.top - box.top - (contact?.depth ?? 0) * cell - lips) / box.height
  const airborne = family === 'flying' || family === 'spirit'
  const base = registered ? registered.y / rows - lips / box.height
    : airborne ? .91 : ink.hasAttribute('data-waterline') ? .5 : clamp(surface, .05, .97)
  const vertical = marker.matches('[data-facing=north],[data-facing=south]') &&
    (family === 'coil' || family === 'aquatic' || marker.dataset.anatomy === 'terrestrial')
  const span = vertical ? .83 : Math.min(.38, cell / box.height *
    (airborne ? .22 : family === 'heavy' || family === 'beast' ? .19 : family === 'gel' ? .16 : .125))
  const width = (shape.right - shape.left) * rect.width / box.width
  const center = (u: number) => (rect.left - box.left + rect.width * u) / box.width
  const soft = airborne || family === 'aquatic' || family === 'fallen'
  const elongated = family === 'coil' || family === 'gel' || family === 'fallen'
  const projected = center((shape.left + shape.right) / 2)
  const stain = (x: number, radius: number, alpha: number) =>
    `radial-gradient(ellipse ${pct(radius)} 50% at ${pct(x)} 50%, rgb(var(--support-color,39 30 58) / ${alpha}), transparent)`
  const shade = [stain(projected, Math.min(.55, width * (elongated ? .53 : soft ? .34 : .42)), soft ? .29 : .31)]
  if (!soft && !vertical) {
    for (const foot of shape.spans) {
      shade.push(stain(center(foot.x), Math.min(.48, (foot.width * rect.width * .74 + .055 * cell) / box.width),
        family === 'gel' ? .27 : .35))
    }
  }
  const strength = family === 'spirit' ? .24 : family === 'aquatic' || contact?.material === 'water'
    ? .39 : family === 'fallen' ? .66 : contact?.material === 'snow' ? .78 : 1
  // Restrict the shadow to the same supporting plane under the actual cells.
  // A rectangular crop would fill the missing corner of an L-shaped base.
  const level = ground?.base(actor, actor) ?? 0
  const cells = gmFootprintCells(actor).filter(p => !ground || ground.shift(p) === level)
  const regions = cells.map(p => {
    const u = (p.x - actor.x) / cols, v = ((p.y - actor.y) / rows - base) / span + .5
    const x = pct(u), y = pct(v), r = pct(u + 1 / cols), b = pct(v + 1 / (rows * span))
    return `0 0,${x} ${y},${r} ${y},${r} ${b},${x} ${b},${x} ${y},0 0`
  })
  const clip = regions.length === cols * rows
    ? `inset(${pct(Math.max(0, .5 - base / span))} 0 ${pct(Math.max(0, .5 - (1 - base) / span))} 0)`
    : regions.length ? 'polygon(evenodd,' + regions.join(',') + ')' : 'inset(50%)'
  return { marker, shape, rect, family, depth: Number(marker.style.getPropertyValue('--scene-depth')),
    style: { '--support-y': pct(base), '--support-h': pct(span), '--support-ink': shade.join(','),
      '--support-clip': clip, '--support-opacity': String(strength) } }
}

// Both map windows mount one observer. Batch all layout reads before writes,
// reuse the contour until a canvas is repainted, and stay idle between changes.
export function GmGrounding(props: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const { actors, ground, bodies, contacts } = props
  useLayoutEffect(() => {
    const grid = ref.current?.closest<HTMLElement>('.gm-grid')
    if (!grid) return
    const byId = new Map(actors.map(a => [a.id, a]))
    let frame = 0, active = true
    function schedule(event?: Event) {
      if (event?.target instanceof HTMLCanvasElement) cache.delete(event.target)
      if (active && !frame) frame = requestAnimationFrame(update)
    }
    function update() {
      frame = 0
      const layers = Array.from(grid!.querySelectorAll<HTMLCanvasElement>('.gm-marker:not([data-held-by]) > canvas.pixel-sprite')).flatMap(ink => {
        const marker = ink.parentElement!
        const actor = byId.get(Number(marker.dataset.token))
        const shape = actor && read(ink)
        if (!actor || !shape) return []
        const layer = support(actor, marker, ink, shape, { actors, ground, bodies, contacts })
        const travel = marker.getAnimations().find(a => a.id === 'gm-traversal')
        if (travel) void travel.finished.then(() => schedule(), () => {})
        return layer ? [layer] : []
      })
      // Inspection takes precedence over an existing selection. Never lift
      // a rear sprite above the foreground or modify either silhouette.
      const inspecting = layers.filter(a => a.marker.hasAttribute('data-map-inspected'))
      const subjects = inspecting.length ? inspecting :
        layers.filter(a => a.marker.matches('[aria-pressed=true],[data-chosen-target],:focus-visible'))
      for (const front of layers) {
        const { marker, family, style } = front
        // A neighbouring base can be completely under a larger silhouette.
        // Leave its drawing in place and expose a small GM-only pick handle.
        if (marker.tagName === 'BUTTON' && marker.dataset.spanX === '1' && marker.dataset.spanY === '1') {
          marker.toggleAttribute('data-covered', layers.some(other => obscures(other, front, .55)))
        } else marker.removeAttribute('data-covered')
        marker.dataset.support = family
        for (const [k,v] of Object.entries(style)) marker.style.setProperty(k, v)
        marker.toggleAttribute('data-stand-aside', !marker.dataset.grip && !marker.dataset.fallen &&
          !subjects.includes(front) && subjects.some(back => !back.marker.dataset.fallen && obscures(front, back)))
      }
    }
    const observer = new ResizeObserver(() => schedule())
    observer.observe(grid)
    const selection = new MutationObserver(() => schedule())
    selection.observe(grid, { subtree: true, attributeFilter: ['aria-pressed', 'data-map-inspected', 'data-chosen-target'] })
    grid.addEventListener('focusin', schedule)
    grid.addEventListener('focusout', schedule)
    grid.addEventListener('gm-ink', schedule)
    schedule()
    return () => {
      active = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      selection.disconnect()
      grid.removeEventListener('focusin', schedule)
      grid.removeEventListener('focusout', schedule)
      grid.removeEventListener('gm-ink', schedule)
    }
  }, [actors, ground, bodies, contacts])
  return <span hidden ref={ref} />
}
