import atlas from './atlas/harbor.json'
import type { Brush } from './pixels'

const colors: Record<string, string> = atlas.colors

// Each plate includes the full costume and face. Keep the existing brush's
// ground line, outline and final whole-character reflection.
export function harborPortrait(brush: Brush, key: keyof typeof atlas.poses) {
  const { left, rows } = atlas.poses[key]
  brush.layer?.('body')
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const pixel = row[x]
      if (pixel !== '.') brush.box(left + x, 91 - rows.length + y, 1, 1, colors[pixel])
    }
  })
}
