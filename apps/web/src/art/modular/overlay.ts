// Coordinates are authored in the same ground-relative space as the fists.
// Only the cropped arrays move when an accessory extends past an edge.
export type Frame = {
  x: number
  y: number
  rows: string[]
  cover: number[][]
  facets?: number[][]
  head: number[]
  tilt?: number
  grip: number[]
  off: number[]
  tip: number[]
  offTip?: number[]
  originalTrim?: number[]
}
export type Plate = { rows: string[]; tip: number[] }
// Plate, left, top, optional alternate source pose for a concealed hand.
export type Placement = number[]
export type Cue = { duration: number; event: (number | string)[]; timeline: number[][] }
export type Performance = Cue & {
  name: string
  motion: string
  right: string | null
  left: string | null
  both: boolean
  moves: Record<string, Cue>
  responses: Record<string, Cue>
  frames: Frame[]
}
export type Binding = { base: string; name: string; placements: Placement[]; leather?: boolean }

function applyCover(frame: Frame, plate: Plate, x: number, y: number, palm: RegExp): Frame {
  const width = plate.rows[0].length
  const height = plate.rows.length
  const left = Math.min(frame.x, x)
  const top = Math.min(frame.y, y)
  const dx = frame.x - left, dy = frame.y - top
  const w = Math.max(dx + frame.rows[0].length, x - left + width)
  const h = Math.max(dy + frame.rows.length, y - top + height)
  const [a, b] = frame.off
  if (a < x - 7 || a >= x + width + 7 || b < y - 7 || b >= y + height + 7)
    throw Error('Detached off-hand plate')
  const hand = (u: number, v: number) => palm.test(frame.rows[v - frame.y]?.[u - frame.x] ?? '')
  if (!hand(a, b)) throw Error('Missing off-hand grip')
  let contact = 0
  const rows = Array.from({ length: h }, (_, i) =>
    [...('.'.repeat(dx) + (frame.rows[i - dy] ?? '')).padEnd(w, '.')])
  const front = rows.map(() => new Uint8Array(w))
  for (const [j, start, end] of frame.cover) front[j + dy].fill(1, start + dx, end + dx)
  const anchors = [frame.off, frame.grip, frame.tip]
  for (const [j, line] of plate.rows.entries()) {
    for (let i = 0; i < width; i++) {
      if (line[i] === '.') continue
      const u = x + i, v = y + j
      if (anchors.some(([p, q]) => p === u && q === v) ||
          frame.facets?.some(([r, start, end]) => v === frame.y + r && u >= frame.x + start && u < frame.x + end))
        throw Error('Off-hand plate covers a grip or weapon')
      if (Math.hypot(u - a, v - b) <= 7 && (hand(u, v) || hand(u - 1, v) || hand(u + 1, v) ||
          hand(u, v - 1) || hand(u, v + 1))) contact++
      rows[v - top][u - left] = line[i]
      front[v - top][u - left] = 1
    }
  }
  if (contact < 3) throw Error('Detached off-hand plate')
  const cover: number[][] = []
  for (const [j, row] of front.entries()) {
    for (let i = 0; i < w;) {
      if (!row[i]) { i++; continue }
      const start = i
      while (row[i]) i++
      cover.push([j, start, i])
    }
  }
  const result = {
    ...frame, x: left, y: top, rows: rows.map(row => row.join('')), cover,
    offTip: [x + plate.tip[0], y + plate.tip[1]],
  }
  if (frame.facets && (dx || dy))
    result.facets = frame.facets.map(([j, l, r, owner]) => [j + dy, l + dx, r + dx, owner])
  return result
}

// Resolve once at equipment change. Playback only reads the finished poses.
// The number of retained frames is explicit because a sword's spare-hand
// punch disappears when the book occupies that hand.
export function equipBook(base: Performance, binding: Binding, plates: Plate[]) {
  const { placements, name } = binding
  if (binding.base !== base.name) throw Error('Wrong source performance')
  if (base.left || base.both || (base.right ? base.right !== 'shortsword' || base.motion !== 'Slash' : base.motion !== 'Cast'))
    throw Error('Unsupported book performance')
  // Brown elsewhere can be cloth. Only allow leather on registered gloves.
  const palm = binding.leather ? /[56]/ : /[tuv]/
  const moves = base.motion === 'Slash' ? { Cast: base.moves.Cast } : base.moves
  const cast = base.motion === 'Cast' ? base : moves.Cast
  const release = cast?.timeline.find(([at]) => at === cast.event[0])?.[1]
  if (release === undefined || placements[release]?.[0] !== 2)
    throw Error('Book must open at release')
  const used = new Set([base, ...Object.values(moves), ...Object.values(base.responses)]
    .flatMap(cue => cue.timeline.map(([, i]) => i)))
  if (used.size !== placements.length || placements.some((_, i) => !used.has(i)))
    throw Error('Incomplete book sequence')
  const frames = placements.map((mark, i) => {
    const [cell, x, y, source = i] = mark
    if (mark.length < 3 || mark.length > 4 || !mark.every(Number.isSafeInteger) ||
        !base.frames[source] || !plates[cell]) throw Error('Invalid book placement')
    return applyCover(base.frames[source], plates[cell], x, y, palm)
  })
  return { ...base, name, left: 'spellbook', leftProp: 'focus', moves, frames }
}
