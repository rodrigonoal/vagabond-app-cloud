import type { Plate } from './plates'

export function coversActor(plate: Plate, image: ImageData, height: number, center: number, feet: number,
  span: number, tall: number) {
  const cosine = Math.cos(plate.skew ?? 0)
  const slope = Math.sin(plate.skew ?? 0)
  const anchor = plate.ax ?? 0
  const base = plate.x + (plate.flip ? plate.w * (1 - 2 * anchor) : 0)
  for (let column = -2; column <= 2; column++) {
    const across = (center + column * span * .19 - base) / cosine
    const pixel = Math.floor((anchor + (plate.flip ? -across : across) / plate.w) * image.width)
    if (pixel < 0 || pixel >= image.width) continue
    const bottom = feet - plate.y - across * slope
    for (let row = 1; row <= 7; row++) {
      const line = Math.floor(((plate.ay ?? 1) + (bottom - tall * row / 8) / height) * image.height)
      if (line >= 0 && line < image.height && image.data[(line * image.width + pixel) * 4 + 3] >= 64) return true
    }
  }
  return false
}