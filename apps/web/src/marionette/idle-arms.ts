import source from '../art/atlas/human.txt?raw'
import { plate } from '../art/miniature'
import { registration } from '../art/registration'
import { fits, type Fit } from './fits'
import type { Actor, Point } from './motion'

export const parts = ['outfit', 'shoulder', 'elbow', 'hand', 'offShoulder', 'offElbow', 'offHand'] as const
export type Part = typeof parts[number]
const tiles = plate(source)
const scarf = tiles[8]
const { frame, foot } = registration('human', 0, 0, tiles[0])
const left = frame.cx + frame.offset - frame.span / 2
const top = foot - frame.h

const leadEdge = [14, 15, 16, 17, 18, 18, 18, 17, 17, 17, 16, 16, 16, 15, 15, 15, 14, 14, 13, 13, 12, 12, 12, 11, 10]
const rearEdge = [44, 42, 40, 39, 39, 39, 39, 39, 40, 40, 41, 41, 42, 42, 43, 43, 43, 44, 44, 44, 45, 45, 46, 47, 48]
const scarfEdge = [46, 48, 49, 50, 51, 53, 54, 54, 53, 53, 53, 54, 54, 53]

function segment(column: number, row: number): Part {
  if (column <= leadEdge[row - 18]) {
    if (row >= 34 || (row >= 31 && column <= [6, 9, 11][row - 31])) return 'hand'
    if (row >= 29 || (row >= 26 && column <= [11, 13, 15][row - 26])) return 'elbow'
    return 'shoulder'
  }
  if (column >= rearEdge[row - 17] && column <= (scarfEdge[row - 17] ?? 58)) {
    if (row >= 34 || (row >= 31 && column >= [51, 48, 46][row - 31])) return 'offHand'
    if (row >= 29 || (row >= 26 && column >= [48, 46, 44][row - 26])) return 'offElbow'
    return 'offShoulder'
  }
  return 'outfit'
}

const scarfHem = [12, 13, 14, 15, 17, 18, 18, 19, 20, 21, 22, 23, 23, 24, 24, 25, 25, 25, 25, 25, 24, 24, 23, 23, 22, 21, 20, 20, 19, 19, 18, 18, 17, 17, 16, 16, 16, 16, 16, 16, 17, 18, 19, 20, 21]
type Cut = Part | 'knuckles' | 'offKnuckles' | 'scarf'

function coverage(column: number, row: number, pigment: number) {
  const owner = segment(column, row)
  const result: Cut[] = [owner]
  if (row >= 14 && row <= scarfHem[column - 9] && owner === 'outfit') result.push('scarf')
  if (owner === 'shoulder' && (column >= 13 || row <= 22)) result.push('outfit')
  if (owner === 'offShoulder' && (column <= 44 || row <= 21)) result.push('outfit')
  if (owner === 'shoulder' && row >= 25 && column <= 15) result.push('elbow')
  if (owner === 'offShoulder' && row >= 25 && column >= 43) result.push('offElbow')
  if (owner === 'elbow' && row <= 28) result.push('shoulder')
  if (owner === 'offElbow' && row <= 28) result.push('offShoulder')
  if (owner === 'hand' && column >= 6 && row <= 35) result.push('elbow')
  if (owner === 'offHand' && column <= 52 && row <= 35) result.push('offElbow')
  if (pigment >= 55 && pigment <= 57) {
    if (owner === 'hand') result.push('knuckles')
    if (owner === 'offHand') result.push('offKnuckles')
  }
  return result
}

const ownership = scarf.map((row, vertical) => Array.from(row, (value, horizontal) =>
  value === 255 ? [] : coverage(horizontal, vertical, value)))

export function partsAt(horizontal: number, vertical: number) {
  const column = Math.floor((horizontal + .5 - left) * scarf[0].length / frame.span)
  const row = Math.floor((vertical + .5 - top) * scarf.length / frame.h)
  return ownership[row]?.[column] ?? []
}

const nearGauntlet = [27, 27, 28, 29, 28, 27, 27, 27, 27, 26, 25, 24, 22, 21]
const farGauntlet = [61, 60, 59, 61, 63, 63, 63, 63, 62, 63, 65, 67, 68, 70]

export function dwarfPartsAt(column: number, row: number, pigment: number): Cut[] {
  const near = column <= nearGauntlet[row - 66]
  const far = column >= farGauntlet[row - 66]
  if (!near && !far) return ['outfit']
  const result: Cut[] = []
  if (row <= (near ? 69 : 68)) result.push('outfit')
  if (row <= 69) result.push(near ? 'shoulder' : 'offShoulder')
  if (row <= 71) result.push(near ? 'elbow' : 'offElbow')
  if (row >= (near ? 69 : 68)) {
    result.push(near ? 'hand' : 'offHand')
    if (pigment >= 55 && pigment <= 57) result.push(near ? 'knuckles' : 'offKnuckles')
  }
  return result
}

