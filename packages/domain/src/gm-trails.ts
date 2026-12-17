import type { Plan } from './gm-environment-builder'
import { location, site } from './gm-architecture'
import { copse } from './gm-courts'

// Paths follow two displaced landings with room for a multi-cell base on each bend.
function trail(p: Plan, winding = false) {
  const s = site(p)
  const { w, m, shape, range } = s
  const side = shape() < 0.5 ? 1 : -1
  const start = m + side * range(1, 3),
    end = m - side * range(1, 3)
  const pivot = range(5, w - 7)
  const bend = winding ? shape() * Math.PI : 0
  const yAt = (x: number) => Math.round(start + (end - start) * Math.max(0, Math.min(1, (x - pivot + 4) / 9))
    + (winding ? Math.sin(bend + x * .58) * .85 : 0))
  for (let x = 0; x < w; x++) p.protect(x, yAt(x) - 1, 1, 3)
  return { ...s, yAt, pivot }
}

function forest(p: Plan) {
  const { w, h, pivot, yAt, place, range, detail, full, pick, region } = trail(p, true)
  const clearing = range(3, 5)
  place('oak', 1, 1)
  place('pine', w - 2, 1)
  place('log', 1, h - 2, 'difficult')
  const spur = (y:number) => pivot + Math.round(2 * Math.sin(y * .48))
  for (let y = 0; y < yAt(pivot); y++) p.protect(spur(y), y, 2)
  for (const dir of [-1, 1]) {
    for (let x = 0; x < w; x += range(3, 5)) {
      const gap = Math.abs(x - pivot) < clearing ? 4 : range(2, 3)
      const edge = yAt(x) + dir * gap
      const species = pick({ oak: 3, pine: 4 })
      const cohort = range(3,8)
      for (let i = 0; i < cohort && p.tokens.length < 110; i++) {
        const a = x + range(-1, 2), y = edge + dir * range(0, Math.max(2, Math.floor(h/3)))
        if (y < 0 || y >= h || Math.abs(y - yAt(a)) < 2) continue
        const low = y>h-4
        place(low ? pick({bush:2,stump:2,log:1}) : i===1?species==='oak'?'pine':'oak':species, a, y, 'solid', detail() < .5)
        if (full()&&!low) place(pick({ bush: 3, boulder: 1, stump: 2 }), a + 1, y + dir, 'difficult')
      }
    }
  }
  region((x, y) => Math.abs(y - yAt(x)) <= 1 || Math.hypot(x - pivot, y - yAt(pivot)) < clearing ||
    (y < yAt(pivot) && Math.abs(x-spur(y)-.5)<1), 'dirt', undefined)
}

function heights(p: Plan, sand = false) {
  const { w, h, pivot, yAt, place, range, detail, full, region } = trail(p)
  const headland = range(3, 6)
  for (let x = 0; x < w; x += 3) {
    const high = Math.min(yAt(x), yAt(x + 2)) - Math.max(3, Math.floor(h * 0.17))
    const low = Math.max(yAt(x), yAt(x + 2)) + Math.max(3, Math.floor(h * 0.17))
    const width = Math.min(3, w - x)
    if (!sand || x <= headland || (x>=w-6&&width===3)) {
      place(sand ? 'butte' : 'ridge', x, 0, 'solid', detail() < 0.5, [width, Math.max(2, high - range(0, 1))])
      if (full()) place(sand ? 'cactus' : 'boulder', x + 1, high)
      if (sand && x===0) place('talus',x,high-1,'difficult')
    }
    if (!sand && low < h - 1) place('ledge', x, low, 'solid', false, [width, h - low])
    if (full() && (!sand || Math.abs(x-pivot)<=4)) place('rubble', x, yAt(x) + 2, 'difficult')
  }
  if (sand) {
    place('talus', w-4, h-2)
    if (full()) place('cactus', w-5, h-3)
    place('ivyArch', pivot, h - 3)
    place('cactus', 0, h - 2)
    for (let i = 2; i < 5; i++) place(i===3 ? 'rubble' : 'broken', pivot + i, h - range(1, 3))
    region((x, y) => Math.hypot((x-pivot)*.73, y-h+2)<2.8, 'dirt', undefined)
  } else {
    place('trailCairn', pivot, yAt(pivot) - 2)
    region((x, y) => Math.abs(y - yAt(x)) <= 1, 'dirt', undefined)
  }
}

