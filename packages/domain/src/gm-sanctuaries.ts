import type { Plan, Recipe } from './gm-environment-builder'
import { location, site } from './gm-architecture'
import { celestialCourt, copse } from './gm-courts'

// Material, plan and furnishings are artistic proposals. See the builder's Laurewind notes.
const themes = {
  one: ['Uno', 'One', 'riverOne', 'riverFont', 'stone'],
  hearth: ['Lareira', 'Hearth', 'goldHare', 'grainHearth', 'wood'],
  seer: ['Vidente (proposta)', 'Seer (proposal)', 'starOwl', 'orrery', 'stone'],
  stray: ['Errante', 'Stray', 'whiteWolf', 'trailCairn', 'dirt'],
  lost: ['Perdido · vestígios', 'Lost · remnants', 'greyStag', 'stormShard', 'grass'],
  five: ['Cinco', 'Public Five', 'fiveLintel', 'lectern', 'cobblestone'],
  seven: ['Ruínas dos Sete', 'Sevenfold ruins', 'sevenRing', 'ivyArch', 'grass'],
} as const
type Tradition = keyof typeof themes
function sacred(p: Plan, type: Tradition | 'generic', small: boolean) {
  const {
    w,
    h,
    axis: a,
    m,
    range,
    shape,
    full,
    worn,
    place,
    hall,
    door,
    columns,
    ground,
    region,
    protect,
    supper,
    vertical,
    flank,
  } = site(p)
  const width = small ? range(3, 4) : range(4, 6)
  const west = shape() < 0.5
  const side = west ? 'left' : 'right'
  const back = small ? range(2, 4) : 1
  const end = small ? h - range(3, 5) : h - 2
  const wild = type === 'stray' || type === 'seven' || type === 'lost'
  if (small || wild) {
    // Wayside courts open into the landscape. Fragments frame the old approaches.
    for (let i = -width; i < width; i++) {
      if (wild && range(0, 3) === 0) continue
      if (type === 'seer' && i % 2 === 0) continue
      const rear = type==='seven' ? (i<0?'breachWall':'footing') : wild ? 'broken' : type === 'hearth' ? 'fence' : type === 'one' ? 'rampart' : 'pillar'
      place(rear,a+i,back-1,'solid',i<0)
    }
    for (const x of [a - width, a + width - 1]) {
      const depth = range(3, small ? 5 : 8)
      for (let y = back; y < back + depth; y += 2) place(type==='seven'?'snappedPillar':wild ? 'boulder' : type === 'hearth' ? 'bush' : 'broken', x, y)
      place(type==='seven'?'fallenPillar':wild ? 'broken' : 'pillar', x, end)
    }
    protect(a - 1, end - 1, 2, h - end + 1)
    if (!wild) {
      door(a - 1, end, 2)
      for (const x of [a - 2, a + 1]) place(type === 'hearth' ? 'fence' : 'broken', x, end)
    }
    // The approach changes with local use, from flood banks to public streets.
    for (const dir of [-1, 1]) {
      const near = dir === -1 ? 1 : w - 4
      const far = dir === -1 ? a - width - 2 : a + width + 1
      const top = range(0, 2)
      if (type === 'five') {
        place('townhouse', near, top, 'solid', dir > 0)
        place('streetlamp', near + 1, top + 2)
        const trading = dir < 0 === west
        place(trading ? 'fruitCart' : 'bench', near, m + 2, 'solid')
        if (full()) place(trading ? 'garden' : 'fruitCart', near, h - 3, 'solid')
      } else if (type === 'hearth') {
        place(dir > 0 ? 'cottage' : 'oak', near, top)
        for (let y = top + 4; y < h - 2; y += range(3, 5)) {
          place('garden', near, y)
          if (full()) place('fence', near + 2, y)
        }
        place(dir > 0 ? 'cookpot' : 'firewood', far, m)
      } else if (type === 'one') {
        place('ridge', near, top)
        for (let y = top + 3; y < h - 1; y += range(3, 5)) {
          place('reeds', near + 1, y)
          if (full()) place('boulder', far, y + 1)
        }
      } else if(type==='seven'){
        copse(p,near+1,top+2,-dir,3)
        place(dir<0?'breachTower':'towerRuin',near,h-4)
        if(full())place('windfall',near+1,h-2,'difficult')
      } else {
        const tall = type === 'lost' ? 'ridge' : type === 'seer' ? 'pine' : 'oak'
        for (let y = top; y < h - 3; y += range(3, 6)) {
          place(tall, near, y)
          if (full()) place(type === 'seer' ? 'boulder' : 'bush', near + 2, y + 2)
          if (full()) place(type === 'lost' ? 'stump' : 'pine', far, y)
        }
        if (type === 'seer') place('lectern', near + 1, h - 3)
        if (type === 'stray') place('trailCairn', near + 1, h - 2)
      }
    }
  } else {
    hall(
      type === 'hearth' ? (west ? 3 : w - 6) : a - 1,
      type === 'five' ? 'both' : type === 'one' ? 'none' : side,
      false,
      type === 'five',
      range(m, m + 1),
    )
    // Side rooms break the perimeter. Their doors face the inner walk.
    for (const dir of [-1, 1]) {
      const row = type === 'one' ? range(4, 6) : type === 'five' ? range(4, 5) : range(5, 6)
      const length = range(3, 5)
      const x = dir < 0 ? 1 : w - 1 - length
      const jamb = dir < 0 ? x + length : x - 1
      if (type === 'hearth') continue
      if (type === 'seer' || type === 'five' || shape() < 0.63) {
        vertical(jamb, 1, row + 1, 2, 2)
        p.wall(x, row, length)
        if (type === 'one') {
          place('riverFont', x + 1, 1)
          place('bench', x, row - 1)
        } else if (type === 'five') {
          place('ledger', x + 1, 1)
          place('chair', x + 1, 2, 'free')
        } else if (type === 'generic') {
          place('cabinet', x, 1)
          place(dir < 0 === west ? 'lectern' : 'chest', x + length - 1, row - 1)
        }
      }
      if (type === 'one') {
        const column = dir < 0 ? 2 : w - 4
        for (let y = m + 1; y < h - 3; y += 3) {
          place('pillar', column, y)
          if (full()) place('riverFont', column + 1, y)
        }
      }
      if (type === 'seer' || type === 'five') {
        const n = range(2, 4)
        p.wall(dir < 0 ? 1 : w - 1 - n, h - 3, n, 2)
      }
    }
    if (type === 'generic' || type === 'one' || type === 'five') columns(3, h - 4, width, range(3, 4))
    if (type === 'one' || type === 'generic') {
      for (const x of [2, w - 4]) {
        place('statue', x, 1)
        if (full()) place('bench', x, h - 4)
      }
    }
  }
  if (type === 'generic') {
    protect(a - 1, 4, 2, h - 4)
    for (const x of [a - 3, a + 2]) {
      place('pillar', x, back + 1)
      place(p.condition === 'damaged' && x < a ? 'broken' : 'pillar', x, h - 2)
    }
    place('lectern', west ? a - 3 : a + 2, 4)
    if (p.condition === 'abandoned') place('rubble', west ? 2 : w - 4, h - 5, 'difficult')
    place('statue', a, back)
    place('altar', a - 1, back + 2)
    for (let y = 6; y < end - 1; y += 3) for (const x of [a - 3, a + 1]) place('bench', x, y)
    for (const x of [a - 2, a + 1]) place('pennant', x, 1)
    ground('cobblestone', a - 1, 5, 2, h - 6)
    return
  }
  const [, , monument, fixture] = themes[type]
  place(monument, a - 1, back)
  switch (type) {
    case 'one': {
      // Two tributaries join beneath an axial aisle. Stone bridges span the approach.
      place(fixture, a - 1, back + 2)
      const join = back + 4
      place('riverSeal', a - 1, join, 'free')
      for (const x of [a - 3, a + 1]) {
        place('riverFont', x, back)
        if (!small) place('bench', x, join + 3)
      }
      const ford = range(join + 2, h - 4)
      place('bridge', a - 1, ford, 'free')
      for (const x of [a - 2, a + 1]) place('pillar', x, ford)
      region(
        (x, y) =>
          (y >= back + 1 && y < join && Math.abs(x - a + 0.5) === 2.5) ||
          (y >= join && y <= h - 4 && Math.abs(x - a + 0.5) < 1),
        'water',
        'difficult',
      )
      if (small)
        region((x, y) => Math.abs(x - a) > width + 1 + Math.round(Math.sin(y * 0.8)) && y >= 2, 'water', 'difficult')
      else region((x, y) => y >= m && y < h - 2 && Math.abs(x - a + 0.5) > width + 1, 'cobblestone', undefined)
      break
    }
    case 'hearth': {
      const hearth = small ? back + 2 : m - 1
      place(fixture, a - 1, hearth)
      place('grainSeal', a - 1, hearth + 1, 'free')
      if (!small) {
        const pantry = west ? w - 5 : 4
        vertical(pantry, 1, m + 1, range(2, m - 2), 2)
        const x = west ? w - 4 : 1
        flank(x, 1, 'fireplace', 'flour')
        place('cabinet', x, 3)
        place('sacks', x + 2, 3)
        place('counter', x, m)
        place('cookpot', a + 1, hearth)
        place('firewood', a - 3, 1)
        const family = west ? 2 : w - 6
        place('bench', family, 1)
        supper(family, 3)
        place('linen', family, 2)
        if (full()) place('plushSeat', family + 2, 1)
      }
      for (const x of [a - 5, a + 1]) {
        for (let y = hearth + 1; y < end; y += 3) supper(x, y)
        place('garden', x, end)
      }
      region(
        (x, y) =>
          small
            ? Math.abs(x - a + 0.5) <= width && y > back && y <= end
            : Math.abs(x - a + 0.5) > width && y > m + 1 && y < h - 1 && x > 1 && x < w - 2,
        small ? 'wood' : 'grass',
        undefined,
      )
      break
    }
    case 'seer': {
      const center = small ? back + 3 : m
      place(fixture, a, back + 2)
      place('compassDial', a - 2, center-2, 'free')
      for (const sign of [-1, 1]) {
        if (!small) {
          const x = sign === 1 ? w - 4 : 1
          place('bookshelf', x, 1)
          place('ledger', x, 3)
          place('chair', x, 4, 'free')
          place('lectern', x + 1, h - 4)
        }
        for (const v of [-1, 1]) {
          place('bluePillar', a + sign * (width - 1), center + v * 2)
          if (!small) place('starPost', a + sign * 2, center + v * 4)
        }
      }
      region(
        (x, y) =>
          Math.abs(Math.hypot(x - a + 0.5, y - center - 0.5) - width) < 0.85 ||
          Math.abs(x - a + 0.5) === Math.abs(y - center - 0.5),
        'cobblestone',
        undefined,
      )
      break
    }
    case 'stray': {
      const dir = west ? 1 : -1
      const path = (y: number) => a + dir * Math.round(Math.sin((y - back) * 0.46) * width * 0.65)
      place(fixture, a - 2, back + 1)
      place('trailSeal', a - 1, back + 2, 'free')
      for (let y = back + 4; y < h - 1; y += 3) {
        place('trailCairn', path(y) + 2, y)
        if (full()) place('bedroll', path(y) - 4, y, 'free')
      }
      if (!small) place('fire', path(m) - 2, m)
      region((x, y) => Math.abs(x - path(y)) < 2 || (Math.abs(y - m) < 2 && x < a), 'dirt', undefined)
      break
    }
    case 'lost':
    case 'seven': {
      place(fixture, a + 1, back + 1)
      const count = type === 'seven' ? 7 : range(3, 5)
      if(type==='seven')place('brokenDial',a-2,m-2,'free')
      const split = range(1, 3)
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2
        const x = a + Math.round(Math.sin(angle) * width)
        const y = m + Math.round(Math.cos(angle) * 3)
        place(i === split || (worn && full()) ? 'rubble' : type==='seven'?'snappedPillar':'broken', x, y)
        if (full()) place('bush', x - 1, y, 'difficult')
      }
      if (!small) place(type === 'lost' ? 'windfall' : 'colossus', west ? 2 : w - 5, m)
      region(
        (x, y) =>
          type === 'seven' ? Math.hypot(x-a,y-m)<width + .53*Math.cos(x+y) || Math.abs(x-a)<2+Math.cos(y)*.6 :
            Math.abs(x - a - Math.round(Math.sin(y) * 2)) <= 1,
        'stone',
        undefined,
      )
      break
    }
    case 'five': {
      // Five equal stations, including two plain, unassigned bays.
      place(fixture, a, back + 2)
      for (let i = -2; i <= 2; i++) {
        const x = a + i * (small ? 2 : 3)
        place('pillar', x, back + 1)
        if (!small) place('bench', x - 1, back + 4)
      }
      if (!small)
        for (let y = m + 1; y < end; y += 3) {
          place('bench', a - 4, y)
          place('bench', a + 2, y)
        }
      region((x, y) => Math.abs(y - m) < 2 || Math.abs(x - a + 0.5) < 1, 'stone', undefined)
    }
  }
}

