import { reliefVectors } from '@vagabond/domain/gm-relief'
import { reliefChunks, pixels } from '../sheet/GmCutaway'
import { cutFace, cutFloor, paintCut, paintRise, rise, span } from '../sheet/gm-cutaway'
import { reliefAccess } from '../sheet/GmRelief'
import type { BattlefieldScene } from './scene'
import { paint, type Plate } from './plates'

export function reliefPlates({ light: { ground }, pitch, surface }: BattlefieldScene, plates: Plate[]) {
  const { relief, at, shift } = ground
  if (!relief?.length) return
  for (const [id, cells] of reliefChunks(relief, surface, true)) {
    const xs = cells.map((c) => c.x),
      ys = cells.map((c) => c.y)
    const x = Math.min(...xs),
      y = Math.min(...ys) - 2
    const w = Math.max(...xs) + 1 - x,
      h = Math.max(...ys) + 3 - y
    const border = relief.filter((c) => c.x >= x - 1 && c.x <= x + w && c.y >= y - 1 && c.y <= y + h)
    plates.push({
      key: 'cut' + id,
      art: 'cut' + JSON.stringify([surface, border]),
      x,
      y: y * pitch,
      z: -6,
      w,
      h: h * pitch,
      ay: 0,
      source: async () => {
        const ctx = paint(w * span, h * rise)
        const image = ctx.createImageData(w * span, h * rise)
        for (const cell of cells) {
          const method = cell.level < 0 || cell.trim === 'dip' ? paintCut : paintRise
          const floor = cell.material === 'earth' && cell.level >= 0 ? 'pasture' : cutFloor(cell)
          method(image, cell, at, x * span, y * rise, await pixels(cutFace(cell)), await pixels(floor), shift)
        }
        ctx.putImageData(image, 0, 0)
        return ctx.canvas
      },
    })
  }
  for (const cell of relief)
    reliefVectors.forEach(([dx, dy], i) => {
      const a = reliefAccess(ground, cell, dx, dy, i)
      if (!a) return
      plates.push({
        key: 'access' + [cell.x, cell.y, i],
        art: a.plate + (a.profile ? '-side' : ''),
        x: a.cx,
        y: a.cy * pitch,
        ax: 0.5,
        ay: 0.5,
        z: -5,
        w: a.profile ? a.span : a.width,
        h: a.profile ? a.width : a.span,
        flip: a.profile && a.facing < 0,
        skew: Math.atan(a.tilt * (a.profile ? 0.5 : 1)),
        angle: a.profile ? 0 : a.turn,
      })
    })
}
