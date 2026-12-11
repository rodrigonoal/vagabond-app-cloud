import { gmFootprintCells, gmGridSteps } from '@vagabond/domain/gm-grid'
import { gmDruidDamageDefense, gmHeroForm } from '@vagabond/domain/gm-druid'
import type { GmDruidDamageType } from '@vagabond/domain/gm-druid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { canPlaceToken, changeEnemyHp, gmLimits, linkedToken, patchGmEnemy, toggleGmActed, tokenColors } from '@vagabond/domain/gm-table'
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
import { elements, skills } from '@vagabond/rulebook/character-rules'
import type { Skill } from '@vagabond/rulebook/character-rules'
import { spells } from '@vagabond/rulebook/magic'
import type { DamageBase, Spell } from '@vagabond/rulebook/magic'
import { spellSupportsConcentration } from '@vagabond/domain/concentration'
import { gmAreaCoverage, gmHasDirection } from '../sheet/gm-map-geometry'
import type { GmArea } from '../sheet/gm-map-geometry'
import { difficultFooting, isSwordSorceryUse, terrainBeforeIce } from './combat-movement'
import type { CombatMovement, SwordSorceryUse } from './combat-movement'
import { attackLineClear, isAttackRelation, isCircumstance, isSkill } from './hero-attack'
import type { AttackCircumstance, AttackLog, AttackRelation } from './hero-attack'
import type { Text } from './catalog'
import { burnCondition, burnEnemy } from './combat-burning'
import { applyEnemySpellCondition, canControlTarget, charmerOf, cleanseEnemy, cleansedConditions, debuffCondition, enemyCanReceiveShockCondition, enemyImmuneToCondition, holdCriticalDuration, heroSpellConditionIds, isTempoDirection, sleepTargetTotal, spellCheckHinder, spellTargetLevel } from './spell-effects'
import type { HeroSpellCondition, ObjectHold, ObjectTint, SpellCondition, TempoDirection } from './spell-effects'
import { magicDamageRelation } from './weapon-imbue'
import { wardReduction } from './ward-reaction'
import type { WardReaction } from './ward-reaction'
import { aquaPushSize, gustTargetLevel, pushGust } from './spell-push'
import { polymorphBoard, polymorphLimit } from './polymorph'
import type { CombatForm } from './polymorph'
import type { HeroLink } from './PlayArea'

const spellDamageTypes: Record<DamageBase, GmDruidDamageType> =
  { Ácido: 'acid', Choque: 'shock', Contusão: 'blunt', Fogo: 'fire', Frio: 'cold', Magia: 'magic', Veneno: 'poison' }

export const immediateDeliveries = ['remote', 'touch', 'aura', 'cone', 'line', 'cube', 'sphere'] as const
type TacticalDelivery = typeof immediateDeliveries[number] | 'glyph'
const aquaModes = ['fill', 'fill-lasting', 'drain'] as const
export type AquaMode = typeof aquaModes[number]
export const isAquaMode = (mode: unknown): mode is AquaMode => aquaModes.some(option => option === mode)
export const tacticalSpells = new Map(spells.map(spell => [spell.id, spell]))
export type CastDraft = {
  actor: number; spellId: string; delivery: TacticalDelivery; mode: SpellMode
  steps: number; width: number; height: number; damage: number; effect: number; push: number; hpPayment: number
  skill?: Skill; discount: boolean; focus: boolean; circumstance: AttackCircumstance; spendLuck: boolean; complex: boolean
  tempo?: TempoDirection; freezeIce?: true; objectColor?: GmToken['color']; fearSource?: number
  gustFeather?: true
  aqua?: AquaMode
  form?: CombatForm
  areaFocus?: true; unwilling?: true; glyph?: string; snareroot?: true; point?: GmPoint; targets: number[]; overrides: { token: number; relation: AttackRelation | 'guided' }[]
}
export function newCastDraft(actor: number, spellId = 'light'): CastDraft {
  const spell = tacticalSpells.get(spellId)
  return { actor, spellId, delivery: 'remote', mode: spell?.damageBase ? 'damage' : 'effect',
    steps: 0, width: 0, height: 0, damage: 0, effect: 0, push: 0, hpPayment: 0, discount: false,
    focus: false, spendLuck: false, circumstance: 'normal', complex: false, targets: [], overrides: [],
    ...(spellId === 'polymorph' && { form: { profileId: '', variant: 0 } }) }
}

type CastTarget = { token: number; relation: AttackRelation | 'guided' }
export type FocusUpkeep = { source: string; round: number; entrant?: number; object?: number; action?: true }
export type CastPlan = Omit<CastDraft, 'targets' | 'overrides'> & {
  upkeep?: FocusUpkeep
  respectsWalls?: true
  tracksWard?: true
  tracksBlink?: true
  tracksZap?: true
  tracksFreeze?: true
  tracksSludge?: true
  formLimit?: number
  feralShift?: true
  shapechanger?: true
  tracksDebuff?: true
  tracksCleanse?: true
  mesmer?: true
  hold?: { level: number; partyLevels: (number | null)[] }
  sleep?: { level: number; partyLevels: (number | null)[] }
  control?: { level: number; partyLevels: (number | null)[] }
  gust?: (number | null)[]
  swordSorcery?: SwordSorceryUse
  targets: CastTarget[]; caster: string; mana: number; price: number; hp: number; luck: number; frightened: boolean
  difficulty?: number; attribute?: number; modifier: -1 | 0 | 1; dice?: { count: number; sides: 4 | 6 | 8; explodesOnOne: boolean }
}
export type CastBenefit = 'damage' | 'spell' | 'luck'
export type CastDamage = { benefit?: CastBenefit; dice: number[][]; weak?: number[] }
export type TacticalCast = { key: string; plan: CastPlan; d20: number[]; bonus?: number; rolled?: CastDamage; wards?: { target: number; reaction: WardReaction }[] }

