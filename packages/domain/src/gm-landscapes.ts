import type { Recipe } from './gm-environment-builder'

type Plan = Parameters<NonNullable<Recipe['compose']>>[0]

// Keep the edge groves connected to the outside of the clearing. Tree crowns
// overlap, but the path between the two openings passes below the tents.
export function camp({ condition, density, columns: w, rows: h, shape, detail, pick, place, region }: Plan, snow = false) {
  const east = shape() < 0.5
  const fire = Math.floor(w / 2) + (east ? 1 : -1)
  const hearth = Math.floor(h * 0.53) + Math.floor(shape() * 2)
  const low = shape() < 0.5
  const left = hearth + (low ? 2 : -1),
    right = hearth + (low ? -1 : 2)
  const trail = (x: number) =>
    Math.round(
      hearth +
        1 +
        (x < fire ? ((left - hearth - 1) * (fire - x)) / fire : ((right - hearth - 1) * (x - fire)) / (w - 1 - fire)),
    )
  const fork = shape() < 0.5
  const pitches = [
    [fire - 4, hearth - 2 - Number(east)],
    [fire + 2, hearth - 3 + Number(east)],
  ]
  if (fork) pitches[low ? 1 : 0] = [low ? fire + 3 : fire - 4, hearth + 2]
  const third = shape() < 0.55 || fork
  if (third) pitches.push([fire - 1, hearth - 4])
  const groove = 1 + Math.floor(shape() * 3)
  const tree = (x: number, y: number, oak = false) =>
    place(snow ? 'snow-pine' : oak ? 'oak' : 'pine', x, y, 'solid', detail() < 0.5)
  for (const [x, y] of pitches) place('tent', x, y, 'solid', x > fire)
  place('fire', fire, hearth)
  place('log', fire - 3, hearth + 1, 'solid', true)
  place('log', fire + 2, hearth)
  for (let x = 0; x < w; x++) {
    if (x >= fire - groove && x <= fire + 1) continue
    if (x < 2 || x >= w-2 || shape() < .65) tree(x, x < 2 ? 0 : Math.floor(shape()*2), x % 3 === 0)
    if (x < 2 || x >= w - 2) tree(x, 1, x === 1)
  }
  for (const side of [0, 1]) {
    const edge = (x: number) => (side ? w - 1 - x : x)
    const entrance = side ? right : left
    for (let y = 2; y < entrance - 1; y++) if(shape() < .72) tree(edge(0), y, y % 3 === 0)
    if (entrance > 4) tree(edge(1), entrance - 2, true)
    // The front copse is cut down to scrub along the trail.
    const n = 2 + Math.floor(shape() * Math.max(1, w * 0.22))
    for (let i = 0; i < n; i++) tree(edge(i), h - 1, i === 1)
    if (entrance < h - 4) tree(edge(0), h - 2, true)
    place(snow ? 'drift' : 'bush', side ? w - n - 1 : n - 1, h - 2, 'free', !!side)
    place(pick({ stump: 3, boulder: 1 }), edge(n), h - 1)
  }
  for (const [x, y] of pitches.slice(0, 2)) {
    place(pick({ sacks: 4, crate: 2, barrel: 1 }), x < fire ? x + 2 : x - 1, y)
    if (detail() < 0.7 && y < hearth) place('sacks', x < fire ? x : x + 1, y + 1)
  }
  place('stump', fire + (east ? -2 : 2), hearth + 3)
  // Keep the fire visible between the log seats. Bedding lies in the tent aprons.
  place('cookpot', fire - 1, hearth, 'free')
  place('firewood', fire + 2, hearth + 1, 'free')
  for (const [x, y] of pitches.slice(0, 2)) {
    if (place('bedroll', x, y + 1, 'free', x > fire)) break
  }
  place(snow ? 'slush' : 'puddle', low ? 1 : w - 3, low ? left : right)
  for(let x=2;x<w-2;x+=4){
    if(detail()<density)tree(x,0,x<fire)
    if(detail()<density)place(snow?'drift':'bush',x,h-2,'difficult')
  }
  const stock = east ? 2 : w - 5
  if (condition==='occupied' || detail()<density) place('cart',stock,1)
  place(condition==='abandoned' ? 'openTrunk' : 'crate', stock, 2)
  if (condition==='damaged') place('rubble',stock+1,2,'difficult')
  else if(detail()<density) place('coil',stock+1,2,'free')
  region(
    (x, y) =>
      Math.abs(y - trail(x)) <= Number(x % 4 !== 1) ||
      ((x - fire) / 4.3) ** 2 + ((y - hearth) / 3.3) ** 2 < 1 ||
      (fork && y < hearth && Math.abs(x - fire + Math.floor((hearth - y) / 3)) <= 1) ||
      pitches.some(([a, b]) => x >= a && x <= a + 1 && y >= b && y <= hearth),
    'dirt',
    undefined,
  )
}

