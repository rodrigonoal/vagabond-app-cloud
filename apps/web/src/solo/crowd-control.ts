import { itemById } from '@vagabond/domain/gear'
import { gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { attackLineClear, gripDistance } from './combat-contact'
import type { CombatMovement } from './combat-movement'
import { heroShove, shoveTarget } from './combat-shove'
import type { AttackPlan } from './hero-attack'
import type { Opposition } from './opposition'
import type { HeroLink } from './PlayArea'
import { forbidsOtherActions } from './spell-effects'

export type CrowdControlOffer = { actor: number; source: 'approach' | 'weapon' | 'guard'; targets: number[] }
export type CrowdFighter = Partial<Pick<HeroLink, 'heroClass' | 'hp' | 'conditionIds' | 'level' | 'small' | 'ancestry'>>
export type CrowdPush = { actor: number; target: number; round: number }

export function recordCrowdPush(previous: readonly CrowdPush[] | undefined, board: GmEncounter, actor: number, target: number) {
  return [...(previous ?? []).filter(push => push.round === board.time.round && (push.actor !== actor || push.target !== target)),
    { actor, target, round: board.time.round }]
}

const targetId = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= gmLimits.number
export const isCrowdTargets = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length > 0 && value.length <= gmLimits.enemies && value.every(targetId) && new Set(value).size === value.length

export function isCrowdControlOffers(value: unknown): value is CrowdControlOffer[] {
  return Array.isArray(value) && value.length > 0 && value.length <= gmLimits.heroes && value.every(offer => offer && typeof offer === 'object'
    && targetId(offer.actor) && offer.actor <= gmLimits.heroes && (offer.source === 'approach' || offer.source === 'guard')
    && isCrowdTargets(offer.targets)) && new Set(value.map(offer => offer.actor)).size === value.length
}

export function defenseWeaponCheck(plan: AttackPlan) {
  if (plan.thrown || plan.shove || plan.grapple) return false
  const item = itemById.get(plan.weapon.replace(/-[0-9]+$/, '').split('@')[0]!)
  return !!plan.bully || !!item?.weapon?.properties.includes('defense')
}

export function crowdTargets(board: GmEncounter, actor: number, movement?: CombatMovement, heldToken?: number) {
  return board.enemies.flatMap(enemy => {
    const pair = shoveTarget(board, actor, enemy.id)
    return pair && enemy.armor !== null && pair.marker.id !== heldToken && gripDistance(board, pair.source, pair.marker) <= 1
      && attackLineClear(board, movement, pair.source, pair.marker) ? [enemy.id] : []
  })
}

export function eligibleCrowdTargets(board: GmEncounter, actor: number, hero: CrowdFighter | undefined, movement?: CombatMovement, heldToken?: number, ownTurn = true) {
  if (hero?.heroClass !== 'vanguard' || !hero.hp || forbidsOtherActions(hero.conditionIds ?? []) || hero.conditionIds?.includes('incapacitated')) return []
  return crowdTargets(board, actor, movement, heldToken).filter(enemy => heroShove(board, actor, enemy, { ...hero, level: hero.level ?? null }, movement, ownTurn))
}

export function crowdTriggers(before: GmEncounter | undefined, board: GmEncounter, prior?: Opposition, next?: Opposition, movement?: CombatMovement): CrowdControlOffer[] {
  if (!before || !prior?.turn || !next?.turn || before.time.round !== board.time.round) return []
  const incoming = next.turn.incoming
  if (incoming?.roll?.guard && incoming.id === prior.turn.incoming?.id && !prior.turn.incoming.roll) {
    const targets = crowdTargets(board, incoming.hero, movement, incoming.roll.guard.bully)
    return targets.length ? [{ actor: incoming.hero, targets, source: 'guard' }] : []
  }
  if (incoming?.roll || incoming?.strike.special === 'maw-emergence' || prior.turn.incoming || prior.turn.reaction) return []
  return board.heroIds.flatMap((actor): CrowdControlOffer[] => {
    const source = linkedToken(before, { type: 'hero', id: actor })
    if (!source) return []
    const targets = crowdTargets(board, actor, movement).filter(target => {
      const marker = linkedToken(before, { type: 'creature', id: target })
      return marker && board.enemies.some(enemy => enemy.id === target && enemy.kind !== 'npc')
        && gripDistance(before, source, marker) > 1
        && board.tokens.some(token => token.id === marker.id && (token.x !== marker.x || token.y !== marker.y))
    })
    return targets.length ? [{ actor, targets, source: 'approach' }] : []
  })
}
