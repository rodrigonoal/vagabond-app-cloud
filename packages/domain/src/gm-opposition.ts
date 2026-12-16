import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmRuleTables } from '@vagabond/rulebook/gm-rules'
import { gmCreatureActions, gmInGeometricRange } from './gm-action-range'
import type { GmTacticalAction } from './gm-action-range'
import { gmImmobile, gmMovementCells, gmParticipantMovement } from './gm-movement'
import { gmOpposingTokens, gmTokenSide } from './gm-size'
import { linkedToken } from './gm-table'
import type { GmCondition, GmEncounter, GmEnemy, GmHero, GmToken } from './gm-table'

const zoneNames = ['Frontline', 'Midline', 'Backline'] as const
const zoneTable = gmRuleTables.find(({ id }) => id === 'zonas')
export function gmEnemyZone(enemy: GmEnemy) {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  const printed = zoneNames.find((zone) => zone === profile?.stats.Zone)
  const wounded = printed === 'Midline' && enemy.hp * 2 <= enemy.maxHp
  const effective = wounded ? 'Backline' : printed
  const rule = effective && zoneTable?.rows[zoneNames.indexOf(effective)]?.result
  return { printed, effective, wounded, rule }
}

export type GmPotentialTarget = {
  name: string; token?: GmToken; hero?: GmHero; conditions: readonly GmCondition[]
}

export function gmOppositionTargets(encounter: GmEncounter, heroes: readonly GmHero[]): GmPotentialTarget[] {
  return [
    ...heroes.filter((hero) => encounter.heroIds.includes(hero.id) && hero.hp !== 0 && !hero.archived).map((hero) => ({
      hero, name: hero.name, token: linkedToken(encounter, { type: 'hero', id: hero.id }), conditions: hero.conditions,
    })),
    ...encounter.tokens.filter((token) => token.heroId === undefined && token.kind !== 'object' && gmTokenSide(token) === 'party').flatMap((token) => {
      const creature = encounter.enemies.find(({ id }) => id === token.enemyId)
      return creature?.hp === 0 ? [] : [{ name: creature?.name ?? token.name, token, conditions: creature?.conditions ?? [] }]
    }),
  ]
}

const nameKey = (name: string) => name.toLowerCase().trim().replace(/s$/, '')
const unmodifiedName = (name: string) => nameKey(name).replace(/^\(\+\d+\)\s+/, '')