const nearVest = [31, 31, 31, 31, 31, 32, 32, 32, 32, 31, 29, 29, 29, 28, 28, 26, 24]
const farVest = [64, 63, 62, 60, 60, 61, 61, 63, 64, 64, 65, 64, 64, 65, 66, 68, 70]

export function orcPartsAt(column: number, row: number, pigment: number): Cut[] {
  const near = column <= nearVest[row - 55]
  const far = column >= farVest[row - 55]
  if (!near && !far) return ['outfit']
  const result: Cut[] = []
  const fist = near ? row >= 64 || (row === 63 && column < 26) : row >= 64 || (row === 63 && column >= 69)
  if (row <= 58) result.push('outfit')
  if (row <= 61) result.push(near ? 'shoulder' : 'offShoulder')
  if (row >= 59 && !fist) result.push(near ? 'elbow' : 'offElbow')
  if (fist) {
    result.push(near ? 'hand' : 'offHand')
    if (pigment >= 55 && pigment <= 57) result.push(near ? 'knuckles' : 'offKnuckles')
  }
  return result
}

const nearBracer = [36, 36, 37, 37, 37, 38, 38, 38, 38, 38, 37, 36, 35, 35, 34, 34, 33, 33, 32, 31]
const farBracer = [57, 57, 56, 56, 56, 57, 57, 58, 58, 59, 59, 60, 60, 61, 61, 61, 62, 63, 64, 65]

export function elfPartsAt(column: number, row: number, pigment: number): Cut[] {
  const near = column <= nearBracer[row - 54]
  const far = column >= farBracer[row - 54]
  if (!near && !far) return ['outfit']
  const result: Cut[] = []
  if (row <= 57) result.push('outfit')
  if (row <= 60) result.push(near ? 'shoulder' : 'offShoulder')
  const wrist = near ? column <= [30, 31, 32, 33][row - 63] : column >= [65, 64, 63, 62][row - 63]
  if (row >= 58 && row <= 66 && !wrist) result.push(near ? 'elbow' : 'offElbow')
  if (wrist || row >= 67) {
    result.push(near ? 'hand' : 'offHand')
    if (pigment >= 55 && pigment <= 57) result.push(near ? 'knuckles' : 'offKnuckles')
  }
  return result
}

const nearMantle = [31, 31, 32, 32, 31, 30, 29]
const farMantle = [63, 62, 61, 61, 61, 61, 62, 63, 64, 65]

export function halflingPartsAt(column: number, row: number, pigment: number): Cut[] {
  const near = column <= nearMantle[row - 76]
  const far = column >= farMantle[row - 71]
  if (!near && !far) return ['outfit']
  const result: Cut[] = [near ? 'hand' : 'offHand']
  if (pigment >= 55 && pigment <= 57) result.push(near ? 'knuckles' : 'offKnuckles')
  return result
}

export function sleeveCuts(start: Point, end: Point, radius: number) {
  const across = end[0] - start[0], down = end[1] - start[1]
  const length = across ** 2 + down ** 2
  return (column: number, row: number) => {
    const along = Math.max(0, Math.min(1, ((column - start[0]) * across + (row - start[1]) * down) / length))
    return (column - start[0] - along * across) ** 2 + (row - start[1] - along * down) ** 2 <= radius ** 2
  }
}

const neighbours = [-97, -96, -95, -1, 1, 95, 96, 97]

function clusters(keys: number[], steps = neighbours) {
  const remaining = new Set(keys)
  const groups: number[][] = []
  for (const start of remaining) {
    const group = [start]
    remaining.delete(start)
    for (const key of group) for (const step of steps) {
      if (remaining.delete(key + step)) group.push(key + step)
    }
    groups.push(group)
  }
  return groups.sort((first, second) => second.length - first.length)
}

export function palmPixels(body: Map<number, number>, [center, middle, first, last]: Fit['near'], radius: number) {
  const skin: number[] = []
  for (let row = first; row <= last; row++) {
    for (let column = center - radius; column <= center + radius; column++) {
      const key = row * 96 + column, pigment = body.get(key)
      if (pigment !== undefined && pigment >= 55 && pigment <= 57) skin.push(key)
    }
  }
  const groups = clusters(skin, [-96, -1, 1, 96])
  const palm = groups.find(group => group.length >= 8 && group.some(key =>
    Math.abs(key % 96 - center) <= 1 && Math.abs(Math.floor(key / 96) - middle) <= 1)) ?? groups[0]
  return new Set(palm)
}

