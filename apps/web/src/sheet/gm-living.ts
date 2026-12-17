import type { CombatEffect, WeaponFlight } from '@vagabond/domain/gm-combat-effect'
import { weaponCanvas, weaponGlow } from '../art/weapon-light'
import { tempo } from './gm-travel'
export { tempo } from './gm-travel'

type Center = { x: number; y: number; size: number; marker: HTMLElement; material?: string }
type Kind = CombatEffect['damageType']
const ink = (type: Kind) => weaponGlow(type === 'untyped' ? 'blunt' : type)

export const unit = (grid: HTMLElement) => parseFloat(grid.style.getPropertyValue('--gm-cell')) || 40
export function transient(grid: HTMLElement, node: HTMLElement, ms: number) {
  node.setAttribute('aria-hidden', 'true')
  node.dataset.transient = 'true'
  const peers = grid.querySelectorAll('[data-transient]')
  if (peers.length >= 72) peers[0].remove()
  grid.append(node)
  window.setTimeout(() => node.remove(), ms + 60)
}

export function throwPlate(grid: HTMLElement, flight: WeaponFlight, a: Center, b: Center, miss: boolean, launch?: {x:number;y:number}, windup?: number) {
  const east = b.x >= a.x,
    blade = weaponCanvas(flight.prop, flight.element, east)
  if (!blade) return 0
  const factor = tempo(grid),
    cell = unit(grid)
  // The unmirrored painting holds its right-hand prop on the viewer's left.
  // Token facing and the pane's actual reflected pose can differ.
  const mirrored = a.marker.querySelector('canvas.pixel-sprite')?.getAttribute('data-mirrored') === 'true'
  const side = (flight.hand === 'left' ? 1 : -1) * (mirrored ? -1 : 1)
  const x = launch?.x ?? a.x + side * a.size * 0.39,
    y = launch?.y ?? a.y + a.size * 0.1
  const dx = b.x - x,
    dy = b.y - y - (miss ? b.size * 0.62 : 0)
  const distance = Math.hypot(dx, dy)
  const travel = Math.min(335, 150 + (distance / cell) * 28) * factor
  const release = windup || 126 * factor
  const hit = travel + release
  const duration = hit + (flight.returning ? travel + 88 * factor : 0)
  const width = Math.max(9, Math.min(cell * 0.86, (cell * blade.width) / 70))
  const angle = Math.atan2(dy, dx) + (east ? 0.33 : 0.67) * Math.PI
  const spin = flight.prop === 'spear' ? 0 : (east ? 1 : -1) * (flight.prop === 'knife' ? .4 : 1.65)
  blade.className = 'gm-projectile'
  blade.dataset.prop = flight.prop
  blade.dataset.hand = flight.hand
  blade.dataset.returning = String(flight.returning)
  if (flight.element) blade.dataset.element = flight.element
  Object.assign(blade.style, {
    left: x + 'px',
    top: y + 'px',
    width: width + 'px',
    filter: flight.element ? 'drop-shadow(0 0 3px ' + ink(flight.element) + ')' : 'none',
  })
  const pose = (t: number, p: number, lift: number, turn: number, opacity = 1) => ({
    offset: t / duration,
    opacity,
    transform: 'translate(' + dx * p + 'px,' + (dy * p - cell * lift) + 'px) rotate(' + (angle + turn) + 'rad)',
  })
  const frames = [
    pose(0, 0, 0, 0, 0),
    pose(release * 0.99, 0, 0, 0, 0),
    pose(release, 0, 0, 0),
    pose(release + travel * 0.5, 0.5, 0.49, spin * 0.5),
    pose(hit, 1, 0, spin),
  ]
  if (flight.returning)
    frames.push(
      pose(duration - travel, 1, 0, spin),
      pose(duration - travel * 0.5, 0.5, -0.17, spin * 0.5),
      pose(duration, 0, 0, 0),
    )
  transient(grid, blade, duration)
  blade.animate(frames, { duration }).onfinish = () => blade.remove()
  if (flight.returning)
    window.setTimeout(() => {
      if (blade.isConnected)
        a.marker.dispatchEvent(new CustomEvent('gm-release', { detail: { ...flight, duration: duration - release } }))
    }, release)
  return hit
}
