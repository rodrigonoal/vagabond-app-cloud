import { visibleInk } from '../art/map-fit'
import type { Film } from './gm-light-film'
import { castShadow } from './gm-light-model'
import { receiverBounds, shadowLamps, surfaceField, surfaceSamples, type Receiver } from './gm-surface-light'

export type LitScene = Film & {
  scene: ReturnType<typeof surfaceField>
  filters: ReadonlyMap<string, Receiver>
  extended?: boolean
}
export type Shift = { x: number; y: number; projected: number }
export type PlateCache = Map<string, { registration: string; href: string }>

// Project the actual rendered plate once, after layout. This also accounts
// for variant props, small creatures, hovering feet and padded weapons.
export function plateFilm(grid: Element, film: LitScene, cache: PlateCache) {
  const field = film.scene
  const bounds = grid.getBoundingClientRect()
  const cell = bounds.width / film.columns
  const images = new Map(
    Array.from(grid.querySelectorAll('filter[data-surface-lit]'), (el) => [el.id, el.querySelector('feImage')!]),
  )
  const markers = new Map(
    Array.from(grid.querySelectorAll<HTMLElement>('[data-token]'), (el) => [Number(el.dataset.token), el]),
  )
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const solids = new Map<string, string>()
  function texture(scene: typeof field, actor: Receiver, plate: ReturnType<typeof receiverBounds>) {
    const { sample, uniform } = surfaceSamples(scene, actor, plate)
    const solid = uniform ? sample(0.5, 0.5).join() : undefined
    if (solid && solids.has(solid)) return solids.get(solid)!
    const w = uniform ? 1 : Math.max(4, Math.min(40, Math.ceil(plate.width * 11)))
    const h = uniform ? 1 : Math.max(4, Math.min(40, Math.ceil(plate.height * 11)))
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    const image = ctx.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const rgb = sample(((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / h)
      image.data.set(rgb, 4 * i)
      image.data[4 * i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    const href = canvas.toDataURL()
    if (solid) solids.set(solid, href)
    return href
  }
  for (const key of cache.keys()) if (!film.filters.has(key)) cache.delete(key)
  const receivers = Array.from(film.filters, ([key, actor]) => {
    const image = images.get(key)
    const plate = receiverBounds(actor, field)
    const marker = markers.get(actor.id)
    const art = marker?.querySelector<HTMLElement>(
      ':scope > :is(canvas.pixel-sprite,.gm-prop-art,.gm-ground-detail,.gm-edge-face,.gm-deck,.gm-rails,.gm-rock-bed)',
    )
    const rect = art?.getBoundingClientRect()
    if (rect?.height && rect.width && cell) {
      plate.x = (rect.left - bounds.left) / cell
      plate.y = (rect.top - bounds.top) / cell / film.ground.pitch
      plate.width = rect.width / cell
      plate.height = rect.height / cell
      plate.mirrored = !!art?.style.transform.includes('scaleX(-1)')
      if (art instanceof HTMLCanvasElement) {
        const ink = visibleInk.get(art)
        if (ink) {
          plate.center = (ink.left + ink.right) / (2 * art.width)
          plate.span = (ink.right - ink.left) / art.width
        }
      }
    }
    // An unlit walker must not invalidate textures on the other side
    // of the board. The parent clears this cache on a field change.
    const registration = JSON.stringify([
      actor.x,
      actor.y,
      actor.width,
      actor.height,
      actor.kind,
      actor.scenery,
      plate,
    ])
    const stored = cache.get(key)
    const href = stored?.registration === registration ? stored.href : texture(field, actor, plate)
    cache.set(key, { registration, href })
    return { image, actor, plate, href, changed: false }
  })
  for (const { image, href } of receivers)
    if (image?.getAttribute('href') !== href) image?.setAttribute('href', href)
  const shadows = Array.from(grid.querySelectorAll<SVGGElement>('g[data-shadow]'), (node) => {
    const [x, y, base, level, tall, radius, opacity] = node.dataset.contact!.split(' ').map(Number)
    return { node, id: Number(node.dataset.shadow), x, y, base, level, tall, radius, opacity, changed: false }
  })
  // Movement only changes nearby receivers and the moving silhouette.
  // Never query layout, decode sprite pixels or rebuild the React scene here.
  return (motion: Map<number, Shift>) => {
    const moving = field.lamps.filter((l) => motion.has(l.id))
    const lamps = field.lamps.map((l) => {
      const delta = motion.get(l.id)
      return delta
        ? { ...l, x: l.x + delta.x, y: l.y + delta.y, z: l.z + (delta.y - delta.projected) * field.ground.pitch }
        : l
    })
    const scene = { ...field, lamps }
    const lights = shadowLamps(scene)
    for (const s of shadows) {
      const delta = motion.get(s.id)
      if (!motion.size || (!moving.length && !delta)) {
        if (s.changed) {
          s.node.style.removeProperty('transform')
          s.node.style.removeProperty('opacity')
        }
        s.changed = false
        continue
      }
      const light = castShadow(
        lights,
        [],
        s.x + (delta?.x ?? 0),
        s.y + s.base + (delta?.y ?? 0),
        s.level + (delta ? ((delta.y - delta.projected) * field.ground.pitch) / 0.4 : 0),
        s.tall,
      )
      s.node.style.opacity = String(s.opacity * (light?.opacity ?? 0))
      if (light)
        s.node.style.transform =
          'translate(' +
          s.x +
          'px,' +
          s.y +
          'px) rotate(' +
          light.angle +
          'deg) scale(' +
          Math.min(1.65, light.length) +
          ',' +
          s.radius +
          ')'
      s.changed = true
    }
    if (!motion.size) {
      for (const entry of receivers)
        if (entry.changed) {
          entry.image?.setAttribute('href', entry.href)
          entry.changed = false
        }
      return
    }
    const nearby = moving.concat(lamps.filter((l) => motion.has(l.id)))
    for (const entry of receivers) {
      const { image, actor, plate, href } = entry
      const delta = motion.get(actor.id)
      if (
        !delta &&
        !nearby.some(
          (l) =>
            Math.abs(l.x - plate.x - plate.width / 2) < l.radius + 1 + plate.width / 2 &&
            Math.abs(l.y - actor.y) < l.radius + 1 + (actor.height ?? 1),
        )
      ) {
        if (entry.changed) image?.setAttribute('href', href)
        entry.changed = false
        continue
      }
      const next = delta
        ? texture(
            scene,
            { ...actor, x: actor.x + delta.x, y: actor.y + delta.y },
            { ...plate, x: plate.x + delta.x, y: plate.y + delta.projected },
          )
        : texture(scene, actor, plate)
      if (image?.getAttribute('href') !== next) image?.setAttribute('href', next)
      entry.changed = true
    }
  }
}
