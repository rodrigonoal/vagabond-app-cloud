import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import type { GmEncounter, GmLink, GmToken } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import type { SheetConditionId } from '@vagabond/domain/sheet-tracking'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import type { Skill } from '@vagabond/rulebook/character-rules'
import type { GmArea } from '../sheet/gm-map-geometry'
import type { CombatMovement } from './combat-movement'
import type { Command } from './engine'
import { castAppliesEffect, castArea, castKeepsFocus, castResources, castSkills, castTargetRelation, castWards, spellAreaVisibility, tacticalSpells } from './spell-cast'
import type { CastPlan, TacticalCast } from './spell-cast'
import { canControlTarget, sleepTargetTotal, spellCheckHinder } from './spell-effects'

export type FocusSpell = { key: string; plan: CastPlan; area?: GmArea; round: number; seen: number[]; releasedTargets?: number[] }
type WardSource = { key: string; actor: number }
type RoundWardSource = WardSource & { heroes: number[]; enemies: number[] }
export type RoundWards = { round: number; heroes: number[]; enemies: number[]; sources: RoundWardSource[] }
export type RoundBlinks = { round: number; tokens: number[] }
type WardCombat = { roundWards?: RoundWards; focusedSpells?: readonly FocusSpell[]; movement?: CombatMovement }
type BlinkCombat = Pick<WardCombat, 'focusedSpells' | 'movement'> & { roundBlinks?: RoundBlinks }
export type FocusSelection = { key: string; damage: number; spendLuck: boolean; action: boolean; skill?: Skill; object?: number }
type FocusReview = { cost: number; check: boolean; entrant?: number; object?: number; targets: GmToken[] }
const prohibiting: readonly SheetConditionId[] = ['berserk', 'incapacitated', 'unconscious', 'paralyzed']
export const focusBlocked = (conditions?: readonly string[]) => prohibiting.some(condition => conditions?.includes(condition))

export const focusMatches = (focus: FocusSpell, spell?: string, key?: string) =>
  focus.plan.spellId === spell && (key === undefined || focus.key === key)

export function dropFocusFor(spells: FocusSpell[] | undefined, actors?: readonly number[]) {
  return actors?.length ? spells?.filter(focus => !actors.includes(focus.plan.actor)) : spells
}

export function endedCombatFocus(commands: readonly Command[], active: readonly FocusSpell[] = []) {
  const activeKeys = new Set(active.map(focus => focus.key))
  const tracked = new Map<string, string>()
  const ended = new Map<string, string>()
  for (const command of commands) {
    if (command.type === 'spellCheck' && (command.cast.plan.tracksWard || command.cast.plan.tracksBlink || command.cast.plan.tracksZap || command.cast.plan.hold || command.cast.plan.sleep || command.cast.plan.tempo || command.cast.plan.tracksFreeze || command.cast.plan.tracksDebuff || command.cast.plan.tracksCleanse || command.cast.plan.tracksSludge || command.cast.plan.form || command.cast.plan.aqua) && command.cast.plan.focus
      && !command.cast.plan.upkeep && !activeKeys.has(command.cast.key)) tracked.set(command.cast.key, command.cast.plan.spellId)
    if (command.type === 'spellApply') {
      const spell = tracked.get(command.key)
      if (spell) ended.set(command.key, spell)
    }
  }
  return ended
}

export function focusedArea(board: GmEncounter, focus: FocusSpell) {
  if (focus.area?.tool === 'aura' && !focus.plan.aqua) return castArea(board, focus.plan)
  return focus.area
}

function unwilling(board: GmEncounter, token: GmToken) {
  return board.enemies.some(enemy => enemy.id === token.enemyId && enemy.kind !== 'npc' && enemy.hp > 0)
}

export function focusTargets(board: GmEncounter, focus: FocusSpell, motion?: CombatMovement) {
  if (focus.plan.aqua) return []
  const area = focusedArea(board, focus)
  const visible = focus.plan.areaFocus && area && spellAreaVisibility(board, area, focus.plan.respectsWalls ? motion : undefined)
  const control = focus.plan.control
  return board.tokens.filter(token => (visible ? visible(token)
    : focus.plan.targets.some(target => target.token === token.id))
    && token.id !== focus.plan.fearSource && !focus.releasedTargets?.includes(token.id)
    && (!control || canControlTarget(board, token, control.level + focus.plan.effect, control.partyLevels))
    && !board.enemies.some(enemy => enemy.id === token.enemyId && enemy.hp === 0))
}

