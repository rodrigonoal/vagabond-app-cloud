import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { changeEnemyHp, gmLimits, linkedToken, nextGmId, patchGmEnemy, toggleGmActed } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { quickDiceExplosionLimit, rollQuickDice } from '@vagabond/domain/quick-roll'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { CastingResources, SpellEstimate, SpellMode } from '@vagabond/domain/spell-calculator'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Character } from '@vagabond/domain/character'
import { currentResources, modifierTotal } from '@vagabond/domain/sheet-tracking'
import type { Decisions } from '@vagabond/domain/choices'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { skills } from '@vagabond/rulebook/character-rules'
import type { Skill } from '@vagabond/rulebook/character-rules'
import { spells } from '@vagabond/rulebook/magic'
import type { DamageBase, Spell } from '@vagabond/rulebook/magic'
import { spellSupportsConcentration } from '@vagabond/domain/concentration'
import { gmAreaBounds, gmHasDirection } from '../sheet/gm-map-geometry'
import type { GmArea } from '../sheet/gm-map-geometry'
import { difficultFooting } from './combat-movement'
import type { CombatMovement } from './combat-movement'
import { isAttackRelation, isCircumstance, isSkill } from './hero-attack'
import type { AttackCircumstance, AttackLog, AttackRelation } from './hero-attack'
import type { Text } from './catalog'

export const immediateDeliveries = ['remote', 'touch', 'aura', 'cone', 'line', 'cube', 'sphere'] as const
type ImmediateDelivery = typeof immediateDeliveries[number]
export const tacticalSpells = new Map(spells.map(spell => [spell.id, spell]))
export type CastDraft = {
  actor: number; spellId: string; delivery: ImmediateDelivery; mode: SpellMode
  steps: number; width: number; height: number; damage: number; effect: number; push: number; hpPayment: number
  skill?: Skill; discount: boolean; focus: boolean; circumstance: AttackCircumstance; spendLuck: boolean; complex: boolean
  point?: GmPoint; targets: number[]; overrides: { token: number; relation: AttackRelation | 'guided' }[]
}
export function newCastDraft(actor: number, spellId = 'light'): CastDraft {
  const spell = tacticalSpells.get(spellId)
  return { actor, spellId, delivery: 'remote', mode: spell?.damageBase ? 'damage' : 'effect',
    steps: 0, width: 0, height: 0, damage: 0, effect: 0, push: 0, hpPayment: 0, discount: false,
    focus: false, spendLuck: false, circumstance: 'normal', complex: false, targets: [], overrides: [] }
}

type CastTarget = { token: number; relation: AttackRelation | 'guided' }
export type CastPlan = Omit<CastDraft, 'targets' | 'overrides'> & {
  targets: CastTarget[]; caster: string; mana: number; price: number; hp: number; luck: number; frightened: boolean
  difficulty?: number; attribute?: number; modifier: -1 | 0 | 1; dice?: { count: number; sides: 4 | 6 | 8; explodesOnOne: boolean }
}
export type CastBenefit = 'damage' | 'spell' | 'luck'
export type CastDamage = { benefit?: CastBenefit; dice: number[][]; weak?: number[] }
export type TacticalCast = { key: string; plan: CastPlan; d20: number[]; bonus?: number; rolled?: CastDamage }

const isArea = (delivery: ImmediateDelivery): delivery is GmArea['tool'] & ImmediateDelivery => delivery !== 'touch' && delivery !== 'remote'
const isAimed = (delivery: ImmediateDelivery) => delivery === 'cone' || delivery === 'line'
const isByChoice = (delivery: ImmediateDelivery) => delivery === 'remote' || delivery === 'touch' || delivery === 'aura'
const damageTypes = { Ácido: 'Acid', Choque: 'Shock', Contusão: 'Blunt', Fogo: 'Fire', Frio: 'Cold', Magia: 'Magic', Veneno: 'Poison' } satisfies Record<DamageBase, string>
const castDie = (sides: 6 | 20) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
export const canFocusCast = (spell: Spell, mode: SpellMode) => mode !== 'damage' && spellSupportsConcentration(spell)

