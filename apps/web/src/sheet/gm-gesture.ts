import type { CombatEffect, Gesture } from '@vagabond/domain/gm-combat-effect'
import { gestureLayers } from '../art/gesture'
import type { Pose } from './gm-impact-pose'
import { paintRage, rageEyes } from '../art/rage'
import { tempo } from './gm-living'

type Turn = [degrees: number, x: number, y: number]
type Point = { x: number; y: number }
const shield: Turn = [0, -6, -4]
const raise: Turn = [10, 0, -5]
const down: Turn = [-25, -3, 2]
const cast: Turn = [8, 0, -6]
// Native pixels, facing west. Only a braced strike and a throw need anticipation.
const actions: Record<Gesture | 'block', Turn> = {
  swing: [-32, -3, 0], two: down, bully: down, block: shield, bash: shield,
  fist: [0, -3, -1], bow: [0, -4, 0], bolt: [3, 3, -1], bullet: [7, 3, -2],
  cast, missile: cast, throw: [-18, -4, 0], card: [0, -4, -2], breath: [0, 0, 0],
}
const active = new WeakMap<HTMLElement, () => void>()

export function performGesture(grid: HTMLElement, pose: Pose, event: CombatEffect, blockAt?: number) {
  const { marker, sprite, box } = pose
  const kind = blockAt !== undefined ? 'block' : event.gesture ?? (event.flight && 'throw')
  if (!kind || !sprite?.dataset.grounded || marker.dataset.kind !== 'hero' || marker.dataset.grappling ||
      event.delivery === 'wave' && blockAt === undefined) return 0
  const factor = tempo(grid)
  const release = blockAt ?? 100 * factor
  const sign = sprite.dataset.mirrored === 'true' ? -1 : 1
  const scale = box.width / sprite.width
  const viewport = grid.getBoundingClientRect()
  const anchor = (p: Point) => ({
    x: box.left - viewport.left + p.x * scale,
    y: box.top - viewport.top + p.y * scale,
  })
  const held = marker.dataset.carry && grid.querySelector<HTMLElement>('[data-held-by="' + pose.id + '"]')
  const guard = kind === 'block' || kind === 'bash'
  const magic = kind === 'cast' || kind === 'missile'
  let hand = event.flight?.hand ?? event.hand ?? 'right'
  if (guard || magic) {
    const left = gestureLayers(sprite, 'left')
    const focus = (item?: string) => !!item && ['focus', 'staff', 'instrument', 'cards', 'wand'].includes(item)
    hand = guard ? (left?.item === 'shield' ? 'left' : 'right')
      : focus(left?.item) || (left?.item === 'fist' && !focus(gestureLayers(sprite, 'right')?.item)) ? 'left' : 'right'
  }
  // Throw one card while the rest of the deck stays in the attacking hand.
  const source = gestureLayers(sprite, hand, kind === 'fist', event.flight?.prop)
  if (kind === 'breath') {
    if (source) pose.cast = anchor(source.mouth)
    return 0
  }
  if (!held && !source) return 0
  if (guard && !held && source?.item !== 'shield' && kind === 'block') return 0
  active.get(marker)?.()
  const parts: HTMLCanvasElement[] = []
  const timers: number[] = []
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
  const done = () => {
    timers.forEach(clearTimeout)
    parts.forEach(part => part.remove())
    if (held && held.dataset.heldBy === String(pose.id)) held.style.removeProperty('transform')
    delete marker.dataset.gesture
    active.delete(marker)
  }
  active.set(marker, done)
  const pivot = source?.shoulder ?? { x: sprite.width / 2, y: sprite.height * .65 }
  function matrix([angle, x, y]: Turn) {
    return new DOMMatrix().translate(x * sign, y).translate(pivot.x, pivot.y)
      .rotate(angle * sign).translate(-pivot.x, -pivot.y)
  }
  const action: Turn = guard && hand === 'right' && source && !source.both ? [0, 6, -4]
    : magic && source?.item === 'fist' ? [0, 0, -3] : actions[kind]
  if (source) {
    const magicTip = ['staff', 'focus', 'cards', 'wand'].includes(source.item)
    const tip = kind === 'throw' || magic && !magicTip ? source.grip : source.tip
    pose.cast = anchor(matrix(action).transformPoint(tip))
  }
  const aura = marker.querySelector<HTMLCanvasElement>('.gm-rage')
  // The original emission masks are hidden with the resting sprite.
  // Keep the stationary light in place and move only the attacking weapon.
  const lights = held ? [] : Array.from(marker.querySelectorAll<HTMLCanvasElement>(
    'canvas.gm-hand-emission:is([data-emission], [data-imbued-hand])',
  )).flatMap(ink => {
    const style = getComputedStyle(ink)
    if (style.display === 'none') return []
    return [{ ink, moving: ink.dataset.imbuedHand === hand, opacity: style.opacity, filter: style.filter }]
  })
  const rect = marker.getBoundingClientRect()
  const heldRect = held && held.getBoundingClientRect()
  function layer(ink: HTMLCanvasElement, name: string) {
    const part = ink.cloneNode(false) as HTMLCanvasElement
    part.getContext('2d')!.drawImage(ink, 0, 0)
    part.className = 'gm-gesture-' + name
    part.setAttribute('aria-hidden', 'true')
    Object.assign(part.style, { position:'absolute', pointerEvents:'none', imageRendering:'pixelated',
      width:box.width+'px', height:box.height+'px', maxWidth:'none', maxHeight:'none', transformOrigin:'0 0',
      left:box.left-rect.left-marker.clientLeft+'px', top:box.top-rect.top-marker.clientTop+'px', zIndex:'15' })
    marker.append(part)
    parts.push(part)
    return part
  }
  function step(turn: Turn, empty = false) {
    if (!marker.isConnected || held && held.dataset.heldBy !== String(pose.id)) return done()
    marker.dataset.gesture = kind
    const m = matrix(turn)
    m.e *= scale
    m.f *= scale
    if (held && heldRect) {
      const area = heldRect
      const dx = box.x - area.x - area.width / 2, dy = box.y - area.y - area.height / 2
      held.style.transform = new DOMMatrix().translate(dx, dy).multiply(m).translate(-dx, -dy).toString()
    } else if (source) {
      if (!parts.length) {
        layer(source.base, 'body')
        if (aura) {
          const rim = layer(source.base, 'rim')
          paintRage(rim, source.base.getContext('2d')!, rageEyes.get(aura) ?? [])
          rim.style.filter = 'none'
        }
      }
      while (parts.at(-1)?.matches('.gm-gesture-arm, .gm-gesture-light')) parts.pop()?.remove()
      const arm = layer(empty ? source.released : source.motion ?? source.arm, 'arm')
      arm.style.transform = m.toString()
      for (const { ink, moving, opacity, filter } of lights) {
        if (moving && empty) continue
        const glow = layer(ink, 'light')
        glow.removeAttribute('data-imbued-hand')
        glow.removeAttribute('data-emission')
        Object.assign(glow.style, { filter, opacity, transform: moving ? arm.style.transform : 'none' })
      }
    }
  }
  if (kind === 'two' || kind === 'bully' || kind === 'throw') step(raise)
  if (release) later(() => step(action, kind === 'throw'), release)
  else step(action)
  later(done, release + 160 * factor)
  return release
}