export const temple = location(['Templo', 'Temple'], 'stone', 'interior', ['statue', 'altar'], (p) =>
  sacred(p, 'generic', false),
)

function sanctuary(type: Tradition, scale: 'temple' | 'shrine'): Recipe {
  const [pt, en, monument, fixture, ground] = themes[type]
  const small = scale === 'shrine'
  const wild = type === 'lost' || type === 'seven' || type === 'stray'
  const name: Recipe['name'] = small ? ['Santuário · ' + pt, 'Shrine · ' + en] : ['Templo · ' + pt, 'Temple · ' + en]
  return {
    ...location(
      name,
      type === 'stray' || (small && !wild) ? 'grass' : ground,
      small || wild ? 'outdoor' : 'interior',
      [monument, fixture],
      (p) => small && (type==='seer'||type==='seven') ? celestialCourt(p,type==='seven',p.condition!=='damaged') : sacred(p, type, small),
      small ? [18, 16] : [22, 17],
    ),
    profile: 'Laurewind',
    sanctuary: scale,
  }
}

export const sanctuaryRecipes = {
  oneTemple: sanctuary('one', 'temple'),
  hearthTemple: sanctuary('hearth', 'temple'),
  seerTemple: sanctuary('seer', 'temple'),
  strayTemple: sanctuary('stray', 'temple'),
  lostTemple: sanctuary('lost', 'temple'),
  fiveTemple: sanctuary('five', 'temple'),
  sevenTemple: sanctuary('seven', 'temple'),
  oneShrine: sanctuary('one', 'shrine'),
  hearthShrine: sanctuary('hearth', 'shrine'),
  seerShrine: sanctuary('seer', 'shrine'),
  strayShrine: sanctuary('stray', 'shrine'),
  lostShrine: sanctuary('lost', 'shrine'),
  fiveShrine: sanctuary('five', 'shrine'),
  sevenShrine: sanctuary('seven', 'shrine'),
}