export function quotedCast(sheet: Character, draft: CastDraft, resources: CastingResources) {
  const estimate: SpellEstimate = {
    spellId: draft.spellId, delivery: draft.delivery, mode: draft.mode, deliverySteps: draft.steps, lineWidthSteps: draft.width,
    lineHeightSteps: draft.height, damageSteps: draft.damage, effectSteps: draft.effect, pushDistanceSteps: draft.push,
    elvenDiscount: draft.discount, hpPayment: draft.hpPayment,
  }
  return estimateSpell(sheet, estimate, resources)
}

export function castSkills(sheet: Character, spellId: string) {
  const spell = spellForCalculator(sheet, spellId)
  const ids = new Set(spell?.casts.map(cast => cast.id))
  if (spell?.archwizard && sheet.castingSkill) ids.add(sheet.castingSkill)
  return [...ids].flatMap(id => {
    const skill = sheet.skillList.find(skill => skill.id === id)
    const attribute = sheet.attributes[skills[id].stat]
    return skill?.difficulty == null || attribute == null ? [] : [{ id, difficulty: skill.difficulty, attribute }]
  })
}

export function castArea(board: GmEncounter, draft: Pick<CastDraft, 'actor' | 'delivery' | 'steps' | 'point' | 'width' | 'height'>): GmArea | undefined {
  const { actor, delivery, steps, width, height, point } = draft
  const marker = linkedToken(board, { id: actor, type: 'hero' })
  if (!marker || !isArea(delivery) || board.grid?.mode === 'hex') return
  const origin = delivery === 'aura' || isAimed(delivery) ? { x: marker.x, y: marker.y } : point
  const end = isAimed(delivery) ? point : undefined
  if (!origin || isAimed(delivery) && (!end || !gmHasDirection(origin, end))) return
  return { tool: delivery, origin, end, steps, widthSteps: width, heightSteps: height }
}

function isInArea(area: GmArea, token: GmToken) {
  const bounds = gmAreaBounds(area)
  if (!bounds) return false
  const { x, y, width, height, angle, forward, cubes } = bounds
  const right = token.x + (token.width ?? 1)
  const bottom = token.y + (token.height ?? 1)
  if (cubes !== undefined) {
    return Array.from({ length: cubes }, (_, index) => ({ x: x + index % width, y: y + Math.floor(index / width) })).some(cell =>
      cell.x < right && cell.x + 1 > token.x && cell.y < bottom && cell.y + 1 > token.y)
  }
  if (angle === undefined || forward === undefined) {
    const nearestX = Math.max(token.x, Math.min(x, right))
    const nearestY = Math.max(token.y, Math.min(y, bottom))
    return Math.hypot(nearestX - x, nearestY - y) < width / 2
  }
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const start = { x: x + dx * forward, y: y + dy * forward }
  const far = { x: start.x + dx * width, y: start.y + dy * width }
  const edge = (point: GmPoint, side: number) => ({ x: point.x - dy * side * height / 2, y: point.y + dx * side * height / 2 })
  const polygon = area.tool === 'cone' ? [start, edge(far, 1), edge(far, -1)] : [edge(start, 1), edge(far, 1), edge(far, -1), edge(start, -1)]
  const rectangle = [{ x: token.x, y: token.y }, { x: right, y: token.y }, { x: right, y: bottom }, { x: token.x, y: bottom }]
  const normals = polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length]!
    return { x: point.y - next.y, y: next.x - point.x }
  })
  return [{ x: 1, y: 0 }, { x: 0, y: 1 }, ...normals].every(axis => {
    const projection = (point: GmPoint) => point.x * axis.x + point.y * axis.y
    const a = polygon.map(projection), b = rectangle.map(projection)
    return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) > 1e-8
  })
}

