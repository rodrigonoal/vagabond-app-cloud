import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { itemById, itemKey } from '@vagabond/domain/gear'
import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { gmLimits, isGmGroundItem, linkedToken, nextGmId, patchGmEnemy, toggleGmActed } from '@vagabond/domain/gm-table'
import { planInventoryChange } from '@vagabond/domain/sheet-inventory'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { GmEncounter, GmEnemy, GmGroundItem, GmToken } from '@vagabond/domain/gm-table'
import { adjustCombatSpeed, combatStep, isCombatDestination, reachableCombatCells, recordCombatExpenditure, tokenMovementRules } from './combat-movement'
import type { CombatDestination, CombatMovement, CombatStep, TravelMode } from './combat-movement'
import { activeEnemy, enemyStrike, isCreatureAttackChoice } from './opposition'
import { attackLineClear, isMesmerHeroPlan, mappedWeaponAttackOptions } from './hero-attack'
import type { AttackPlan } from './hero-attack'
import type { HeroLink } from './PlayArea'
import { castAppliesEffect, castTotal, isCastKey } from './spell-cast'
import type { TacticalCast } from './spell-cast'
import type { HeroSpellCondition } from './spell-effects'

export type MesmerOrder = { source: string; token: number; round: number; control?: number }
export type MesmerDecision =
  | { kind: 'move'; step: CombatDestination }
  | { kind: 'attack'; target: number; key: string; heroPlan?: AttackPlan; creatureAttack?: string }
  | { kind: 'breath'; target: number; key: string; heroes?: number[]; dice?: number[] }
  | { kind: 'drop'; item: GmGroundItem }
  | { kind: 'pickup'; target: number }
  | { kind: 'release' }
  | { kind: 'wait' }
export type MesmerCommand = { type: 'mesmerAction'; token: number; source: string; decision: MesmerDecision }

export const endsControl = (decision: MesmerDecision, token: number) => decision.kind === 'release'
  || decision.kind === 'attack' && decision.target === token

export function mesmerQualifies(cast: TacticalCast) {
  return !!cast.plan.mesmer && (cast.plan.spellId === 'charm' || cast.plan.spellId === 'fear') && castAppliesEffect(cast)
    && cast.plan.difficulty !== undefined && castTotal(cast) - cast.plan.difficulty >= 10
}

export function recordMesmerOrders(before: GmEncounter, board: GmEncounter, cast: TacticalCast,
  heroEffects: readonly HeroSpellCondition[], prior: MesmerOrder[] | undefined) {
  if (!mesmerQualifies(cast)) return prior
  const key = cast.plan.upkeep?.source ?? cast.key
  const kind = cast.plan.spellId === 'fear' ? 'frightened' : 'charmed'
  const orders = cast.plan.targets.flatMap(({ token }) => {
    const marker = board.tokens.find(marker => marker.id === token)
    if (!marker) return []
    const enemy = board.enemies.find(enemy => enemy.id === marker.enemyId)
    const hasEffect = marker.heroId !== undefined
      ? heroEffects.some(effect => effect.token === token && effect.condition === kind && effect.duration.key === key && !effect.outsideArea)
      : enemy && enemy.hp > 0 && enemy.effects?.some(effect => effect.condition === kind && effect.spell?.key === key && !effect.spell.outsideArea)
    if (!hasEffect) return []
    const tookTurn = marker.heroId !== undefined ? board.acted?.heroIds.includes(marker.heroId)
      : before.acted?.enemyIds.includes(marker.enemyId!)
    return [{ source: cast.key, token, round: before.time.round + Number(!!tookTurn) }]
  })
  return orders.length ? [...(prior ?? []).filter(entry => !orders.some(order => order.token === entry.token)), ...orders] : prior
}

export function currentMesmerOrders(board: GmEncounter, orders?: MesmerOrder[], heroEffects?: readonly HeroSpellCondition[]) {
  const round = board.time.round
  const active = board.tokens.flatMap<MesmerOrder>(token => {
    const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
    const spell = token.heroId !== undefined ? heroEffects?.findLast(effect => effect.token === token.id
      && effect.duration.control && !effect.outsideArea)?.duration
      : enemy && activeEnemy(enemy) ? enemy.effects?.findLast(effect => effect.spell?.control && !effect.spell.outsideArea)?.spell : undefined
    return spell?.charmCaster ? [{ source: spell.key, token: token.id, round, control: spell.charmCaster }] : []
  })
  active.push(...orders?.filter(entry => !entry.control && entry.round >= round && board.tokens.some(token => token.id === entry.token
    && (token.heroId !== undefined || board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp > 0)))) ?? [])
  if (!active.length) return
  return orders?.length === active.length && active.every((entry, index) => {
    const prior = orders[index]!
    return entry.source === prior.source && entry.token === prior.token && entry.round === prior.round && entry.control === prior.control
  }) ? orders : active
}

