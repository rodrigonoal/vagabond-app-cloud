import { reliefVectors, type GmRelief } from '@vagabond/domain/gm-relief'
import { cutBounds, paintRelief, reliefChunks } from '../sheet/GmCutaway'
import { rise, span } from '../sheet/gm-cutaway'
import { projectGround, reliefAccess, type Ground } from '../sheet/GmRelief'
import { scenePitch } from '../sheet/GmSceneArt'
import type { BattlefieldScene } from './scene'
import { paint, type Plate } from './plates'

export type StairFlight = {
  x: number; y: number; dx: number; dy: number; width: number; run: number
  top: number; bottom: number; wood: boolean; ladder?: boolean
}

const groundCache = new WeakMap<GmRelief, Ground>()
const reliefCache = new WeakMap<GmRelief, Map<string, { plates: Plate[]; stairs: StairFlight[] }>>()

export function stairGround(ground: Ground) {
  if (ground.pitch !== 1 || !ground.relief?.length) return ground
  let cached = groundCache.get(ground.relief)
  if (!cached) {
    cached = projectGround(ground.relief, scenePitch(true))
    groundCache.set(ground.relief, cached)
  }
  return cached
}

export function reliefPlates({ light: { ground }, pitch, surface }: BattlefieldScene, plates: Plate[]) {
  const { relief, at, shift } = ground
  if (!relief?.length) return [] as StairFlight[]
  const cacheKey = `${pitch}:${surface ?? ''}`
  let byKey = reliefCache.get(relief)
  const hit = byKey?.get(cacheKey)
  if (hit) {
    for (let i = 0; i < hit.plates.length; i++) plates.push(hit.plates[i])
    return hit.stairs.slice()
  }
  const builtPlates: Plate[] = []
  const stairs: StairFlight[] = []
  for (const [id, cells] of [...reliefChunks(relief, surface, true)].sort(([first], [second]) => first - second)) {
    const { x, y, w, h } = cutBounds(cells)
    const border = relief.filter((c) => c.x >= x - 1 && c.x <= x + w && c.y >= y - 1 && c.y <= y + h)
    builtPlates.push({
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
  const accessGround = stairGround(ground)
  const flights = new Map<string, StairFlight>()
  for (const cell of [...relief].sort((first,second) => first.y - second.y || first.x - second.x))
    reliefVectors.forEach(([dx, dy], i) => {
      const a = reliefAccess(accessGround, cell, dx, dy, i)
      if (!a) return
      if (a.via === 'stairs' || a.via === 'ladder') {
        const here = accessGround.shift(cell) * accessGround.pitch
        const there = accessGround.shift({x:cell.x+dx,y:cell.y+dy}) * accessGround.pitch
        const direction = Math.sign(here - there)
        const top = Math.max(here,there), bottom = Math.min(here,there)
        const ladder = a.via === 'ladder'
        const wood = ladder || cell.material === 'timber' || cell.material === 'bridge'
        const run = ladder ? .36 : Math.min(1.1, .72 + (top - bottom) * .32)
        const offset = .5 + direction * (ladder || pitch === 1 ? 0 : .18)
        const x = cell.x + .5 + dx * offset, y = cell.y + .5 + dy * offset
        const key = [dx * direction,dy * direction,dx ? x : y,top,bottom,wood].join('/')
        const previous = flights.get(key)
        if (!ladder && previous && Math.abs((dx ? y - previous.y : x - previous.x) - (Math.round(previous.width) + 1) / 2) < .01) {
          if (dx) previous.y += .5
          else previous.x += .5
          previous.width++
          return
        }
        const flight = {x,y,dx:dx*direction,dy:dy*direction,top,bottom,width:ladder ? .42 : .94,run,wood,ladder}
        stairs.push(flight)
        if (!ladder) flights.set(key,flight)
        return
      }
      if (pitch === 1) return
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
      builtPlates.push(access)
    })
  if (!byKey) {
    byKey = new Map()
    reliefCache.set(relief, byKey)
  }
  byKey.set(cacheKey, { plates: builtPlates, stairs })
  for (let i = 0; i < builtPlates.length; i++) plates.push(builtPlates[i])
  return stairs.slice()
}