export function sleepAreaCast(board: GmEncounter, cast: TacticalCast, spells?: readonly FocusSpell[], movement?: CombatMovement) {
  const { sleep, upkeep } = cast.plan
  if (!sleep || upkeep?.entrant === undefined) return cast
  const source = spells?.find(focus => focus.key === upkeep.source)
  if (!source) return cast
  const tokens = focusTargets(board, source, movement).filter(token => source.seen.includes(token.id) || token.id === upkeep.entrant)
  const total = sleepTargetTotal(board, tokens, sleep.partyLevels)
  return total === undefined || total > 1 + sleep.level + cast.plan.effect
    ? { ...cast, plan: { ...cast.plan, targets: [] } } : cast
}

function clearedFocusTargets(board: GmEncounter, focus: FocusSpell, motion?: CombatMovement) {
  return focusTargets(board, focus, motion).filter(token =>
    !focus.plan.areaFocus || !unwilling(board, token) || focus.seen.includes(token.id))
}

export function blinkSpellActive(board: GmEncounter, combat: BlinkCombat, token: GmToken) {
  if (token.kind === 'object') return false
  if (combat.roundBlinks?.round === board.time.round && combat.roundBlinks.tokens.includes(token.id)) return true
  return !!combat.focusedSpells?.some(focus => {
    if (!focus.plan.tracksBlink) return false
    const review = nextFocusReview(board, focus, combat.movement)
    return (!review || review.entrant !== undefined)
      && clearedFocusTargets(board, focus, combat.movement).some(target => target.id === token.id)
  })
}

export function addRoundBlinks(round: number, previous: RoundBlinks | undefined, tokens: number[]) {
  const current = previous?.round === round ? previous : undefined
  return tokens.length ? { round, tokens: [...new Set([...current?.tokens ?? [], ...tokens])] } : current
}

export function recordRoundBlink(board: GmEncounter, previous: RoundBlinks | undefined, cast: TacticalCast) {
  if (!cast.plan.tracksBlink || cast.plan.upkeep || castKeepsFocus(cast) || !castAppliesEffect(cast)) return previous
  return addRoundBlinks(board.time.round, previous,
    cast.plan.targets.map(target => target.token).filter(id => board.tokens.some(token => token.id === id && token.kind !== 'object')))
}

export function wardSources(board: GmEncounter, combat: WardCombat, target: GmLink) {
  const round = combat.roundWards
  const sources: (WardSource & { focus?: FocusSpell })[] = round?.round === board.time.round
    ? round.sources.filter(source => (target.type === 'hero' ? source.heroes : source.enemies).includes(target.id))
    : []
  for (const focus of combat.focusedSpells ?? []) {
    if (focus.plan.tracksWard && clearedFocusTargets(board, focus, combat.movement).some(token =>
      (target.type === 'hero' ? token.heroId : token.enemyId) === target.id)) sources.push({ key: focus.key, actor: focus.plan.actor, focus })
  }
  return sources
}

export function wardedCombatants(board: GmEncounter | undefined, combat?: WardCombat) {
  const round = combat?.roundWards
  const current = board && round?.round === board.time.round ? round : undefined
  const heroes = new Set(current?.heroes)
  const enemies = new Set(current?.enemies)
  if (board) for (const focus of combat?.focusedSpells ?? []) {
    if (!focus.plan.tracksWard) continue
    for (const token of clearedFocusTargets(board, focus, combat?.movement)) {
      if (token.heroId !== undefined) heroes.add(token.heroId)
      if (token.enemyId !== undefined) enemies.add(token.enemyId)
    }
  }
  return { heroes, enemies }
}

export function recordRoundWard(board: GmEncounter, previous: RoundWards | undefined, cast: TacticalCast) {
  const round = board.time.round
  const current = previous?.round === round ? previous : undefined
  if (!castWards(cast) || castKeepsFocus(cast) || cast.plan.upkeep) return current
  const targets = board.tokens.filter(token => cast.plan.targets.some(target => target.token === token.id))
  return addRoundWards(round, current, targets, { key: cast.key, actor: cast.plan.actor })
}

