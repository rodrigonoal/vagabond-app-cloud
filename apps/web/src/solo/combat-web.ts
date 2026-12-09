import type { Decisions } from '@vagabond/domain/choices'
import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { gmLimits, linkedToken, nextGmId } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import type { HeroSpellCondition } from './spell-effects'
import { attackDamage, isAttackCheck, mappedWeaponAttackOptions, validAttackDamage } from './hero-attack'
import type { AttackCheck, AttackPlan } from './hero-attack'
import type { CombatMovement } from './combat-movement'

export const combatWebHp = 4
export const combatWebArmor = 1
export type WebStrike = { type: 'webStrike'; key: string; plan: AttackPlan; damage?: NonNullable<AttackCheck['damage']> }

export function webAttackOptions(board: GmEncounter, movement: CombatMovement | undefined, target: GmToken, actor: number, choices: Decisions) {
  const marker = linkedToken(board, { id: actor, type: 'hero' })
  if (!marker || !target.web) return []
  return mappedWeaponAttackOptions(board, marker, target, choices, { id: target.id, name: target.name, hp: target.web.hp,
    maxHp: combatWebHp, armor: combatWebArmor, morale: null, attacks: '', conditions: [] }, movement).map(plan => ({
    ...plan, difficulty: 1, modifier: 0 as const, crit: 20, forcedCrit: false, vicious: false, markedCrit: undefined, knack: false,
    sneak: 0, sneakExplodes: false, eureka: undefined,
  }))
}

export function webAttackRoll(strike: WebStrike): AttackCheck {
  return { key: strike.key, plan: strike.plan, d20: [10] }
}

export function isWebStrike(value: unknown): value is WebStrike {
  if (!value || typeof value !== 'object') return false
  const strike = value as WebStrike
  if (strike.type !== 'webStrike' || !isAttackCheck(webAttackRoll(strike))) return false
  const { plan, damage } = strike
  return plan.difficulty === 1 && plan.crit === 20 && plan.modifier === 0 && plan.armor === combatWebArmor && plan.respectsWalls === true
    && !plan.forcedCrit && !plan.vicious && !plan.imbue && !plan.sneak && !plan.eureka && !plan.swordSorcery
    && !plan.spendLuck && !plan.mark && !plan.knack && !plan.markedCrit && !plan.precision && !plan.flanked && !plan.steadyAim
    && plan.relation === 'ordinary'
    && !!damage && Array.isArray(damage.dice) && Array.isArray(damage.sneak) && damage.dice.every(Array.isArray) && damage.sneak.every(Array.isArray)
    && validAttackDamage(webAttackRoll(strike), damage)
}

export function strikeCombatWeb(board: GmEncounter, target: GmToken, command: WebStrike) {
  return damageCombatWeb(board, target, attackDamage({ ...webAttackRoll(command), damage: command.damage }))
}

export function damageCombatWeb(board: GmEncounter, target: GmToken, damage: number) {
  const hp = Math.max(0, target.web!.hp - damage)
  const tokens = hp === 0 ? board.tokens.filter(token => token.id !== target.id)
    : board.tokens.map(token => token.id === target.id ? { ...token, web: { ...target.web, hp } } : token)
  return { board: { ...board, tokens }, hp, damage: target.web!.hp - hp }
}

export function attachCombatWeb(board: GmEncounter, target: GmToken): GmEncounter {
  if (board.tokens.length >= gmLimits.tokens || board.tokens.some(token => token.web?.target === target.id)) return board
  const web: GmToken = { id: nextGmId(board.tokens), name: 'Teia', kind: 'object', symbol: 'box', color: 'walnut',
    x: target.x, y: target.y, allowPassage: true, web: { hp: combatWebHp, target: target.id } }
  return { ...board, tokens: [...board.tokens, web] }
}

function syncEnemyWeb(enemy: GmEnemy, web?: number) {
  const clean = (enemy.effects ?? []).reduce((value, effect) => effect.web !== undefined && effect.web !== web
    ? gmFinishEffect(value, effect, undefined, true) : value, enemy)
  if (web === undefined || clean.effects?.some(effect => effect.web === web) || (clean.effects?.length ?? 0) >= gmLimits.counters) return clean
  const effects = clean.effects ?? []
  const already = clean.conditions.includes('restrained')
  const endsCondition = !already || effects.some(effect => effect.condition === 'restrained' && effect.endsCondition)
  return { ...clean, effects: [...effects, { id: nextGmId(effects), name: 'Teia', condition: 'restrained' as const, timing: 'manual' as const, endsCondition, web }],
    conditions: already ? clean.conditions : [...clean.conditions, 'restrained' as const] }
}

export function syncCombatWebs(board: GmEncounter, heroEffects?: HeroSpellCondition[]) {
  const webs = board.tokens.filter(token => token.web?.target !== undefined)
  if (!webs.length && !heroEffects?.some(effect => effect.web !== undefined)
    && !board.enemies.some(enemy => enemy.effects?.some(effect => effect.web !== undefined))) return { tactical: board, heroes: heroEffects }
  const held = new Map<number, number>()
  const released = new Set<number>()
  for (const web of webs) {
    const target = board.tokens.find(token => token.id === web.web?.target && token.kind !== 'object')
    if (!target || gmFootprintDistance(web, target, board.grid?.mode === 'hex') > 0
      || board.enemies.some(enemy => enemy.id === target.enemyId && !enemy.hp)) released.add(web.id)
    else held.set(target.id, web.id)
  }
  const tokens = released.size ? board.tokens.map(token => released.has(token.id)
    ? { ...token, web: { hp: token.web!.hp } } : token) : board.tokens
  const enemies = board.enemies.map(enemy => {
    const target = board.tokens.find(token => token.enemyId === enemy.id)
    return syncEnemyWeb(enemy, target && held.get(target.id))
  })
  const tactical = tokens === board.tokens && enemies.every((enemy, index) => enemy === board.enemies[index]) ? board : { ...board, tokens, enemies }
  const remaining = heroEffects?.filter(effect => effect.web === undefined || held.get(effect.token) === effect.web) ?? []
  const added = tokens.flatMap(token => {
    const web = held.get(token.id)
    return token.heroId !== undefined && web !== undefined && !remaining.some(effect => effect.web === web)
      ? [{ actor: token.heroId, token: token.id, condition: 'restrained' as const, web,
        duration: { key: 'web-' + web, round: board.time.round, continual: true as const } }] : []
  })
  return { tactical, heroes: added.length ? [...remaining, ...added] : remaining.length === heroEffects?.length ? heroEffects : remaining.length ? remaining : undefined }
}
