import type { Plan } from './gm-environment-builder'
import { location, site } from './gm-architecture'
import { fortress } from './gm-courts'

function dungeon(p: Plan) {
  const { w, h, m, axis, range, hall, vertical, horizontal, place, flank, full, shape, protect, ground } = site(p)
  const left = range(5, axis - 4),
    right = range(axis + 3, w - 6)
  const split = range(m - 1, m + 1)
  hall(axis - 1, 'none', shape() < 0.65, true)
  protect(axis - 1, 1, 2, h - 2)
  for (const x of [left, right]) {
    const cut = split
    vertical(x, 1, cut, range(2, cut - 3), 2)
    vertical(x, cut + 1, h - 1, range(cut + 1, h - 4), 2)
    p.wall(x, cut, 1)
    if (x === left) {
      for (let i = 1; i < left; i += 2) place('cellBars', i, cut, 'solid', false, [Math.min(2, left - i), 1])
      flank(1, 1, 'bunks', 'barrel')
      place('bed', 1, cut + 1)
      place('washstand', 1, cut + 2)
      if (full()) place('puddle', 2, h - 3)
    } else {
      horizontal(cut, x + 1, w - 1, x + 2, 2)
      place('sarcophagus', w - 4, 2)
      place('statue', w - 2, 1)
      flank(w - 4, h - 2, 'chest', 'crate')
      if (full()) place('rubble', x + 2, 1, 'difficult')
    }
  }
  if (shape() < 0.65) horizontal(split, left + 1, right, axis - 1, 2, true)
  else {
    flank(left + 1, split - 1, 'barrel', 'crate')
    place('statue', right - 1, split)
  }
  for (const x of [left + 1, right - 1]) {
    if (full()) place('pennant', x, 1)
    if (full()) place('pillar', x, split + 2)
  }
  const store = shape() < 0.5
  if (store) {
    place('ledger', w - 4, h - 4)
    place('chair', w - 4, h - 3, 'free')
    place('barrel', w - 2, h - 2)
  } else {
    place('cabinet', w - 2, h - 3)
    place('cargo', w - 4, h - 4)
  }
  if (full()) place('rubble', 1, split - 1, 'difficult')
  for (const y of [2, h - 4]) for (const x of [left + 1, right - 1]) place('pillar', x, y)
  ground('cobblestone', axis - 1, 1, 2, split - 1)
}

function castle(p: Plan) {
  const { w, h, axis, m, range, hall, place, columns, vertical, full, shape, ground, supper } = site(p)
  const wing = shape() < 0.5
  const side = wing ? range(5, 6) : w - range(6, 7)
  const service = wing ? 1 : side + 1
  hall(axis - 1, wing ? 'right' : 'left', false, true)
  vertical(side, 1, h - 1, m + range(-2, 1))
  place('bookshelf', service, 1)
  place('ledger', service + 2, 1)
  place('chair', service + 2, 2, 'free')
  if (wing) {
    place('bookshelf', service, h - 2)
    place('bed', service + 2, h - 3, 'solid', false, [1, 2])
  } else {
    place('cabinet', service, h - 2)
    place('bed', service + 1, h - 2)
  }
  place('statue', axis - 1, 1)
  for (const x of [axis - 2, axis + 1]) {
    place('pennant', x, 1)
    // A broad dais can take opposing returns outside the processional aisle.
    const left = x < axis
    if (w < 20 || !place('stairs', x - Number(left), 2, 'free', !left, [2, 1]))
      place('stairs', x, 2, 'free')
  }
  columns(4, h - 4, 3, range(3, 5))
  ground('wood', axis - 2, 1, 4, 1)
  p.region((x, y) => x >= axis - 1 && x <= axis && y >= 2, 'cobblestone', undefined)
  const far = wing ? w - 5 : 1
  place('fireplace', far + 1, 1)
  for (let y = 4; y < h - 2; y += 3) if (full()) supper(far, y)
}