const isArea = (delivery: TacticalDelivery): delivery is GmArea['tool'] & TacticalDelivery => delivery !== 'touch' && delivery !== 'remote'
const isAimed = (delivery: TacticalDelivery) => delivery === 'cone' || delivery === 'line'
const isByChoice = (delivery: TacticalDelivery) => delivery === 'remote' || delivery === 'touch' || delivery === 'aura'
export const aquaUsesArea = (delivery: TacticalDelivery) => isArea(delivery)
const castDie = (sides: 6 | 20) => rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!
export const canFocusCast = (spell: Spell, mode: SpellMode) => mode !== 'damage' && spellSupportsConcentration(spell)
export const castKeepsFocus = (cast: TacticalCast) => cast.plan.focus && castHits(cast) && !(cast.rolled?.benefit === 'spell'
  && /contínua|sem (?:exigir )?concentração/i.test(tacticalSpells.get(cast.plan.spellId)?.critical ?? ''))

export function quotedCast(sheet: Character, draft: CastDraft, resources: CastingResources) {
  const preparingGlyph = draft.delivery === 'glyph' && !draft.glyph
  const estimate: SpellEstimate = {
    spellId: draft.spellId, delivery: draft.delivery, mode: preparingGlyph ? 'effect' : draft.mode, deliverySteps: draft.steps, lineWidthSteps: draft.width,
    lineHeightSteps: draft.height, damageSteps: draft.damage, effectSteps: draft.effect, pushDistanceSteps: draft.push,
    elvenDiscount: draft.discount, hpPayment: preparingGlyph ? 0 : draft.hpPayment,
    prepHpPayment: preparingGlyph ? draft.hpPayment : 0, snareroot: draft.snareroot,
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

export function castArea(board: GmEncounter, draft: Pick<CastDraft, 'actor' | 'delivery' | 'steps' | 'point' | 'width' | 'height' | 'glyph'>): GmArea | undefined {
  const { actor, delivery, steps, width, height, point, glyph } = draft
  if (point && !canPlaceToken(board, point.x, point.y)) return
  if (delivery === 'glyph') return point && board.grid?.mode !== 'hex'
    ? { tool: glyph ? 'cube' : 'glyph', origin: point, steps: 0, widthSteps: 0, heightSteps: 0 } : undefined
  const marker = linkedToken(board, { id: actor, type: 'hero' })
  if (!marker || !isArea(delivery) || board.grid?.mode === 'hex') return
  const origin = delivery === 'aura' || isAimed(delivery) ? { x: marker.x, y: marker.y } : point
  const end = isAimed(delivery) ? point : undefined
  if (!origin || isAimed(delivery) && (!end || !gmHasDirection(origin, end))) return
  return { tool: delivery, origin, end, steps, widthSteps: width, heightSteps: height }
}

export function castPointVisible(board: GmEncounter, actor: number, point: GmPoint, motion?: CombatMovement) {
  const source = linkedToken(board, { type: 'hero', id: actor })
  return !!source && canPlaceToken(board, point.x, point.y) && motion?.terrain[`${point.x},${point.y}`] !== 'wall'
    && attackLineClear(board, motion, source, point)
}

export function spellAreaVisibility(board: GmEncounter, area: GmArea, motion?: CombatMovement) {
  const covers = gmAreaCoverage(area)
  return (token: GmToken) => !!covers && gmFootprintCells(token).some(cell => covers(cell) && attackLineClear(board, motion, area.origin, cell))
}

export function aquaAreaCells(board: GmEncounter, draft: CastDraft | CastPlan, motion?: CombatMovement) {
  const area = castArea(board, draft)
  const covers = area && gmAreaCoverage(area)
  if (!area || !covers || !draft.aqua) return []
  const cells: string[] = []
  for (let y = 0; y < board.rows; y++) for (let x = 0; x < board.columns; x++) {
    const key = `${x},${y}`
    const terrain = terrainBeforeIce(motion, key)
    if (terrain === 'wall' || motion?.frozenWater?.includes(key) || draft.aqua === 'drain' && terrain !== 'water') continue
    if (covers({ x, y }) && attackLineClear(board, motion, area.origin, { x, y })) cells.push(key)
  }
  return cells
}

export function castEligible(board: GmEncounter, draft: CastDraft, motion?: CombatMovement) {
  const source = linkedToken(board, { type: 'hero', id: draft.actor })
  if (!source && !draft.glyph || draft.delivery === 'glyph' && !draft.glyph) return []
  if (draft.point && (draft.delivery === 'cube' || draft.delivery === 'sphere')
    && !castPointVisible(board, draft.actor, draft.point, motion)) return []
  const area = castArea(board, draft)
  const visible = area && spellAreaVisibility(board, area, motion)
  const hex = board.grid?.mode === 'hex'
  return board.tokens.filter(token => {
    if (draft.form && token.heroId === undefined) return false
    const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
    if (enemy?.hp === 0 || token.id === draft.fearSource) return false
    if (draft.delivery === 'remote') return !!source && attackLineClear(board, motion, source, token)
    if (draft.delivery === 'touch') return !!source && gmFootprintCells(token, hex).some(cell =>
      gmFootprintCells(source, hex).some(origin => gmGridSteps(origin, cell, hex) <= 1 && attackLineClear(board, motion, origin, cell)))
    return !!visible && visible(token)
  })
}

export const selectedCastTargets = (board: GmEncounter, draft: CastDraft, motion?: CombatMovement) =>
  castEligible(board, draft, motion).filter(token => !castSelectsTargets(draft) || draft.targets.includes(token.id))

export const castSelectsTargets = (draft: Pick<CastDraft, 'delivery' | 'aqua'>) => isByChoice(draft.delivery) && !draft.aqua

export function aquaPushAllowed(board: GmEncounter, draft: Pick<CastDraft, 'actor' | 'effect'>, token: GmToken,
  levels: readonly (number | null)[], holds?: readonly ObjectHold[]) {
  return token.heroId !== draft.actor && (aquaPushSize(board, token, levels) ?? Infinity) <= 1 + draft.effect
    && !holds?.some(hold => hold.token === token.id && !hold.outsideArea)
}
export const castNeedsCheck = (board: GmEncounter, draft: CastDraft, targets = selectedCastTargets(board, draft)) =>
  draft.spellId !== 'missile' && (draft.complex || !!draft.unwilling || (draft.aqua ? targets.some(token => token.kind !== 'object')
    : targets.some(token => board.enemies.some(enemy => enemy.id === token.enemyId && enemy.kind !== 'npc'))))

export const castUsesChoice = isByChoice
export const castNeedsPoint = (delivery: TacticalDelivery) => isArea(delivery) && delivery !== 'aura'
export const castTargetLimit = (draft: CastDraft) => draft.spellId === 'missile' && draft.mode !== 'damage' ? 1 : draft.delivery === 'remote' ? 1 + draft.steps : draft.delivery === 'touch' ? 1 : gmLimits.tokens

export function castTargetName(board: GmEncounter, token: GmToken, heroNames: readonly string[]) {
  return (token.heroId !== undefined ? heroNames[token.heroId - 1] : board.enemies.find(enemy => enemy.id === token.enemyId)?.name) || token.name
}

export function castTargetRelation(board: GmEncounter, token: GmToken, type?: DamageBase | null): CastTarget['relation'] {
  const enemy = board.enemies.find(setting => setting.id === token.enemyId)
  if (!enemy) {
    if (token.heroId === undefined) return 'guided'
    if (!type) return 'ordinary'
    const defense = gmDruidDamageDefense({ level: null }, gmHeroForm(board, token.heroId), spellDamageTypes[type], false)
    return defense.weak ? 'weak' : defense.immune ? 'immune' : 'ordinary'
  }
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  if (enemy.armor === null || profile?.id !== 'mistblood'
    && profile?.actions.some(action => /^(?:Zombie|Relentless|Regeneration)\b/i.test(action))) return 'guided'
  return magicDamageRelation(enemy, type)
}

export function castResources(sheet: Character, choices: Decisions): CastingResources {
  const { hp, mana, maxMana } = currentResources(sheet, choices.tracking)
  return { currentHp: hp, currentMana: mana, maximumMana: maxMana, castMaxModifier: modifierTotal(choices.tracking, 'cast-max'), conditionIds: choices.tracking?.conditions?.map(condition => condition.id) }
}

export function fearSources(board: GmEncounter, actor: number, movement?: CombatMovement,
  invisibleHeroes?: ReadonlySet<number>, blinded = false) {
  const caster = linkedToken(board, { id: actor, type: 'hero' })
  if (!caster || blinded) return []
  return board.tokens.filter(token => (token.heroId === undefined || !invisibleHeroes?.has(token.heroId))
    && !board.enemies.some(enemy => enemy.id === token.enemyId && enemy.conditions.includes('invisible'))
    && attackLineClear(board, movement, caster, token))
}

export function prepareCast(board: GmEncounter, draft: CastDraft, choices: Decisions, motion?: CombatMovement,
  environmentalHinder: number | boolean = false, partyLevels: readonly (number | null)[] = [], invisibleHeroes?: ReadonlySet<number>,
  holds?: readonly ObjectHold[]): CastPlan | undefined {
  if (draft.spellId === 'aqua' && !isByChoice(draft.delivery) && !draft.aqua) draft = { ...draft, aqua: 'fill' }
  const sheet = deriveCharacter(choices)
  const resources = castResources(sheet, choices)
  const entry = tacticalSpells.get(draft.spellId)
  const quote = quotedCast(sheet, draft, resources)
  const { hp, mana, luck } = currentResources(sheet, choices.tracking)
  const druid = sheet.heroClass?.id === 'druid'
  const activeForm = gmHeroForm(board, draft.actor)
  if (activeForm && !activeForm.ownActions && !draft.glyph) return
  if (draft.form && draft.spellId !== 'polymorph' || draft.spellId === 'polymorph' && !draft.form?.profileId
    || draft.form?.continual && (!druid || sheet.level < 6 || draft.focus)) return
  if (draft.tempo !== undefined && (draft.spellId !== 'tempo' || !isTempoDirection(draft.tempo))
    || draft.freezeIce !== undefined && (draft.spellId !== 'freeze' || draft.freezeIce !== true)
    || draft.gustFeather !== undefined && (draft.spellId !== 'gust' || draft.gustFeather !== true || draft.effect > 0 || draft.push > 0)
    || draft.objectColor !== undefined && (draft.spellId !== 'color' || !tokenColors.includes(draft.objectColor))
    || draft.aqua && (draft.spellId !== 'aqua' || !aquaUsesArea(draft.delivery) || draft.push !== 0 || draft.effect !== 0
      || draft.areaFocus || draft.focus && draft.aqua !== 'fill' || !aquaAreaCells(board, draft, motion).length
      || (draft.delivery === 'cube' || draft.delivery === 'sphere') && resources.conditionIds?.includes('blinded'))) return
  if (!entry || !quote || !draft.glyph && !quote.handsReady || quote.prohibitingConditions.length || hp == null || hp <= 0 || luck == null
    || (draft.delivery === 'glyph' ? !isCastKey(draft.glyph) || draft.snareroot || draft.discount : draft.glyph || draft.snareroot)
    || quote.cast.exceedsLimit || quote.cast.exceedsPool || quote.cast.missingMana || quote.cast.missingHp
    || draft.areaFocus && (!draft.focus || !castNeedsPoint(draft.delivery))
    || draft.focus && (!canFocusCast(entry, draft.mode) || resources.conditionIds?.includes('dazed')) || draft.spendLuck && luck < 1) return
  if (draft.spellId === 'fear' && !fearSources(board, draft.actor, motion, invisibleHeroes,
    resources.conditionIds?.includes('blinded')).some(token => token.id === draft.fearSource)
    || draft.spellId !== 'fear' && draft.fearSource !== undefined) return
  const targets = selectedCastTargets(board, draft, motion)
  if (castSelectsTargets(draft) && targets.length !== draft.targets.length) return
  const needsCheck = castNeedsCheck(board, draft, targets)
  const skill = needsCheck ? castSkills(sheet, draft.spellId).find(skill => skill.id === draft.skill) : undefined
  if (needsCheck && !skill || !needsCheck && draft.spendLuck) return
  const unseen = targets.some(token => token.heroId !== undefined
    ? token.heroId !== draft.actor && invisibleHeroes?.has(token.heroId)
    : board.enemies.some(enemy => enemy.id === token.enemyId && enemy.conditions.includes('invisible')))
  const hinder = spellCheckHinder(resources.conditionIds) + Number(unseen && !resources.conditionIds?.includes('blinded'))
  const favor = draft.mode !== 'effect' && targets.length > 0 && targets.every(token => difficultFooting(motion, token) || board.enemies.find(enemy => enemy.id === token.enemyId)?.conditions.some(condition =>
    ['blinded', 'incapacitated', 'unconscious', 'restrained', 'paralyzed', 'vulnerable'].includes(condition)))
  const { overrides, targets: _chosen, ...selection } = draft
  const modifier = Math.sign(Number(draft.spendLuck) + Number(draft.circumstance === 'favor') + Number(favor)
    - Number(draft.circumstance === 'hinder') - hinder - Number(environmentalHinder)) as -1 | 0 | 1
  const plan: CastPlan = {
    ...selection, respectsWalls: true, ...(entry.id === 'ward' && { tracksWard: true as const }),
    ...(entry.id === 'blink' && { tracksBlink: true as const }),
    ...(entry.id === 'zap' && { tracksZap: true as const }),
    ...(debuffCondition(entry.id) && { tracksDebuff: true as const }),
    ...(sheet.countPerk('mesmer') && (entry.id === 'charm' || entry.id === 'fear') && { mesmer: true as const }),
    ...(cleansedConditions(entry.id) && { tracksCleanse: true as const }),
    ...(entry.id === 'color' && { objectColor: draft.objectColor ?? 'purple' }),
    ...(entry.id === 'tempo' && { tempo: draft.tempo ?? 'faster' }),
    ...(entry.id === 'freeze' && !draft.freezeIce && { tracksFreeze: true as const }),
    ...(entry.id === 'goop' && { tracksSludge: true as const }),
    ...(entry.id === 'polymorph' && { formLimit: polymorphLimit(sheet.level, druid), ...(druid && { feralShift: true as const }),
      ...((druid || sheet.countPerk('shapechanger')) && { shapechanger: true as const }) }),
    ...(entry.id === 'gust' && !draft.gustFeather && { gust: board.heroIds.map(actor => actor === draft.actor ? sheet.level : partyLevels[actor - 1] ?? null) }),
    ...(entry.id === 'aqua' && !draft.aqua && { gust: Array.from({ length: Math.max(0, ...board.heroIds) }, (_, index) =>
      index + 1 === draft.actor ? sheet.level : partyLevels[index] ?? null) }),
    ...((entry.id === 'hold' || entry.id === 'sleep') && { [entry.id]: { level: sheet.level,
      partyLevels: board.heroIds.map(actor => actor === draft.actor ? sheet.level : partyLevels[actor - 1] ?? null) } }),
    ...(entry.id === 'control' && { tracksDebuff: true as const, control: { level: sheet.level,
      partyLevels: Array.from({ length: Math.max(0, ...board.heroIds) }, (_, index) => index + 1 === draft.actor ? sheet.level : partyLevels[index] ?? null) } }),
    caster: choices.name, hp, mana: mana ?? 0, luck, price: quote.cast.mana, skill: skill?.id,
    frightened: resources.conditionIds?.includes('frightened') ?? false,
    difficulty: skill?.difficulty, attribute: skill?.attribute, modifier: needsCheck ? modifier : 0, dice: quote.damageDice && {
      ...quote.damageDice, sides: quote.damageDice.sides === 4 ? 4 : quote.damageDice.sides === 8 ? 8 : 6,
    },
    targets: targets.map(token => ({
      token: token.id, relation: overrides.find(override => override.token === token.id)?.relation ?? castTargetRelation(board, token, entry.damageBase),
    })),
  }
  if (validCastTargets(board, plan, motion, holds)) return plan
}

export function castAttacksCharmer(board: GmEncounter, draft: Pick<CastDraft, 'actor' | 'mode' | 'spellId' | 'freezeIce' | 'gustFeather' | 'aqua'>,
  tokens: readonly number[], effects?: readonly HeroSpellCondition[], pushes = draft.spellId === 'gust' && !draft.gustFeather || draft.spellId === 'aqua' && !draft.aqua) {
  const hostile = draft.mode !== 'effect' || pushes
    || !draft.freezeIce && ['burn', 'charm', 'color', 'confuse', 'control', 'disintegrate', 'erupt',
      'fear', 'apoplex', 'freeze', 'frostburn', 'gas', 'goop', 'hold', 'leech', 'shrink', 'sleep', 'zap'].includes(draft.spellId)
  return hostile && board.tokens.some(token => token.heroId !== undefined && tokens.includes(token.id)
    && charmerOf(effects, draft.actor, token.heroId))
}

export function validCastTargets(board: GmEncounter, plan: CastPlan, motion?: CombatMovement, holds?: readonly ObjectHold[]) {
  const { targets, ...selection } = plan
  const draft: CastDraft = { ...selection, targets: targets.map(target => target.token), overrides: [] }
  const source = linkedToken(board, { type: 'hero', id: plan.actor })
  if (!source && !plan.glyph || plan.delivery === 'glyph' && (!isCastKey(plan.glyph) || plan.steps || plan.width || plan.height)
    || plan.point && (!castNeedsPoint(plan.delivery)
    || !Number.isInteger(plan.point.x) || !Number.isInteger(plan.point.y)
    || plan.point.x < 0 || plan.point.y < 0 || plan.point.x >= board.columns || plan.point.y >= board.rows)
    || castNeedsPoint(plan.delivery) && !castArea(board, draft) || isArea(plan.delivery) && board.grid?.mode === 'hex'
    || targets.length > castTargetLimit(draft) || castSelectsTargets(draft) && !targets.length) return false
  const terrain = plan.respectsWalls ? motion : undefined
  if (plan.tracksDebuff && plan.spellId === 'fear' && !fearSources(board, plan.actor, terrain).some(token => token.id === plan.fearSource)) return false
  if (plan.point && (plan.delivery === 'cube' || plan.delivery === 'sphere')
    && !castPointVisible(board, plan.actor, plan.point, terrain)) return false
  const expected = selectedCastTargets(board, draft, terrain)
  if (plan.form && !polymorphBoard(board, plan, terrain)) return false
  const { hold, sleep, gust, control } = plan
  const levelRule = hold ?? sleep
  if (levelRule && (levelRule.partyLevels.length !== board.heroIds.length || levelRule.partyLevels[plan.actor - 1] !== levelRule.level)) return false
  if (control && (control.partyLevels.length !== Math.max(0, ...board.heroIds) || control.partyLevels[plan.actor - 1] !== control.level)) return false
  if (gust && gust.length !== (plan.spellId === 'aqua' ? Math.max(0, ...board.heroIds) : board.heroIds.length)) return false
  if (plan.aqua && !aquaAreaCells(board, plan, motion).length) return false
  if (castSelectsTargets(draft)) {
    if (control && expected.some(token => !canControlTarget(board, token, control.level + plan.effect, control.partyLevels))) return false
    if (hold && expected.some(token => (spellTargetLevel(board, token, hold.partyLevels) ?? 0) > hold.level + plan.effect)) return false
    if (sleep && (sleepTargetTotal(board, expected, sleep.partyLevels) ?? 0) > 1 + sleep.level + plan.effect) return false
    if (gust && expected.some(token => plan.spellId === 'aqua' ? !aquaPushAllowed(board, plan, token, gust, holds)
      : token.heroId !== plan.actor && (gustTargetLevel(board, token, gust) ?? 0) > 1 + plan.effect)) return false
  }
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
export function castHarm(cast: TacticalCast, target: CastTarget, armor: number, resistance?: Character['draconicElement'],
  defender?: Pick<HeroLink, 'heroClass' | 'level' | 'form'>) {
  return Math.max(0, castBaseHarm(cast, target, armor, resistance, defender) - wardReduction(cast.wards?.find(ward => ward.target === target.token)?.reaction))
}

function castBaseHarm(cast: TacticalCast, target: CastTarget, armor: number, resistance?: Character['draconicElement'],
  defender?: Pick<HeroLink, 'heroClass' | 'level' | 'form'>) {
  const roll = cast.rolled
  if (!roll || !castHits(cast) || target.relation === 'immune' || target.relation === 'guided' || !cast.plan.dice) return 0
  const type = tacticalSpells.get(cast.plan.spellId)?.damageBase
  const defense = defender && gmDruidDamageDefense(defender, defender.form, type ? spellDamageTypes[type] : undefined, false)
  if (defense?.immune && !defense.weak) return 0
  const base = sum(roll.dice.flat()) - (cast.plan.frightened ? 2 * roll.dice.flat().length : 0) + (roll.benefit === 'damage' ? cast.plan.attribute ?? 0 : 0)
  const weak = target.relation === 'weak' && roll.weak
  const tempest = (defense?.reduction ?? 0) * (roll.dice.length + Number(!!weak))
  const damage = Math.max(0, base + (target.relation === 'weak' ? sum(weak || []) - (cast.plan.frightened ? 2 * (weak ? weak.length : 0) : 0) : -armor) - tempest)
  return resistance && type === elements[resistance] ? Math.floor(damage / 2) : damage
}

function fortified(enemy: GmEncounter['enemies'][number]) {
  if (gmCreatureById.get(enemy.profileId ?? '')?.fortified) return enemy.counters?.find(counter => counter.name === 'Fortificado')
}

export function castEnemyHarm(enemy: GmEncounter['enemies'][number], cast: TacticalCast, target: CastTarget, armorBonus = 0) {
  const protection = fortified(enemy)?.value ?? 0
  if (protection > 0 && !castCritical(cast) && castTotal(cast) - (cast.plan.difficulty ?? 0) < protection) return 0
  const harm = castBaseHarm(cast, target, (enemy.armor ?? 0) + armorBonus)
  const afterResistance = enemy.profileId === 'mistblood' ? Math.ceil(harm / 2) : harm
  return Math.max(0, afterResistance - wardReduction(cast.wards?.find(ward => ward.target === target.token)?.reaction))
}

export const castAppliesEffect = (cast: TacticalCast) => castHits(cast) && (cast.plan.mode !== 'damage' || cast.rolled?.benefit === 'spell')
export const castBurn = (cast: TacticalCast, target: CastTarget) => castAppliesEffect(cast) && cast.plan.spellId === 'burn'
  && target.relation !== 'immune' && target.relation !== 'guided' ? cast.rolled?.benefit === 'spell' ? 6 : 4 : undefined
export const castCleanses = (cast: TacticalCast) => castAppliesEffect(cast) && (cast.plan.spellId === 'cure' || cast.plan.tracksCleanse)
  ? cleansedConditions(cast.plan.spellId) : undefined
export const castWards = (cast: TacticalCast) => cast.plan.tracksWard === true && cast.plan.spellId === 'ward' && castAppliesEffect(cast)

export function castSpellCondition(board: GmEncounter, cast: TacticalCast, target: CastTarget): SpellCondition | undefined {
  if (!castAppliesEffect(cast)) return
  const { hold, sleep, tracksZap, control } = cast.plan
  const token = board.tokens.find(token => token.id === target.token)
  if (!token || token.kind === 'object') return
  if (control) return canControlTarget(board, token, control.level + cast.plan.effect, control.partyLevels) ? 'charmed' : undefined
  const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
  if (sleep) {
    const total = sleepTargetTotal(board, board.tokens.filter(marker => cast.plan.targets.some(entry => entry.token === marker.id)), sleep.partyLevels)
    return total !== undefined && total <= 1 + sleep.level + cast.plan.effect
      && (!enemy || !enemyImmuneToCondition(enemy, 'unconscious')) ? 'unconscious' : undefined
  }
  if (hold) {
    const level = spellTargetLevel(board, token, hold.partyLevels)
    return level !== undefined && level <= hold.level + cast.plan.effect ? 'paralyzed' : undefined
  }
  if (cast.plan.tracksSludge && cast.rolled?.benefit === 'spell') {
    return !enemy || !enemyImmuneToCondition(enemy, 'restrained') ? 'restrained' : undefined
  }
  if (cast.plan.tracksDebuff) {
    const condition = debuffCondition(cast.plan.spellId)
    return condition && (!enemy || !enemyImmuneToCondition(enemy, condition)) ? condition : undefined
  }
  if (!tracksZap || target.relation === 'guided' || target.relation === 'immune') return
  const condition = cast.rolled?.benefit === 'spell' ? 'paralyzed' : 'dazed'
  return !enemy || enemyCanReceiveShockCondition(enemy, condition) ? condition : undefined
}

export function castConditionDuration(board: GmEncounter, cast: TacticalCast) {
  if (cast.plan.hold && cast.rolled?.benefit === 'spell') return holdCriticalDuration(board, cast.key)
  const key = cast.plan.upkeep?.source ?? cast.key
  return { key, round: board.time.round, focus: castKeepsFocus(cast) ? key : undefined,
    continual: cast.plan.tracksDebuff && !cast.plan.control && cast.rolled?.benefit === 'spell' ? true as const : undefined,
    ...(cast.plan.tracksDebuff && cast.plan.spellId === 'charm' && { charmCaster: cast.plan.actor }),
    ...(cast.plan.control && { charmCaster: cast.plan.actor, control: true as const }),
    ...(cast.plan.tracksDebuff && cast.plan.spellId === 'fade' && { endsOnAction: true as const }),
    ...(cast.plan.tracksDebuff && cast.plan.spellId === 'fear' && cast.plan.fearSource !== undefined
      && { fear: { caster: cast.plan.actor, source: cast.plan.fearSource } }) }
}

export function recordHeroSpellConditions(board: GmEncounter, cast: TacticalCast, prior: HeroSpellCondition[] = [], fearImmuneHeroes?: readonly number[]): HeroSpellCondition[] {
  const cleansing = castCleanses(cast)
  if (cleansing) return prior.filter(effect => effect.outsideArea || !cleansing.includes(effect.condition)
    || !cast.plan.targets.some(target => target.token === effect.token))
  if (!cast.plan.tracksZap && !cast.plan.hold && !cast.plan.sleep && !cast.plan.tracksDebuff && !cast.plan.tracksSludge) return prior
  const duration = castConditionDuration(board, cast)
  const added = cast.plan.targets.flatMap(target => {
    const condition = castSpellCondition(board, cast, target)
    const actor = board.tokens.find(token => token.id === target.token)?.heroId
    if (condition === 'frightened' && actor !== undefined && (fearImmuneHeroes?.includes(actor)
      || heroSpellConditionIds(prior, actor).includes('berserk'))) return []
    return condition && actor !== undefined && (duration.continual || !prior.some(effect => effect.actor === actor && effect.duration.key === duration.key))
      ? [{ actor, token: target.token, condition, duration }] : []
  })
  if (!added.length) return prior
  const retained = duration.continual ? prior.filter(effect => effect.duration.key !== duration.key || !added.some(entry => entry.actor === effect.actor)) : prior
  return [...retained, ...added]
}

export function recordObjectTints(board: GmEncounter, cast: TacticalCast, prior: ObjectTint[] = []) {
  const color = cast.plan.objectColor
  if (!color || !castAppliesEffect(cast)) return prior
  const duration = castConditionDuration(board, cast)
  const added = cast.plan.targets.filter(target => board.tokens.some(token => token.id === target.token && token.kind === 'object')
    && (duration.continual || !prior.some(tint => tint.token === target.token && tint.duration.key === duration.key)))
    .map(({ token }) => ({ token, color, duration }))
  if (!added.length) return prior
  const retained = duration.continual ? prior.filter(tint => tint.duration.key !== duration.key || !added.some(entry => entry.token === tint.token)) : prior
  return [...retained, ...added]
}

export function recordObjectHolds(board: GmEncounter, cast: TacticalCast, prior: ObjectHold[] = []) {
  if (!cast.plan.hold || !castAppliesEffect(cast)) return prior
  const duration = castConditionDuration(board, cast)
  const added = cast.plan.targets.flatMap(({ token }) => board.tokens.some(marker => marker.id === token && marker.kind === 'object')
    && !prior.some(effect => effect.token === token && effect.duration.key === duration.key) ? [{ token, duration }] : [])
  return added.length ? [...prior, ...added] : prior
}

export function applyCastToBoard(board: GmEncounter, cast: TacticalCast, spendAction = true, protectedEnemies?: ReadonlySet<number>, movement?: CombatMovement) {
  let next = board
  const cleansing = castCleanses(cast)
  if (castHits(cast)) for (const target of cast.plan.targets) {
    const enemyId = board.tokens.find(token => token.id === target.token)?.enemyId
    const enemy = board.enemies.find(enemy => enemy.id === enemyId)
    if (!enemy) continue
    if (cast.plan.dice && target.relation !== 'guided') {
      next = changeEnemyHp(next, enemy.id, -castEnemyHarm(enemy, cast, target, Number(protectedEnemies?.has(enemy.id) ?? false)))
      const counter = fortified(enemy)
      if (counter?.value) next = patchGmEnemy(next, enemy.id, value => ({ ...value,
        counters: value.counters?.map(entry => entry.id === counter.id ? { ...entry, value: entry.value - 1 } : entry),
      }))
    }
    const burning = castBurn(cast, target)
    if (burning) next = burnEnemy(next, enemy.id, burning, { source: 'burn:' + cast.plan.actor, element: 'fire' }, tacticalSpells.get('burn')!.name)
    if (cleansing) next = cleanseEnemy(next, enemy.id, cleansing)
    const condition = castSpellCondition(board, cast, target)
    if (condition) next = applyEnemySpellCondition(next, enemy.id, condition, castConditionDuration(board, cast), tacticalSpells.get(cast.plan.spellId)!.name)
  }
  const { gust, actor, targets, push, effect, upkeep } = cast.plan
  if (gust && castAppliesEffect(cast) && (!upkeep || upkeep.entrant !== undefined)) {
    const origin = castArea(board, cast.plan)?.origin ?? linkedToken(board, { id: actor, type: 'hero' })
    if (origin) next = pushGust(next, origin, targets.map(target => target.token), 1 + effect, 1 + push, gust, movement,
      cast.plan.spellId === 'aqua' ? aquaPushSize : gustTargetLevel)
  }
  if (cast.plan.form && !upkeep && castAppliesEffect(cast)) next = polymorphBoard(next, cast.plan, movement) ?? next
  return spendAction ? toggleGmActed(next, 'heroIds', cast.plan.actor) : next
}

export function applyCastToSheet(choices: Decisions, cast: TacticalCast, caster: boolean, harm: number, target?: CastTarget, source?: string) {
  const tracking = choices.tracking
  if (tracking?.soloCombatReceipts?.includes(cast.key)) return choices
  const resources = currentResources(deriveCharacter(choices), tracking)
  const { hp, mana, luck } = resources
  const plan = cast.plan
  if (hp === null || caster && (hp !== plan.hp || (mana ?? 0) !== plan.mana || luck !== plan.luck
    || plan.upkeep && (!tracking?.concentration?.includes(plan.spellId) || tracking.soloFocusKey && tracking.soloFocusKey !== plan.upkeep.source))) return
  const nextHp = Math.max(0, hp - harm - (caster ? plan.hpPayment : 0))
  const focus = caster && castKeepsFocus(cast)
  const endFocus = nextHp === 0 || caster && !focus && (plan.upkeep || plan.glyph && tracking?.soloFocusKey === plan.glyph)
  let conditions = tracking?.conditions
  const burning = target && nextHp > 0 && castBurn(cast, target)
  if (burning) conditions = burnCondition(conditions, burning, { source: 'burn:' + (source ?? plan.actor), element: 'fire' }, tacticalSpells.get(plan.spellId)!.name)
  const cleansing = target && castCleanses(cast)
  if (cleansing) conditions = conditions?.filter(condition => !cleansing.includes(condition.id))
  return { ...choices, tracking: { ...tracking, hp: nextHp, conditions,
    ...(caster && plan.hpPayment > 0 && { castingHpSpent: (tracking?.castingHpSpent ?? 0) + plan.hpPayment }),
    ...(caster && { mana: mana === null ? undefined : mana - plan.price, luck: plan.luck - castLuckSpent(cast) + Number(cast.rolled?.benefit === 'luck') }),
    ...(endFocus ? { concentration: [], concentrationDeliveries: undefined, soloFocusKey: undefined }
      : focus ? { concentration: [plan.spellId], concentrationDeliveries: { [plan.spellId]: plan.delivery }, soloFocusKey: plan.upkeep?.source ?? cast.key } : {}),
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
  const pushed = cast.plan.gust && cast.plan.targets.some(target => {
    const from = before.tokens.find(token => token.id === target.token)
    const to = after.tokens.find(token => token.id === target.token)
    return from && to && (to.x !== from.x || to.y !== from.y)
  })
  const wardCost = cast.wards?.reduce((mana, ward) => mana + ward.reaction.amount, 0)
  const focus: Text = cast.plan.upkeep ? castKeepsFocus(cast) ? [' · Concentração mantida', ' · Focus maintained']
    : [' · Concentração encerrada', ' · Focus ended'] : castKeepsFocus(cast) ? [' · Concentração', ' · Focus'] : ['', '']
  return { round: before.time.round, text: [
    cast.plan.caster + ' · ' + (cast.plan.glyph && !cast.plan.upkeep ? 'Glifo de ' : '') + spell.name + check + (hit ? '' : ' · Falha') + impact + focus[0] + ' · ' + cast.plan.price + ' Mana'
      + (wardCost ? ' · Escudo Arcano · ' + wardCost + ' Mana' : '') + (pushed ? ' · Deslocamento aplicado' : ''),
    cast.plan.caster + ' · ' + (cast.plan.glyph && !cast.plan.upkeep ? 'Glyph of ' : '') + spell.original + check + (hit ? '' : ' · Failure') + impact + focus[1] + ' · ' + cast.plan.price + ' Mana'
      + (wardCost ? ' · Ward · ' + wardCost + ' Mana' : '') + (pushed ? ' · Targets pushed' : ''),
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
    || !value.d20.every(face => integer(face, 1, 20)) || value.rolled !== undefined || value.wards !== undefined) return false
  const p = value.plan
  if (typeof p.caster !== 'string' || !p.caster.trim() || p.caster.length > 120 || typeof p.spellId !== 'string' || !tacticalSpells.has(p.spellId)
    || (p.delivery === 'glyph' ? !isCastKey(p.glyph) || p.discount : !immediateDeliveries.some(delivery => delivery === p.delivery) || p.glyph !== undefined)
    || p.snareroot !== undefined || p.respectsWalls !== undefined && p.respectsWalls !== true
    || p.tracksWard !== undefined && (p.tracksWard !== true || p.spellId !== 'ward')
    || p.tracksBlink !== undefined && (p.tracksBlink !== true || p.spellId !== 'blink' || p.mode !== 'effect')
    || p.tracksZap !== undefined && (p.tracksZap !== true || p.spellId !== 'zap')
    || p.tempo !== undefined && (!isTempoDirection(p.tempo) || p.spellId !== 'tempo' || p.mode !== 'effect')
    || p.tracksCleanse !== undefined && (p.tracksCleanse !== true || !cleansedConditions(p.spellId) || p.mode !== 'effect')
    || p.mesmer !== undefined && (p.mesmer !== true || p.tracksDebuff !== true || p.spellId !== 'charm' && p.spellId !== 'fear')
    || p.tracksDebuff !== undefined && (p.tracksDebuff !== true || !p.control && !debuffCondition(p.spellId) || p.mode !== 'effect')
    || p.control !== undefined && (p.spellId !== 'control' || p.tracksDebuff !== true || !record(p.control) || !integer(p.control.level, 1, 10)
      || !Array.isArray(p.control.partyLevels) || p.control.partyLevels.length > gmLimits.heroes
      || !p.control.partyLevels.every(level => level === null || integer(level, 1, 10)))
    || p.fearSource !== undefined && (p.spellId !== 'fear' || p.tracksDebuff !== true || !integer(p.fearSource, 1, gmLimits.number))
    || p.spellId === 'fear' && p.tracksDebuff === true && p.fearSource === undefined
    || p.objectColor !== undefined && (p.spellId !== 'color' || p.tracksDebuff !== true || !tokenColors.some(color => color === p.objectColor))
    || p.tracksFreeze !== undefined && (p.tracksFreeze !== true || p.spellId !== 'freeze' || p.freezeIce !== undefined)
    || p.tracksSludge !== undefined && (p.tracksSludge !== true || p.spellId !== 'goop')
    || p.form !== undefined && (p.spellId !== 'polymorph' || !record(p.form) || !integer(p.formLimit, 1, 13)
      || typeof p.form.profileId !== 'string' || !/^[a-z0-9-]{1,90}$/.test(p.form.profileId) || !integer(p.form.variant, 0, gmLimits.number)
      || p.form.continual !== undefined && (p.form.continual !== true || p.feralShift !== true || p.focus))
    || p.form === undefined && (p.formLimit !== undefined || p.feralShift !== undefined || p.shapechanger !== undefined)
    || p.feralShift !== undefined && p.feralShift !== true || p.shapechanger !== undefined && p.shapechanger !== true
    || p.freezeIce !== undefined && (p.freezeIce !== true || p.spellId !== 'freeze')
    || p.gustFeather !== undefined && (p.gustFeather !== true || p.spellId !== 'gust' || p.gust !== undefined || p.effect !== 0 || p.push !== 0)
    || p.aqua !== undefined && (!isAquaMode(p.aqua) || p.spellId !== 'aqua' || p.mode !== 'effect' || p.delivery === 'remote' || p.delivery === 'touch'
      || p.effect !== 0 || p.push !== 0 || p.areaFocus || p.focus && p.aqua !== 'fill' || p.gust !== undefined)
    || p.gust !== undefined && (p.spellId !== 'gust' && p.spellId !== 'aqua' || p.mode !== 'effect' || !Array.isArray(p.gust) || p.gust.length > gmLimits.heroes
      || !p.gust.every(level => level === null || integer(level, 1, 10)))
    || p.hold !== undefined && (p.spellId !== 'hold' || !record(p.hold) || !integer(p.hold.level, 1, 10)
      || !Array.isArray(p.hold.partyLevels) || p.hold.partyLevels.length > gmLimits.heroes
      || !p.hold.partyLevels.every(level => level === null || integer(level, 1, 10)))
    || p.sleep !== undefined && (p.spellId !== 'sleep' || !record(p.sleep) || !integer(p.sleep.level, 1, 10)
      || !Array.isArray(p.sleep.partyLevels) || p.sleep.partyLevels.length > gmLimits.heroes
      || !p.sleep.partyLevels.every(level => level === null || integer(level, 1, 10)))
    || !['effect', 'damage', 'both'].some(mode => mode === p.mode)
    || p.swordSorcery !== undefined && (!isSwordSorceryUse(p.swordSorcery) || p.upkeep !== undefined || p.glyph !== undefined)
    || !integer(p.actor, 1, gmLimits.number) || ![p.steps, p.width, p.height, p.damage, p.effect, p.push].every(amount => integer(amount, 0, 30))
    || ![p.mana, p.price, p.hpPayment, p.luck].every(amount => integer(amount, 0, gmLimits.number)) || !integer(p.hp, 1, gmLimits.number)
    || Number(p.price) > Number(p.mana) || Number(p.hpPayment) > p.hp || p.spendLuck && Number(p.luck) < 1
    || ![p.discount, p.focus, p.spendLuck, p.complex, p.frightened].every(flag => typeof flag === 'boolean') || !isCircumstance(p.circumstance)
    || p.unwilling !== undefined && p.unwilling !== true || p.areaFocus !== undefined && (p.areaFocus !== true || !p.focus || p.delivery === 'aura' || p.delivery === 'touch' || p.delivery === 'remote')
    || p.upkeep !== undefined && (!record(p.upkeep) || !isCastKey(p.upkeep.source) || p.upkeep.source === value.key
      || !integer(p.upkeep.round, 1, gmLimits.number) || p.upkeep.entrant !== undefined && !integer(p.upkeep.entrant, 1, gmLimits.number)
      || p.upkeep.object !== undefined && (p.spellId !== 'hold' || p.upkeep.entrant !== undefined || !integer(p.upkeep.object, 1, gmLimits.number))
      || p.upkeep.action !== undefined && p.upkeep.action !== true || p.focus !== true)
    || p.point !== undefined && (!record(p.point) || !integer(p.point.x, 0, gmLimits.number) || !integer(p.point.y, 0, gmLimits.number))
    || !Array.isArray(p.targets) || p.targets.length > gmLimits.tokens || !p.targets.every(target => record(target) &&
      integer(target.token, 1, gmLimits.number) && (target.relation === 'guided' || isAttackRelation(target.relation)))
    || new Set(p.targets.map(target => target.token)).size !== p.targets.length || !integer(p.modifier, -1, 1)) return false
  if (p.difficulty === undefined ? value.d20.length || p.skill !== undefined || p.attribute !== undefined || p.modifier !== 0 || p.spendLuck
    : !value.d20.length || !isSkill(p.skill) || !integer(p.difficulty, -gmLimits.number, gmLimits.number) || !integer(p.attribute, 0, gmLimits.number)) return false
  if (p.modifier === 0 ? value.bonus !== undefined : !integer(value.bonus, 1, 6)) return false
  if (p.mode === 'effect' && p.spellId !== 'missile') return p.dice === undefined
  return record(p.dice) && (!p.upkeep || Number(p.damage) > 0) && p.dice.count === Number(p.damage) + Number(p.upkeep === undefined)
    && (p.dice.sides === 6 || p.dice.sides === 8 || p.spellId === 'missile' && p.dice.sides === 4) && typeof p.dice.explodesOnOne === 'boolean'
    && !!tacticalSpells.get(p.spellId)?.damageBase
}