export function fittedHands(actor: Actor, fit: Fit, body: Map<number, number>,
  masks: Record<'near' | 'far', (column: number, row: number, pigment: number) => boolean>) {
  const cuts = new Map<number, Cut[]>()
  const radius = actor === 'golem' ? 11 : actor === 'harpy' ? 3 : actor === 'orc' ? 8 : 7
  for (const side of ['near', 'far'] as const) {
    const [center, middle, first, last] = fit[side]
    const palm = palmPixels(body, fit[side], radius)
    if (actor === 'water-kindled' || actor === 'lepus') {
      const inward = side === 'near' ? 1 : -1
      for (const key of palm) {
        const above = middle - Math.floor(key / 96)
        if (above > 0 && (key % 96 - center) * inward + above > 5) palm.delete(key)
      }
    }
    const hand = side === 'near' ? 'hand' : 'offHand'
    const front = side === 'near' ? 'knuckles' : 'offKnuckles'
    if (fit === fits.golem) {
      const edge = side === 'near' ? [22, 24, 26, 28, 30, 31, 31, 31, 31, 31, 30, 29, 28, 27, 26, 25, 24, 20]
        : [70, 68, 66, 64, 62, 60, 59, 59, 59, 59, 60, 61, 62, 63, 65, 66, 67, 68]
      edge.forEach((inner, offset) => {
        const step = side === 'near' ? -1 : 1
        for (let column = inner; column >= 0 && column < 96; column += step) {
          const key = (60 + offset) * 96 + column
          if (body.get(key) === 0) cuts.set(key, [hand])
        }
      })
    } else if (actor !== 'harpy') {
      for (let row = first; row <= last + 2; row++) {
        for (let column = center - radius - 1; column <= center + radius + 1; column++) {
          const key = row * 96 + column
          const pigment = body.get(key)
          if (pigment === undefined || pigment >= 50 || !masks[side](column, row, pigment)) continue
          if (![-192, -96, -2, -1, 1, 2, 96, 192].some(offset => palm.has(key + offset))) continue
          cuts.set(key, [hand])
        }
      }
    }
    for (let row = first; row <= last; row++) {
      let start = Infinity, end = -Infinity
      for (let column = center - radius; column <= center + radius; column++) {
        if (!palm.has(row * 96 + column)) continue
        start = Math.min(start, column)
        end = column
      }
      for (let column = start; column <= end; column++) {
        const key = row * 96 + column
        if (!body.has(key)) continue
        cuts.set(key, [hand, front])
        for (const offset of [-96, 96, -1, 1, -2, 2]) {
          const edge = key + offset
          if (!cuts.has(edge) && body.get(edge) === 0) cuts.set(edge, [hand])
        }
      }
    }
    if (actor !== 'harpy' && fit !== fits.golem) {
      const outward = side === 'near' ? -1 : 1
      const depth = actor === 'golem' ? 5 : 3
      for (const [key, owners] of [...cuts]) {
        if (owners[0] !== hand) continue
        const vertical = Math.floor(key / 96) - middle
        const horizontal = (key % 96 - center) * outward
        for (const step of [outward, 96, 96 + outward]) {
          if (step === outward ? horizontal < -2 : vertical < 0) continue
          let next = key + step
          while (next !== key + step * (depth + 1) && body.get(next) === 0) next += step
          if (body.has(next)) continue
          for (let edge = key + step; edge !== next; edge += step) {
            if (!cuts.has(edge)) cuts.set(edge, [hand])
          }
        }
      }
    }
  }
  for (const hand of ['hand', 'offHand'] as const) {
    const groups = clusters([...cuts.keys()].filter(key => cuts.get(key)![0] === hand))
    for (const group of groups.slice(1)) for (const key of group) cuts.delete(key)
  }
  for (const group of clusters([...body.keys()].filter(key => !cuts.has(key)))) {
    if (group.length > 24) continue
    const edge = group.flatMap(key => neighbours.map(step => key + step)).find(key => cuts.has(key))
    if (edge !== undefined) for (const key of group) cuts.set(key, [cuts.get(edge)![0]])
  }
  return (column: number, row: number): Cut[] => cuts.get(row * 96 + column) ?? ['outfit']
}

const nearSatchel = [34, 34, 34, 34, 34, 34, 34, 33, 33, 32, 32, 32, 32, 32, 31, 30, 29, 29]
const farSatchel = [60, 59, 58, 58, 58, 58, 58, 59, 62, 63, 65, 66, 66, 66, 66, 66, 66, 66, 66]

export function goblinPartsAt(column: number, row: number, pigment: number): Cut[] {
  const near = column <= nearSatchel[row - 63]
  const far = column >= farSatchel[row - 63]
  if (!near && !far) return ['outfit']
  const result: Cut[] = []
  if (row <= 66) result.push('outfit')
  if (row <= 69) result.push(near ? 'shoulder' : 'offShoulder')
  const fist = near ? row >= 73 || (row === 72 && column <= 28) : row >= 73
  if (row >= 68 && !fist) result.push(near ? 'elbow' : 'offElbow')
  if (fist) {
    result.push(near ? 'hand' : 'offHand')
    if (pigment >= 55 && pigment <= 57) result.push(near ? 'knuckles' : 'offKnuckles')
  }
  return result
}