function stock(p: Plan, shop = false) {
  const { w, h, m, range, hall, vertical, place, shape, full, detail, pick, supper, region } = site(p)
  const west = shape() < 0.5
  const partition = west ? range(6, 8) : w - 1 - range(6, 8)
  const work = west ? 1 : partition + 1
  const start = west ? partition + 1 : 1,
    end = west ? w - 1 : partition
  const loading = range(start + 2, end - 5)
  hall(loading, west ? 'left' : 'right', false, !shop)
  vertical(partition, 1, h - 1, range(m - 2, m + 1))
  place('toolBench', work, 1)
  place('cabinet', work + 2, 1)
  place('ledger', work + 3, 1)
  place('chair', work + 3, 2, 'free')
  place('trolley', work + 1, h - 4)
  for (let y = 4; y < h - 2; y += 2) if (full()) place('crate', west ? 1 : w - 2, y)
  if (shop) {
    const till = range(3, 5)
    for (let x = start; x < end - 1; x += 2) place(x === start ? 'bookshelf' : pick({ cabinet: 2, bookshelf: 1 }), x, 1)
    for (let x = start + 1; x < end - 3; x += 2) place('counter', x, till)
    place('stall', end - 2, till + 2)
    place('bookshelf', work, 2, 'solid', false, [1, 2])
    place('counter', work + 1, h - 2)
    for (let y = till + 3; y < h - 3; y += 3) {
      place(full() ? 'fruitCart' : 'garden', start, y)
      supper(end - 5, y + 1)
    }
  } else {
    place('cargo', start, 1)
    const aisle = range(4, 6)
    for (let x = start; x < end - 1; x += aisle) {
      place('cabinet', x, 2)
      for (let y = 3; y < h - 4; y += h > 21 ? 2 : 1) {
        if (y === m || y === m - 1 || detail() > 0.43 + p.density * 0.52) continue
        place(pick({ cargo: 3, sacks: 2, crate: 4, barrel: 2 }), x, y)
        if (full()) place('crate', x + 1, y)
      }
    }
    place('trolley', start, h - 3)
    place('reel', end - 1, h - 2)
    place('grate', work + 2, h - 3, 'free')
  }
  region((x, y) => x >= loading && x < loading + 3 && y >= h - 5, 'planks', undefined)
}

function village(p: Plan) {
  const { w, h, axis, m, range, place, shape, full, region, protect } = site(p)
  const cross = range(m - 2, m)
  const lane = axis - 1
  const fair = shape() < 0.5
  const ford = lane + (fair ? -2 : 3)
  const span = Math.max(1,Math.min(4,p.passage))
  const river = h - range(5,6)
  const bend = range(2,4)
  const bank = (column:number) => river + Number(column < ford-bend || column >= ford+span+bend)
  protect(ford-1,cross+1,span+2,h-cross-1)
  protect(lane,0,2,cross)
  const market = fair ? lane-4 : lane+4
  place('stall',market,cross-2)
  protect(market,cross-1,2,2)
  protect(market,cross-3,2,1)
  place('footbridge',ford,river,'free',false,[span,2])
  region((column,row)=>row>=bank(column) && row<bank(column)+2,'water','water')
  for (const column of [1,ford-2,ford+span+1,w-2]) {
    if (full()) place('reeds',column,bank(column)+2,'free')
  }
  const walks: { x:number; y:number }[] = []
  for (const [x, end] of [
    [0, lane - 1],
    [lane + 4, w],
  ]) {
    const inset = range(0, 1)
    for (let i = x + inset; i <= end - 3; i += range(4, 5)) {
      const y = range(1, 2)
      if (!p.free(i+1,y+2) || !place('cottage', i, y)) continue
      // A gap through each vegetable plot links the house to the village green.
      const walk = i + 1
      protect(walk, y + 2, 1, 2)
      walks.push({ x:walk, y:y + 2 })
      const outer = i > x ? i - 1 : i + 2
      if (!place('garden', outer, y + 2)) place('bush', i, y + 2)
      if (full()) place('bush', outer < i ? i + 2 : i, y + 2)
      if (full()) place('fence', outer < i ? i : i + 2, y + 3)
    }
    if (end - x > 7 && full()) place('oak', end - 1, 1)
    const byRoad = x ? x : end - 3
    protect(byRoad,cross-1,2,2)
    if (byRoad!==market) place('cart',byRoad,cross-2)
    place('streetlamp', byRoad + 2, cross - 2)
    const green = river + 3
    const plot = x ? w-5 : 1
    const gate = x ? plot : plot+3
    const bed = x ? plot+1 : plot
    protect(gate,green,1,h-green)
    if (place('garden',bed,green+1)) {
      for (const offset of [0,1]) place('fence',bed+offset,green)
      const outer = x ? bed+2 : bed-1
      place('fence',outer,green)
      place('bush',outer,green+1)
      p.ground('dirt',gate,green,1,h-green)
    }
    if ((x===0)!==fair && place('toolBench',plot,cross+2)) place('firewood',plot+2,cross+2)
    place('oak', x ? end - 2 : x + 1, cross + 2)
  }
  place('well', lane, cross)
  for (const x of [3, w - 6]) {
    if (full()) place('cart', x, cross + 2)
    if (full()) place('garden', x + 1, cross + 4)
    if (full()) place('firewood', x, cross - 3)
  }
  region((x, y) => (y > cross ? x>=ford-1 && x<=ford+span : Math.abs(x-lane-1)<3) || Math.abs(y - cross) <= 1 ||
    (y < cross && walks.some(walk=>walk.x===x && y>=walk.y)), 'dirt', undefined)
}

