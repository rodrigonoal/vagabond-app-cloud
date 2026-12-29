import {interruptIdle} from '../art/idle'
import { playMotion } from '../marionette/player'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'
import type { GmPublicScene } from '@vagabond/domain/gm-presentation'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { bodyContact, materialField } from './gm-contact'
import type { Ground } from './GmRelief'

// Review recordings can override the clock. Reading an inline value avoids
// forcing style resolution on the whole board during a committed move.
export const tempo = (node: Element) =>
  Number(node.ownerDocument.documentElement.style.getPropertyValue('--gm-tempo')) || 1
export const projectedGround = new WeakMap<Element, Ground>()
type FrameToken = Pick<
  GmToken,
  'id' | 'x' | 'y' | 'width' | 'height' | 'footprint' | 'movementMode' | 'surface' | 'terrain' | 'scenery' | 'spellIce'
> & { kind: string }
type Travel = { id: number; path: GmPoint[] }
const routes = new WeakMap<object, { path: GmPoint[]; dragged: boolean; projected?: boolean; played?: boolean }>()
const matches = (p: GmPoint, q: GmPoint) => p.x === q.x && p.y === q.y

// Transient identity follows the committed token. Saves, restoration,
// duplicates, undo and arbitrary coordinate edits carry no travel record.
export function rememberTravel<T extends FrameToken>(token: T, path: GmPoint[] | undefined, dragged = false) {
  if (path && path.length > 1) routes.set(token, { path, dragged })
  return token
}

export function projectTravel(tokens: readonly FrameToken[], before: GmPublicScene | undefined, after: GmPublicScene) {
  if (!before || after.grid.hex) return []
  const visible = new Map(after.tokens.map((t) => [t.id, t]))
  const previous = new Map(before.tokens.map((t) => [t.id, t]))
  const result: Travel[] = []
  for (const token of tokens) {
    const record = routes.get(token)
    if (!record || record.projected) continue
    record.projected = true
    const path = record.path

    const a = previous.get(token.id),
      b = visible.get(token.id)
    if (a?.sprite && b?.sprite && matches(a, path[0]) && matches(b, path[path.length - 1]) && !matches(a, b))
      result.push({ id: token.id, path: path.map(({ x, y }) => ({ x, y })) })
  }
  return result
}

export function receiveTravel(data: unknown, before: GmPublicScene | undefined, after: GmPublicScene) {
  if (!before || !Array.isArray(data) || data.length > after.tokens.length || after.grid.hex) return
  for (const entry of data) {
    if (!entry || !Array.isArray(entry.path) || entry.path.length < 2 || entry.path.length > 258) continue
    const a = before.tokens.find((t) => t.id === entry.id),
      b = after.tokens.find((t) => t.id === entry.id)
    if (!a?.sprite || !b?.sprite || matches(a, b)) continue
    const { columns, rows } = after.grid
    if (
      !entry.path.every(
        (p: GmPoint) =>
          p &&
          Number.isInteger(p.x) &&
          Number.isInteger(p.y) &&
          p.x >= 0 &&
          p.y >= 0 &&
          p.x + (b.width ?? 1) <= columns &&
          p.y + (b.height ?? 1) <= rows,
      )
    )
      continue
    const path: GmPoint[] = entry.path.map(({ x, y }: GmPoint) => ({ x, y }))
    if (matches(a, path[0]) && matches(b, path.at(-1)!)) rememberTravel(b, path)
  }
}

export function travelFrames(
  token: FrameToken,
  path: GmPoint[],
  ground: Ground,
  field: ReturnType<typeof materialField>,
  profile?: string,
) {
  const flight = bodyContact(token, profile, field, ground)?.flight
  const to = path[path.length - 1]
  const support = flight ? { ...token, movementMode: 'fly' as const } : token
  const foot = (p: GmPoint) => p.y - ground.base(p, support)
  const target = foot(to)
  let time = 0
  const samples: { x: number; y: number; time: number; depth: number; lip: number; row: number; worldY: number; material?: string }[] =
    []
  function append(x: number, y: number, step: number) {
    const p = { x: Math.round(x), y: Math.round(y) }
    const contact = ground.pitch === 1 ? undefined : bodyContact({ ...token, ...p }, profile, field, ground)
    const duration = flight ? 110 : contact?.depth ? 162 : 135
    time += step * duration
    const row = y - ground.base(p, support)
    samples.push({
      x: x - to.x,
      y: (row - target) * ground.pitch,
      worldY: y - to.y,
      time,
      depth: contact?.depth ?? 0,
      lip: contact?.lip ?? 0,
      row,
      material: flight ? 'air' : contact?.material ?? field(p.x, p.y),
    })
  }
  append(path[0].x, path[0].y, 0)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    const dx = b.x - a.x,
      dy = b.y - a.y
    const n = Math.max(Math.abs(dx), Math.abs(dy))
    for (let j = 1; j <= n; j++) append(a.x + (dx * j) / n, a.y + (dy * j) / n, Math.hypot(dx, dy) / n)
  }
  // A single step needs enough frames to read even at 30 Hz. Fade out
  // the lead-in over three cells and retain the existing long-route cap.
  const lead = time > 0 ? Math.max(0, 100 - time / 4) : 0
  const duration = Math.min(2100, time > 800 ? 800 + (time - 800) * 0.68 : time + lead)
  return { duration, samples: samples.map((s) => ({ ...s, offset: s.time / Math.max(1, time) })) }
}

