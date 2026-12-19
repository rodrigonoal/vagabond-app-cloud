import type { CombatEffect, Gesture } from '@vagabond/domain/gm-combat-effect'
import { gestureLayers } from '../art/gesture'
import type { Pose } from './gm-impact-pose'
import { paintRage, rageEyes } from '../art/rage'
import { headroom } from '../art/pixels'
import { playerRig, players, stopMotion, type PlayerRig } from '../marionette/player'
import { width as actionWidth } from '../marionette/skin'
import type { Motion } from '../marionette/motion'
import { tempo } from './gm-living'

type Turn = [degrees: number, x: number, y: number]
type Point = { x: number; y: number }
const shield: Turn = [0, -3, -2]
const cast: Turn = [-10, -1, -3]
// Native pixels, facing west. Only a braced strike and a throw need anticipation.
const actions: Record<Gesture | 'block', Turn> = {
  swing: [-31, -1, 0], two: [-19, -1, 1], bully: [-25, -3, 2], block: shield, bash: shield,
  fist: [0, -3, -1], bow: [0, -2, 0], bolt: [3, 2, -1], bullet: [7, 2, -2],
  cast, missile: cast, throw: [-18, -2, 0], card: [0, -2, -2], breath: [0, 0, 0],
}
const active = new WeakMap<HTMLElement, () => void>()
const motions = {
  swing: 'Slash', two: 'Great axe', bully: 'Great axe', block: 'Block', bash: 'Block', fist: 'Punch',
  bow: 'Bow', bolt: 'Crossbow', bullet: 'Firearm', cast: 'Cast', missile: 'Cast', throw: 'Throw', card: 'Thrust', breath: 'Cast',
} satisfies Record<Gesture | 'block', Motion>

export function playerGesture(player: PlayerRig, event: CombatEffect, kind: Gesture | 'block') {
  if (player.flight || kind === 'breath') return
  const { left, right, both } = player.portrait
  let hand = event.flight?.hand ?? event.hand ?? 'right'
  const magic = kind === 'cast' || kind === 'missile'
  if (kind === 'block' || kind === 'bash') hand = left === 'shield' ? 'left' : 'right'
  if (magic) {
    const focus = (item?: string) => !!item && ['focus', 'staff', 'instrument', 'cards', 'wand'].includes(item)
    hand = !both && (focus(left) || !left && !!right && !focus(right)) ? 'left' : 'right'
  }
  if (both || player.carry === 'front') hand = 'right'
  if (player.carry === 'grapple') hand = 'left'
  if (kind === 'block' && player.carry !== 'front' && player.portrait[hand] !== 'shield') return
  const prop = event.flight?.prop
  if (!player.carry && (kind === 'fist' && player.portrait[hand] || prop && !player.portrait[hand])) {
    player = playerRig({ ...player.portrait, [hand]: kind === 'fist' ? undefined : prop, both: false }, player.east, undefined, player.lights)
  }
  const motion = kind === 'swing' && player.gear === 'axe' ? 'Great axe'
    : kind === 'swing' && player.gear === 'dual' ? 'Thrust' : motions[kind]
  const item = player.portrait[hand]
  const tip = kind !== 'throw' && (!magic || !!item && ['staff', 'focus', 'cards', 'wand'].includes(item))
  return { player, hand, motion, tip, kind }
}

