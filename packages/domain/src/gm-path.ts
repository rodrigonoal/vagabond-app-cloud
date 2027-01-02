import { feetPerSquare, metersPerSquare } from './distance'
import type { GmPoint } from './gm-grid'
import type { GmFootprintLayout } from './gm-footprint'

type GmMovementCell = { stop?: boolean; blocked?: boolean; difficult?: boolean; occupied?: boolean }
type InspectCell = (point: GmPoint) => GmMovementCell
type Footprint = GmFootprintLayout
type TraverseEdge = ((from:GmPoint,to:GmPoint)=>GmMovementCell & {rise?:number;vertical?:boolean}) & {flight?:(p:GmPoint)=>number}

export function gmFootprintCenter(anchor: GmPoint & Footprint, footprint: Footprint = anchor): GmPoint {
  return { x: anchor.x + ((footprint.width ?? 1) - 1) / 2, y: anchor.y + ((footprint.height ?? 1) - 1) / 2 }
}

// A center on a grid line belongs to the cell on its right or below for destination picking.
export function gmDestinationCell(center: GmPoint): GmPoint {
  return { x: Math.ceil(center.x), y: Math.ceil(center.y) }
}

export function gmMovementOverlay(origin: GmPoint & Footprint, columns: number, rows: number, budget: number): GmPoint[] {
  if (!(budget > 0) || !Number.isFinite(budget)) return []
  const right = origin.x + (origin.width ?? 1) - 1
  const bottom = origin.y + (origin.height ?? 1) - 1
  const radius = Math.ceil(budget / feetPerSquare)
  const occupied = origin.footprint?.cells
  const area: GmPoint[] = []
  for (let y = Math.max(0, origin.y - radius); y <= Math.min(rows - 1, bottom + radius); y++) {
    for (let x = Math.max(0, origin.x - radius); x <= Math.min(columns - 1, right + radius); x++) {
      const dx = Math.max(0, origin.x - x, x - right)
      const dy = Math.max(0, origin.y - y, y - bottom)
      const reachable = occupied
        ? occupied.some((cell) => gmMovementFits(Math.hypot(x - origin.x - cell.x, y - origin.y - cell.y) * feetPerSquare, budget))
        : gmMovementFits(Math.hypot(dx, dy) * feetPerSquare, budget)
      if (reachable) area.push({ x, y })
    }
  }
  return area
}

export function gmCenterAnchor(center: GmPoint, footprint: Footprint, board?: { columns: number; rows: number }): GmPoint {
  const width = footprint.width ?? 1
  const height = footprint.height ?? 1
  const x = Math.ceil(center.x - (width - 1) / 2 - .5)
  const y = Math.ceil(center.y - (height - 1) / 2 - .5)
  return board ? { x: Math.max(0, Math.min(board.columns - width, x)), y: Math.max(0, Math.min(board.rows - height, y)) } : { x, y }
}

export function gmMovementDistance(from:GmPoint,to:GmPoint,at?:import('./gm-relief').ReliefIndex) {
  const horizontal=Math.hypot(to.x-from.x,to.y-from.y)
  if(!at)return horizontal*feetPerSquare
  const level=(p:GmPoint)=>at(Math.ceil(p.x),Math.ceil(p.y))?.level??0
  return Math.hypot(horizontal,level(to)-level(from))*feetPerSquare
}
export const gmFootprintMovementDistance = (from: GmPoint, to: GmPoint, footprint: Footprint) =>
  gmMovementDistance(gmFootprintCenter(from, footprint), gmFootprintCenter(to, footprint))

export const gmMovementFits = (cost: number, budget: number) =>
  Number.isFinite(cost) && cost - budget <= Number.EPSILON * 8 * Math.max(1, Math.abs(budget), cost)

const pt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const en = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
export function gmFormatMovement(feet: number, english: boolean) {
  return english ? en.format(feet) + ' ft' : pt.format(feet * metersPerSquare / feetPerSquare) + ' m'
}
export function gmFormatMovementGrid(feet: number, english: boolean) {
  const cells = feet / feetPerSquare
  const label = english ? cells === 1 ? 'square' : 'squares' : cells === 1 ? 'quadrado' : 'quadrados'
  return gmFormatMovement(feet, english) + ' · ' + (english ? en : pt).format(cells) + ' ' + label
}

