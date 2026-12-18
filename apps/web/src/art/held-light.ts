import type { Portrait } from '@vagabond/domain/sprite'
import type { LitHands } from '@vagabond/domain/gm-lights'
import { miniature, nativeSize } from './miniature'
import { headroom, portraitHeight } from './pixels'

// Run the actual fitting pass. Keep the final native pixel positions for
// surface lighting, as well as the registration point used by map-fit.
export function heldLightPoints(portrait: Portrait, litHands: LitHands, east: boolean, centered = false) {
  const points = new Map<number, { x: number; y: number; grip: { x: number; y: number } }>()
  const width = nativeSize(portrait)
  const inset = (width - 96) / 2
  const mask = new Uint8Array(width * portraitHeight)
  const address = (x: number, y: number) => (y + headroom) * width + inset + (east ? 95 - x : x)
  const flip = (x: number) => inset + (east ? 96 - x : x)
  let left = 96,
    right = 0,
    top = portraitHeight,
    bottom = 0
  miniature(
    {
      rise: headroom,
      inset,
      box(x, y, w, h) {
        // Later sleeves, hands and layers occlude a source just like the art.
        mask[address(x, y)] = 0
        if (!centered) return
        left = Math.min(left, x)
        right = Math.max(right, x + w)
        top = Math.min(top, y + headroom)
        bottom = Math.max(bottom, y + headroom + h)
      },
      luminous(index, x, y) {
        mask[address(x, y)] = index + 1
      },
      stamp() {},
      finish: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
      litHands,
      emitter(index, x, y, gripX, gripY) {
        points.set(index, { x: flip(x), y: y + headroom, grip: { x: flip(gripX), y: gripY + headroom } })
      },
    },
    portrait,
  )
  // Large irregular footprints register the middle of the visible ink,
  // including the one-pixel contour. Regular portraits register their feet.
  const anchor = centered
    ? {
        x: flip((Math.max(-inset, left - 1) + Math.min(96 + inset, right + 1)) / 2),
        y: (Math.max(0, top - 1) + Math.min(portraitHeight, bottom + 1)) / 2,
      }
    : { x: width / 2, y: headroom + 92 }
  return { points, anchor, mask }
}