export function mesmerOrderFor(board: GmEncounter, orders: readonly MesmerOrder[] | undefined, marker?: GmToken) {
  if (!marker) return
  const available = marker.heroId !== undefined ? !board.acted?.heroIds.includes(marker.heroId)
    : board.enemies.some(enemy => enemy.id === marker.enemyId && activeEnemy(enemy) && !board.acted?.enemyIds.includes(enemy.id))
  return available ? orders?.find(order => order.token === marker.id && order.round === board.time.round) : undefined
}

export const mesmerHeroOrder = (board: GmEncounter, orders: readonly MesmerOrder[] | undefined, actor: number) =>
  mesmerOrderFor(board, orders, linkedToken(board, { id: actor, type: 'hero' }))

export function mesmerDestinations(board: GmEncounter, motion: CombatMovement | undefined, step: CombatStep, mode: TravelMode, speedModifier: number, controlled = false) {
  if (!controlled && (mode === 'jump' || mode === 'blink')) return []
  const marker = step.token ? board.tokens.find(token => token.id === step.actor) : linkedToken(board, { id: step.actor, type: 'hero' })
  if (!marker || marker.x !== step.from.x || marker.y !== step.from.y || step.round !== board.time.round) return []
  const base = step.token ? tokenMovementRules(board, marker) : step.rules
  if (!base) return []
  const rules = adjustCombatSpeed(base, speedModifier)
  const allowed = controlled ? rules : { ...rules, speed: rules.speed / 2, speeds: rules.speeds && Object.fromEntries(
    Object.entries(rules.speeds).map(([mode, speed]) => [mode, speed / 2])) }
  return reachableCombatCells(board, motion, step.actor, allowed, mode, step.token, step.smallHeroes, step.dragGrip)
}

export function resolveMesmerMovement(board: GmEncounter, motion: CombatMovement | undefined, marker: GmToken,
  step: CombatDestination, modifier: number, controlled = false) {
  if (marker.heroId === undefined ? !step.token || step.actor !== marker.id : step.token || step.actor !== marker.heroId) return
  if (step.via !== undefined || step.geometry !== undefined || step.pushEnemy !== undefined
    || !mesmerDestinations(board, motion, step, step.mode, modifier, controlled).some(({ x, y }) =>
    x === step.to.x && y === step.to.y)) return
  const moved = combatStep(board, motion, step, modifier)
  return moved && (controlled ? moved : spendMesmerTurn(moved.board, moved.movement, marker))
}

export function spendMesmerTurn(board: GmEncounter, movement: CombatMovement | undefined, marker: GmToken) {
  const creature = marker.heroId === undefined
  const actor = marker.heroId ?? marker.enemyId!
  const group = creature ? 'enemyIds' : 'heroIds'
  const asToken = creature ? true : undefined
  const movementActor = marker.heroId ?? marker.id
  const acted = recordCombatExpenditure(board, movement, movementActor, 'action', undefined, asToken)
  return {
    board: board.acted?.[group].includes(actor) ? board : toggleGmActed(board, group, actor),
    movement: recordCombatExpenditure(board, acted, movementActor, 'move', undefined, asToken),
  }
}

export function heroMesmerAttackOptions(board: GmEncounter, source: GmToken, target: GmToken, choices: Decisions,
  victim: HeroLink, movement?: CombatMovement) {
  if (!target.heroId || !victim.hp) return []
  return mappedWeaponAttackOptions(board, source, target, choices, { id: target.heroId, name: victim.name, hp: victim.hp,
    maxHp: victim.maxHp ?? victim.hp, armor: victim.armor ?? 0, morale: null, attacks: '', conditions: victim.conditionIds ?? [] }, movement)
}

function creatureWeapon(enemy: GmEnemy) {
  if (enemy.weapon) return itemById.get(enemy.weapon)?.weapon ? enemy.weapon : undefined
  const strike = enemyStrike(enemy)
  const name = strike?.spell ? undefined : strike?.action[1]
  return name && [...itemById.values()].find(item => item.weapon && item.original === name)?.id || undefined
}

export function mesmerDrops(enemy?: GmEnemy, choices?: Decisions): GmGroundItem[] {
  if (enemy) {
    const id = enemy.conditions.includes('berserk') ? undefined : creatureWeapon(enemy)
    return id ? [{ id }] : []
  }
  if (!choices || choices.tracking?.conditions?.some(condition => condition.id === 'berserk')) return []
  return deriveCharacter(choices).gear.lines.filter(line => line.carried > 0 && !line.materialValue
    && ![choices.armor, choices.clothing, choices.backpack].includes(line.key)).flatMap(line => {
    const item = { id: line.item.id, metal: line.metal?.id }
    return isGmGroundItem(item) ? [item] : []
  })
}

