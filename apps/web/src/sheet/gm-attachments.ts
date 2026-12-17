import { useLayoutEffect, useMemo, type RefObject } from 'react'
import type { ActorAttachment } from '@vagabond/domain/gm-grapple'
import { carryForeground, visibleInk } from '../art/map-fit'
import './gm-attachments.css'

type Carry = 'club' | 'front'
const defaultCarry: Carry = 'club'

// A socket on the painted body, independent of atlas padding, world coordinates and base size.
function gripLayout(pose: Carry, east: boolean, art: HTMLCanvasElement, width: number, height: number) {
  const profile = art.dataset.profile ?? ''
  const soft = /slime|ooze|jelly/.test(profile)
  const long = soft || /^(wolf|hellhound|snake-|rat$|hound|serpent)/.test(profile)
    || (!art.dataset.grounded && width > height * 1.25 && !/harpy|bat|imp/.test(profile))
  const sign = east ? -1 : 1
  const angle = pose === 'front' ? -89 : -65
  const radians = angle * Math.PI / 180
  // Preserve the portrait's native proportions and recognizable differences in reach.
  const length = soft ? .91 : profile === 'wolf' ? 1.36 : profile === 'goblin' ? 1.08
    : /^(imp|bat|rat)$/.test(profile) ? .89 : !profile ? 1.29 : 1.23
  const scale = Math.min(length / (long ? width : height), (long ? .84 : .99) / (long ? height : width))
  const reach = (long ? width : height) * scale * (pose === 'front' ? .07 : soft ? .24 : .34)
  return {
    x: sign * (Math.sin(radians) * reach - .045),
    y: -Math.cos(radians) * reach + (long ? .01 : .035),
    angle: sign * (long ? angle + 90 : angle),
    span: scale * art.width,
  }
}

// Buttons stay independent. The fitted foreground (forearm and fist) is painted over the actual captive, never a copy of that actor.
export function useAttachments(grid: RefObject<HTMLElement | null>, links: ReadonlyMap<number, ActorAttachment>) {
  const carries = useMemo(() => new Map([...links.values()].map(link => [link.parent, defaultCarry])), [links])
  useLayoutEffect(() => {
    const node = grid.current
    if (!node || !links.size) return
    const marker = (id: number) => node.querySelector<HTMLElement>('.gm-marker[data-token="' + id + '"]')
    const layers = new Set<HTMLCanvasElement>()
    function fit() {
      for (const [id, link] of links) {
        const child = marker(id), parent = marker(link.parent)
        const art = child?.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
        const carrier = parent?.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')
        if (!child || !art || !parent || !carrier) continue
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
    node.addEventListener('gm-ink', fit)
    return () => {
      node.removeEventListener('gm-ink', fit)
      for (const layer of layers) layer.remove()
    }
  })
  return carries
}