export function castEligible(board: GmEncounter, draft: CastDraft) {
  const source = linkedToken(board, { type: 'hero', id: draft.actor })
  if (!source) return []
  const area = castArea(board, draft)
  return board.tokens.filter(token => {
    const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
    if (enemy?.hp === 0) return false
    if (draft.delivery === 'remote') return true
    if (draft.delivery === 'touch') return gmFootprintDistance(source, token, board.grid?.mode === 'hex') <= 1
    return area && isInArea(area, token)
  })
}

export const selectedCastTargets = (board: GmEncounter, draft: CastDraft) =>
  castEligible(board, draft).filter(token => !isByChoice(draft.delivery) || draft.targets.includes(token.id))
export const castNeedsCheck = (board: GmEncounter, draft: CastDraft, targets = selectedCastTargets(board, draft)) =>
  draft.spellId !== 'missile' && (draft.complex || targets.some(token => board.enemies.some(enemy => enemy.id === token.enemyId && enemy.kind !== 'npc')))

export const castUsesChoice = isByChoice
export const castNeedsPoint = (delivery: ImmediateDelivery) => isArea(delivery) && delivery !== 'aura'
export const castTargetLimit = (draft: CastDraft) => draft.spellId === 'missile' && draft.mode !== 'damage' ? 1 : draft.delivery === 'remote' ? 1 + draft.steps : draft.delivery === 'touch' ? 1 : gmLimits.tokens

export function castTargetName(board: GmEncounter, token: GmToken, heroNames: readonly string[]) {
  return (token.heroId !== undefined ? heroNames[token.heroId - 1] : board.enemies.find(enemy => enemy.id === token.enemyId)?.name) || token.name
}

export function castTargetRelation(board: GmEncounter, token: GmToken, type?: DamageBase | null): CastTarget['relation'] {
  const enemy = board.enemies.find(setting => setting.id === token.enemyId)
  if (!enemy) return token.heroId === undefined ? 'guided' : 'ordinary'
  if (enemy.armor === null || gmReferenceProfileById.get(enemy.profileId ?? '')?.actions.some(action => /^(?:Zombie|Relentless|Regeneration)\b/i.test(action))) return 'guided'
  if (!type) return 'ordinary'
  const stats = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats
  const damage = damageTypes[type]
  const word = new RegExp('\\b' + damage + '\\b', 'i')
  if (word.test(stats?.Weak ?? '')) return 'weak'
  if (word.test(stats?.Immune ?? '') || enemy.profileId === 'dragon-hatchling' && (
    type === 'Ácido' && /(?:negr[oa]|black)/i.test(enemy.name) || type === 'Fogo' && /(?:vermelh[oa]|red)/i.test(enemy.name)
  )) return 'immune'
  if (stats?.Resistant || stats?.Immune?.includes('See table')) return enemy.profileId === 'dragon-hatchling' && /(?:negr[oa]|black|vermelh[oa]|red)/i.test(enemy.name)
    ? 'ordinary' : 'guided'
  return 'ordinary'
}

export function castResources(sheet: Character, choices: Decisions): CastingResources {
  const { hp, mana, maxMana } = currentResources(sheet, choices.tracking)
  return { currentHp: hp, currentMana: mana, maximumMana: maxMana, castMaxModifier: modifierTotal(choices.tracking, 'cast-max'), conditionIds: choices.tracking?.conditions?.map(condition => condition.id) }
}