function gmMovementLeg(from: GmPoint & Footprint, to: GmPoint, inspect: InspectCell = () => ({}), footprint: Footprint = from,
  visit?: (point: GmPoint) => void, edge?: TraverseEdge) {
  if (!Number.isSafeInteger(from.x) || !Number.isSafeInteger(from.y) ||
      !Number.isSafeInteger(to.x) || !Number.isSafeInteger(to.y)) {
    throw new RangeError('Movement requires integer grid anchors.')
  }
  let distance = gmFootprintMovementDistance(from, to, footprint)
  if(edge?.flight)distance=Math.hypot(distance,(edge.flight(from)-edge.flight(to))*feetPerSquare)
  if (!distance) return { distance: 0, cost: 0 }
  const dx = to.x - from.x
  const dy = to.y - from.y
  const width = Math.abs(dx)
  const height = Math.abs(dy)
  const spans = Math.max(width, height)
  let x = from.x
  let y = from.y
  let nextX = .5 / width
  let nextY = .5 / height
  let vertical=0,climbCost=0
  let slopes: Map<number,number>|undefined
  while (x !== to.x || y !== to.y) {
    // At a corner the line enters the diagonal cell, with no distance inside either side cell.
    const advanceX = x !== to.x && nextX <= nextY + Number.EPSILON
    const advanceY = y !== to.y && nextY <= nextX + Number.EPSILON
    const previous = edge && {x,y}
    if (advanceX) { x += Math.sign(dx); nextX += 1 / width }
    if (advanceY) { y += Math.sign(dy); nextY += 1 / height }
    if(edge && previous){
      const transition=edge(previous,{x,y})
      if(transition.blocked)return { distance, cost: Infinity }
      // Walls and ladders add a vertical leg. Sloped connections cross
      // the horizontal span and change level during that same span.
      if(transition.rise){
        const lift=transition.rise*feetPerSquare
        if(transition.vertical){
          vertical+=lift
          climbCost+=lift*(transition.difficult?2:1)
        }else{
          const span=Math.max(1,Math.abs(x-from.x),Math.abs(y-from.y))
          ;(slopes??=new Map()).set(span,(slopes?.get(span)??0)+lift)
        }
      }
    }
    const cell = inspect({ x, y })
    if (cell.blocked || cell.stop && (x !== to.x || y !== to.y)) return { distance, cost: Infinity }
    visit?.({ x, y })
  }
  let difficultSpans = 0, slopeDistance=0, slopeCost=0
  for (let span = 1; span <= spans; span++) {
    const point = { x: Math.round(from.x + dx * span / spans), y: Math.round(from.y + dy * span / spans) }
    const difficult=inspect(point).difficult
    if(difficult)difficultSpans++
    const rise=slopes?.get(span)
    if(rise){
      const extra=Math.hypot(distance/spans,rise)-distance/spans
      slopeDistance+=extra
      slopeCost+=extra*(difficult?2:1)
    }
  }
  return { distance:distance+vertical+slopeDistance, cost: (difficultSpans ? distance * (1 + difficultSpans / spans) : distance)+climbCost+slopeCost }
}

export function gmTraceMovement(from: GmPoint & Footprint, through: readonly GmPoint[], to: GmPoint, inspect?: InspectCell,
  visit?: (point: GmPoint) => void, edge?: TraverseEdge) {
  let cost = 0
  let distance = 0
  let point = from
  for (const next of [...through, to]) {
    const leg = gmMovementLeg(point, next, inspect, from, visit, edge)
    cost += leg.cost
    distance += leg.distance
    point = next
  }
  return { cost, distance }
}

// Keep deliberate turns in a drag. Crossing a grid border alone does not add a waypoint.
export function gmDragWaypoints(trace: readonly GmPoint[]) {
  const kept = new Set<number>()
  const intervals = [[0, trace.length - 1]]
  while (intervals.length) {
    const [first, last] = intervals.pop()!
    if (last - first < 2) continue
    const start = trace[first]
    const end = trace[last]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const lengthSq = dx * dx + dy * dy
    let turn = -1
    let greatest = .2
    for (let index = first + 1; index < last; index++) {
      const { x, y } = trace[index]
      const position = lengthSq ? Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSq)) : 0
      const deviation = Math.hypot(x - start.x - position * dx, y - start.y - position * dy)
      if (deviation > greatest) { greatest = deviation; turn = index }
    }
    if (turn < 0) continue
    kept.add(turn)
    intervals.push([first, turn], [turn, last])
  }
  return [...kept].sort((a, b) => a - b).map((index) => ({ x: Math.floor(trace[index].x), y: Math.floor(trace[index].y) }))
}

