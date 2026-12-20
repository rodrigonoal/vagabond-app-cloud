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
  const flights = new Map<string, Plate>()
  for (const cell of [...relief].sort((a,b) => a.x - b.x))
    reliefVectors.forEach(([dx, dy], i) => {
      const a = reliefAccess(ground, cell, dx, dy, i)
      if (!a) return
      // Adjoining treads along one crest form a single flight. Keep ladders
      // independent and never bridge a gap or a change in grade.
      const run = a.near && a.via === 'stairs' ? [a.cy, a.span, a.plate].join('/') : undefined
      const previous = run && flights.get(run)
      if (previous && Math.abs(previous.x + previous.w / 2 - (a.cx - .5)) < .05) {
        previous.x += .5
        previous.w += 1
        return
      }
      const access: Plate = {
        key: 'access' + [cell.x, cell.y, i],
        art: a.plate + (a.profile ? '-side' : ''),
        x: a.cx,
        y: a.cy * pitch,
        ax: 0.5,
        ay: 0.5,
        z: -5,
        w: a.profile ? a.span : a.width,
        h: a.profile ? (a.delta + .38) * pitch : a.span,
        flip: a.profile && a.facing < 0,
        skew: a.profile ? 0 : Math.atan(a.tilt),
        angle: a.profile ? 0 : a.turn,
      }
      plates.push(access)
      if (run) flights.set(run, access)
    })
}
