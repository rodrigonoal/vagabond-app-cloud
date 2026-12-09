import { gmFootprintCells, gmFootprintsOverlap, gmGridSteps } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { feetPerSquare } from '@vagabond/domain/distance'
import { gmMovementFits, gmMovementLeg } from '@vagabond/domain/gm-path'
import { gmLimits, gmSizes, linkedToken, moveGmToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmSize, GmToken } from '@vagabond/domain/gm-table'
import { attackLineClear, creatureSize, gripDistance } from './combat-contact'
import { combatDistanceMoved, isCombatCell } from './combat-movement'
import type { CombatMovement } from './combat-movement'
import { enemyImmuneToCondition } from './spell-effects'

export type ShovePlan = { size: GmSize; bonus: number; forceUnrelenting?: true; crowdControl?: true; pushAhead?: true }
export type ShoveChoice = { kind: 'prone' } | { kind: 'push'; to: GmPoint; launch?: true }

export function isShoveChoice(value: unknown): value is ShoveChoice {
  if (!value || typeof value !== 'object' || !('kind' in value)) return false
  return value.kind === 'prone' || value.kind === 'push' && 'to' in value && isCombatCell(value.to)
    && (!('launch' in value) || value.launch === true)
}

export const sameShoveChoice = (a: ShoveChoice, b: ShoveChoice) =>
  a.kind === b.kind && (a.kind !== 'push' || b.kind === 'push' && a.to.x === b.to.x && a.to.y === b.to.y && a.launch === b.launch)

function pushCells(board: GmEncounter, source: GmToken, target: GmToken, movement?: CombatMovement, launchRange = 0): ShoveChoice[] {
  const hex = board.grid?.mode === 'hex'
  const distance = gripDistance(board, source, target)
  const blockers = board.tokens.filter(token => token.id !== target.id && !board.enemies.some(enemy => enemy.id === token.enemyId && !enemy.hp))
  const blocked = (point: GmPoint) => {
    const moved = { ...target, ...point }
    return blockers.some(token => gmFootprintsOverlap(moved, token, hex))
      || gmFootprintCells(moved, hex).some(cell => movement?.terrain[`${cell.x},${cell.y}`] === 'wall')
  }
  const reach = hex ? 1 : Math.max(1, Math.floor(launchRange / feetPerSquare))
  const candidates: ShoveChoice[] = []
  for (let y = Math.max(0, target.y - reach); y <= Math.min(board.rows - (target.height ?? 1), target.y + reach); y++) {
    for (let x = Math.max(0, target.x - reach); x <= Math.min(board.columns - (target.width ?? 1), target.x + reach); x++) {
      const point = { x, y }
      const moved = { ...target, ...point }
      if (gripDistance(board, source, moved) <= distance || blocked(point)) continue
      if (gmGridSteps(target, point, hex) === 1) candidates.push({ kind: 'push', to: point })
      else if (!hex && gmMovementFits(gmMovementLeg(target, point, anchor => ({ blocked: blocked(anchor) })).cost, launchRange)) {
        candidates.push({ kind: 'push', to: point, launch: true })
      }
    }
  }
  return candidates
}

export function shoveChoices(board: GmEncounter, source: GmToken, marker: GmToken, target: GmEnemy, size: GmSize, movement?: CombatMovement, launchRange?: number): ShoveChoice[] {
  if (creatureSize(board, marker) > gmSizes.indexOf(size) + 1 || gripDistance(board, source, marker) > 1
    || !attackLineClear(board, movement, source, marker)) return []
  const prone: ShoveChoice[] = !target.conditions.includes('prone') && !enemyImmuneToCondition(target, 'prone') ? [{ kind: 'prone' }] : []
  return [...prone, ...pushCells(board, source, marker, movement, launchRange)]
}

export function shoveTarget(board: GmEncounter, actor: number, target: number) {
  const source = linkedToken(board, { id: actor, type: 'hero' })
  const marker = linkedToken(board, { id: target, type: 'creature' })
  const enemy = board.enemies.find(enemy => enemy.id === target && enemy.hp > 0)
  if (source && marker && enemy) return { source, marker, enemy }
}

export function heroShove(board: GmEncounter, actor: number, target: number, hero: { small?: boolean; ancestry?: string; heroClass?: string; level: number | null }, movement?: CombatMovement, ownTurn = true) {
  const pair = shoveTarget(board, actor, target)
  if (!pair) return
  const vanguard = hero.heroClass === 'vanguard' ? hero.level ?? 0 : 0
  const wall = vanguard >= 2 ? Math.floor((vanguard + 2) / 4) : 0
  const rank = Math.min(gmSizes.length - 1, creatureSize(board, pair.source, hero.small) + Number(hero.ancestry === 'orc') + wall)
  const difference = rank - creatureSize(board, pair.marker)
  const plan: ShovePlan = { size: gmSizes[rank]!, bonus: vanguard >= 6 ? Math.max(0, difference) : 0,
    ...(vanguard > 0 && { pushAhead: true }), ...(vanguard >= 10 && { forceUnrelenting: true }) }
  if (!heroShoveChoices(board, pair, plan, movement, ownTurn).length) return
  return { plan, smaller: difference > 0 }
}

export function heroShoveChoices(board: GmEncounter, pair: NonNullable<ReturnType<typeof shoveTarget>>, plan: ShovePlan, movement?: CombatMovement, ownTurn = true) {
  const range = ownTurn && plan.forceUnrelenting && pair.source.heroId ? combatDistanceMoved(board, movement, pair.source.heroId) : 0
  return shoveChoices(board, pair.source, pair.marker, pair.enemy, plan.size, movement, range)
}

export function applyShove(board: GmEncounter, marker: GmToken, target: number, choice: ShoveChoice, forceUnrelenting?: true) {
  const moved = choice.kind === 'push' ? moveGmToken(board, marker.id, choice.to.x, choice.to.y)
    : patchGmEnemy(board, target, enemy => ({ ...enemy, conditions: [...enemy.conditions, 'prone'] }))
  if (!forceUnrelenting) return moved
  return patchGmEnemy(moved, target, enemy => {
    const effects = enemy.effects ?? []
    if (enemyImmuneToCondition(enemy, 'dazed') || effects.length >= gmLimits.counters) return enemy
    const alreadyDazed = enemy.conditions.includes('dazed')
    return { ...enemy, conditions: alreadyDazed ? enemy.conditions : [...enemy.conditions, 'dazed'], effects: [...effects, {
      id: nextGmId(effects), condition: 'dazed', name: 'Força Implacável', timing: 'round', die: 4, autoRound: true,
      endsCondition: !alreadyDazed || effects.some(effect => effect.condition === 'dazed' && effect.endsCondition),
    }] }
  })
}
