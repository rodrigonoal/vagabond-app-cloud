import { actorBounds, doorSprites } from '../battlefield/scene'

// Use the painted arch or leaf, including its overhang. Empty archways and
// transparent corners must leave the underlying square available.
export function pickDoor(grid: HTMLElement, x: number, y: number, onGap?: (id: number) => void) {
  const doors = doorSprites.get(grid)
  if (!doors?.length) return
  const rect = grid.getBoundingClientRect()
  const cell = parseFloat(grid.style.getPropertyValue('--gm-cell'))
  const px = (x - rect.left) / cell, py = (y - rect.top) / cell
  let front = -Infinity, selected: number | undefined
  for (const { id, sprite } of doors) {
    if (sprite.destroyed || !sprite.visible || !sprite.alpha || sprite.zIndex < front) continue
    const u = (px - sprite.x) / sprite.scale.x + sprite.anchor.x * sprite.texture.width
    const v = (py - sprite.y) / sprite.scale.y + sprite.anchor.y * sprite.texture.height
    const { width, height, map } = sprite.texture
    if (!(u >= 0 && u < width && v >= 0 && v < height)) continue
    const source = map.image
    if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) continue
    const pixel = document.createElement('canvas')
    pixel.width = pixel.height = 1
    const ctx = pixel.getContext('2d')
    if (!ctx) continue
    ctx.drawImage(source, sprite.texture.x + Math.floor(u), sprite.texture.y + Math.floor(v), 1, 1, 0, 0, 1, 1)
    if (ctx.getImageData(0, 0, 1, 1).data[3] > 24) {
      selected = id
      front = sprite.zIndex
    } else if (onGap) {
      // Only offer the empty floor as a doorway choice if both jambs
      // enclose this pixel. Never enlarge the outer silhouette.
      pixel.width = width
      ctx.drawImage(source, sprite.texture.x, sprite.texture.y + Math.floor(v), width, 1, 0, 0, width, 1)
      const row = ctx.getImageData(0, 0, width, 1).data
      const opaque = (v: number, i: number) => i % 4 === 3 && v > 24
      const index = Math.floor(u) * 4
      if (row.subarray(0, index).some(opaque) && row.subarray(index + 4).some(opaque)) onGap(id)
    }
  }
  return selected
}

// A diorama face can be a full row above its tactical button. Resolve a
// painted pixel in front-to-back order before falling back to the cell.
function paintedFigure(grid: HTMLElement, x: number, y: number) {
  const actors = actorBounds.get(grid)
  if (!actors) return
  const rect = grid.getBoundingClientRect()
  const cell = parseFloat(grid.style.getPropertyValue('--gm-cell'))
  const px = (x - rect.left) / cell, py = (y - rect.top) / cell
  let front = -Infinity, selected: number | undefined
  for (const [id, box] of actors) {
    if (!box.hit || box.grip?.held || box.hit.z < front) continue
    const u = (px - box.x) / box.width, v = (py - box.y) / box.height
    if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) continue
    const canvas = box.hit.canvas
    const alpha = canvas.getContext('2d')?.getImageData(Math.floor(u * canvas.width), Math.floor(v * canvas.height), 1, 1).data[3]
    if (alpha && alpha > 24) {
      selected = id
      front = box.hit.z
    }
  }
  if (selected !== undefined) return grid.querySelector<HTMLButtonElement>(`button.gm-marker[data-token="${selected}"]`)
}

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
  return paintedFigure(grid, x, y) ?? near ?? base
}