type MovementCandidate = GmPoint & { cost: number; minimum: number; occupied: boolean; visited: boolean; previous?: MovementCandidate }
export type GmRouteRequest = { destination: GmPoint; report: (anchors: GmPoint[]) => void }
export const movementCache = () => ({
  cells: [] as GmMovementCell[],
  edges: [] as ReturnType<TraverseEdge>[],
  distances: [] as number[],
})

export function gmReachableMovement(from: GmPoint & Footprint, width: number, height: number, budget: number, inspect: InspectCell, route?: GmRouteRequest, edge?: TraverseEdge, cache = movementCache()) {
  if (budget <= 0) return []
  const inspectOnce = (point: GmPoint) => {
    const key = point.y * width + point.x
    return cache.cells[key] ??= inspect(point)
  }
  // Direction matters at ledges. Flight uses endpoint elevations directly.
  const cross = !edge || edge.flight ? edge : (a: GmPoint, b: GmPoint) => {
    const direction = (b.y - a.y + 1) * 3 + b.x - a.x + 1
    return cache.edges[(a.y * width + a.x) * 9 + direction] ??= edge(a, b)
  }
  // Both anchors use the same footprint, so their center offsets cancel.
  const direct = (a: GmPoint, b: GmPoint) => {
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y)
    return cache.distances[dy * width + dx] ??= Math.hypot(dx, dy) * feetPerSquare
  }
  const limit = Math.ceil(budget / feetPerSquare)
  const candidates: MovementCandidate[] = []
  for (let y = Math.max(0, from.y - limit); y <= Math.min(height - 1, from.y + limit); y++) {
    for (let x = Math.max(0, from.x - limit); x <= Math.min(width - 1, from.x + limit); x++) {
      const point = { x, y }
      const minimum = direct(from, point)
      if (!minimum || !gmMovementFits(minimum, budget)) continue
      const { blocked, occupied = false } = inspectOnce(point)
      if (blocked) continue
      const { cost } = gmMovementLeg(from, point, inspectOnce, from, undefined, cross)
      candidates.push({ ...point, cost, minimum, occupied, visited: false })
    }
  }
  const indirect = candidates.filter(({ cost, minimum }) => cost > minimum)
  if (indirect.length) {
    // Visibility graph over legal grid anchors. Every edge is an unobstructed straight segment.
    for (;;) {
      let next: MovementCandidate | undefined
      for (const candidate of candidates) {
        if (!candidate.visited && gmMovementFits(candidate.cost, budget) && (!next || candidate.cost < next.cost)) next = candidate
      }
      if (!next) break
      next.visited = true
      // An interruption permits landing here but never routing through the contact.
      if (inspectOnce(next).stop) continue
      for (const candidate of indirect) {
        if (candidate.visited || candidate.cost === candidate.minimum) continue
        const lowerBound = next.cost + direct(next, candidate)
        if (lowerBound >= candidate.cost || !gmMovementFits(lowerBound, budget)) continue
        const cost = next.cost + gmMovementLeg(next, candidate, inspectOnce, from, undefined, cross).cost
        if (cost < candidate.cost) {
          candidate.cost = cost
          if (route) candidate.previous = next
        }
      }
    }
  }
  const reachable = candidates.filter(({ occupied, cost }) => !occupied && gmMovementFits(cost, budget))
  if (route) {
    let destination = reachable.find(({ x, y }) => x === route.destination.x && y === route.destination.y)
    if (destination) {
      const anchors: GmPoint[] = []
      while (destination) {
        anchors.push({ x: destination.x, y: destination.y })
        destination = destination.previous
      }
      route.report(anchors.reverse())
    }
  }
  return reachable
    .map(({ x, y, cost }) => ({ x, y, cost })).sort((a, b) => a.cost - b.cost || a.y - b.y || a.x - b.x)
}