export function addRoundWards(round: number, previous: RoundWards | undefined,
  targets: readonly Pick<GmToken, 'heroId' | 'enemyId'>[], source: WardSource) {
  const current = previous?.round === round ? previous : undefined
  const heroes = targets.flatMap(target => target.heroId === undefined ? [] : [target.heroId])
  const enemies = targets.flatMap(target => target.enemyId === undefined ? [] : [target.enemyId])
  return { round,
    heroes: [...new Set([...(current?.heroes ?? []), ...heroes])],
    enemies: [...new Set([...(current?.enemies ?? []), ...enemies])],
    sources: [...(current?.sources ?? []), { ...source, heroes, enemies }],
  }
}

export function nextFocusReview(board: GmEncounter, focus: FocusSpell, motion?: CombatMovement, dazed = false, object?: number): FocusReview | undefined {
  const round = board.time.round
  const targets = focusTargets(board, focus, motion)
  const hostile = !!focus.plan.unwilling || targets.some(token => unwilling(board, token))
  const spell = focus.plan.spellId
  if (object !== undefined) {
    const secured = focus.plan.hold && targets.find(token => token.kind === 'object' && token.id === object)
    return secured ? { cost: 0, check: true, object, targets: [secured] } : undefined
  }
  if (round > focus.round) {
    const paidPolymorph = spell === 'polymorph' && (!focus.plan.shapechanger || targets.some(token => token.heroId !== focus.plan.actor))
    const cost = spell === 'ward' ? Math.max(Number(hostile), targets.filter(token => token.kind !== 'object').length)
      : Number(hostile || spell === 'beast' || paidPolymorph)
    if (cost || dazed) return { cost, check: hostile, targets }
  }
  if (!focus.plan.areaFocus || round < focus.round) return
  const entrant = targets.find(token => !focus.seen.includes(token.id)
    && (unwilling(board, token) || !!focus.plan.unwilling && !!(focus.plan.tempo || focus.plan.tracksFreeze) && token.kind !== 'object'))
  if (entrant) return { cost: 1, check: true, entrant: entrant.id, targets: [entrant] }
}

export function prepareFocusUpkeep(board: GmEncounter, focus: FocusSpell, selection: FocusSelection, choices: Decisions, environmentalHinder: number | boolean = false, motion?: CombatMovement): CastPlan | undefined {
  const tracked = choices.tracking
  const requiresAction = !!tracked?.conditions?.some(condition => condition.id === 'dazed')
  const review = nextFocusReview(board, focus, motion, requiresAction, selection.object)
  if (!review || selection.key !== focus.key || !focusMatches(focus, tracked?.concentration?.[0], tracked?.soloFocusKey)) return
  const sheet = deriveCharacter(choices)
  const resources = castResources(sheet, choices)
  const { hp, mana, luck } = currentResources(sheet, tracked)
  const { plan } = focus
  const spell = tacticalSpells.get(plan.spellId)!
  const { damage, spendLuck, action } = selection
  if (hp == null || hp <= 0 || luck == null || mana == null || focusBlocked(resources.conditionIds) || action !== requiresAction
    || !Number.isInteger(damage) || damage < 0 || damage > 30 || damage && (!review.check || !spell.damageBase)
    || spendLuck && (!review.check || luck < 1) || review.cost + damage > mana) return
  const skills = castSkills(sheet, plan.spellId)
  const skill = review.check ? skills.find(skill => skill.id === (plan.skill ?? selection.skill)) ?? (!plan.skill && !selection.skill ? skills[0] : undefined) : undefined
  if (review.check && !skill) return
  const quote = damage > 0 ? estimateSpell(sheet, { spellId: plan.spellId, delivery: 'remote', mode: 'damage', damageSteps: damage }, resources) : undefined
  if (damage > 0 && (!quote?.damageDice || review.cost + damage > quote.cast.limit)) return

  const castData: CastPlan = { ...plan, swordSorcery: undefined, mana, hp, luck, caster: choices.name, focus: true, price: review.cost + damage, hpPayment: 0,
    circumstance: 'normal', mode: damage > 0 ? 'both' : 'effect', damage, spendLuck,
    frightened: resources.conditionIds?.includes('frightened') ?? false,
    skill: skill?.id, difficulty: skill?.difficulty, attribute: skill?.attribute,
    modifier: Math.sign(Number(spendLuck) - (review.check ? Number(environmentalHinder) + spellCheckHinder(resources.conditionIds) : 0)) as -1 | 0 | 1,
    upkeep: { source: focus.key, round: board.time.round, entrant: review.entrant, object: review.object, action: action ? true : undefined },
    dice: quote?.damageDice ? { count: damage, sides: quote.damageDice.sides === 8 ? 8 : 6,
      explodesOnOne: quote.damageDice.explodesOnOne } : undefined,
    targets: review.targets.map(token => plan.targets.find(target => target.token === token.id)
      ?? { token: token.id, relation: castTargetRelation(board, token, spell.damageBase) }),
  }
  return validFocusUpkeep(board, focus, castData, motion) ? castData : undefined
}