export function prepareCast(board: GmEncounter, draft: CastDraft, choices: Decisions, motion?: CombatMovement): CastPlan | undefined {
  const sheet = deriveCharacter(choices)
  const resources = castResources(sheet, choices)
  const entry = tacticalSpells.get(draft.spellId)
  const quote = quotedCast(sheet, draft, resources)
  const { hp, mana, luck } = currentResources(sheet, choices.tracking)
  if (!entry || !quote || !quote.handsReady || quote.prohibitingConditions.length || hp == null || hp <= 0 || luck == null
    || quote.cast.exceedsLimit || quote.cast.exceedsPool || quote.cast.missingMana || quote.cast.missingHp
    || draft.focus && (!canFocusCast(entry, draft.mode) || resources.conditionIds?.includes('dazed')) || draft.spendLuck && luck < 1) return
  const targets = selectedCastTargets(board, draft)
  const needsCheck = castNeedsCheck(board, draft, targets)
  const skill = needsCheck ? castSkills(sheet, draft.spellId).find(skill => skill.id === draft.skill) : undefined
  if (needsCheck && !skill || !needsCheck && draft.spendLuck) return
  const hinder = resources.conditionIds?.includes('blinded')
  const favor = draft.mode !== 'effect' && targets.length > 0 && targets.every(token => difficultFooting(motion, token) || board.enemies.find(enemy => enemy.id === token.enemyId)?.conditions.some(condition =>
    ['blinded', 'incapacitated', 'unconscious', 'restrained', 'paralyzed', 'vulnerable'].includes(condition)))
  const { overrides, targets: _chosen, ...selection } = draft
  const modifier = Math.sign(Number(draft.spendLuck) + Number(draft.circumstance === 'favor') + Number(favor)
    - Number(draft.circumstance === 'hinder') - Number(!!hinder)) as -1 | 0 | 1
  const plan: CastPlan = {
    ...selection, caster: choices.name, hp, mana: mana ?? 0, luck, price: quote.cast.mana, skill: skill?.id,
    frightened: resources.conditionIds?.includes('frightened') ?? false,
    difficulty: skill?.difficulty, attribute: skill?.attribute, modifier: needsCheck ? modifier : 0, dice: quote.damageDice && {
      ...quote.damageDice, sides: quote.damageDice.sides === 4 ? 4 : quote.damageDice.sides === 8 ? 8 : 6,
    },
    targets: targets.map(token => ({
      token: token.id, relation: overrides.find(override => override.token === token.id)?.relation ?? castTargetRelation(board, token, entry.damageBase),
    })),
  }
  if (validCastTargets(board, plan)) return plan
}

export function validCastTargets(board: GmEncounter, plan: CastPlan) {
  const { targets, ...selection } = plan
  const draft: CastDraft = { ...selection, targets: targets.map(target => target.token), overrides: [] }
  const source = linkedToken(board, { type: 'hero', id: plan.actor })
  if (!source || plan.point && (plan.point.x >= board.columns || plan.point.y >= board.rows)
    || castNeedsPoint(plan.delivery) && !castArea(board, draft) || isArea(plan.delivery) && board.grid?.mode === 'hex'
    || targets.length > castTargetLimit(draft) || isByChoice(plan.delivery) && !targets.length) return false
  const expected = selectedCastTargets(board, draft)
  return expected.length === targets.length && expected.every((token, index) => token.id === targets[index]?.token)
    && castNeedsCheck(board, draft, expected) === (plan.difficulty !== undefined)
}

export const castTotal = (cast: TacticalCast) => (cast.d20.at(-1) ?? 0) + cast.plan.modifier * (cast.bonus ?? 0)
export const castCritical = (cast: TacticalCast) => cast.d20.at(-1) === 20
export const castHits = (cast: TacticalCast) => cast.plan.difficulty === undefined || castCritical(cast) || castTotal(cast) >= cast.plan.difficulty
export const castLuckSpent = (cast: TacticalCast) => Number(cast.plan.spendLuck) + Math.max(0, cast.d20.length - 1)
export function rollCast(key: string, plan: CastPlan): TacticalCast {
  return { key, plan, d20: plan.difficulty === undefined ? [] : [castDie(20)], bonus: plan.modifier ? castDie(6) : undefined }
}