function cemetery(p: Plan) {
  const { w, h, axis, m, range, place, shape, detail, full, door, protect, region } = site(p)
  const lane = axis - 1
  const rear = shape() < 0.5 ? 2 : w - 5
  const path = range(m - 1, m + 1)
  door(lane, h - 1, 3, 1, true)
  protect(lane, 3, 3, h - 4)
  for (const y of [0, h - 1]) for (let x = 0; x < w - 1; x += 2) place('ironFence', x, y)
  place('crypt', rear, 1)
  place('statue', axis, 2)
  for (const x of [0, w - 1]) for (let y = 1; y < h - 1; y += 2) place(y < 4 ? 'pine' : 'bush', x, y)
  for (let x = 2; x < w - 1; x += range(2, 3)) {
    if (x >= lane && x < lane + 3) continue
    for (let y = x >= rear && x < rear + 3 ? 5 : 3; y < h - 2; y += h > 23 ? 4 : 3) {
      if (Math.abs(y - path) < 2) continue
      place('headstone', x, y, 'solid', detail() < 0.5)
      if (full() && p.tokens.length < 115) place('bush', x, y + 1, 'difficult')
    }
  }
  region((x, y) => Math.abs(y - path) < 2 || (x >= lane && x < lane + 3), 'cobblestone', undefined)
}

export function remains(p: Plan, type: 'arcane' | 'continental') {
  const { w, h, axis, m, range, place, detail, worn, full, shape, columns, region, door, protect } = site(p)
  const crack = range(3, 6)
  const side = shape() < 0.5
  const altar = side ? 2 : w - 6
  const offset = range(3, 5)
  const front = range(h - 5, h - 2)
  const gate = axis + (type === 'continental' ? (side ? -3 : 1) : -1)
  door(gate, front, 2)
  place('breachWall',gate-3,front)
  place('footing',gate+2,front,'solid',true)
  protect(gate, front - 2, 2, 4)
  for (const x of [1, w - 2]) {
    for (let y = 2; y < front; y+=range(2,4)) if ((y + crack) % 7 > 1) place('snappedPillar', x, y)
    const limit = x === 1 ? gate - 2 : w - gate - 4
    for (let i = 1; i <= limit-2; i+=3)
      if (i < offset || !worn) place(i === 1 ? 'towerRuin' : 'footing', x === 1 ? x + i : x - i-2, front-Number(i===1))
  }
  if (type === 'arcane') {
    place('monolith', axis - 1, 1)
    for (const x of [axis - offset - 1, axis + offset - 1]) {
      place('monolith', x, range(1, 3))
      place('crystal', x, 6)
    }
    for (const dir of [-1, 1]) for (let i = 0; i < 4; i+=2) place(i?'snappedPillar':'starPost', axis + dir * (5 - i), m + i)
    place('brokenDial',axis-2,m-2,'free')
    region((x, y) => Math.abs(Math.hypot((x - axis) * 0.85, y - m) - 4) < 1.15, 'stone', undefined)
  } else {
    place('colossus', altar, 1)
    place('sevenRing', axis - 1, 1)
    place('altar',axis-1,2)
    place('courtSteps', axis - 1, 4,'free')
    columns(5, front - 1, offset, 3)
    place('ivyArch', side ? w - 5 : 2, 3)
    place('monolith', side ? w - 6 : 3, m)
  }
  for (const x of [2, w - 4]) {
    for (let y = 4; y < h - 1; y += range(2,4)) {
      if (full()) place(detail() < 0.6 ? 'rubble' : 'bush', x, y, 'difficult')
      if (full()) place('fallenPillar', x + 1, y)
    }
    if (type === 'continental') place('oak', x, 0)
  }
  region(
    (x, y) =>
      x >= axis - offset && x < axis + offset && y < front && y > 0 && Math.abs(x - gate) + (y % 4) < offset + 2,
    'cobblestone',
    undefined,
  )
}

export const settlementRecipes = {
  dungeon: location(['Masmorra', 'Dungeon'], 'stone', 'underground', ['cellBars', 'sarcophagus'], dungeon, [22, 16]),
  ruinedKeep: location(['Fortaleza em ruínas', 'Ruined keep'], 'grass', 'outdoor', ['ivyArch', 'statue'], (p) =>
    fortress(p, p.condition!=='occupied'),
  ),
  village: { ...location(['Aldeia', 'Village'], 'grass', 'outdoor', ['cottage', 'well', 'stall', 'footbridge'], village, [22, 17]), version:4 },
  cemetery: location(['Cemitério', 'Cemetery'], 'grass', 'outdoor', ['crypt', 'ironFence', 'statue'], cemetery),
  castleHall: location(
    ['Interior de castelo', 'Castle interior'],
    'stone',
    'interior',
    ['pennant', 'statue', 'stairs'],
    castle,
    [22, 16],
  ),
  warehouseHall: location(['Galpão de carga', 'Warehouse'], 'planks', 'interior', ['cargo', 'toolBench'], (p) =>
    stock(p),
  ),
  shopWorkshop: location(['Loja e oficina', 'Shop and workshop'], 'wood', 'interior', ['toolBench', 'counter'], (p) =>
    stock(p, true),
  ),
}
