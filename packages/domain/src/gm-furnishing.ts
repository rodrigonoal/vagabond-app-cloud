import { gmEnvironmentPresets } from './gm-encounter-layout'
import type { GmLayoutControls } from './gm-encounter-layout'
import { gmSeededRandom } from './gm-generation-random'
import { gmFootprintCells } from './gm-grid'
import type { GmPoint } from './gm-grid'
import { gmScenery, sceneryDraft } from './gm-scenery'
import type { GmSceneryId } from './gm-scenery'
import { gmLimits, nextGmId } from './gm-table'
import type { GmEncounter } from './gm-table'

type Member = [id: GmSceneryId, dx?: number, dy?: number, mirror?: boolean]
type Rank = (x: number, y: number) => number
const distance = (a: GmPoint, b: GmPoint) => Math.hypot(a.x - b.x, a.y - b.y)

// Reserve deployments from the tactical shortlist before spending a single
// decoration draw. Changing a chair or its orientation cannot reroll a pawn.
export function furnishGmDraft(board: GmEncounter, layout: GmLayoutControls, rotated: boolean, seed: number) {
  const { columns, rows } = board
  const { environment, decoration = 'normal' } = layout
  const { dressing, habitat } = gmEnvironmentPresets[environment]
  if (!dressing.rate || decoration === 'none') return { board, reduced: false }
  const tokens = board.tokens.slice()
  const random = gmSeededRandom(seed)
  const pick = <T>(pool: T[]) => pool[Math.floor(random() * pool.length)]
  const scale = { light: .5, normal: 1, dense: 1.65 }[decoration]
  const target = Math.min(gmLimits.tokens - tokens.length, Math.max(3, Math.round(columns * rows * dressing.rate * scale)))
  const center = { x: (columns - 1) / 2, y: (rows - 1) / 2 }
  const occupied = new Set<number>()
  const solid = new Set<number>()
  const actors = new Set<number>()
  const wet = new Set<number>()
  const anchors: GmPoint[] = []
  const cell = (x: number, y: number) => y * columns + x
  const inBounds = (x: number, y: number) => x >= 0 && x < columns && y >= 0 && y < rows
  for (const token of tokens) {
    for (const { x, y } of gmFootprintCells(token)) {
      const key = cell(x,y)
      occupied.add(key)
      if (token.kind !== 'object') actors.add(key)
      if (token.terrain === 'water') wet.add(key)
      if (token.terrain === 'wall') {
        solid.add(key)
        if (token.scenery) anchors.push({ x, y })
      }
      if (token.mapRole === 'opening') {
        for (let d = 1; d <= 2; d++) {
          const dx = x === 0 ? d : x === columns - 1 ? -d : 0
          const dy = y === 0 ? d : y === rows - 1 ? -d : 0
          if (inBounds(x+dx, y+dy)) occupied.add(cell(x+dx,y+dy))
        }
      }
    }
  }
  const aisle = (x: number, y: number) => Math.abs(rotated ? x - center.x : y - center.y) < 1
  const edge: Rank = (x,y) => Math.min(x,y,columns-1-x,rows-1-y)
  const wall: Rank = (x,y) => !edge(x,y) || [1,-1,columns,-columns].some(d => solid.has(cell(x,y)+d)) ? 0 : 6
  const places = Array.from({ length: columns * rows }, (_, i) => ({ x: i % columns, y: Math.floor(i / columns) }))
  const count = () => tokens.length - board.tokens.length
  const clusters: GmPoint[] = []
  const join = (members: Member[], rank: Rank, central = false) => {
    if (tokens.length + members.length > gmLimits.tokens) return
    let best: GmPoint | undefined
    let score = Infinity
    search: for (const { x, y } of places) {
      if (occupied.has(cell(x,y))) continue
      const value = rank(x,y) + random() * 1.4
      if (value >= score || !Number.isFinite(value)) continue
      for (const [id, dx = 0, dy = 0] of members) {
        const { footprint: [width, height], overflow } = gmScenery[id]
        for (let u = x+dx; u < x+dx+width; u++) for (let v = y+dy; v < y+dy+height; v++) {
          if (!inBounds(u,v) || occupied.has(cell(u,v)) || !central && aisle(u,v)) continue search
          if (v === 0 && overflow.top > .38 || overflow.top > .3 && actors.has(cell(u,v-1))) continue search
          if (environment === 'clearing' && Math.hypot((u-center.x)/columns,(v-center.y)/rows) < .32) continue search
        }
      }
      score = value
      best = { x, y }
    }
    if (!best) return
    for (const [id, dx = 0, dy = 0, mirrored = random() < .5] of members) {
      const token = { ...sceneryDraft(id), id: nextGmId(tokens), x: best.x + dx, y: best.y + dy, mirrored }
      tokens.push(token)
      for (const {x,y} of gmFootprintCells(token)) occupied.add(cell(x,y))
    }
    clusters.push(best)
    return best
  }
  const groups = (n: number, make: (i: number) => GmPoint | undefined) => {
    for (let i = 0; i < n && count() < target; i++) if (!make(i)) break
  }
  const separated: Rank = (x,y) => clusters.reduce((penalty, other) =>
    penalty + Math.max(0, 4 - distance(other, {x,y})), 0)
  const perimeter: Rank = (x,y) => wall(x,y) + separated(x,y)
  const nextTo = (points: GmPoint[]): Rank => (x,y) =>
    points.length ? Math.min(...points.map(p => distance(p,{x,y}))) : edge(x,y)
  let reduced = false
  switch (environment) {
    case 'camp': {
      const fire = join([['fire']], (x,y) => distance({x,y},center), true)
      if (!fire) { reduced = true; break }
      for (const p of places) if (distance(p,fire) < 2.2) occupied.add(cell(p.x,p.y))
      const ring: Rank = (x,y) => Math.abs(distance({x:x+.5,y},fire) - Math.min(columns,rows) * .35) + separated(x,y) * 2
      groups(5, i => join([['tent'], [i % 2 ? 'crate' : 'sacks', i % 2 ? -1 : 2]], ring) ?? join([['tent']],ring))
      reduced = clusters.length < 2
      groups(target, () => join([[pick(['bush','stump','log'] as const)]], perimeter))
      break
    }
    case 'tavern': {
      const back: Rank = (x,y) => wall(x,y) + (y < 2 ? 0 : 2)
      const bar = join([['counter'], ['barrel',2]], back) ?? join([['counter']], back)
      const dining: Rank = (x,y) => separated(x,y) + (wall(x,y) === 0 ? 1 : 0)
      const table = () => join([['table'], ['chair',-1,0,false], ['chair',2,0,true]], dining) ??
        join([['table'], ['bench',0,1]], dining) ?? join([['table'], ['chair',2,0,true]], dining)
      reduced = !table() || !bar
      if (count() < target) join([['fireplace']], perimeter)
      groups(Math.ceil(target / 5), table)
      groups(3, () => join([['cabinet']], perimeter))
      break
    }
    case 'crypt':
      join([['altar']], perimeter)
      groups(target, () => join([['sarcophagus']], (x,y) => separated(x,y) + (y % 2) * 2 + (x % 3)))
      reduced = !tokens.some(t => t.scenery === 'sarcophagus')
      break
    case 'market':
      groups(8, i => join([['stall'], [i % 2 ? 'barrel' : 'sacks', i % 2 ? -1 : 2]],
        (x,y) => separated(x,y) + Math.abs(edge(x,y)-1)) ?? join([['stall']], perimeter))
      reduced = clusters.length === 0
      groups(target, () => join([[pick(['well','cart','crate'] as const)]], perimeter))
      break
    case 'warehouse':
      groups(target, i => join([['crate'], [i % 2 ? 'barrel' : 'sacks',1], ['crate',0,1]],
        (x,y) => separated(x,y) + (x % 3) + (y % 3)) ?? join([[pick(dressing.props)]], perimeter))
      break
    case 'ruins':
      join([['statue']], nextTo(anchors))
      groups(target, i => join([[i % 3 ? pick(dressing.props) : 'rubble']], nextTo(anchors)))
      break
    default:
      if (habitat === 'aquatic') {
        const bank: Rank = (x,y) => [1,-1,columns,-columns].some(d => wet.has(cell(x,y)+d)) ? separated(x,y) : Infinity
        groups(target, i => join([[i % 2 ? pick(dressing.props) : 'reeds']], bank))
      } else if (habitat === 'outdoor' && dressing.ground === 'grass') {
        groups(target, i => {
          if (i % 3 === 0 && environment !== 'field') {
            const tree = join([[pick(['oak','pine'] as const)]], (x,y) => Math.abs(edge(x,y)-1) + separated(x,y))
            if (tree) { anchors.push(tree); return tree }
          }
          return join([[pick(dressing.props)]], nextTo(anchors)) ?? join([['bush']], perimeter)
        })
      } else {
        groups(target, i => join([[i === 0 && habitat === 'interior' ? 'chest' : pick(dressing.props)]], perimeter))
      }
  }
  return { board: { ...board, tokens }, reduced }
}
