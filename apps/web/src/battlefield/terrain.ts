import { reliefVectors } from '@vagabond/domain/gm-relief'
import { cutBounds, paintRelief, reliefChunks } from '../sheet/GmCutaway'
import { rise, span } from '../sheet/gm-cutaway'
import { reliefAccess } from '../sheet/GmRelief'
import type { BattlefieldScene } from './scene'
import { paint, type Plate } from './plates'

export function reliefPlates({ light: { ground }, pitch, surface }: BattlefieldScene, plates: Plate[]) {
  const { relief, at, shift } = ground
  if (!relief?.length) return
  for (const [id, cells] of [...reliefChunks(relief, surface, true)].sort(([first], [second]) => first - second)) {
    const { x, y, w, h } = cutBounds(cells)
    const border = relief.filter((c) => c.x >= x - 1 && c.x <= x + w && c.y >= y - 1 && c.y <= y + h)
    plates.push({
      key: 'cut' + id,
      art: 'cut' + JSON.stringify([id, pitch, surface, border]),
      x,
      y: y * pitch,
      z: -6,
      w,
      h: h * pitch,
      ay: 0,
      source: () => paintRelief(paint(w * span, h * rise).canvas, { cells, at, shift, surface }, pitch === 1),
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
