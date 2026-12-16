import type { Tile } from './miniature'

// Apply a palette only to the painted flame or the lantern glass before
// scaling, hand occlusion and mirroring. Preserve the shaft and wire.
export function lightTiles(plates: Tile[]) {
  const exposed = (palette: number[]) =>
    plates.map((tile, index) =>
      tile.map((row, y) =>
        row.map((v, x) => {
          const flame = index === 0 && y <= 16 && ((v >= 10 && v <= 15) || v === 47)
          const pane = index === 1 && y >= 15 && y <= 20 && x >= 5 && x <= 11 && [7, 8, 9, 13, 14, 15].includes(v)
          if (!flame && !pane) return v
          return palette[v === 9 || v === 15 ? 3 : v === 14 || v === 8 ? 2 : v === 12 || v === 11 ? 1 : 0]
        }),
      ),
    )
  return { warm: exposed([14, 15, 16, 20]), cold: exposed([39, 40, 48, 20]), off: exposed([1, 2, 3, 21]) }
}
