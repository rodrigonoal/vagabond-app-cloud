import type { Plan } from './gm-environment-builder'
import { site } from './gm-architecture'
import { gmSiteHistory } from './gm-site-history'
import type { GmSceneryId } from './gm-scenery'

// Paving follows the processional axis. One coherent bite takes the
// paving and the pier at the end of the broken arm of the old court.
function paving(p: Plan, axis: number, mid: number, radius: number, flank: number, entry: number, round = false) {
  const age = gmSiteHistory(p.tokens)
  const worn = age === 'collapsed' || age === 'overgrown' || age === 'abandoned'
  const split = 1.7 + p.shape() * 2
  const breach = (x: number, y: number) => {
    const d = (x - axis) * flank
    return worn && d > 1 && Math.abs(y - mid - d * 0.6) < Math.min(3, d * 0.44) + Math.cos(x * 3 + y * 2) * 0.52
  }
  p.region(
    (x, y) => {
      const u = Math.abs(x - axis + 0.5),
        v = Math.abs(y - mid + 0.5)
      const lane = y >= mid && Math.abs(x - entry + 0.5) < (worn ? 1.7 + 0.47 * Math.sin(y + split) : 2)
      if (breach(x, y)) return false
      const lap = round ? Math.hypot(u, v) : Math.max(u, v * 0.92, (u + v) * 0.68)
      return lane || lap < radius + (worn ? 0.65 * Math.sin(2 * y + x + split) : 0)
    },
    'stone',
    undefined,
  )
  p.region((x, y) => breach(x, y) && Math.hypot(x - axis, y - mid) < radius + 1, 'dirt', undefined)
}

// Plant around a single nurse tree. One displaced shoulder opens into
// the court. The ground cover shares the trunk side of the approach.
export function copse(p: Plan, x: number, y: number, dir: number, depth: number, tree: GmSceneryId = 'oak') {
  const { place, shape, detail } = p
  if (!place(tree, x, y, 'solid', dir < 0)) return
  const side = shape() < 0.5 ? 1 : -1
  const count = 1 + Math.floor(shape() * depth)
  for (let i = 1; i <= count; i++) {
    const u = x + dir * (i === 1 ? 1 : i - 1)
    const v = y + side * (i === 1 ? 1 : i)
    if (!p.isRoute(u, v)) place(i === 1 ? 'pine' : i === 2 ? 'oak' : 'stump', u, v, 'solid', i % 2 === 0)
  }
  if (detail() < p.density) place('bush', x - dir, y + 1, 'difficult')
  if (count > 1) place('log', x - (dir > 0 ? 1 : 0), y + side * (count + 1), 'difficult', dir < 0)
}

function colonnade(p: Plan, axis: number, depth: number, gap: number, flank: number, fallen: boolean) {
  for (const d of [-1, 1]) {
    const x = axis + (d < 0 ? -gap : gap - 1)
    for (let i = 0; i < depth; i++) {
      const y = 5 + i * 4
      if (y >= p.rows - 3) break
      const broken = fallen && (d === flank || i === depth - 1)
      if (broken && i === 1) placeFall(p, x, y, d)
      else p.place(broken ? 'snappedPillar' : 'bluePillar', x, y)
    }
  }
}

function placeFall(p: Plan, x: number, y: number, d: number) {
  p.place('fallenPillar', x - (d < 0 ? 1 : 0), y, 'solid', d < 0)
  p.place('rubble', x + d, y + 1, 'difficult')
  if (p.density > 0.5) p.place('bush', x, y - 1, 'difficult')
}

export function fortress(p: Plan, outwork = false) {
  const { w, h, axis: a, m, shape, range, place, protect, door, region, full } = site(p)
  const flank = shape() < 0.5 ? 1 : -1
  const gate = a + (outwork ? flank * 2 : 0)
  const rear = range(2, 3),
    front = h - range(2, 3)
  const center = a - (outwork ? flank * 2 : 0)
  const attack = p.condition !== 'occupied'
  const growth = outwork || p.condition === 'abandoned'
  const left = 1,
    right = w - 4
  // The tower, arch and far parapet share a base line. The cracked
  // return follows the side where the least masonry survived.
  place('ivyArch', center - 1, rear)
  place('statue', center - 3, rear + 2)
  for (const side of [-1, 1]) {
    const broken = side === flank
    const tower = side < 0 ? left : right
    place(
      broken ? (attack ? 'towerRuin' : 'breachTower') : attack ? 'breachTower' : 'watchtower',
      tower,
      rear - 1,
      'solid',
      side < 0,
    )
    const start = side < 0 ? left + 3 : center + 1
    const end = side < 0 ? center - 1 : right
    for (let x = start; x < end; x += 3) {
      const size = Math.min(3, end - x)
      const id =
        size === 1 ? 'broken' : broken && x === start ? 'breachWall' : broken && attack ? 'footing' : 'curtainWall'
      place(id, x, rear, 'solid', side < 0, [size, 1])
    }
    const root = tower + (side < 0 ? 1 : 2)
    if (broken) {
      placeFall(p, root, rear + 2, side)
      if (growth) copse(p, root - side, rear + 4, -side, 2)
      if (outwork) place('towerRuin', tower, front - 1)
    } else {
      place('pennant', tower + 1, rear + 1)
      place('footing', tower, m, 'solid', side < 0)
      if (full()) place('barrel', tower + 1, m - 1)
      place('breachTower', tower, front - 1, 'solid', side > 0)
      if (growth) place('windfall', tower, front - 3)
    }
    const span = Math.min(3, side < 0 ? gate - 1 - (tower + 3) : tower - gate - 1)
    const near = gate + (side < 0 ? -span - 1 : 1)
    if (span > 0)
      place(span === 1 ? 'broken' : broken ? 'breachWall' : 'curtainWall', near, front, 'solid', side < 0, [span, 1])
    if (broken) place('rubble', near + 1, front + 1, 'difficult')
    if (outwork) {
      // Lower courses survive beneath the gap between tower and gate.
      if (!broken) place('footing', side < 0 ? tower + 3 : tower - 3, front, 'solid', side < 0)
      if (!broken) place('well', tower + 1, m + 1)
    }
  }
  door(gate - 1, front, 2, 1, true)
  protect(gate - 1, front - 2, 2, h - front + 2)
  colonnade(p, center, 3, 4, flank, true)
  if (outwork) {
    place('brokenDial', center - 2, m - 2, 'free')
    place('fallenPillar', gate + flank * 3, front - 2)
  } else place('footing', center + 1, rear + 1)
  paving(p, center, m, Math.min(m - 1, 6), flank, gate)
  region(
    (x, y) =>
      y >= rear &&
      y <= front &&
      (((y === front || (y === front - 1 && Math.abs(x - center + 0.5) > 4)) && x > 0 && x < w - 1) ||
        ((x === 2 || x === w - 3) && Math.abs(y - m) > 1 && x < center === flank > 0)),
    'stone',
    undefined,
  )
  region(
    (x, y) =>
      y >= rear &&
      y < front &&
      x > 1 &&
      x < w - 2 &&
      (y <= rear + 2 || (Math.abs(x - center + 0.5) > 4 && Math.abs(y - m) > 2 + Math.sin(y + flank))),
    'cobblestone',
    undefined,
  )
}