type Trip = ReturnType<typeof travelFrames>
// A second key press may commit while the first step is still playing.
// Preserve the unplayed turns, rebased to the new destination, and
// shorten the remaining time so repeated input cannot queue a long wait.
export function continueTravel(prev: Trip, progress: number, next: Trip): Trip {
  const i = prev.samples.findIndex((s) => s.offset > progress)
  if (i < 1 || prev.samples.length - i > 256) return next
  const a = prev.samples[i - 1],
    b = prev.samples[i],
    origin = next.samples[0]
  const f = (progress - a.offset) / (b.offset - a.offset)
  const lerp = (x: number, y: number) => x + (y - x) * f
  const here = {
    ...a,
    x: lerp(a.x, b.x),
    y: lerp(a.y, b.y),
    row: lerp(a.row, b.row),
    worldY: lerp(a.worldY, b.worldY),
    depth: lerp(a.depth, b.depth),
    lip: lerp(a.lip, b.lip),
    offset: progress,
  }
  const lead = Math.min(440, prev.duration * (1 - progress) * 0.78)
  const ratio = lead / (lead + next.duration)
  const tail = [here, ...prev.samples.slice(i, -1)].map((s) => ({
    ...s,
    x: s.x + origin.x,
    y: s.y + origin.y,
    worldY: s.worldY + origin.worldY,
    offset: ((s.offset - progress) / (1 - progress)) * ratio,
  }))
  return {
    duration: Math.min(2100, next.duration + lead),
    samples: [...tail, ...next.samples.map((s) => ({ ...s, offset: ratio + (1 - ratio) * s.offset }))],
  }
}

const active = new WeakMap<Element, { animations: Animation[]; trip: Trip }>()
function cancel(marker: Element) {
  const current = active.get(marker)
  if (!current) return
  const progress = current.animations[0].effect?.getComputedTiming().progress
  for (const animation of current.animations) animation.cancel()
  active.delete(marker)
  if (progress != null && progress < 1) return { trip: current.trip, progress }
}