export const rollCastReroll = () => castDie(20)
function damagePool(sides: 4 | 6 | 8, count: number, explodesOnOne: boolean) {
  return rollQuickDice([{ sides, count, explosion: explodesOnOne ? { from: 1, to: 1 } : undefined }]).groups[0]!.dice
}
export function rollCastDamage(cast: TacticalCast, benefit?: CastBenefit): CastDamage {
  const dice = cast.plan.dice
  return { benefit, dice: dice ? damagePool(dice.sides, dice.count, dice.explodesOnOne) : [],
    weak: dice && cast.plan.targets.some(target => target.relation === 'weak') ? damagePool(dice.sides, 1, dice.explodesOnOne)[0] : undefined }
}

export const castRequiresReview = (cast: TacticalCast) => castHits(cast) && (!!cast.plan.dice || castCritical(cast))
const sum = (dice: readonly number[]) => dice.reduce((total, die) => total + die, 0)
export function castHarm(cast: TacticalCast, target: CastTarget, armor: number) {
  const roll = cast.rolled
  if (!roll || !castHits(cast) || target.relation === 'immune' || target.relation === 'guided' || !cast.plan.dice) return 0
  const base = sum(roll.dice.flat()) - (cast.plan.frightened ? 2 * roll.dice.flat().length : 0) + (roll.benefit === 'damage' ? cast.plan.attribute ?? 0 : 0)
  return Math.max(0, base + (target.relation === 'weak' ? sum(roll.weak ?? []) - (cast.plan.frightened ? 2 * (roll.weak?.length ?? 0) : 0) : -armor))
}

function fortified(enemy: GmEncounter['enemies'][number]) {
  if (gmCreatureById.get(enemy.profileId ?? '')?.fortified) return enemy.counters?.find(counter => counter.name === 'Fortificado')
}

export function castEnemyHarm(enemy: GmEncounter['enemies'][number], cast: TacticalCast, target: CastTarget) {
  const protection = fortified(enemy)?.value ?? 0
  if (protection > 0 && !castCritical(cast) && castTotal(cast) - (cast.plan.difficulty ?? 0) < protection) return 0
  return castHarm(cast, target, enemy.armor ?? 0)
}

export const castAppliesEffect = (cast: TacticalCast) => castHits(cast) && (cast.plan.mode !== 'damage' || cast.rolled?.benefit === 'spell')
export const castBurn = (cast: TacticalCast, target: CastTarget) => castAppliesEffect(cast) && cast.plan.spellId === 'burn'
  && target.relation !== 'immune' && target.relation !== 'guided' ? cast.rolled?.benefit === 'spell' ? 6 : 4 : undefined
export const castCures = (cast: TacticalCast) => castAppliesEffect(cast) && cast.plan.spellId === 'cure'

export function applyCastToBoard(board: GmEncounter, cast: TacticalCast, spendAction = true) {
  let next = board
  if (castHits(cast)) for (const target of cast.plan.targets) {
    const enemyId = board.tokens.find(token => token.id === target.token)?.enemyId
    const enemy = board.enemies.find(enemy => enemy.id === enemyId)
    if (!enemy || target.relation === 'guided') continue
    if (cast.plan.dice) {
      next = changeEnemyHp(next, enemy.id, -castEnemyHarm(enemy, cast, target))
      const counter = fortified(enemy)
      if (counter?.value) next = patchGmEnemy(next, enemy.id, value => ({ ...value,
        counters: value.counters?.map(entry => entry.id === counter.id ? { ...entry, value: entry.value - 1 } : entry),
      }))
    }
    const burning = castBurn(cast, target)
    if (burning) next = patchGmEnemy(next, enemy.id, value => {
      if (value.hp === 0) return value
      const counters = value.counters ?? []
      const name = 'Em Chamas / Burning'
      const current = counters.find(counter => counter.name === name)
      const die = { id: current?.id ?? nextGmId(counters), name, value: Math.max(current?.value ?? 0, burning), max: 6 }
      return { ...value, conditions: [...new Set([...value.conditions, 'burning' as const])],
        counters: current ? counters.map(counter => counter === current ? die : counter) : [...counters, die] }
    })
    if (castCures(cast)) next = patchGmEnemy(next, enemy.id, value => ({ ...value,
      conditions: value.conditions.filter(condition => condition !== 'blinded' && condition !== 'sickened') }))
  }
  return spendAction ? toggleGmActed(next, 'heroIds', cast.plan.actor) : next
}

