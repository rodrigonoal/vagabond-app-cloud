import { catalog, normalizeAppearance } from '@vagabond/domain/appearance'
import type { Portrait } from '@vagabond/domain/sprite'
import { miniature, plate, type BodyPose } from '../miniature'
import type { HarpyHead } from '../harpy'
import { pixels, type Layer } from '../pixels'
import type { Frame } from './overlay'

export type HeadSource = { head: string; fit: HarpyHead['fit'] }

// Replay the indexed material channels of the illustrated action sheets.
// Clothing dyes never reach the fixed leather, page or steel keys.
function costume(frame: Frame, original: boolean) {
  const tile = plate(frame.rows.join('\n'))[0]
  const keyed = frame.rows.some(row => /[!@#]/.test(row))
  const trim = original && frame.originalTrim
  for (const row of tile) for (let x = 0; x < row.length; x++) {
    const n = row[x]
    if (!keyed) {
      if (n >= 13 && n <= 15) row[x] += 60
    } else if (n >= 62 && n <= 64) row[x] = trim ? trim[n - 62] : n - 62 + 73
    else if (n >= 10 && n <= 12) row[x] = n - 10 + 78
    else if (n >= 65 && n <= 67) row[x] = n - 65 + 10
  }
  return tile
}

export function paintPose(ctx: CanvasRenderingContext2D, portrait: Portrait, frame: Frame,
  east: boolean, heads: HeadSource[]) {
  const appearance = normalizeAppearance(portrait)
  const tile = costume(frame, !appearance.trimColor)
  const front = tile.map(row => new Uint8Array(row.length).fill(255))
  for (const [j, l, r] of frame.cover) front[j].set(tile[j].subarray(l, r), l)

  const pose: BodyPose = (_, draw) => {
    draw(tile, frame.x, frame.y, tile[0].length, tile.length, 0, 0, 0)
    return () => {
      layer = 'sleeve'
      draw(front, frame.x, frame.y, tile[0].length, tile.length, 0, 0, 0)
    }
  }
  if (portrait.ancestry === 'harpy') {
    const { feminine, options } = catalog(portrait)
    const source = heads[Number(feminine) * 6 + options.hair.indexOf(appearance.hair)]
    pose.harpyHead = { head: plate(source.head)[0], fit: source.fit }
  }

  // Preserve the original three integer shears around the head's collar.
  // Hands, costume and weapon are already painted at their final positions.
  const radians = (frame.tilt ?? 0) * Math.PI / 180
  const side = -Math.tan(radians / 2), rise = Math.sin(radians)
  const brush = pixels(ctx)
  let layer: Layer = 'body'
  miniature({
    ...brush,
    layer(value) { layer = value },
    box(x, y, w, h, color) {
      if (layer !== 'head' && layer !== 'eye' && layer !== 'beard' && layer !== 'detail')
        return brush.box(x, y, w, h, color)
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        const u = i + Math.round((j - 53) * side)
        const v = j + Math.round((u - 48) * rise)
        brush.box(u + Math.round((v - 53) * side) + frame.head[0], v + frame.head[1], 1, 1, color)
      }
    },
  }, portrait, false, false, pose)
  return brush.finish(east)
}