export function changeMesmerInventory(choices: Decisions, item: GmGroundItem, delta: -1 | 1) {
  const key = itemKey({ ...item, quantity: 1 })
  if (delta < 0 && !mesmerDrops(undefined, choices).some(entry => itemKey({ ...entry, quantity: 1 }) === key)) return
  const sheet = deriveCharacter(choices)
  const line = sheet.gear.lines.find(line => line.key === key)
  const result = planInventoryChange(choices, sheet, { ...item, quantity: (line?.quantity ?? 0) + delta, carried: (line?.carried ?? 0) + delta })
  return result.patch && { ...choices, ...result.patch }
}

export function mesmerPickup(board: GmEncounter, marker: GmToken, target: GmToken, movement?: CombatMovement) {
  if (target.kind !== 'object' || !target.item || gmFootprintDistance(marker, target, board.grid?.mode === 'hex') > 1
    || !attackLineClear(board, movement, marker, target)) return false
  const enemy = board.enemies.find(enemy => enemy.id === marker.enemyId)
  if (!enemy) return marker.heroId !== undefined
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  return !enemy.conditions.includes('berserk') && !creatureWeapon(enemy) && !target.item.metal && !!itemById.get(target.item.id)?.weapon
    && (enemy.disarmed || profile?.type === 'Humanlike')
}

export function applyMesmerItem(board: GmEncounter, movement: CombatMovement | undefined, marker: GmToken,
  decision: Extract<MesmerDecision, { kind: 'drop' | 'pickup' }>) {
  const enemy = board.enemies.find(enemy => enemy.id === marker.enemyId)
  if (decision.kind === 'drop') {
    const { item } = decision
    const entry = itemById.get(item.id)
    if (!entry || !isGmGroundItem(item) || board.tokens.length >= gmLimits.tokens
      || enemy && (!mesmerDrops(enemy).some(held => held.id === item.id) || item.metal)) return
    const placed: GmToken = { id: nextGmId(board.tokens), name: entry.name, kind: 'object', symbol: entry.weapon ? 'sword' : 'box',
      color: 'walnut', x: marker.x, y: marker.y, allowPassage: true, item }
    const dropped = enemy ? patchGmEnemy(board, enemy.id, enemy => ({ ...enemy, weapon: undefined, disarmed: true })) : board
    return spendMesmerTurn({ ...dropped, tokens: [...dropped.tokens, placed] }, movement, marker)
  }
  const target = board.tokens.find(token => token.id === decision.target)
  if (!target || !mesmerPickup(board, marker, target, movement)) return
  const pickedUp = enemy ? patchGmEnemy(board, enemy.id, enemy => ({ ...enemy, weapon: target.item!.id, disarmed: undefined })) : board
  return spendMesmerTurn({ ...pickedUp, tokens: pickedUp.tokens.filter(token => token !== target) }, movement, marker)
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const id = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= gmLimits.number

export function isMesmerCommand(value: unknown): value is MesmerCommand {
  if (!object(value) || value.type !== 'mesmerAction' || !isCastKey(value.source) || !id(value.token) || !object(value.decision)) return false
  const decision = value.decision
  if (decision.kind === 'breath') return id(decision.target) && typeof decision.key === 'string' && /^mesmer-[a-z0-9-]{1,48}$/i.test(decision.key)
    && Array.isArray(decision.heroes) && decision.heroes.length <= gmLimits.heroes && decision.heroes.every(id)
    && new Set(decision.heroes).size === decision.heroes.length
    && (decision.dice === undefined || Array.isArray(decision.dice) && decision.dice.length >= 1 && decision.dice.length <= 2
      && decision.dice.every(face => id(face) && face <= 6))
  return decision.kind === 'release' || decision.kind === 'wait' || decision.kind === 'move' && isCombatDestination(decision.step)
    || decision.kind === 'drop' && isGmGroundItem(decision.item) || decision.kind === 'pickup' && id(decision.target)
    || decision.kind === 'attack' && id(decision.target) && typeof decision.key === 'string' && /^mesmer-[a-z0-9-]{1,48}$/i.test(decision.key)
      && (decision.heroPlan === undefined || isMesmerHeroPlan(decision.heroPlan) && decision.creatureAttack === undefined)
      && (decision.creatureAttack === undefined || isCreatureAttackChoice(decision.creatureAttack))
}
