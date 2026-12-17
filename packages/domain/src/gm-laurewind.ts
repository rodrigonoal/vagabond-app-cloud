import type { Plan, Recipe } from './gm-environment-builder'
import { location, site } from './gm-architecture'
import { bayRecipes } from './gm-bay'
import { sanctuaryRecipes } from './gm-sanctuaries'
import { remains } from './gm-settlements'
import { stormRoad } from './gm-trails'

function caravan(p: Plan) {
  const { w, h, m, axis, shape, full, range, place, flank, region, protect } = site(p)
  const west = shape() < 0.5
  const kitchen = west ? 4 : w - 7
  const yard = west ? w - 7 : 4
  const opening = range(3, w - 6)
  const top = range(0, 2)
  protect(opening, h - 5, 3, 5)
  place('horseLine', yard, top)
  place('toolBench', yard + 1, top + 3)
  place('vardo', kitchen, top)
  flank(kitchen, top + 3, 'firewood', 'sacks')
  for (const x of [1, w - 4]) {
    for (let y = range(1, 3); y < h - 4; y += range(4, 5)) {
      if (Math.abs(y - m) < 2 && shape() < 0.5) continue
      place(shape() < 0.5 ? 'tent' : 'vardo', x, y, 'solid', x > axis)
      if (full()) place('bedroll', x, y + 2, 'free')
    }
    if (full()) place('cart', x, h - 2)
  }
  place('tent', axis - 1, 1)
  place('cookpot', kitchen, m)
  place('bench', kitchen, m + 2)
  place('table', kitchen + 1, m - 1)
  place('chair', kitchen + 3, m - 1, 'free')
  const fire = axis + range(-1, 1)
  place('fire', fire, m)
  place('log', fire - 1, m - 2)
  place('bench', fire, m + 2)
  if (full()) place('bedroll', fire - 3, m, 'free')
  place('trapeze', yard, m)
  place('hoops', yard + 2, m + 1)
  for (let x = 3; x < w - 3; x += 4) {
    if (full()) place('vardo', x, h - 3)
    else place('tent', x, h - 3)
  }
  region(
    (x, y) => Math.hypot((x - axis) * 0.67, y - m) < 4 || (Math.abs(x - opening - 1) < 2 && y > m),
    'dirt',
    undefined,
  )
}

function circus(p: Plan) {
  const { w, h, m, range, place, shape, full, region, protect } = site(p)
  const left = shape() < 0.5
  const ring = Math.floor(w * (left ? 0.41 : 0.59))
  const center = range(m, m + 2)
  const back = left ? w - 6 : 1
  protect(ring - 2, center + 3, 4, h - center - 3)
  const entrance = shape() < 0.5 ? ring - 2 : back
  place('bigTop', entrance, 0)
  place('circusRing', ring - 3, center - 2, 'free')
  place('trapeze', ring - 2, center - 4)
  place('vardo', entrance === back ? ring - 2 : back, 1)
  place('hoops', back + 3, 3)
  place('screen', back + 1, 4)
  place('openTrunk', back, 4)
  place('toolBench', back, m)
  // A break between the stands gives performers access from the prop wagon.
  protect(Math.min(back + 1, ring), center - 3, Math.abs(back + 1 - ring), 1)
  place('luggage', back, 5)
  place('chest', back + 1, 5)
  for (const dir of [-1, 1]) {
    const x = dir < 0 ? ring - 7 : ring + 4
    place('bleachers', x, center - 5)
    if (full()) place('pennant', x + 1, center - 6)
    const seat = dir < 0 ? ring - 4 : ring + 3
    for (let y = center - 2; y < center + 2; y++) {
      if (y === center && (dir === 1) === left) continue
      place('chair', seat, y, 'free', dir > 0)
    }
    if (full()) place('shelter', x, h - 3)
  }
  const enclosure = range(3, 6)
  for (let i = 0; i < enclosure; i++) place('fence', back + i, m + 2)
  place('coil', back + 2, m, 'free')
  place('tent', back, m + 4)
  place('cart', back + 2, m + 4)
  for (const x of [ring - 3, ring + 2]) place('pennant', x, h - 3)
  if (full()) place('fruitCart', left ? w - 4 : 1, h - 3)
  region(
    (x, y) => (Math.abs(x - ring) < 5 && y >= center - 3) || (Math.abs(x - back - 2) < 3 && y < m),
    'sand',
    undefined,
  )
}

