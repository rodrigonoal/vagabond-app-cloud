import type { Plan, Recipe } from './gm-environment-builder'
import { location, site } from './gm-architecture'

function station(p: Plan) {
  const { w, h, shape, full, range, place, flank, region, protect } = site(p)
  const left = shape() < 0.5
  const stop = left ? range(2, 5) : w - range(6, 9)
  const line = range(5, 7)
  const second = h > 16 && shape() < 0.55
  const loading = left ? w - 6 : 1
  const foot = range(6, w - 10)
  // The crossing joins both platforms clear of the parked locomotive.
  protect(foot, 2, 2, h - 2)
  protect(1, line - 1, w - 2, 1)
  protect(1, line + 2, w - 2, 1)
  place('station', stop, 0)
  place('canopy', loading, 1)
  flank(loading, 3, 'luggage', 'trolley')
  place('streetlamp', stop - 1, 2)
  place('bench', stop + 1, 3)
  place('bench', loading + 1, 2)
  place('bench', stop + 3, 2, 'solid', false, [1, 2])
  if (full()) place('openTrunk', loading + 3, 2)
  if (p.condition === 'damaged') place('rubble', loading, line - 3, 'difficult')
  const engine = left ? 3 * Math.floor((w - 6) / 3) : 0
  place('engine', engine, line, 'solid', !left, [5, 2])
  for (const y of second ? [line, h - 4] : [line]) {
    for (let x = 0; x < w;) {
      if (y === line && x === engine) {
        x += 5
        continue
      }
      const span = Math.min(3, w - x)
      place('tracks', x, y, 'difficult', false, [span, 2])
      x += span
    }
  }
  const apron = line + 3
  for (let x = 1; x < w - 2; x += range(4, 6)) {
    if (Math.abs(x - foot) < 3) continue
    if (x < foot === left) {
      place('streetlamp', x, apron)
      place('bench', x + 1, apron)
      if (full()) place('luggage', x + 3, apron)
    } else {
      place('cargo', x, apron)
      if (full()) place('trolley', x + 2, apron)
    }
  }
  flank(loading, h - 2, 'cargo', 'crate')
  region((x, y) => x >= foot && x < foot + 2 && y >= 2, 'planks', undefined)
  region((_x, y) => (y >= line - 2 && y < line) || (y >= line + 2 && y < apron + 2), 'planks', undefined)
}

function carriage(p: Plan) {
  const { w, h, range, place, vertical, horizontal, wall, shape, full, region, protect } = site(p)
  const corridor = range(h - 5, h - 4)
  const luggage = shape() < 0.5
  const service = luggage ? 1 : w - 5
  for (let x = 0; x < w; x += 2) place('carWindow', x, 0, 'solid', false, [Math.min(2, w - x), 1])
  wall(0, h - 1, w)
  protect(0, corridor, w, 3)
  for (const x of [0, w - 1]) vertical(x, 1, h - 1, corridor, 2)
  const split = luggage ? 5 : w - 6
  wall(split, 1, 1, corridor - 1)
  horizontal(corridor - 1, service, service + 4, service + 1, 2)
  place('luggage', service, 1)
  place('openTrunk', service + 1, 1)
  if (full()) place('cargo', service + 2, 2)
  place('washstand', service, 3)
  const end = luggage ? w - 1 : split
  for (let x = luggage ? split + 1 : 1; x < end;) {
    const len = end - x >= 10 ? range(4, 5) : end - x
    const to = x + len
    const gap = range(x + 1, to - 2)
    if (to < end) wall(to, 1, 1, corridor - 1)
    horizontal(corridor - 1, x, to, gap, 2)
    place('plushSeat', x, 1)
    if (len >= 5) place('plushSeat', to - 2, 1)
    place('table', x + 1, 3)
    place('chair', x + 1, 4, 'free')
    if (full()) place('luggage', to - 1, 3)
    if (corridor >= 9) place('plushSeat', x, 6)
    x = to + 1
  }
  region((_x, y) => y >= corridor, 'planks', undefined)
}