export function validFocusUpkeep(board: GmEncounter, focus: FocusSpell, plan: CastPlan, motion?: CombatMovement) {
  const review = nextFocusReview(board, focus, motion, !!plan.upkeep?.action, plan.upkeep?.object)
  return !!review && plan.upkeep?.source === focus.key && board.time.round === plan.upkeep.round && review.entrant === plan.upkeep.entrant
    && plan.actor === focus.plan.actor && plan.spellId === focus.plan.spellId && plan.delivery === focus.plan.delivery
    && JSON.stringify(plan.hold) === JSON.stringify(focus.plan.hold)
    && JSON.stringify(plan.sleep) === JSON.stringify(focus.plan.sleep)
    && JSON.stringify(plan.control) === JSON.stringify(focus.plan.control)
    && plan.mesmer === focus.plan.mesmer && plan.fearSource === focus.plan.fearSource && plan.tracksDebuff === focus.plan.tracksDebuff && plan.tracksCleanse === focus.plan.tracksCleanse && plan.objectColor === focus.plan.objectColor
    && plan.tempo === focus.plan.tempo && plan.tracksFreeze === focus.plan.tracksFreeze && plan.freezeIce === focus.plan.freezeIce && plan.tracksSludge === focus.plan.tracksSludge
    && JSON.stringify(plan.form) === JSON.stringify(focus.plan.form) && plan.formLimit === focus.plan.formLimit
    && plan.shapechanger === focus.plan.shapechanger && plan.feralShift === focus.plan.feralShift
    && (!(plan.tempo || plan.tracksFreeze) || plan.effect === focus.plan.effect && plan.areaFocus === focus.plan.areaFocus)
    && (review.check === (plan.difficulty !== undefined)) && (!focus.plan.skill || !review.check || focus.plan.skill === plan.skill)
    && (review.entrant !== undefined || review.object !== undefined || !board.acted?.heroIds.includes(plan.actor))
    && (!plan.upkeep.action || !board.acted?.heroIds.includes(plan.actor)) && plan.price === review.cost + plan.damage && plan.hpPayment === 0
    && plan.mode === (plan.damage > 0 ? 'both' : 'effect') && (!plan.damage || review.check)
    && review.targets.length === plan.targets.length && review.targets.every((token, index) => token.id === plan.targets[index]?.token)
}

export function recordFocus(board: GmEncounter, spells: readonly FocusSpell[] = [], cast: TacticalCast): FocusSpell[] {
  const { actor, upkeep } = cast.plan
  const previous = spells.find(focus => focus.plan.actor === actor)
  if (!upkeep && !castKeepsFocus(cast)) {
    return cast.plan.hpPayment >= cast.plan.hp ? spells.filter(focus => focus !== previous) : [...spells]
  }
  const others = spells.filter(focus => focus !== previous)
  if (!castKeepsFocus(cast) || cast.plan.hpPayment >= cast.plan.hp) return others
  const seen = cast.plan.targets.map(target => target.token)
  if (!upkeep) return [...others, { key: cast.key, plan: cast.plan, area: castArea(board, cast.plan), round: board.time.round, seen }]
  if (!previous) return [...spells]
  if (upkeep.object !== undefined) return [...spells]
  return [...others, { ...previous, round: upkeep.round,
    seen: upkeep.entrant === undefined || previous.round !== upkeep.round ? seen : [...new Set([...previous.seen, ...seen])] }]
}

export function releaseFocus(choices: Decisions, focus: FocusSpell) {
  const tracking = choices.tracking
  if (!focusMatches(focus, tracking?.concentration?.[0], tracking?.soloFocusKey)) return choices
  return { ...choices, tracking: { ...tracking, concentration: [], soloFocusKey: undefined } }
}

export function canUpcastFocus(focus: FocusSpell, sheet: ReturnType<typeof deriveCharacter>) {
  const spell = spellForCalculator(sheet, focus.plan.spellId)
  return !!spell?.entry.damageBase && !spell.archwizard
}
