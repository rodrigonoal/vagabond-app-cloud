import { gmAreaBounds, type GmArea } from '@vagabond/domain/gm-area-geometry'
import type { Ground } from '../sheet/GmRelief'

export function projectedArea(area: GmArea, ground: Pick<Ground, 'shift' | 'pitch'>, liftAt = area.origin,
  coneEdge: 'arc' | 'straight' = 'arc') {
  const box = gmAreaBounds(area)
  if (!box) return
  const { x, y, width: w, height: h, angle, forward = 0, cubes } = box
  const pitch = ground.pitch
  const v = y - ground.shift(liftAt)
  if (cubes !== undefined)
    return { cells: Array.from({ length: cubes }, (_, i) => ({ x: x + (i % w), y: v + Math.floor(i / w) })) }
  if (angle === undefined) return { x, y: v * pitch, w, h: h * pitch, round: area.tool !== 'glyph' }
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const point = (u: number, t: number) => [
    x + (u + forward) * cos - t * sin,
    (v + (u + forward) * sin + t * cos) * pitch,
  ]
  if (area.tool === 'cone') {
    // A committed cast reaches the entire far edge used by gmAreaCoverage.
    if (coneEdge === 'straight') return { points: [...point(0, 0), ...point(w, h / 2), ...point(w, -h / 2)] }
    const spread = Math.atan(.5)
    return { points: [...point(0,0), ...Array.from({length:25}, (_,i) => {
      const a = spread * (1-i/12)
      return point(w*Math.cos(a), w*Math.sin(a))
    }).flat()] }
  }
  return {
    points: [
      ...point(0, -h / 2), ...point(0, h / 2),
      ...point(w, h / 2),
      ...point(w, -h / 2),
    ],
  }
}
