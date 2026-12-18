// Sprite pixels are already facing the camera. Sample only on a press,
// in paint order, so transparent padding cannot win over another figure.
export function pickFigure(grid: HTMLElement, x: number, y: number) {
  let near: HTMLButtonElement | undefined
  let base: HTMLButtonElement | undefined
  for (const element of document.elementsFromPoint(x, y)) {
    const button = element.closest<HTMLButtonElement>('button.gm-marker:not([data-kind=object])')
    if (!button || !grid.contains(button)) continue
    if (element.closest('.gm-marker-caption, .gm-marker-health, .gm-covered-handle, .gm-grapple-hit')) return button
    if (!(element instanceof HTMLCanvasElement) || !element.matches('.pixel-sprite')) {
      // A carried figure's own button sits over its carrier's painted pixels.
      if (button.dataset.heldBy || button.dataset.grappledBy) return button
      base ??= button
      continue
    }
    const rect = element.getBoundingClientRect()
    if (!rect.width || !rect.height || !element.width || !element.height) continue
    const sx = element.width / rect.width, sy = element.height / rect.height
    const px = Math.floor((x - rect.left) * sx), py = Math.floor((y - rect.top) * sy)
    const tolerance = rect.width < 36 ? 5 : 2
    const dx = Math.ceil(sx * tolerance), dy = Math.ceil(sy * tolerance)
    const context = element.getContext('2d')
    if (!context) continue
    const pixels = context.getImageData(px - dx, py - dy, 2 * dx + 1, 2 * dy + 1).data
    if (pixels[(dy * (2 * dx + 1) + dx) * 4 + 3] > 24) return button
    if (!near && pixels.some((v, i) => i % 4 === 3 && v > 24)) near = button
  }
  return near ?? base
}