// Two scalloped chambers eroded into one mass, with a displaced throat.
// Each buttress is a single deep bed with a painted lip, even on large maps.
export function cavern({ density, columns: w, rows: h, shape, detail, pick, place, passage, region }: Plan) {
  const neck = 6 + Math.floor(shape() * (w - 13))
  const center = Math.floor(h / 2)
  const bend = shape() < 0.5 ? -1 : 1
  const throat = center + bend * (1 + Math.floor(shape() * Math.min(3, h * 0.13)))
  const gap = Math.max(4, passage + 1)
  const upper = throat - Math.floor(gap / 2),
    lower = upper + gap
  const north: number[] = [],
    south: number[] = []
  const wide = shape() < 0.5
  for (const [start, end] of [
    [0, neck],
    [neck, neck + 2],
    [neck + 2, w],
  ]) {
    for (let x = start; x < end;) {
      const width = end - x === 3 || (end - x >= 5 && shape() < 0.55) ? 3 : 2
      const outer = x === 0 || x + width === w
      const pinch = start === neck
      const shoulder = x + width === neck || x === neck + 2
      const high = pinch
        ? upper
        : outer
          ? center - 2
          : shoulder
            ? Math.max(2, upper - 2)
            : 2 + Math.floor(shape() * Math.max(2, h * 0.16))
      const low = pinch
        ? lower
        : outer
          ? center + 2
          : shoulder
            ? Math.min(h - 2, lower + 2)
            : h - 2 - Math.floor(shape() * Math.max(2, h * 0.15))
      for (let i = x; i < x + width; i++) {
        north[i] = high
        south[i] = low
      }
      place(x === 0 || pinch ? 'grotto' : pick({ glacier: 3, grotto: 2, serac: 1 }), x, 0, 'solid', detail() < 0.5, [
        width,
        high,
      ])
      place('ledge', x, low, 'solid', detail() < 0.5, [width, h - low])
      x += width
    }
  }
  const lake = wide ? 2 : w - 6
  const far = wide ? w - 5 : 2
  if (!place('tarn', lake, center - 1, 'difficult'))
    place('tarn', lake, center - 1, 'difficult', false, [3, 2])
  const fissure = north[far]+1
  place('amethyst', far, fissure)
  place('crystal', far+1, fissure-1, 'free', true)
  place('scree', far+1, fissure, 'difficult')
  place('crystal', 1, north[1])
  place('stalagmite', w - 2, north[w - 2])
  place('amethyst', neck - 2, north[neck - 2])
  // Use the inner bank when the outer lip abuts the cutaway.
  if (!place('slush', far, center + 2)) place('slush', far + (wide ? -1 : 1), center + 2)
  place('flotsam', lake + 1, south[lake + 1] - 1, 'difficult', wide)
  place('scree', lake, center - 2, 'free')
  place('crystal', lake + 1, north[lake + 1], 'free', true)
  place('rubble', neck + 2, north[neck + 2], 'difficult')
  place('scree', neck + 2, south[neck + 2] - 1, 'free')
  for(let x=3;x<w-2;x+=4){
    if(detail()<density&&south[x]-north[x]>6){
      place(pick({stalagmite:2,amethyst:1}),x,north[x])
      place('scree',x,south[x]-1,'difficult')
    }
  }
  region(
    (x, y) => Math.hypot((x - lake - 1.5) * 0.8, y - center) < 2.5 || Math.hypot(x - far, (y - fissure)*1.5) < 1.8,
    'ice',
    undefined,
  )
}

