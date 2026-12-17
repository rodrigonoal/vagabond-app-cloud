import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import type { ActorAttachment } from '@vagabond/domain/gm-grapple'
import { carryForeground, visibleInk } from '../art/map-fit'
import { useT } from './language'
import './gm-attachments.css'

type Carry = 'club' | 'front'
const defaultCarry: Carry = 'club'
const standingGrip = true

// A socket on the painted body, independent of atlas padding, world coordinates and base size.
function gripLayout(pose: Carry, east: boolean, art: HTMLCanvasElement, width: number, height: number) {
  const profile = art.dataset.profile ?? ''
  const soft = /slime|ooze|jelly/.test(profile)
  const long = soft || /^(wolf|hellhound|snake-|rat$|hound|serpent)/.test(profile)
    || (!art.dataset.grounded && width > height * 1.25 && !/harpy|bat|imp/.test(profile))
  const snake = /^(snake-|cobra|serpent)/.test(profile)
  const winged = /^(harpy|bat|imp)$/.test(profile)
  const sign = east ? -1 : 1
  const angle = pose === 'front' ? -89 : snake ? -83 : -65
  const radians = angle * Math.PI / 180
  // Preserve the portrait's native proportions and recognizable differences in reach.
  const length = soft ? .91 : profile === 'wolf' ? 1.36 : profile === 'goblin' ? 1.08
    : /^(imp|bat|rat)$/.test(profile) ? .89 : !profile ? 1.29 : 1.23
  const scale = Math.min(length / (long ? width : height), (long ? .84 : .99) / (long ? height : width))
  const reach = (long ? width : height) * scale * (pose === 'front' ? .07 : soft ? .24 : profile === 'wolf' ? .26 : .34)
  return {
    x: sign * (Math.sin(radians) * reach - (profile === 'bat' ? .23 : winged ? .16 : .045)),
    y: -Math.cos(radians) * reach + (long ? .01 : .035),
    angle: sign * (snake ? -78 : long ? angle + 90 : angle),
    scale: profile === 'wolf' ? .8 : winged ? .65 : .7,
    span: scale * art.width,
  }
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
    width: sx * (ink.right - ink.left), height: sy * (ink.bottom - ink.top),
  }
}

// Read the resting painted bounds relative to each button, excluding any travel already in flight.
function contactOffset(parent: HTMLElement, carrier: HTMLCanvasElement, child: HTMLElement, art: HTMLCanvasElement, right: boolean) {
  const a = paintedBox(parent, carrier), b = paintedBox(child, art)
  if (!a || !b) return
  const gap = (a.width + b.width) / 2 - .18 * Math.min(a.width, b.width)
  const stagger = Math.sign(b.feet - a.feet) * .1 * Math.min(a.height, b.height)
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

// Buttons stay independent. The fitted foreground (forearm and fist) is painted over the actual captive, never a copy of that actor.
export function useAttachments(grid: RefObject<HTMLElement | null>, links: ReadonlyMap<number, ActorAttachment>, actors: readonly Actor[], name: (id: number) => string) {
  const t = useT()
  const previous = useRef(new Set<HTMLElement>())
  const { carries, facing, labels, gripping } = useMemo(() => {
    const gripping = new Set<number>()
    const carries = new Map<number, Carry>(), facing = new Map<number, boolean>(), labels = new Map<number, string>()
    for (const [id, link] of links) {
      const a = actors.find(actor => actor.id === link.parent), b = actors.find(actor => actor.id === id)
      if (!a || !b) continue
      labels.set(a.id, t('Agarrando ', 'Grappling ') + name(b.id))
      labels.set(b.id, t('Agarrado por ', 'Grappled by ') + name(a.id))
      if (link.pose === 'two-handed') carries.set(a.id, defaultCarry)
      if (link.pose !== 'grapple') continue
      if (standingGrip) gripping.add(a.id)
      const dx = b.x + (b.width ?? 1) / 2 - a.x - (a.width ?? 1) / 2
      const right = dx > 0 || dx === 0 && a.x === 0
      facing.set(a.id, right)
      facing.set(b.id, !right)
    }
    return { carries, facing, labels, gripping }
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
    const layers = new Set<HTMLCanvasElement>()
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
        const data = gripLayout(carries.get(link.parent)!, carrier.dataset.mirrored === 'true',
          art, ink.right - ink.left, ink.bottom - ink.top)
        const x = Number(parent.style.getPropertyValue('--grip-ax')) * 1.13 / 96
        const y = Number(parent.style.getPropertyValue('--grip-ay')) * 1.13 / 96
        const style = child.style
        style.setProperty('--hold-left', parent.style.left)
        style.setProperty('--hold-top', parent.style.top)
        style.setProperty('--hold-dx', 'calc(' + x + ' + var(--carry-scale) * ' + data.x + ')')
        style.setProperty('--hold-dy', 'calc(' + y + ' + var(--carry-scale) * ' + data.y + ')')
        style.setProperty('--anatomy-scale', String(data.scale))
        style.setProperty('--hold-width', String(data.span))
        style.setProperty('--hold-angle', data.angle + 'deg')
        style.setProperty('--hold-depth', parent.style.getPropertyValue('--scene-depth'))
        const layer = carryForeground.get(carrier)
        if (layer && layer.parentElement !== child) {
          child.querySelector('.gm-carry-grip')?.remove()
          child.append(layer)
          layers.add(layer)
        }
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
      for (const layer of layers) layer.remove()
      for (const cast of casts) cast.style.removeProperty('translate')
    }
  })
  return { carries, facing, labels, gripping }
}