function institute(p: Plan, type: 'works' | 'university' | 'alchemy') {
  const { w, h, m, full, range, place, hall, vertical, horizontal, shape, flank, region, protect, detail } = site(p)
  const wing = shape() < 0.5
  const split = wing ? range(7, 8) : w - range(8, 9)
  const work = wing ? 1 : split + 1
  const start = wing ? split + 1 : 1,
    end = wing ? w - 1 : split
  const middle = Math.floor((start + end) / 2)
  const first = range(type === 'university' ? 5 : 3, m - 3),
    second = range(m + 1, h - 4)
  hall(middle - 1, wing ? 'left' : 'right', false, type === 'works', m + 2)
  vertical(split, 1, m, first, 2)
  vertical(split, m + 1, h - 1, second, 2)
  p.wall(split, m, 1)
  horizontal(m, work, work + 5, work + 2, 2)
  protect(middle - 1, 5, 2, h - 6)
  if (type === 'works') {
    place('boiler', start, 1)
    place('pipes', start + 2, 1)
    place('gauge', start + 4, 1)
    place('gearbox', end - 3, 1)
    flank(work, 1, 'toolBench', 'cabinet')
    place('ledger', work + 2, 3)
    place('chair', work + 2, 4, 'free')
    const machine = wing ? end - 4 : start
    horizontal(m + 1, machine, machine + 4, machine + 1, 2)
    for (let y = 5; y < h - 3; y += range(3, 4)) {
      // Pair tool stations with their parts bins. Break up long rows
      // of identical drives with a service cart in the loading bay.
      const loading = y > m && y + 4 >= h - 3
      place('toolBench', start + 1, y, 'solid', wing)
      place(full() ? (loading ? 'trolley' : 'gearbox') : 'reel', end - 3, y)
      if (full()) place('crate', start + 1, y + 1)
    }
    flank(work, h - 3, 'cargo', 'barrel')
    place('trolley', work + 2, h - 2)
    if (full()) place('winch', end - 2, 4)
    // Pipe bays and a loading court on the side opposite the office.
    place('pipes', work + 1, h - 5)
    place('valve', work + 3, h - 5)
    if (full()) place('reel', work + 4, h - 3)
  } else if (type === 'university') {
    place('chalkboard', middle - 1, 1)
    place('lectern', middle - 1, 3)
    place('bookshelf', work, 1)
    place('fireplace', work + 2, 1)
    place('bookshelf', work + 4, 1)
    place('ledger', work + 1, 3)
    place('chair', work + 1, 4, 'free')
    flank(work, h - 2, 'retort', 'reagents')
    const reading = range(0,2)
    for (let y = 5; y < h - 3; y += range(3, 4)) {
      for (const west of [true,false]) {
        const deskSide = reading===1 ? y<=m : y>m
        const desk = y===5 || reading===0 || west===deskSide
        const inset = reading===0 || y===5 ? 0 : reading===1 ? 1 : Number(!desk)*2
        const x = west ? Math.max(start+1,middle-4-inset) : Math.min(end-3,middle+1+inset)
        if (desk && place('ledger',x,y)) {
          protect(x,y+1,2,1)
          place('chair',x+Number(west),y+1,'free')
        } else place('bench',x,y)
        if (full() && y>5 && (reading===0 || desk)) place('bookshelf',west?start:end-2,y)
      }
    }
    if (full()) place('bookshelf', end - 3, 1)
    const wingWall = range(3, 5)
    for (const x of [start, end - wingWall]) p.wall(x, 4, wingWall)
    place('cabinet', work + 3, h - 2)
    place('reagents', work + 4, h - 2)
    place('toolBench', work + 1, m + 2)
    place('amethyst', work + 4, m + 2)
  } else {
    // Ventilated wet room, dry storeroom and a writing bay off the main aisle.
    flank(work, 1, 'retort', 'reagents')
    place('washstand', work, 3)
    if (p.condition === 'damaged' || (p.condition === 'occupied' && detail() < 0.5))
      place('puddle', work + 1, 3, 'difficult')
    flank(work, h - 2, 'cabinet', 'barrel')
    flank(work + 1, m + 2, 'reagents', 'chest')
    if (full()) place('crate', work + 3, h - 3)
    const study = wing ? end - 4 : start
    const prep = wing ? start + 1 : end - 4
    place('bookshelf', study, 1)
    place('chalkboard', study + 2, 1)
    place('ledger', study + 1, 3)
    place('chair', study + 1, 4, 'free')
    place('cabinet', prep, 1)
    place('reagents', prep + 1, 1)
    place('toolBench', prep, m - 2)
    if (full()) place('barrel', prep + 2, m - 2)
    place('screen', study, m)
    place('bench', study + 1, m + 2)
    const nook = range(3, 5)
    p.wall(wing ? end - nook : start, h - 4, nook)
    place('cabinet', study + 1, h - 3)
    place(p.condition === 'abandoned' ? 'openTrunk' : 'reagents', study + 2, h - 3)
    place('boiler', prep, h - 3)
    if (full()) place('firewood', prep + 2, h - 3, 'free')
  }
  region((x, y) => (x >= work && x < work + 6 && y > m) || (y >= h - 4 && Math.abs(x - middle) < 2), 'stone', undefined)
}