export function celestialCourt(p: Plan, seven: boolean, terraced = false) {
  const { w, h, axis, shape, range, place, protect, region, full } = site(p)
  const d = shape() < 0.5 ? 1 : -1
  const a = Math.max(7, Math.min(w - 7, axis + (terraced ? -d : 0)))
  const back = range(2, 3),
    center = back + 5,
    entry = a + (terraced ? d * 2 : 0)
  const step = Math.min(6, Math.floor(w * 0.28))
  const overgrown = seven && p.condition !== 'damaged'
  // The monument and its host precede the pillars and floor detailing.
  if (seven) {
    place('sevenRing', a - 1, back)
    place('ivyArch', a + 4 * d - 1, back + 2, 'solid', d < 0)
    place('brokenDial', a - 2, center - 2, 'free')
    if (terraced) {
      place('breachWall', a - 5, back, 'solid', true)
      place('footing', a + 2, back)
      place('towerRuin', d < 0 ? 1 : w - 4, center + 2)
    }
    // Seven surviving stations, some reduced to a foundation. The
    // ring remains the only seven-socket monument.
    for (let i = 0; i < 7; i++) {
      const angle = (Math.PI * (i - 3)) / 4.3
      const x = a + Math.round(Math.sin(angle) * step)
      const y = center - Math.round(Math.cos(angle) * 4.4)
      if (i === 1 || i === 5) placeFall(p, x, y, i < 3 ? -1 : 1)
      else if (i !== 3) place(i % 2 ? 'broken' : 'snappedPillar', x, y)
    }
    if (overgrown) {
      place('windfall', d < 0 ? 2 : w - 5, h - 3)
      copse(p, d < 0 ? w - 2 : 1, center + 1, d, 3)
    }
    if (terraced) {
      const ruin = d < 0 ? w - 5 : 1
      place('colossus', ruin, back)
      place('bush', ruin + 1, back + 2, 'difficult')
      if (full()) place('mossSlab', ruin, back + 3)
      place('snappedPillar', a + (d > 0 ? 3 : -3), back + 1)
      place('rubble', a + (d > 0 ? 3 : -3), back + 2, 'difficult')
    }
  } else {
    place('starApse', a - 1, back - 1)
    place('starOwl', a - 1, back)
    place('orrery', a - 1 + d * 2, back + 1)
    place('compassDial', a - 2, center - 2, 'free')
    if (terraced) place('moonDial', entry - 1, center + 3, 'free')
    for (const dir of [-1, 1]) {
      const flank = a + (dir < 0 ? -4 : 3)
      place('starPost', flank, back)
      if (terraced) {
        place('bluePillar', flank + dir, back + 1)
        place('curtainWall', flank + (dir < 0 ? -3 : 1), back, 'solid', dir < 0)
      }
      place('bluePillar', a + (dir < 0 ? -step : step - 1), center)
      place('bluePillar', flank, center + 3)
      if (full()) place('bench', flank + (dir < 0 ? -2 : 1), center + 2)
    }
    if (terraced) place('lectern', a + 4 * d, center + 1)
  }
  // The far grove is heavier than the near one, preserving an opening
  // for combatants at the near edge.
  copse(p, 1, back + 1, 1, terraced ? 3 : 2, 'pine')
  copse(p, w - 2, back + 1, -1, terraced ? 2 : 3)
  if (full()) place('log', d < 0 ? w - 4 : 1, h - 3, 'difficult', d < 0)
  protect(entry - 1, center, 2, h - center)
  if (seven) place('footing', entry - (d < 0 ? 4 : -1), h - 3, 'solid', d > 0)
  else {
    place('starPost', entry - 3, h - 3)
    place('starPost', entry + 2, h - 3)
  }
  paving(p, a, center, step + 0.35, d, entry, true)
  region((x, y) => y <= back + 2 && y >= back - 1 && Math.abs(x - a + 0.5) <= 4.5, 'stone', undefined)
  if (terraced)
    region(
      (x, y) => y >= back && y < h - 2 && Math.abs(Math.hypot(x - a + 0.5, y - center + 0.5) - step - 1) < 0.72,
      'cobblestone',
      undefined,
    )
}