function swamp(p: Plan) {
  const { w, h, pivot, yAt, place, range, full, region, detail } = trail(p)
  const north = range(3, 5),
    south = w - range(4, 6)
  const bank = (x: number, y: number) => x <= 2 || x >= w - 3 || Math.hypot(x - pivot, y - yAt(pivot)) < 3.6
  const dock = (x: number, y: number) =>
    Math.abs(y - yAt(x)) < 2 || (Math.abs(x - north) < 2 && y <= yAt(x)) || (Math.abs(x - south) < 2 && y >= yAt(x))
  place('reeds', 1, 3)
  place('mangrove', 0, 1)
  place('mangrove', w - 2, 1)
  for (let x = 1; x < w; x += 3) {
    for (const y of [range(0, 2), h - range(1, 3)]) {
      if (x < 4 || x > w - 6 || dock(x, y) || dock(x + 1, y)) continue
      if (y < 3 && full()) place('mangrove', x, y)
      else place('reeds', x, y)
    }
  }
  for (const x of [0, w - 2, pivot]) {
    place('puddle', x, yAt(x) + 2)
    place('reeds', x, yAt(x) - 2)
  }
  for (let x = 3; x < w - 3; x += 3) if (detail() < 0.65 && !dock(x, yAt(x) + 2)) place('bollard', x, yAt(x) + 2)
  for (let x = 3; x < w - 3; x += 2) {
    for (const dir of [-1, 1]) {
      const y = yAt(x) + dir * range(2, 4)
      if (!bank(x, y) && !dock(x, y)) place('reeds', x, y)
    }
  }
  // Cap the existing timber landings without extending them over water.
  for (const [x, y] of [[north, 1], [south, h - 3]]) {
    if ([y, y + 1].every(v => dock(x, v) && !bank(x, v))) place('footbridge', x, y, 'free')
  }
  region((x, y) => !bank(x, y) && !dock(x, y), 'water', 'water')
  region((x, y) => dock(x, y) && !bank(x, y), 'planks', undefined)
}

export function stormRoad(p: Plan) {
  const { w, h, yAt, place, range, full, region, shape, protect } = trail(p, true)
  const crossing = range(7, w - 10)
  const at = yAt(crossing)
  const ford = (x: number, y: number) => Math.abs(y - yAt(x)) < 2
  protect(crossing, at - 2, 3, 5)
  place('windfall', shape() < 0.5 ? 1 : w - 5, 1)
  place('windfall', w - 5, h - 3, 'difficult', true)
  place('breach', crossing, at - 1, 'difficult')
  for (let x = 0; x < w - 1; x += range(3,5)) {
    if (x >= crossing - 1 && x < crossing + 3) continue
    place('ruts', x, yAt(x) - 1, 'difficult')
    if(Math.abs(x-crossing)<5)place('boulder', x, yAt(x) + 2)
    else if(full())copse(p,x+1,yAt(x)-3,x<crossing?-1:1,2)
  }
  const direction = shape() < .5 ? 1 : -1
  const channel = (x:number,y:number) => Math.abs(x - crossing - 1 - direction * Math.sin((y-at)*.44)*2)
  region((x, y) => channel(x,y) < 1.4 && !ford(x, y), 'water', 'water')
  region((x, y) => channel(x,y) < 2 + .38 * Math.cos(y), 'water', 'difficult')
  region((x,y) => channel(x,y) < 3 && !ford(x,y), 'sand', undefined)
  region((x, y) => Math.abs(y - yAt(x)) <= 2, 'dirt', undefined)
}

export const trailRecipes = {
  forest: location(['Floresta e trilha', 'Forest trail'], 'grass', 'outdoor', ['oak', 'pine', 'log'], forest),
  swamp: { ...location(['Pântano', 'Swamp'], 'dirt', 'outdoor', ['mangrove', 'reeds'], swamp), water: true },
  mountainPass: location(
    ['Passo de montanha', 'Mountain pass'],
    'stone',
    'outdoor',
    ['ridge', 'ledge'],
    (p) => heights(p),
    [20, 16],
  ),
  desert: location(
    ['Deserto', 'Desert'],
    'sand',
    'outdoor',
    ['butte', 'cactus', 'ivyArch'],
    (p) => heights(p, true),
    [20, 16],
  ),
}