function market(p: Plan) {
  const { w, h, axis, range, full, shape, place, flank, region, protect } = site(p)
  const cross = range(6, h - 6)
  const slip = shape() < 0.5 ? 2 : -2
  const aisle = (y: number) => axis + Number(y > cross) * slip
  protect(0, cross - 1, w, 3)
  for (let y = 0; y < h; y++) protect(aisle(y) - 1, y, 3)
  for (const x of [1, w - 5]) {
    place('townhouse', x, 0)
    place('hibiscus', x, 2)
    if (full()) place('garden', x + 3, 2)
  }
  for (const sign of [-1, 1]) {
    const offset = sign < 0 ? -5 : 2
    const outer = sign < 0 ? 1 : w - 4
    place('shelter', axis + offset, 1)
    flank(axis + offset, 3, sign < 0 ? 'fruitCart' : 'stall', 'sacks')
    // Stagger awnings so every counter can be seen over the next roof.
    for (let y = cross + 2; y < h - 1; y += range(3, 4)) {
      const x = aisle(y) + offset + (y === cross + 2 ? 0 : sign)
      place(shape() < 0.45 ? 'fruitCart' : 'stall', x, y, 'solid', sign > 0)
      if (full()) place('fishTub', x + 2, y)
      protect(x, y + 1, 2)
      if (full()) place('puddle', x, y + 1)
      if (full()) place(y < h - 4 ? 'shelter' : 'cart', outer, y)
    }
    for (let i = 0; i < range(2, 4); i++) place('fence', outer + i, cross - 2)
    place('streetlamp', outer, cross + 2)
    // Face each seller towards an open rank. Put stock beside the awning,
    // leaving a return route between the square and the outer carts.
    for (let y = 5; y < cross - 4; y += 3) {
      place('fruitCart', outer, y)
      place('shelter', axis + offset, y)
      if (full()) place('sacks', axis + offset + 2, y + 1)
    }
    place('cart', outer + 1, Math.max(4, cross - 3))
    place('puddle', outer, cross - 1)
    if (full()) place('hibiscus', outer + 2, h - 2)
  }
  region((x, y) => Math.abs(x - aisle(y)) < 2 || Math.abs(y - cross) <= 1, 'stone', undefined)
}

function spring(p: Plan) {
  const { w, h, axis, m, range, place, shape, full, hall, vertical, supper, region } = site(p)
  const west = shape() < 0.5
  const room = west ? 1 : w - 6
  const bar = west ? w - 6 : 1
  const entry = axis + range(-2, 0)
  hall(entry, 'none', false, true)
  vertical(west ? 6 : w - 7, 1, m + 2, m - 2, 2)
  place('stage', axis - 2, 1)
  place('harp', axis + 2, 2)
  place('unicorn', entry - 2, h - 2)
  place('ledger', entry + 3, h - 2)
  place('coatStand', entry + 5, h - 2)
  place('plushSeat', room + 1, 1)
  supper(room, 3)
  place('fireplace', room + 3, 1)
  place('plushSeat', room + 1, 5)
  if (full()) place('screen', room + 1, m + 1)
  place('bench', room + 1, h - 3)
  place('hibiscus', room, h - 2)
  place('cabinet', bar, 1)
  place('barrel', bar + 1, 1)
  for (let i = 0; i < 4; i += 2) place('counter', bar + i, 3)
  for (let y = 6; y < h - 3; y += range(3, 4)) {
    for (const x of [axis - 5, axis + 1, bar]) {
      supper(x, y)
      if (full()) place('plushSeat', x + 1, y - 1)
    }
  }
  place('screen', entry - 3, h - 4)
  place('screen', entry + 4, h - 4)
  region(
    (x, y) => (Math.abs(x - axis) < 4 && y < 5) || (x >= entry && x < entry + 3 && y >= h - 5),
    'planks',
    undefined,
  )
}

export const laurewindRecipes = {
  ...sanctuaryRecipes,
  ...bayRecipes,
  magicalRuins: location(['Ruínas arcanas', 'Ancient magical ruins'], 'dirt', 'outdoor', ['monolith', 'crystal'], (p) =>
    remains(p, 'arcane'),
  ),
  caravan: location(
    ['Acampamento da caravana', 'Caravan encampment'],
    'grass',
    'outdoor',
    ['vardo', 'tent', 'horseLine', 'cookpot', 'trapeze', 'toolBench'],
    caravan,
    [24, 18],
  ),
  circus: location(
    ['Circo itinerante', 'Travelling circus'],
    'grass',
    'outdoor',
    ['bigTop', 'trapeze', 'bleachers', 'circusRing', 'hoops'],
    circus,
    [24, 18],
  ),
  emberMarket: location(
    ['Feira de Emberbay', 'Emberbay market'],
    'cobblestone',
    'outdoor',
    ['fruitCart', 'shelter', 'stall'],
    market,
    [24, 17],
  ),
  unicornSpring: location(
    ['Fonte do Unicórnio', 'Unicorn’s Spring'],
    'wood',
    'interior',
    ['stage', 'harp', 'unicorn', 'counter'],
    spring,
    [24, 17],
  ),
  stormRoad: {
    ...location(
      ['Estrada após a tempestade', 'Storm-damaged road'],
      'grass',
      'outdoor',
      ['windfall', 'breach', 'ruts'],
      stormRoad,
      [22, 17],
    ),
    water: true,
  },
  continentalRuins: location(
    ['Ruínas continentais', 'Ancient continental ruins'],
    'grass',
    'outdoor',
    ['colossus', 'sevenRing', 'altar'],
    (p) => remains(p, 'continental'),
  ),
} satisfies Record<string, Recipe>