// The tactical beam varies independently of the continuous painted rail.
export function vessel({ density, columns: w, rows: h, shape, detail, pick, place, region, condition }: Plan, fishing = false) {
  const trader = condition!=='abandoned'
  const cy = Math.floor(h / 2)
  const reach = Math.min(fishing ? 4 : 6, cy - 3) - Number(shape() < 0.35)
  const taper = Math.floor(w * (0.26 + shape() * 0.15))
  const transom = 2 + Math.floor(shape() * 3)
  const beam = (x: number) =>
    Math.max(
      1,
      Math.round(
        reach *
          Math.sqrt(
            Math.max(
              0,
              1 - Math.max(0, (x - (w - 2 - taper)) / taper) ** 2 - Math.max(0, (transom - x) / transom) ** 2,
            ),
          ),
      ),
    )
  const water = (x: number, y: number) => x < 1 || x >= w - 1 || Math.abs(y - cy) > beam(x)
  const aft = shape() < 0.5
  const mast = Math.floor(w * (0.35 + shape() * 0.1))
  const fore = Math.max(mast + 4, Math.floor(w * (0.63 + shape() * 0.08)))
  const gate = aft ? mast - 1 : fore
  const upper = cy - reach
  if (!fishing) {
    place('stern', 1, cy - 2)
    place('stairs', 4, cy, 'free')
    place('mainmast', mast, upper + 2)
  }
  place('helm', fishing ? 3 : 2, cy)
  place('foremast', fishing ? Math.floor(w * 0.48) : fore, upper + 2)
  place('prow', w - 3, cy)
  place('gangway', gate, cy + beam(gate) - 1, 'free')
  place('hatch', mast + 1, cy + Number(aft), 'free')
  const hold = aft ? fore - 1 : 5
  place('cargo', hold, cy + reach - 1)
  if(!fishing){
    place('casks',hold+2,cy+reach-2)
    place('coil',hold+1,cy+reach-2,'free')
    if(trader){
      place('yardarm', mast+3, upper+1)
      place('cargo',hold+2,cy+reach-1)
    }
    if(condition==='occupied')place('sacks',hold,cy+reach-2)
  }
  place(fishing ? 'catch' : 'barrel', w - 5, cy - 1)
  place(fishing ? 'creel' : pick({ chest: 1, crate: 2 }), w - 5, cy + 1)
  if(fishing)place('catch', 3, cy + 2)
  if (fishing) {
    place('creel', 4, cy - 1)
    place('ropeway', 5, upper + 1)
  } else {
    place('sacks', mast - 1, upper + 2)
    if (detail() < 0.7) place('crate', fore + 1, upper + 2)
  }
  // Keep a working lane between the capstan and hatch, even on a narrow deck.
  place('reel', 5, cy - 1)
  place('coil', 5, cy, 'free')
  place('puddle', w - 7, cy + 1)
  if(fishing)place('fishTub',4,cy+2)
  place('coil', w - 4, cy, 'free', true)
  if (fishing) place('fishTub', w - 6, cy - 1)
  else {
    place('ropeway', 3, cy-1, 'free')
    place('barrel',hold+2,cy+reach-1)
  }
  // The boarding plank ends at the tender, outside the gunwale.
  const berth=cy+beam(gate)+1
  if(berth+1<h)place('skiff',gate-1,berth,'free',aft)
  if(detail()<density){
    place('coil',gate-1,berth-2,'free')
    place(fishing?'fishTub':'chest',mast+1,upper+2)
    if(w>22)place('cargo',fore-2,cy-2)
  }
  region(water, 'sea', 'water', () => 'hull')
}

