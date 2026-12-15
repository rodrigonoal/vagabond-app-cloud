import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Pose } from './registration'
import type { Tile } from './miniature'

type Anchor = 'cheek' | 'side' | 'eye'
type Socket = [design: number, anchor: Anchor, dx: number, dy: number, width?: number]
type Set = Partial<Record<Appearance['detail'], Socket>>
// Native offsets follow the painted head, including alternate hairstyles.
// Numbers index the isolated accessories in illustrated/hill-tokens.png.
const fittings: Partial<Record<Origin, Set>> = {
  halfling: {
    freckles: [9, 'cheek', 1, -1],
    paint: [4, 'cheek', 1, -1],
    jewel: [0, 'side', 0, 2],
  },
}

export function accessory(id: Origin, a: Appearance, face: Pose['face'], plates: Tile[]) {
  const fit = fittings[id]?.[a.detail]
  if (!fit) return
  const [design, anchor, dx, dy, width] = fit
  const tile = plates[design]
  const w = width ?? tile[0].length
  const h = Math.round(tile.length * w / tile[0].length)
  const x = face[`${anchor}X`] + dx - Math.floor(w / 2)
  const y = face[`${anchor}Y`] + dy - Math.floor(h / 2)
  return { tile, x, y, w, h, painted: design >= 4 && design <= 11 }
}
