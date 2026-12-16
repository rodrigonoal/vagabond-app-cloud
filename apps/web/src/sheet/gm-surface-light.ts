import type { LightCarrier } from '@vagabond/domain/gm-lights'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmScenery } from '@vagabond/domain/gm-scenery'
import { falloff, type CastLamp } from './gm-light-model'

type SurfaceLamp = CastLamp & { color: string }
type Highlight = { x: number; y: number; color: string; power: number }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const raisedTops = new Set(['table', 'counter', 'toolBench', 'bench', 'altar', 'desk', 'ledger'])

// Evaluate the visible plate separately from the rules field. A blocked
// anchor never borrows light from the unobstructed cell behind its crown.
export function surfaceHighlights(actor: LightCarrier & { remains?: string }, body: GmPoint[], columns: number, level: number,
  lamps: SurfaceLamp[], soft: boolean) {
  const prop = actor.scenery && gmScenery[actor.scenery]
  const object = actor.kind === 'object'
  const tabletop = actor.scenery && raisedTops.has(actor.scenery)
  const height = actor.remains ? .24 : prop ? prop.height : object ? 1.65 : 1.2
  const x = actor.x + (actor.width ?? 1) / 2
  const y = actor.y + (actor.height ?? 1) - 0.5
  const highlights: Highlight[] = []
  for (const lamp of lamps) {
    if (lamp.id === actor.id || !body.some(p => lamp.covered.has(p.y * columns + p.x))) continue
    const dx = lamp.x - x, dy = lamp.y - y
    const reach = Math.hypot(dx, dy)
    const rise = lamp.lift + lamp.level - level
    const strength = falloff(Math.hypot(reach, rise - height * .48), lamp.radius)
    if (strength < .025) continue
    const side = dx / Math.max(.65, reach)
    const front = dy / Math.max(.65, reach)
    const elevation = clamp(rise / height)
    const power = strength * (soft ? .62 : 1) * (object ? .48 : .23) * (1 + .18 * front)
    highlights.push({
      x: .5 + (actor.mirrored ? -1 : 1) * .54 * side,
      y: tabletop ? .2 : clamp(.73 - .55 * elevation + .23 * front),
      color: /^#[a-f0-9]{6}$/i.test(lamp.color) ? lamp.color : '#ffbd70',
      power,
    })
  }
  // Bound paint cost even in an editor scene with many overlapping lamps.
  return highlights.sort((a, b) => b.power - a.power).slice(0, 3)
}

// This small, resolution-independent light field is composited atop the
// original alpha. It never replaces a plate or reads back a sprite canvas.
export function surfaceGradient(highlights: Highlight[]) {
  const layers = highlights.map(({ x, y, color, power }, i) => {
    const opacity = power.toFixed(2)
    return `<radialGradient id="l${i}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".79">
      <stop stop-color="${color}" stop-opacity="${opacity}"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </radialGradient><rect width="100" height="100" fill="url(#l${i})"/>`
  })
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">' + layers.reverse().join('') + '</svg>'
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}
