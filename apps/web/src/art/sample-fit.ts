import type { Appearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { planted } from './harpy'
import { adventurer } from './adventurer'
import { pixels, type Brush, type Layer } from './pixels'

export type Sample = keyof Appearance

// Keep the native canvas intact. The editor window frames either the whole
// feature with an inset, or a close-up around a facial landmark.
export function drawSample(ctx: CanvasRenderingContext2D, portrait: Portrait, field: Sample) {
  const aspect = 72 / 66
  let layer: Layer
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  let cx = 0, cy = 0, width = 0
  const brush: Brush = pixels(ctx, (x, y) => {
    if (layer !== 'detail') return
    left = Math.min(left, x - 1)
    right = Math.max(right, x + 2)
    top = Math.min(top, y - 1)
    bottom = Math.max(bottom, y + 2)
  })
  const { box, stamp } = brush
  brush.layer = name => {
    layer = name
    if (field === 'outfit') {
      brush.box = name === 'body' ? box : () => {}
      brush.stamp = name === 'body' ? stamp : () => {}
    }
  }
  const flight = field === 'outfit' && portrait.ancestry === 'harpy' && !planted(portrait)
  brush.pose = ({ face, neck }) => {
    if (flight) {
      // The wings reach the edges of the plate. Frame the collar and hem,
      // letting the outer feathers continue past the sides of the swatch.
      cx = neck[0] + 2
      cy = neck[1] + 20
      width = 56
      return
    }
    if (field === 'beard') {
      // Dwarf beards are painted into the heads. Keep the longest tips in frame.
      const dwarf = portrait.ancestry === 'dwarf'
      cx = dwarf ? 42 : face.mouthX + 4
      cy = dwarf ? 52 : face.mouthY - 1
      width = dwarf ? 44 : Math.max(32, face.jaw + 8)
    } else {
      cx = face.cheekX - 3
      cy = face.cheekY
      width = 26
    }
  }
  adventurer(brush, portrait, false, field === 'outfit' ? 'outfit' : true)
  const bounds = brush.finish()
  cy += brush.rise
  if (field === 'beard') {
    width = Math.max(width, (bounds.bottom - cy + 14) * aspect)
    cy = Math.max(cy, bounds.bottom - width * .42 / aspect)
  } else if (field === 'detail' && right > left) {
    cx = (left + right) / 2 - 3
    cy = (top + bottom) / 2 + brush.rise
    width = Math.max(width, right - left + 6, (bottom - top + 6) * aspect)
  } else if (field !== 'detail' && !flight) {
    cx = (bounds.left + bounds.right) / 2
    cy = (bounds.top + bounds.bottom) / 2
    width = Math.max(bounds.right - bounds.left, (bounds.bottom - bounds.top) * aspect) / .87
  }
  // The other samples use finish() bounds, which include the canvas inset.
  if (flight || field === 'beard' || field === 'detail') cx += brush.inset
  const { style } = ctx.canvas
  style.width = 100 * ctx.canvas.width / width + '%'
  style.left = 100 * (.5 - cx / width) + '%'
  style.top = 100 * (.5 - cy * aspect / width) + '%'
}