export function harbour({ density, columns: w, rows: h, shape, pick, place, region, passage }: Plan) {
  const quay = Math.max(5, Math.round(h * 0.25)) + Math.floor(shape() * Math.max(2, h * 0.14))
  const left = 1 + Math.floor(shape() * 2)
  const width = Math.max(3, Math.floor(w / 7), passage)
  const right = w - 1 - width - Math.floor(shape() * 2)
  const long = shape() < 0.5
  const berth = long ? left : right
  const end = h - 2
  const short = end - 1 - Math.floor(shape() * Math.max(1, (end - quay - 4) * 0.6))
  const jetty = shape() < 0.5
  const landing = shape() < 0.48 ? Math.floor(w / 2) - 1 : -1
  const pier = (x: number, y: number) =>
    (landing > 0 && x >= landing && x < landing + 2 && y < quay + 3) ||
    [left, right].some((start) => {
      const tip = start === berth ? end : short
      const finger =
        jetty &&
        start === berth &&
        y >= tip - 2 &&
        (long ? x >= left + width && x < left + width + 2 : x >= right - 2 && x < right)
      return y < tip && ((x >= start && x < start + width) || finger)
    })
  const shore = (x: number) => quay - Number(x === 0 || x === w - 1) - Number(x > left + width && x < right - 1)
  const water = (x: number, y: number) => y >= shore(x) && !pier(x, y)
  place('warehouse', left - 1, 0)
  place(pick({ warehouse: 2, lodge: 1 }), right, 0)
  place('streetlamp', left + 2, 1)
  place('streetlamp', right - 1, 1, 'solid', true)
  place('cargo', left + 3, 1)
  place('cart', right - 3, 2, 'solid', true)
  place('barrel', left + 3, 2)
  place('crate', right - 1, 2)
  place('drift', 0, 2, 'free')
  for (const start of [left, right]) {
    const tip = start === berth ? end : short
    const post = start === left ? start : start + width - 1
    place('gangway', start + 1, quay - 1, 'free')
    place('bollard', post, quay)
    place(start === left ? 'catch' : 'barrel', post, tip - 2)
    place('ropeway', start === left ? start : start + width - 2, tip - 1)
  }
  place('skiff', long ? left + width : right - 3, end - 4, 'free', !long)
  place('floes', long ? w - 4 : 2, h - 2, 'free')
  if (landing > 0) {
    place('bollard', landing, quay + 2)
    place('creel', landing, quay + 1)
  } else if (w > 18) place('floes', Math.floor(w / 2) - 1, quay, 'free')
  place('trolley', left + 5, 2)
  place('fishTub', left, quay + 1)
  place('puddle', left + 1, quay + 2)
  place('reel', right + width - 1, quay + 1)
  place('coil', right + width - 1, quay + 2, 'free')
  place('slush', right - 3, 3)
  if(shape()<density){
    place('sacks',left,3)
    place('pierLamp',right+1,3)
    if(end-quay>6)place('bollard',long?left:right+width-1,end-4)
    if(w>21)place('cargo',Math.floor(w/2)-1,0)
  }
  region(water, 'sea', 'water', (x, y) => (y === shore(x) ? 'ice-shelf' : 'wharf'))
  region((x, y) => y < shore(x), 'frost', undefined)
}

