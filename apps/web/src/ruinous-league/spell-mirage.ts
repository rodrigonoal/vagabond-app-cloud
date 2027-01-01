import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionCellDistance, gmActionDistance } from '@vagabond/domain/gm-action-range'
import { gmFootprintCells, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { canPlaceToken, gmLimits, linkedToken, type GmEncounter, type GmMirage, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain, leagueEnemyInAntimagic, leagueHeroInAntimagic, leagueAntimagicCoverage } from './enemy-antimagic'
import { isAreaDelivery, leagueAreaPredicate, type CastGeometry } from './spell-area'

export function mirageBlock(board: GmEncounter, id: number, draft: CastGeometry) {
  const actor = linkedToken(board, { type: 'hero', id })
  const p = draft.aim
  if (!actor || !p || !canPlaceToken(board, p.x, p.y)) return 'aim'
  if ((board.spellZones?.length ?? 0) >= gmLimits.overlays) return 'full'
  if (leagueHeroInAntimagic(board, id) || leagueAntimagicCoverage(board)?.(p)) return 'antimagic'
  if (isAreaDelivery(draft.delivery)) return leagueAreaPredicate(board, actor, draft)?.(p) ? undefined : 'area'
  const origins = gmFootprintCells(actor)
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  if (draft.areaSteps || draft.lineHeightSteps || draft.lineWidthSteps) return 'area'
  if (draft.delivery === 'touch' && gmActionCellDistance(origins, p) > rangeLimits.close) return 'range'
  if (!origins.some(c => visible(c, p))) return 'blocked'
}

// Only an opponent who can perceive the lure and would investigate it
// before closing on the party interacts. Ties favor a real threat.
export function observers(board: GmEncounter, point: GmPoint, illusion: GmMirage) {
  if (leagueAntimagicCoverage(board)?.(point)) return []
  const visible = gmSquareVisibility(leagueCombatTerrain(board))
  const party = board.tokens.filter(t => t.heroId)
  return board.tokens.filter(t => {
    if (!t.enemyId || t.publication?.visible === false || gmTokenSide(t) !== 'opposition') return false
    const enemy = board.enemies.find(e => e.id === t.enemyId)
    if (!enemy?.hp || enemy.conditions.includes('unconscious') || enemy.conditions.includes('berserk') ||
      leagueEnemyInAntimagic(board, t.enemyId)) return false
    const origins = gmFootprintCells(t)
    const distance = gmActionCellDistance(origins, point)
    const hears = illusion.sound !== 'silent' && distance <= rangeLimits.near
    return distance > 0 && party.every(hero => gmActionDistance(t, hero) > distance) &&
      (hears || !enemy.conditions.includes('blinded') && origins.some(p => visible(p, point)))
  })
}

export function nearestLure(board: GmEncounter, token: GmToken) {
  if (!board.spellZones?.some(z => z.mirage)) return
  const origins = gmFootprintCells(token)
  return board.spellZones?.flatMap(z => z.mirage?.witnesses.includes(token.enemyId!) && z.cells.length && observers(board, z.cells[0], z.mirage).includes(token)
    ? [z.cells[0]] : []).sort((a, b) => gmActionCellDistance(origins, a) - gmActionCellDistance(origins, b))[0]
}

// Projection only. Never let scenery enter pathfinding, loot or the save.
export function projectMirages(board: GmEncounter, label: string): GmEncounter {
  if (!board.spellZones?.some(z => z.mirage)) return board
  const tokens = leagueCombatTerrain(board).spellZones?.flatMap<GmToken>(z =>
    !z.mirage || !z.cells.length ? [] : [{ id: -z.id, name: label, symbol: 'masks', kind: 'object', color: 'purple',
      scenery: z.mirage.image, x: z.cells[0].x, y: z.cells[0].y }])
  return tokens?.length ? { ...board, tokens: [...board.tokens, ...tokens] } : board
}
