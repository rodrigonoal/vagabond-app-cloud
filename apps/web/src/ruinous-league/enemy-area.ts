import { gmActionCellDistance } from '@vagabond/domain/gm-action-range'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { gmEnemyActionCanTarget } from '@vagabond/domain/gm-opposition'
import { canPlaceToken } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { isAreaDelivery, leagueAreaPredicate } from './spell-area'
import type { FixedArea } from './spell-area'

type AreaTarget = { token: GmToken; conditions: readonly GmCondition[] }

export function planLeagueArea(board: GmEncounter, actor: GmToken, action: GmTacticalAction, targets: AreaTarget[],
  heroes: readonly GmHero[], visible: (from: GmPoint, to: GmPoint) => boolean, occupants: AreaTarget[]) {
  const range = action.range
  if (!isAreaDelivery(range?.area)) return []
  const { area: delivery } = range
  const placement = delivery === 'cube' || delivery === 'sphere'
  const measures = delivery === 'line' && /(\d+)\s*['’′]\s*[×x]\s*(\d+)\s*['’′]/i.exec(action.header ?? '')
  const sceneReach = (delivery === 'cone' || delivery === 'line') && /\bFar\b/i.test(action.header ?? '')
    ? Math.ceil(Math.hypot(board.columns - 1, board.rows - 1) * feetPerSquare) : undefined
  const sizeFeet = measures ? Number(measures[2]) : range.size ?? sceneReach
  if (!sizeFeet) return []
  const lineWidthSteps = measures ? Math.max(0, Math.ceil(Number(measures[1]) / feetPerSquare) - 1) : 0
  const selectable = delivery === 'aura' && !/all\s+beings/i.test(action.header ?? '')
  const participant = (token: GmToken) => token.heroId !== undefined || board.enemies.some(e => e.id === token.enemyId && e.conjured)
  const others = selectable ? [] : board.tokens.filter((token) => token.kind !== 'object' && token.id !== actor.id
    && !occupants.some(({ token: target }) => participant(target) && target.id === token.id)
    && heroes.find(({ id }) => id === token.heroId)?.hp !== 0
    && board.enemies.find(({ id }) => id === token.enemyId)?.hp !== 0)
  if (placement) others.push(actor)
  const origin = gmFootprintCells(actor)
  const eligible = targets.filter(({ token, conditions }) => participant(token) && gmEnemyActionCanTarget(action, conditions))
  const exposed = selectable ? eligible : occupants.filter(({ token, conditions }) => participant(token) && gmEnemyActionCanTarget(action, conditions))
  const points = eligible.flatMap(({ token }) => gmFootprintCells(token))
  const cubeSide = Math.ceil(sizeFeet / feetPerSquare)
  const aimPoints = delivery === 'aura' ? [undefined] : delivery === 'cube'
    ? points.flatMap(({ x, y }) => Array.from({ length: cubeSide * cubeSide }, (_, index) =>
      ({ x: x - index % cubeSide, y: y - Math.floor(index / cubeSide) }))) : points
  const searched = new Set<number>()
  return aimPoints.flatMap((aim) => {
    if (aim && !canPlaceToken(board, aim.x, aim.y)) return []
    const key = aim ? aim.y * board.columns + aim.x : -1
    if (searched.has(key)) return []
    searched.add(key)
    if (aim && !origin.some((point) => visible(point, aim)
      && (!placement || range.feet == null || gmActionCellDistance([point], aim) <= range.feet))) return []
    const geometry: FixedArea = { delivery, aim, sizeFeet, lineWidthSteps }
    const covers = leagueAreaPredicate(board, actor, geometry, visible)
    if (!covers || others.some((token) => gmFootprintCells(token).some(covers))) return []
    const hit = ({ token }: AreaTarget) => gmFootprintCells(token).some(covers)
    const score = eligible.filter(hit).length
    return score ? [{ geometry, score, targets: exposed.filter(hit).map(({ token }) => token.heroId ?? -token.enemyId!) }] : []
  })
}