export function street({ density, columns: w, rows: h, shape, detail, pick, place, row, region, protect }: Plan) {
  const west = shape() < 0.5
  const north = 6 + Math.floor(shape() * (w - 14))
  const south = Math.max(4, Math.min(w - 7, north + (west ? 1 : -1) * (2 + Math.floor(shape() * 3))))
  const cross = Math.floor(h * 0.55) + Number(shape() < 0.5)
  const bend = shape() < 0.5
  // Continuous shop blocks open onto a lane. The offset return street creates
  // a broader trading apron on one corner and a narrow alley on the other.
  row(['bakery', 'lodge'], 0, 0)
  row(['warehouse', pick({ bakery: 2, lodge: 3 })], w - 6, 0)
  for (let x = 6; x <= north - 3; x += 3) place('lodge', x, 0)
  for (let x = w - 9; x > north + 2; x -= 3) place('warehouse', x, 0)
  const depth = Math.max(4, cross - 2)
  for (const side of [false, true]) {
    const x = side ? w - 3 : 0
    const shopDepth = depth - Number(side === bend)
    if (shopDepth >= 4) place(side ? 'bakery' : 'lodge', x, 3, 'solid', !side, [3, shopDepth - 2])
    else row(['snow-wall'], x, shopDepth)
    place('streetlamp', side ? w - 6 : 5, 4)
    const length = side ? w - south - 3 : south
    for (let i = 0; i + 2 <= length; i += 2) {
      place('snow-wall', side ? w - 2 - i : i, h - 1)
    }
    const corner = side ? w - 1 : 0
    place('snow-pine', corner, h - 3)
    place('drift', side ? w - 3 : 1, h - 2, 'free')
    place('streetlamp', side ? south + 3 : south - 1, h - 2)
  }
  // Lay out a serving side and a delivery side. Keep the two front cells
  // open, with bags and barrels beside the counter instead of in the queue.
  const shop = west ? 3 : w - 5
  const yard = west ? w - 5 : 3
  const stock = west ? shop + 2 : shop - 1
  const gate = west ? yard - 1 : yard + 2
  place('snow-stall', shop, 3)
  place('cart', yard, 3, 'solid', west)
  protect(shop, 4, 2)
  protect(yard, 4, 2)
  place('sacks', stock, 3)
  place('barrel', gate, 3)
  const well = bend ? north : north + 1
  place('well', well, cross - 2)
  place('drift', bend ? w - 3 : 0, 2, 'free')
  place('drift', west ? 0 : w - 2, cross + 2, 'free')
  const annex = west ? 2 : w - 4
  const back = Math.max(cross + 2, h - 4)
  const bin = west ? annex - 1 : annex + 2
  if (place('snow-stall', annex, back, 'solid', !west)) {
    protect(annex, back + 1, 2)
    place(pick({ crate: 1, sacks: 2 }), bin, back)
    place('fishTub', bin, back + 1)
  }
  place(!bend ? 'fountain' : 'bench', west ? w - 4 : 2, back)
  place('flour', stock, 2)
  // On narrow plans a second wagon would cover the first from the camera.
  if (cross > 7) place('trolley', yard, cross - 2, 'difficult', west)
  place('firewood', west ? w - 3 : 1, h - 2, 'free')
  place('slush', north, cross)
  place('puddle', annex, back - 1)
  if (detail() < density) place('drift', yard, 2, 'free')
  for (let x = 5; x < w - 6; x += 4) {
    if (Math.abs(x - south - 1) < 3 || detail() > density) continue
    if (place(pick({ 'snow-stall': 3, cart: 1 }), x, back)) {
      protect(x, back + 1, 2)
      place(pick({ crate: 1, barrel: 2, creel: 1 }), x + 2, back)
    }
  }
  region(
    (x, y) =>
      Math.abs(y - cross) <= 1 ||
      (y < cross && x >= north && x <= north + 2) ||
      (y > cross && x >= south && x <= south + 2),
    'cobblestone',
    undefined,
  )
  region((_, y) => (y < cross - 1 && y >= 2) || (y > cross + 1 && y < h - 1), 'snow', undefined)
}