export function applyCastToSheet(choices: Decisions, cast: TacticalCast, caster: boolean, harm: number, target?: CastTarget) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(cast.key)) return choices
  const resources = currentResources(deriveCharacter(choices), tracking)
  const { hp, mana, luck } = resources
  const plan = cast.plan
  if (hp === null || caster && (hp !== plan.hp || (mana ?? 0) !== plan.mana || luck !== plan.luck)) return
  const nextHp = Math.max(0, hp - harm - (caster ? plan.hpPayment : 0))
  const focus = caster && plan.focus && castHits(cast)
  let conditions = tracking?.conditions
  const burning = target && nextHp > 0 && castBurn(cast, target)
  if (burning && !conditions?.some(condition => condition.id === 'burning')) conditions = [
    ...conditions ?? [], { id: 'burning', note: 'Cd' + burning + ' · ' + tacticalSpells.get(plan.spellId)!.name },
  ]
  if (target && castCures(cast)) conditions = conditions?.filter(condition => condition.id !== 'blinded' && condition.id !== 'sickened')
  return { ...choices, tracking: { ...tracking, hp: nextHp, conditions,
    ...(caster && plan.hpPayment > 0 && { castingHpSpent: (tracking?.castingHpSpent ?? 0) + plan.hpPayment }),
    ...(caster && { mana: mana === null ? undefined : mana - plan.price, luck: plan.luck - castLuckSpent(cast) + Number(cast.rolled?.benefit === 'luck') }),
    ...(nextHp === 0 ? { concentration: [], concentrationDeliveries: undefined }
      : focus ? { concentration: [plan.spellId], concentrationDeliveries: { [plan.spellId]: plan.delivery } } : {}),
    soloCombatReceipts: [...tracking?.soloCombatReceipts ?? [], cast.key].slice(-4096),
  } }
}

export function castSummary(cast: TacticalCast, before: GmEncounter, after: GmEncounter): AttackLog {
  const spell = tacticalSpells.get(cast.plan.spellId)!
  const hit = castHits(cast)
  const check = cast.plan.difficulty === undefined ? '' : ' · d20 ' + cast.d20.join(' → ') + ' = ' + castTotal(cast) + ' / ' + cast.plan.difficulty
  const losses = after.enemies.flatMap(enemy => {
    const harm = (before.enemies.find(entry => entry.id === enemy.id)?.hp ?? enemy.hp) - enemy.hp
    return harm ? [enemy.name + ' −' + harm] : []
  })
  const impact = losses.length ? ' · ' + losses.join(', ') : ''
  const focus: Text = cast.plan.focus && hit ? [' · Concentração escolhida', ' · Focus chosen'] : ['', '']
  return { round: before.time.round, text: [
    cast.plan.caster + ' · ' + spell.name + check + (hit ? '' : ' · Falha') + impact + focus[0] + ' · ' + cast.plan.price + ' Mana',
    cast.plan.caster + ' · ' + spell.original + check + (hit ? '' : ' · Failure') + impact + focus[1] + ' · ' + cast.plan.price + ' Mana',
  ] }
}