function district(p: Plan) {
  const { w, h, m, axis, place, range, shape, full, yard, region } = site(p)
  const lane = axis - 1
  const bend = shape() < 0.5 ? 2 : -2
  const paths: {start:number; end:number}[] = []
  for (const [x, to] of [
    [0, lane - 1],
    [lane + 4, w],
  ]) {
    const front = range(4, m - 2)
    const home = range(x + 1, to - 5)
    place('townhouse', home, 0, 'solid', x > 0)
    yard(x, 1, to - x, front, home)
    paths.push({start:home+1,end:front+1})
    // The pair of central paving stones leads all the way to the front door.
    if (!place('garden', home - 1, 2)) place('garden', home + 3, 2)
    if (to - x >= 9) {
      const annex = home - x >= 4 ? x : to - 4
      place('townhouse', annex, 0)
    }
    place('streetlamp', home - 1, front)
    if (full()) place('hibiscus', home + 4, 2)
    const lower = x === 0 ? 0 : to - 6
    // A public fountain faces a sheltered seating court across the
    // main street. Both anchor the same two-cell garden bay.
    const fountain = bend > 0 === (x === 0)
    place(fountain ? 'riverFont' : 'bench', lower + 2, m + 4, 'solid')
    for (let i = x; i < to - 1; i += 2) place('ironFence', i, m + 2)
    const inset = x ? x + 1 : to - 4
    place('streetlamp', inset, m + 1)
    place('hibiscus', inset, m + 4)
    if (full()) place(fountain ? 'bench' : 'garden', inset, m + 5, 'solid')
    for (let i = lower; i < lower + 6; i += 2) {
      place('garden', i, h - 2)
      if (full()) place('bush', i, m + 4)
    }
  }
  region((x, y) => Math.abs(x - axis - (y > m ? bend : 0)) > 2 && Math.abs(y - m) > 1 &&
    !paths.some(path=>x >= path.start && x < path.start + 2 && y<=path.end), 'grass', undefined)
}

export const bayRecipes = {
  railStation: location(
    ['Estação ferroviária', 'Railway station'],
    'cobblestone',
    'outdoor',
    ['station', 'engine', 'tracks', 'canopy', 'luggage'],
    station,
    [22, 15],
    0.67,
  ),
  railCarriage: location(
    ['Vagão de passageiros', 'Railway carriage'],
    'wood',
    'interior',
    ['carWindow', 'plushSeat', 'luggage'],
    carriage,
    [23, 12],
    0.5,
  ),
  industrialWorks: location(
    ['Oficina industrial', 'Industrial workshop'],
    'stone',
    'interior',
    ['boiler', 'gearbox', 'toolBench'],
    (p) => institute(p, 'works'),
    [22, 17],
  ),
  university: { ...location(
    ['Universidade', 'University'],
    'wood',
    'interior',
    ['chalkboard', 'bookshelf', 'retort', 'lectern'],
    (p) => institute(p, 'university'),
    [22, 17],
  ), version:3 },
  richDistrict: location(
    ['Bairro nobre', 'Wealthy district'],
    'cobblestone',
    'outdoor',
    ['townhouse', 'garden'],
    district,
    [24, 17],
  ),
  alchemyLab: location(
    ['Oficina alquímica', 'Alchemical workshop'],
    'planks',
    'interior',
    ['retort', 'cabinet', 'reagents'],
    (p) => institute(p, 'alchemy'),
    [22, 17],
  ),
} satisfies Record<string, Recipe>