export function gmComboParts(action: GmTacticalAction, actions: readonly GmTacticalAction[]) {
  if (action.kind !== 'combo' || !action.procedure) return []
  return action.procedure.split(/[.;]/)[0].split(/\s+or\s+/i).map((option) => {
    const parts = [...option.matchAll(/(\d+)\s*[×x]\s*((?:\(\+\d+\)\s+)?[\w '-]+?)(?=\s+and\s+\d|,|$)/gi)]
    return parts.map(([, count, label]) => ({
      count: Number(count), action: actions.find((candidate) => nameKey(candidate.names[1]) === nameKey(label))
        ?? actions.find((candidate) => unmodifiedName(candidate.names[1]) === nameKey(label)),
    }))
  }).filter((option) => option.length > 0)
}

export function gmEnemyActionCanTarget(action: GmTacticalAction, conditions: readonly GmCondition[]) {
  const required = /\ban? (Paralyzed|Prone|Restrained|Unconscious|Frightened|Sickened) (?:Enemy|Being|Target)\b/i.exec(action.header ?? '')?.[1]
  return !required || conditions.includes(required.toLowerCase() as GmCondition)
}

export function gmEnemyActionAvailable(enemy: GmEnemy, action: GmTacticalAction) {
  return action.id !== 'manual' && !enemy.recharges?.some((entry) => entry.action === action.id) &&
    (!enemy.conditions.includes('berserk') || action.kind === 'melee' || action.kind === 'ranged' || action.kind === 'combo'
      || /\bAttack\b/i.test(action.header ?? ''))
}

type Advice = {
  action: GmTacticalAction; timing: 'positioned' | 'approach' | 'manual'; targets: GmPotentialTarget[]
}

import { boardLevels } from './gm-relief'
export function gmEnemyAdvice(encounter: GmEncounter, enemy: GmEnemy, targets: GmPotentialTarget[], actions = gmCreatureActions(enemy)) {
  if (enemy.hp === 0 || gmImmobile(enemy.conditions)) return
  const actor = linkedToken(encounter, { type: 'creature', id: enemy.id })
  if (actor && gmTokenSide(actor) !== 'opposition') return
  const available = actions.filter((action) => gmEnemyActionAvailable(enemy, action))
  let approach: GmToken[] | undefined
  const positions = () => {
    if (approach) return approach
    if (!actor || enemy.conditions.includes('dazed') || encounter.grid?.mode === 'hex') return []
    const movement = gmParticipantMovement(actor, undefined, enemy)
    approach = movement.modes.flatMap((mode) => {
      const option = gmParticipantMovement({ ...actor, movementMode: mode }, undefined, enemy)
      return gmMovementCells(encounter, actor, option, targets.flatMap(({ hero }) => hero ?? [])).map((point) => ({ ...actor, ...point }))
    })
    return approach
  }
  const assess = (action: GmTacticalAction): Advice | undefined => {
    const candidates = targets.filter((target) => (!actor || !target.token || gmOpposingTokens(actor, target.token)) && gmEnemyActionCanTarget(action, target.conditions))
    const range = action.range
    if (!actor || !range || encounter.grid?.mode === 'hex') return { action, timing: 'manual', targets: candidates }
    const needsPlacement = range.centered === 'chosen' || range.area === 'cone' || range.area === 'line'
    const at=boardLevels(encounter)
    const positioned = candidates.filter(({ token }) => token && gmInGeometricRange(actor, token, range,at))
    if (positioned.length) return { action, timing: needsPlacement ? 'manual' : 'positioned', targets: positioned }
    const possible = candidates.filter(({ token }) => token && positions().some((point) => gmInGeometricRange(point, token, range,at)))
    if (possible.length) return { action, timing: 'approach', targets: possible }
    const unplaced = candidates.filter(({ token }) => !token)
    if (unplaced.length) return { action, timing: 'manual', targets: unplaced }
  }
  let uncertain: Advice | undefined
  for (const action of available) {
    const combo = gmComboParts(action, actions)
    const advice = action.kind === 'combo' && combo.length ? combo.flatMap((parts): Advice[] => {
      if (parts.some(({ action }) => !action || !available.includes(action))) return []
      const options = parts.map(({ action }) => assess(action!))
      if (options.some((option) => !option)) return []
      const first = options[0]!
      const together = first.targets.filter((target) => options.every((option) => option?.targets.includes(target)))
      return [{ action, timing: !together.length || options.some((option) => option?.timing === 'manual') ? 'manual'
        : options.some((option) => option?.timing === 'approach') ? 'approach' : 'positioned', targets: together }]
    })[0] : assess(action)
    if (!advice) continue
    if (advice.timing !== 'manual') return advice
    uncertain ??= advice
    if (action.range || action.kind === 'combo' || /\b(?:as below|to determine)\b/i.test(action.header ?? '')) return advice
  }
  return uncertain
}

export function gmEnemyAbilityNotes(enemy: GmEnemy) {
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  if (!profile) return []
  const start = profile.actions.indexOf('ABILITIES')
  if (start === -1) return []
  const text = profile.actions.slice(start + 1).join(' ').split(/(?=\b[A-Z][\w -]+:)/)
  const relevant = text.filter((ability) => /half (?:its )?HP|half of its HP|at or below|when it Moves|if it Moves/i.test(ability))
  const localized = profile.translation.filter((line) => /metade.*PV|se.*se mover|se.*mover-se|se.*se deslocar/i.test(line))
  return relevant.map((en, index) => [localized[index] ?? en, en] as const)
}