const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
export const isCastKey = (value: unknown): value is string => typeof value === 'string' && /^cast-[a-z0-9-]{1,55}$/i.test(value)
export function isCastDamage(value: unknown): value is CastDamage {
  const chain = (chain: unknown) => Array.isArray(chain) && chain.length >= 1 && chain.length <= quickDiceExplosionLimit + 1 && chain.every(die => integer(die, 1, 8))
  return record(value) && (value.benefit === undefined || value.benefit === 'damage' || value.benefit === 'luck' || value.benefit === 'spell')
    && Array.isArray(value.dice) && value.dice.length <= 31 && value.dice.every(chain) && (value.weak === undefined || chain(value.weak))
}
export function validCastDamage(cast: TacticalCast, rolled: CastDamage) {
  const { benefit, dice, weak } = rolled
  const expected = cast.plan.dice
  if (!castRequiresReview(cast) || castCritical(cast) !== !!benefit || benefit === 'damage' && !expected
    || benefit === 'spell' && !tacticalSpells.get(cast.plan.spellId)?.critical || dice.length !== (expected?.count ?? 0)
    || !!weak !== !!(expected && cast.plan.targets.some(target => target.relation === 'weak'))) return false
  return [...dice, ...(weak ? [weak] : [])].every(chain => chain.every((die, index) => die <= expected!.sides &&
    (expected!.explodesOnOne ? index === chain.length - 1 ? die !== 1 || chain.length >= quickDiceExplosionLimit + 1 : die === 1 : chain.length === 1)))
}
export function isTacticalCast(value: unknown): value is TacticalCast {
  if (!record(value) || !isCastKey(value.key) || !record(value.plan) || !Array.isArray(value.d20) || value.d20.length > 20
    || !value.d20.every(face => integer(face, 1, 20)) || value.rolled !== undefined) return false
  const p = value.plan
  if (typeof p.caster !== 'string' || !p.caster.trim() || p.caster.length > 120 || typeof p.spellId !== 'string' || !tacticalSpells.has(p.spellId)
    || !immediateDeliveries.some(delivery => delivery === p.delivery) || !['effect', 'damage', 'both'].some(mode => mode === p.mode)
    || !integer(p.actor, 1, gmLimits.number) || ![p.steps, p.width, p.height, p.damage, p.effect, p.push].every(amount => integer(amount, 0, 30))
    || ![p.mana, p.price, p.hpPayment, p.luck].every(amount => integer(amount, 0, gmLimits.number)) || !integer(p.hp, 1, gmLimits.number)
    || Number(p.price) > Number(p.mana) || Number(p.hpPayment) > p.hp || p.spendLuck && Number(p.luck) < 1
    || ![p.discount, p.focus, p.spendLuck, p.complex, p.frightened].every(flag => typeof flag === 'boolean') || !isCircumstance(p.circumstance)
    || p.point !== undefined && (!record(p.point) || !integer(p.point.x, 0, gmLimits.number) || !integer(p.point.y, 0, gmLimits.number))
    || !Array.isArray(p.targets) || p.targets.length > gmLimits.tokens || !p.targets.every(target => record(target) &&
      integer(target.token, 1, gmLimits.number) && (target.relation === 'guided' || isAttackRelation(target.relation)))
    || new Set(p.targets.map(target => target.token)).size !== p.targets.length || !integer(p.modifier, -1, 1)) return false
  if (p.difficulty === undefined ? value.d20.length || p.skill !== undefined || p.attribute !== undefined || p.modifier !== 0 || p.spendLuck
    : !value.d20.length || !isSkill(p.skill) || !integer(p.difficulty, -gmLimits.number, gmLimits.number) || !integer(p.attribute, 0, gmLimits.number)) return false
  if (p.modifier === 0 ? value.bonus !== undefined : !integer(value.bonus, 1, 6)) return false
  if (p.mode === 'effect' && p.spellId !== 'missile') return p.dice === undefined
  return record(p.dice) && p.dice.count === Number(p.damage) + 1
    && (p.dice.sides === 6 || p.dice.sides === 8 || p.spellId === 'missile' && p.dice.sides === 4) && typeof p.dice.explodesOnOne === 'boolean'
    && !!tacticalSpells.get(p.spellId)?.damageBase
}