export function performGesture(grid: HTMLElement, pose: Pose, event: CombatEffect, blockAt?: number) {
  const { marker, sprite, box } = pose
  const kind = blockAt !== undefined ? 'block' : event.gesture ?? (event.flight && 'throw')
  if (!kind || !sprite?.dataset.grounded || marker.dataset.kind !== 'hero' ||
      event.delivery === 'wave' && blockAt === undefined) return 0
  let player = players.get(sprite)
  if (player?.flight || !player && marker.dataset.grappling) return 0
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
  const gesture = player && playerGesture(player, event, kind)
  if (gesture) {
    player = gesture.player
    hand = gesture.hand
  } else if (player && kind !== 'breath') return 0
  else if (guard || magic) {
    const left = gestureLayers(sprite, 'left')
    const focus = (item?: string) => !!item && ['focus', 'staff', 'instrument', 'cards', 'wand'].includes(item)
    hand = guard ? (left?.item === 'shield' ? 'left' : 'right')
      : focus(left?.item) || (left?.item === 'fist' && !focus(gestureLayers(sprite, 'right')?.item)) ? 'left' : 'right'
  }
  // Throw one card while the rest of the deck stays in the attacking hand.
  const source = !player || kind === 'breath' ? gestureLayers(sprite, hand, kind === 'fist', event.flight?.prop) : undefined
  if (kind === 'breath') {
    if (source) pose.cast = anchor(source.mouth)
    return 0
  }
  if (!player && !held && !source) return 0
  if (!player && guard && !held && source?.item !== 'shield' && kind === 'block') return 0
  active.get(marker)?.()
  stopMotion(sprite)
  const parts: HTMLCanvasElement[] = []
  const timers: number[] = []
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
  const done = () => {
    timers.forEach(clearTimeout)
    parts.forEach(part => part.remove())
    if (held && held.dataset.heldBy === String(pose.id)) held.style.removeProperty('transform')
    delete marker.dataset.gesture
    delete marker.dataset.motion
    active.delete(marker)
  }
  active.set(marker, done)
  const pivot = source?.shoulder ?? { x: sprite.width / 2, y: sprite.height * .65 }
  function matrix([angle, x, y]: Turn) {
    return new DOMMatrix().translate(x * sign, y).translate(pivot.x, pivot.y)
      .rotate(angle * sign).translate(-pivot.x, -pivot.y)
  }
  // The far wrist sits across the face from the lead wrist. Its blade must
  // sweep outward on that side before the complete actor is mirrored.
  const far = !held && !source?.both && hand === 'left'
  const outward = ([angle, x, y]: Turn): Turn => far ? [-angle, -x, y] : [angle, x, y]
  const action: Turn = magic && source?.item === 'fist' ? [0, 0, -3]
    : far && (kind === 'bolt' || kind === 'bullet') ? [-4, -2, 1]
    : kind === 'fist' ? actions.fist : outward(actions[kind])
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
  let front: HTMLCanvasElement | null = null
  function layer(ink: HTMLCanvasElement, name: string) {
    const part = ink.cloneNode(false) as HTMLCanvasElement
    part.getContext('2d')!.drawImage(ink, 0, 0)
    part.className = 'gm-gesture-' + name
    part.setAttribute('aria-hidden', 'true')
    const pad = (ink.width - sprite!.width) * scale / 2
    Object.assign(part.style, { position:'absolute', pointerEvents:'none', imageRendering:'pixelated',
      width:box.width + 2 * pad + 'px', height:box.height+'px', maxWidth:'none', maxHeight:'none', transformOrigin:pad+'px 0',
      left:box.left-rect.left-marker.clientLeft-pad+'px', top:box.top-rect.top-marker.clientTop+'px', zIndex:'15' })
    marker.insertBefore(part, front)
    parts.push(part)
    return part
  }
  if (player && gesture) {
    const actor = player
    const { motion, tip } = gesture
    const contact = actor.frame(motion, .52, hand)
    const [left, row] = actor.grip(contact.rig, hand, tip)
    pose.cast = anchor({ x: sprite.width / 2 + sign * (left - 48), y: row + headroom })
    const plane = Object.assign(document.createElement('canvas'), { width: actionWidth, height: sprite.height })
    const body = layer(plane, 'body').getContext('2d')!
    const rim = aura && layer(plane, 'rim')
    const arm = layer(plane, 'arm').getContext('2d')!
    const emission = lights.map(light => {
      const glow = layer(light.ink, 'light')
      glow.removeAttribute('data-imbued-hand')
      glow.removeAttribute('data-emission')
      Object.assign(glow.style, { filter: light.filter, opacity: light.opacity })
      return { glow, moving: light.moving }
    })
    marker.dataset.gesture = kind
    marker.dataset.motion = motion
    const start = actor.grip(actor.rest, hand)
    const paint = (time: number) => {
        if (!marker.isConnected || !sprite.isConnected || actor.carry !== players.get(sprite)?.carry ||
          held && held.dataset.heldBy !== String(pose.id)) return done()
      const sample = time === .52 ? contact : actor.frame(motion, time, hand)
      const rig = actor.paint(body, motion, time, hand, 'body', sample)
      actor.paint(arm, motion, time, hand, 'front', sample)
      arm.canvas.dataset.phase = String(time)
      if (rim && aura) {
        const eyes = (rageEyes.get(aura) ?? []).map(index => Math.floor(index / sprite.width) * plane.width +
          index % sprite.width + (plane.width - sprite.width) / 2)
        paintRage(rim, body, eyes)
      }
      const point = actor.grip(rig, hand)
      const angle = sign * (hand === 'right' ? rig.angle - actor.rest.angle : rig.guard - actor.rest.guard)
      const dx = sign * (point[0] - start[0]) * scale, dy = (point[1] - start[1]) * scale
      if (held && heldRect) {
        const direction = (pose: typeof rig) => Math.atan2(pose.sockets.secondary[1] - pose.sockets.primary[1],
          pose.sockets.secondary[0] - pose.sockets.primary[0])
        const turn = sign * (direction(rig) - direction(actor.rest)) * 180 / Math.PI
        held.style.transform = new DOMMatrix().translate(dx, dy).rotate(turn).toString()
      }
      for (const { glow, moving } of emission) {
        if (!moving) continue
        const x = (sprite.width / 2 + sign * (start[0] - 48)) * scale, y = (start[1] + headroom) * scale
        glow.style.visibility = kind === 'throw' && rig.released ? 'hidden' : ''
        glow.style.transform = new DOMMatrix().translate(x + dx, y + dy).rotate(angle).translate(-x, -y).toString()
      }
    }
    const wind = motion === 'Great axe' ? .4 : .28
    if (release) {
      paint(0)
      later(() => paint(wind), release * .55)
      later(() => paint(.52), release)
    } else paint(.52)
    later(() => paint(.76), release + 80 * factor)
    later(() => paint(.9), release + 120 * factor)
    later(done, release + 160 * factor)
    return release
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
          front = rim
        }
        if (source.foreground) front = layer(source.foreground, 'front')
      }
      while (parts.at(-1)?.matches('.gm-gesture-arm, .gm-gesture-light')) parts.pop()?.remove()
      const arm = layer(empty ? source.released : source.motion ?? source.arm, 'arm')
      arm.style.transform = m.toString()
      for (const { ink, moving, opacity, filter } of lights) {
        if (moving && empty) continue
        const glow = layer(moving && source.aimedLight ? source.aimedLight : ink, 'light')
        glow.removeAttribute('data-imbued-hand')
        glow.removeAttribute('data-emission')
        Object.assign(glow.style, { filter, opacity, transform: moving ? arm.style.transform : 'none' })
      }
    }
  }
  if (kind === 'bully') step([10, 0, -5])
  else if (kind === 'two') step([3, -1, -1])
  else if (kind === 'throw') step(outward([-6, -1, -2]))
  if (release) later(() => step(action, kind === 'throw'), release)
  else step(action)
  later(done, release + 160 * factor)
  return release
}
