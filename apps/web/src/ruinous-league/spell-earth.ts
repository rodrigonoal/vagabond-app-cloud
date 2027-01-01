import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { validRelief, type GmReliefCell } from '@vagabond/domain/gm-relief'
import { gmLimits, nextGmId, type GmEncounter, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain, leagueHeroInAntimagic } from './enemy-antimagic'
import { leagueWaterCells } from './spell-water'
import { isAreaDelivery, type CastGeometry } from './spell-area'

export type EarthCommand = { operation: 'rough' | 'clear' | 'dig'; to?: GmPoint }
export type EarthChange = EarthCommand & { cells: GmPoint[] }
export type EarthFocus = { spell: 'terraform'; targets: number[]; ground: GmPoint[]; paidThrough: number }
const same = (a: GmPoint, b: GmPoint) => a.x === b.x && a.y === b.y
const covers = (t: GmToken, p: GmPoint) => gmFootprintCells(t).some(c => same(c, p))
const loose = (t: GmToken) => t.kind === 'object' && t.terrain === 'difficult' && !t.spiderWeb && !t.door
  && !t.doorway && (!t.scenery || t.scenery === 'talus' || t.scenery === 'rockLip')

export function earthArea(board: GmEncounter, id: number, draft: CastGeometry & { targets: number[] }) {
  if (isAreaDelivery(draft.delivery) || !draft.targets.length) return leagueWaterCells(board, id, draft)
  return board.tokens.filter(t => t.enemyId && draft.targets.includes(t.enemyId)).flatMap(t => gmFootprintCells(t))
}

export function earthPoint(p: unknown, board: GmEncounter): p is GmPoint {
  return !!p && typeof p === 'object' && 'x' in p && 'y' in p && typeof p.x === 'number' && typeof p.y === 'number'
    && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < board.columns && p.y < board.rows
}

export function validEarth(op: unknown, board: GmEncounter): boolean {
  if (!op || typeof op !== 'object' || !('operation' in op)) return false
  return op.operation === 'dig' ? 'to' in op && earthPoint(op.to, board)
    : (op.operation === 'rough' || op.operation === 'clear') && !('to' in op)
}

// A cube changes walkable elevation, never the room walls or a portal.
// Both ends remain climbable. No change to occupants, travel or door links.
export function planEarth(board: GmEncounter, hero: number, ground: GmPoint[] | undefined, change: EarthCommand) {
  const caster = board.tokens.find(t => t.heroId === hero)
  if (!ground?.length || !caster || !validEarth(change, board) || leagueHeroInAntimagic(board, hero)
    || board.underlay || board.grid?.mode === 'hex') return
  const origin = gmFootprintCells(caster)
  const { operation, to } = change
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const objects = board.tokens.filter(t => t.publication?.visible !== false && t.kind === 'object')
  const difficult = objects.filter(loose)
  const valid = (p: GmPoint) => earthPoint(p, board) && origin.some(c => visible(c, p))
    && !board.relief?.some(c => same(c, p) && (!c.walkable || !['stone', 'rock', 'earth', 'sand'].includes(c.material)))
    && !objects.some(t => covers(t, p) && !loose(t) && (t.terrain || t.scenery || t.door || t.doorway
      || t.mapRole || t.surface && !['stone', 'dirt', 'sand', 'grass'].includes(t.surface) || t.symbol === 'wall'))
  const occupied = (p: GmPoint) => board.tokens.some(t => t.publication?.visible !== false && (t.heroId || t.enemyId) && covers(t, p))
  const cells = ground.filter(p => valid(p) && (operation === 'dig' ? !occupied(p)
    : gmActionCellDistance(origin, p) <= rangeLimits.close && difficult.some(t => covers(t, p)) === (operation === 'clear')))
  if (!cells.length) return
  let relief = board.relief
  if (operation === 'dig') {
    if (!to) return
    const destinations = cells.map(p => ({ x: to.x + p.x - cells[0].x, y: to.y + p.y - cells[0].y }))
    if (destinations.some((p, i) => !valid(p) || occupied(p) || cells.some(c => same(c, p))
      || gmActionCellDistance([cells[i]], p) > rangeLimits.near || difficult.some(t => covers(t, p)))) return
    const adjust = (p: GmPoint, amount: number): GmReliefCell => ({
      x: p.x, y: p.y, level: (board.relief?.find(c => same(p, c))?.level ?? 0) + amount,
      material: 'earth', rim: 'climb', walkable: true,
    })
    const changed = [...cells.map(p => adjust(p, -1)), ...destinations.map(p => adjust(p, 1))]
    relief = [...(board.relief ?? []).filter(c => !changed.some(p => same(c, p))), ...changed.filter(c => c.level !== 0)]
    if (!validRelief(relief, board.columns, board.rows)) return
  }
  let id = nextGmId(board.tokens)
  const tokens: GmToken[] = operation === 'rough' ? [...board.tokens, ...cells.map(({ x, y }): GmToken => ({
    x, y, id: id++, name: 'Cascalho', symbol: 'wall', terrain: 'difficult', surface: 'dirt', color: 'ink', kind: 'object',
  }))] : board.tokens.flatMap(t => {
    if (!difficult.includes(t) || !cells.some(p => covers(t, p))) return [t]
    return gmFootprintCells(t).filter(p => !cells.some(c => same(c, p))).map((p, i) => ({
      ...t, x: p.x, y: p.y, width: 1, height: 1, footprint: undefined, id: i ? id++ : t.id,
    }))
  })
  if (tokens.length > gmLimits.tokens) return
  return { tokens, relief, change: { ...change, cells } }
}