// Animate the installed marker subtree, including name, bars, contact,
// attached gear and reflections. No per-frame React state or broadcasts.
export function useTravel(
  grid: RefObject<HTMLElement | null>,
  tokens: readonly FrameToken[],
  ground: Ground,
  surface?: GmToken['surface'],
  profiles?: ReadonlyMap<number, string | undefined>,
) {
  const last = useRef<Map<number, GmPoint>>(new Map())
  useLayoutEffect(() => {
    const node = grid.current
    if (node) projectedGround.set(node, ground)
    const prev = last.current
    last.current = new Map(tokens.map((t) => [t.id, { x: t.x, y: t.y }]))
    if (!node || !prev.size) return
    let field: ReturnType<typeof materialField> | undefined
    for (const t of tokens) {
      const start = prev.get(t.id)
      if (!start || matches(start, t) || t.kind === 'object') continue
      const marker = node.querySelector<HTMLElement>('.gm-marker[data-token="' + t.id + '"]')
      if (!marker) continue
      const record = routes.get(t)
      const recent = record?.played ? undefined : record
      if (recent) recent.played = true
      const previous = cancel(marker)
      if (
        !recent ||
        recent.dragged ||
        !matches(start, recent.path[0]) ||
        !matches(t, recent.path.at(-1)!) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !marker.animate
      )
        continue
      field ??= materialField([...tokens], surface, ground.at)
      const sprite = 'sprite' in t ? (t.sprite as { id?: string } | undefined) : undefined
      const next = travelFrames(t, recent.path, ground, field, sprite?.id ?? profiles?.get(t.id))
      const trip = previous ? continueTravel(previous.trip, previous.progress, next) : next
      const { samples, duration } = trip
      if (!duration) continue
      // Resolve the installed scale once. Fixed lengths let the browser
      // composite straight motion without evaluating inherited CSS per frame.
      const cell = parseFloat(node.style.getPropertyValue('--gm-cell'))
      if (!cell) continue
      const translations = samples.map(({ x, y, offset }) => ({
        offset,
        translate: x * cell + 'px ' + y * cell + 'px',
      }))
      const scale = tempo(node)
      const options = { duration: duration * scale, easing: 'linear', id: 'gm-traversal' }
      interruptIdle(marker, duration*scale+240)
      const animations = [
        marker.animate(
          ground.pitch === 1
            ? translations
            : translations.map((k, i) => ({ ...k, zIndex: Math.round(6 + 2 * (samples[i].row + (t.height ?? 1))) })),
          options,
        ),
      ]
      if(marker.hasAttribute('data-world-actor'))
        node.dispatchEvent(new CustomEvent('battlefield-travel',{detail:{id:t.id,samples,animation:animations[0]}}))
      playMotion(marker, scale, animations[0])
      for (const child of node.querySelectorAll('[data-held-by="' + t.id + '"],[data-grappled-by="' + t.id + '"]'))
        animations.push(child.animate(translations, options))
      for (const aura of node.querySelectorAll<HTMLElement>('[data-aura="' + t.id + '"]')) {
        // Attach a live pulse to the carrier's legal path, including bends.
        const first = translations[0]
        const position = getComputedStyle(aura).translate.split(' ').map(parseFloat)
        animations.push(
          aura.animate(
            translations.map(({ translate, offset }) => {
              const [x, y] = translate.split(' ').map(parseFloat),
                [x0, y0] = String(first.translate).split(' ').map(parseFloat)
              return { offset, translate: x - x0 + (position[0] || 0) + 'px ' + (y - y0 + (position[1] || 0)) + 'px' }
            }),
            { ...options, fill: 'forwards' },
          ),
        )
      }
      for (const lamp of node.querySelectorAll('[data-carrier="' + t.id + '"]'))
        animations.push(lamp.animate(translations, options))
      if(node.querySelector('.gm-light-falloff'))
        node.dispatchEvent(new CustomEvent('gm-light-trip',{detail:{id:t.id,samples,animation:animations[0]}}))
      const cast = node.querySelector('[data-shadow="' + t.id + '"],[data-daylight-cast="' + t.id + '"]')
      if (cast)
        animations.push(
          cast.animate(
            samples.map(({ x, y, offset }) => ({
              offset,
              translate: x + 'px ' + y / ground.pitch + 'px',
            })),
            options,
          ),
        )
      // Only disturb a crossed surface. Spawn a bounded handful of marks
      // in grid space so each wake stays behind as the marker travels.
      if (ground.pitch !== 1 && !marker.hasAttribute('data-world-actor'))
        for (const step of samples
          .slice(0, -1)
          .filter((s) => s.depth > 0 || s.material === 'grass')
          .slice(0, 12)) {
          const mark = document.createElement('span')
          mark.className = 'gm-disturbance'
          mark.setAttribute('aria-hidden', 'true')
          mark.dataset.material = step.material
          mark.style.left = 'calc(var(--gm-cell) * ' + (t.x + step.x + (t.width ?? 1) / 2) + ')'
          mark.style.top = 'calc(var(--gm-row) * ' + (step.row + (t.height ?? 1) * 0.91) + ')'
          node.append(mark)

          const water = step.material === 'water'
          const trail = mark.animate(
            [
              { opacity: 0, scale: '.45' },
              { opacity: 0.75, scale: '.73', offset: 0.19 },
              { opacity: 0, scale: water ? '1.45' : '1' },
            ],
            {
              duration: (water ? 670 : step.material === 'grass' ? 470 : 1720) * scale,
              delay: step.offset * duration * scale,
              fill: 'both',
            },
          )
          trail.onfinish = trail.oncancel = () => mark.remove()
          animations.push(trail)
        }
      const changesDepth = samples.some((s) => s.depth !== samples[0].depth || s.lip !== samples[0].lip)
      if (changesDepth)
        for (const ink of marker.querySelectorAll(':scope > canvas.pixel-sprite,:scope > .gm-hand-emission')) {
          animations.push(
            ink.animate(
              samples.map(({ depth, lip, offset }) => ({
                offset,
                translate: '0 ' + cell * depth + 'px',
                clipPath: 'inset(0 0 calc(var(--ink-margin, 0%) + ' + cell * (depth + lip) + 'px) 0)',
              })),
              options,
            ),
          )
        }
      active.set(marker, { animations, trip })
      animations[0].onfinish = () => {
        if (active.get(marker)?.animations === animations) active.delete(marker)
      }
    }
  }, [grid, tokens, ground, surface, profiles])
}
