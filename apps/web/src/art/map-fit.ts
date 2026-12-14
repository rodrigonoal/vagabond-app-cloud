// The canvas is never warped to the token. These ratios constrain its one
// CSS width against both axes using the post-composition ink bounds.
export type ArtFit = { scale: number; x?: number; y?: number }
export function fitMiniature(
  canvas: HTMLCanvasElement,
  bounds: { left: number; top: number; right: number; bottom: number },
  east: boolean,
  { scale, x = 0, y = 0 }: ArtFit,
) {
  const { width, height, style } = canvas
  const { left, top, right, bottom } = bounds
  if (right <= left || bottom <= top) return
  style.setProperty('--fit-width', String((scale * width) / (right - left)))
  style.setProperty('--fit-height', String((scale * width) / (bottom - top)))
  style.setProperty('--fit-x', (-50 * (left + right)) / width + '%')
  style.setProperty('--fit-y', (-50 * (top + bottom)) / height + '%')
  style.setProperty('--fit-left', 50 + 100 * (east ? -x : x) + '%')
  style.setProperty('--fit-top', 50 + 100 * y + '%')
}
