import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import type { ActorAttachment } from '@vagabond/domain/gm-grapple'
import { visibleInk } from '../art/map-fit'
import { useT } from './language'
import './gm-attachments.css'

type Carry = 'front' | 'grapple'

// Replace the painted greatshield at its registered center. Preserve the normal sprite aspect ratio.
function gripLayout(east: boolean, art: HTMLCanvasElement, width: number, height: number) {
  // Wings and equipment can make upright portraits wider than they are tall.
  const long = !art.dataset.grounded && width > height * 1.24
  return { angle: (east ? 1 : -1) * (long ? -28 : 62), scale: .9 }
}

type Actor = { id: number; x: number; width?: number }

function paintedBox(marker: HTMLElement, art: HTMLCanvasElement) {
  const ink = visibleInk.get(art)
  if (!ink) return
  const box = art.getBoundingClientRect(), base = marker.getBoundingClientRect()
  if (!box.width || !box.height) return
  const sx = box.width / art.width, sy = box.height / art.height
  return {
    x: marker.offsetLeft + box.x - base.x + sx * (ink.left + ink.right) / 2,
    feet: marker.offsetTop + box.y - base.y + sy * ink.bottom,
    pixelWidth: sx, width: sx * (ink.right - ink.left), height: sy * (ink.bottom - ink.top),
  }
}

// Read the resting painted bounds relative to each button, excluding any travel already in flight.
function contactOffset(parent: HTMLElement, carrier: HTMLCanvasElement, child: HTMLElement, art: HTMLCanvasElement, right: boolean) {
  const a = paintedBox(parent, carrier), b = paintedBox(child, art)
  if (!a || !b) return
  const overlap = parseFloat(getComputedStyle(parent).getPropertyValue('--torso-overlap')) || .65
  const torso = Math.min(a.width * .7, a.height * .45)
  // The unarmed portrait's center sits three source pixels behind the approved contact point.
  const reach = carrier.dataset.grounded ? 3 * a.pixelWidth : 0
  const gap = Math.max(0, b.width * .34 + torso * (.5 - overlap) + reach)
  const stagger = Math.max(a.height * .035, b.height - a.height * .82)
  return { x: a.x - b.x + (right ? gap : -gap), y: a.feet - b.feet + stagger }
}

function pull(child: HTMLElement, x: number, y: number, animate: boolean) {
  const transform = x || y ? 'translate(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px)' : ''
  const previous = child.style.transform
  if (previous === transform) return
  child.style.transform = transform
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    child.animate([{ transform: previous || 'none' }, { transform: transform || 'none' }],
      { id: 'gm-grapple', duration: 240, easing: 'ease-out' })
}

// Keep the two original buttons and tactical coordinates independent of the composition.
export function useAttachments(grid: RefObject<HTMLElement | null>, links: ReadonlyMap<number, ActorAttachment>, actors: readonly Actor[], name: (id: number) => string) {
  const t = useT()
  const previous = useRef(new Set<HTMLElement>())
  const { carries, facing, labels } = useMemo(() => {
    const carries = new Map<number, Carry>(), facing = new Map<number, boolean>(), labels = new Map<number, string>()
    for (const [id, link] of links) {
      const a = actors.find(actor => actor.id === link.parent), b = actors.find(actor => actor.id === id)
      if (!a || !b) continue
      labels.set(a.id, t('Agarrando ', 'Grappling ') + name(b.id))
      labels.set(b.id, t('Agarrado por ', 'Grappled by ') + name(a.id))
      if (link.pose === 'two-handed') carries.set(a.id, 'front')
      if (link.pose !== 'grapple') continue
      carries.set(a.id, 'grapple')
      const dx = b.x + (b.width ?? 1) / 2 - a.x - (a.width ?? 1) / 2
      const right = dx > 0 || dx === 0 && a.x === 0
      facing.set(a.id, right)
      facing.set(b.id, right)
    }
    return { carries, facing, labels }
  }, [links, actors, t, name])
  useLayoutEffect(() => {
    const node = grid.current
    if (!node) return
    for (const child of previous.current) {
      if (links.get(Number(child.dataset.token))?.pose === 'grapple' && node.contains(child)) continue
      pull(child, 0, 0, !child.dataset.heldBy)
      previous.current.delete(child)
    }
    if (!links.size) return
    const marker = (id: number) => node.querySelector<HTMLElement>('.gm-marker[data-token="' + id + '"]')
    const casts = new Set<SVGElement>()
    function fit() {
      for (const [id, link] of links) {
        const child = marker(id), parent = marker(link.parent)
        const art = child?.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
        const carrier = parent?.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
        if (!child || !art || !parent || !carrier) continue
        if (link.pose === 'reach') continue
        if (link.pose === 'grapple') {
          const offset = contactOffset(parent, carrier, child, art, !!facing.get(link.parent))
          if (offset) {
            child.style.setProperty('--grapple-depth', parent.style.getPropertyValue('--scene-depth'))
            pull(child, offset.x, offset.y, !previous.current.has(child))
            previous.current.add(child)
            const cast = node?.querySelector<SVGElement>('[data-cast="' + id + '"],[data-daylight-cast="' + id + '"]')
            if (cast && node) {
              const cell = parseFloat(node.style.getPropertyValue('--gm-cell'))
              const pitch = parseFloat(node.style.getPropertyValue('--gm-pitch')) || 1
              cast.style.translate = offset.x / cell + 'px ' + offset.y / (cell * pitch) + 'px'
              casts.add(cast)
            }
          }
          continue
        }
        const ink = visibleInk.get(art)
        if (!ink) continue
        const data = gripLayout(carrier.dataset.mirrored === 'true', art, ink.right - ink.left, ink.bottom - ink.top)
        const x = Number(parent.style.getPropertyValue('--grip-x')) * 1.13 / 96
        const y = Number(parent.style.getPropertyValue('--grip-y')) * 1.13 / 96
        const style = child.style
        style.setProperty('--hold-left', parent.style.left)
        style.setProperty('--hold-top', parent.style.top)
        style.setProperty('--hold-dx', String(x))
        style.setProperty('--hold-dy', String(y))
        style.setProperty('--anatomy-scale', String(data.scale))
        style.setProperty('--hold-angle', data.angle + 'deg')
        style.setProperty('--hold-depth', parent.style.getPropertyValue('--scene-depth'))
      }
    }
    fit()
    // Lazy bestiary plates register after their marker mounts.
    let frame = 0
    const refresh = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; fit() }) }
    node.addEventListener('gm-ink', refresh)
    return () => {
      cancelAnimationFrame(frame)
      node.removeEventListener('gm-ink', refresh)
      for (const cast of casts) cast.style.removeProperty('translate')
    }
  })
  return { carries, facing, labels }
}
