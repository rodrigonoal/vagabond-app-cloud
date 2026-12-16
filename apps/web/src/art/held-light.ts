import type { Portrait } from '@vagabond/domain/sprite'
import type { LitHands } from '@vagabond/domain/gm-lights'
import { miniature } from './miniature'
import { headroom } from './pixels'

// Use the same posture, sleeve socket, item bounds and final mirror as the
// visible sprite. Positions are relative to the foot, in native pixels.
export function heldLightPoints(portrait: Portrait, litHands: LitHands, east: boolean) {
  const points = new Map<number, { x: number; y: number }>()
  miniature({
    rise: headroom,
    inset: 0,
    box() {},
    stamp() {},
    finish: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    litHands,
    emitter(index, x, y) {
      points.set(index, { x: (x - 48) * (east ? -1 : 1), y: y - 92 })
    },
  }, portrait)
  return points
}
