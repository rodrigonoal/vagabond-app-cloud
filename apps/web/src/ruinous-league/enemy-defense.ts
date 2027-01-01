import { criticalLuck } from './combat-dice'
import { sensesBeing, sightOf } from './hero-senses'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { leagueCombatTerrain, leagueDifficultFooting } from './enemy-antimagic'
import { inFog } from './spell-field'
import { enemyDoomed } from './spell-doom'
import { gmAttackDamageType } from '@vagabond/domain/gm-hero-combat'
import { confirmedImpact } from '@vagabond/domain/gm-combat-effect'
import { recordLeagueDefense } from './combat-ink'
import { blessingDie, type SaveRoll } from './spell-bless'
import { leagueSensesInvisible } from './enemy-perception'
import { damageDie } from '@vagabond/domain/attack-dice'
import { deriveCharacter } from '@vagabond/domain/character'
import { skills } from '@vagabond/domain/choices'
import { preferredAttackSkill } from '@vagabond/domain/gear'
import { leaguePushDestination } from './spell-push'
import { recordLeagueTravel } from './league-travel'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmSave } from '@vagabond/domain/gm-action-range'
import { gmImmobile } from '@vagabond/domain/gm-movement'
import { gmProtectedArmor, gmPotionResistance, gmIsAttack, gmMatchingRecipient, gmRecipientImmune, gmResistanceHints, gmResolutionPreview, gmResolutionRecipients, gmResolveEncounterStrike } from '@vagabond/domain/gm-resolution'
import type { GmResolutionDraft, GmResolutionReceipt } from '@vagabond/domain/gm-resolution'
import { gmFlankVulnerable, gmFlankers, gmProfileSize, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmLimits, gmSizes, linkedToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmHero } from '@vagabond/domain/gm-table'
import { edgedTotal, quickDiceFaces } from '@vagabond/domain/quick-roll'
import type { QuickDiceEdge, QuickDiceResult } from '@vagabond/domain/quick-roll'
import { checkAccomplishment } from './combat-dice'
import { recordLeagueBurn, recordLeagueSickness, recordLeagueSpiderVenom } from './combat-conditions'
import { recordLeagueRestraint, recordLeagueWeb } from './combat-restraints'
import { guided } from './spell-guide'
import { leagueVirtuoso } from './hero-features'
import { beastRestraint, beastStrikeEffect, fixedStrikeDamage, leagueComboRule, leagueDailyLimit, leagueEnemyActions, leagueEngulf, leagueStoneCurse, leaguePetrifyingStrike, leagueSaveChoices, leagueSicknessInterval, leagueSicknessIsPoison, leagueSmallerTargetRestraint, leagueSpiderBite, leagueStrikeDice, leagueStrikeFatigue, leagueStrikeHit, leagueStrikeProcedure, leagueSupportsStrike, leagueWebShot } from './enemy-procedures'
import type { ComboFollowThrough } from './enemy-procedures'
import { prepareLeagueEnemyAction } from './enemy-turn'
import { leagueDice } from './league-dice'
import type { PartyHero } from './party-save'
import type { CombatAccomplishment } from './expedition-xp'
import type { FixedArea } from './spell-area'
import type { WardCheck } from './spell-ward'
import type { CorrosionRoll, RustContact } from './combat-corrosion'

type StrikeDice = { guard?: QuickDiceResult; damage?: QuickDiceResult; weakness?: QuickDiceResult; ward?: QuickDiceResult; venom?: QuickDiceResult }

export type EnemyExchange = {
  encounter: GmEncounter; heroes: GmHero[]; enemyId: number; random: number; queue: GmResolutionDraft[]
  roll?: QuickDiceResult; reaction?: number; earnedReaction?: number
  held?: 'action' | 'move'; offeredHolds?: number[]; movedDuringHold?: true
  blessing?: number; guardWeapon?: string; selectedSave?: GmSave; incoming?: StrikeDice; checkMarks?: CombatAccomplishment[]
  ward?: true | WardCheck
  rustContact?: RustContact
  combo?: ComboFollowThrough
  area?: { geometry: FixedArea; action: string; mixed?: true; damage?: QuickDiceResult; weakness?: QuickDiceResult; fatigueRoll?: QuickDiceResult; used?: true }
  last?: { receipt: GmResolutionReceipt; potionReduction?: number; checkMarks?: CombatAccomplishment[]; fatigue?: number; fatigueRoll?: QuickDiceResult;
    corrosion?: CorrosionRoll[]; petrified?: true } & StrikeDice
}

export function beginLeagueEnemyExchange(encounter: GmEncounter, heroes: GmHero[], enemyId: number, random: number,
  party?: readonly PartyHero[]): EnemyExchange | undefined {
  const enemy = encounter.enemies.find(({ id }) => id === enemyId)
  if (!enemy) return
  const prepared = prepareLeagueEnemyAction(encounter, enemy, heroes, party)
  const { plan } = prepared
  if (!prepared.checks.length) return
  const exchange = { encounter: prepared.board, heroes, enemyId, random: random || 1, queue: prepared.checks }
  if (plan.kind === 'area') return { ...exchange, area: { geometry: plan.geometry, action: plan.gambit.id } }
  if (plan.kind !== 'act' || !plan.strikes.every(({ action }) => leagueSupportsStrike(action))) return
  const rule = leagueComboRule(plan.gambit, leagueEnemyActions(enemy), prepared.checks)
  return rule && { ...exchange, ...rule,
    ...(plan.rustContact && { rustContact: plan.rustContact }),
    ...(plan.area && { area: { geometry: plan.area.geometry, action: plan.area.action.id, mixed: true } }) }
}

export const leaguePendingEnemyArea = (state: EnemyExchange) =>
  state.area?.action === state.queue[0]?.action ? state.area : undefined

export function leagueAutomaticStrike(state: EnemyExchange, key: string) {
  const followUp = state.combo?.followUp
  return !!followUp && 'key' in followUp && followUp.triggered === true && followUp.key === key
}

function currentStrike(state: EnemyExchange, key: string) {
  const [queued] = state.queue
  const draft = queued && { ...queued }
  const enemy = state.encounter.enemies.find(({ id }) => id === state.enemyId)
  if (state.reaction !== undefined || !draft || draft.key !== key || !enemy || enemy.hp <= 0) return
  const base = leagueEnemyActions(enemy).find(({ id }) => id === draft.action)
  const target = gmMatchingRecipient(gmResolutionRecipients(state.encounter, state.heroes, enemy.id), draft.target)
  if (!target || target.participant?.hp === 0 || !base) return
  const choices = !draft.outcome ? leagueSaveChoices(base) : []
  const chosenAction = choices.length ? { ...base, save: state.selectedSave } : base
  let action = leagueStrikeProcedure(chosenAction, draft)
  const rider = beastStrikeEffect(action)
  const bind = beastRestraint(action)
  // A physical hold needs its source and reach. Let recordLeagueRestraint
  // own it instead of also applying a permanent, unlinked GM condition.
  if (bind === 'any') action = { ...action, procedure: action.procedure?.replace(/(?: and )?Restrained[.]?$/, '') }
  const margin = (draft.difficulty ?? 0) - (draft.roll ?? 0) - draft.modifier
  if (rider === 'shock' && draft.outcome === 'fail' && margin >= 5)
    action = { ...action, procedure: '7 (2d6) and Paralyzed (Cd4)' }
  if (rider === 'spit' && draft.outcome === 'fail' && margin >= 5)
    action = { ...action, procedure: 'Blinded' }
  const hero = target.type === 'hero' ? state.heroes.find(({ id }) => id === target.id) : undefined
  const actor = linkedToken(state.encounter, { type: 'creature', id: enemy.id })
  const terrain = leagueCombatTerrain(state.encounter)
  const actorTerrain = leagueDifficultFooting(terrain, actor)
  const targetTerrain = leagueDifficultFooting(terrain, target.token, hero)
  const exposed = actorTerrain || !!actor && gmFlankers(state.encounter, actor, state.heroes).length > 0
  if (gmIsAttack(action) && target.token && gmFlankers(state.encounter, target.token, state.heroes).length) draft.flankingBonus = true
  else delete draft.flankingBonus
  if ((bind === 'up-to-size' || bind === 'smaller') && hero?.effects?.some(e => e.restraintSource?.enemy === enemy.id))
    action = { ...action, alwaysHits: true }
  const fixed = fixedStrikeDamage(action)
  if (fixed !== undefined) {
    draft.rawDamage ??= fixed
    draft.damageType ??= gmAttackDamageType(action.names)
    draft.weakRoll ??= fixed
  }
  const preview = gmResolutionPreview(draft, action, enemy, target)
  const sight = sightOf(hero)
  const senses = !!hero && sensesBeing(state.encounter, hero.id, actor, sight, hero.conditions.includes('blinded'))
  const unseenAttacker = enemy.conditions.includes('invisible') && !senses
  return { draft, enemy, action, target, hero, exposed, actorTerrain, targetTerrain, unseenAttacker, fog: inFog(state.encounter, actor, target.token) && !(hero && sensesBeing(state.encounter, hero.id, actor, sight, hero.conditions.includes('blinded'), true)), preview, choices, bind, rider,
    unfailing: !!hero && guided(state.encounter, enemy.id, hero.id), fatigue: leagueStrikeFatigue(base),
    engulf: leagueEngulf(base), stoneCurse: leagueStoneCurse(base), petrifying: leaguePetrifyingStrike(base), spiderBite: leagueSpiderBite(base) }
}

export const leagueWardIncomingDamage = (state: EnemyExchange, key: string) => currentStrike(state, key)?.preview.damage

function pendingSave(strike: NonNullable<ReturnType<typeof currentStrike>>) {
  const { preview, action, target, enemy, draft, choices } = strike
  const secondary = !!preview.needsSecondary
  const save = secondary ? preview.rules.secondary : !(choices.length ? draft.outcome : preview.outcome) ? action.save : undefined
  const difficulty = !save ? undefined : target.type === 'hero' ? (target.participant as GmHero | undefined)?.saves[save]
    : (target.participant as GmEnemy | undefined)?.conjured?.difficulty
  if (!save || difficulty == null) return
  const hints = gmResistanceHints(enemy, target, secondary ? undefined : action, save)
  const hinder = !!(hints.ward || hints.exposed || !secondary && gmIsAttack(action) && (strike.targetTerrain || strike.unseenAttacker) || !secondary && draft.flankingBonus && gmFlankVulnerable(strike.hero)) && !hints.ignoresReflexHinder && !strike.unfailing
  const balance = Number(hints.enemyExposed || !secondary && gmIsAttack(action) && strike.exposed) - Number(hinder) + Number(leagueVirtuoso(target.participant?.effects, 'resolve'))
  const edge: QuickDiceEdge | undefined = balance ? balance > 0 ? 'favor' : 'hinder' : undefined
  const status = preview.rules.condition
  const paralysis = status === 'paralyzed' || status === 'dazed' || strike.rider === 'shock'
    || secondary && (strike.spiderBite || strike.rider === 'paralysis')
  const potion = gmPotionResistance(strike.hero, preview.damageType) || paralysis && gmPotionResistance(strike.hero, 'shock')
  const bonus = (secondary && enemy.profileId === 'spider-giant-crab' ? 2 : 0) + (potion ? 2 : 0)
  const attack = !secondary && gmIsAttack(action)
  return { save, secondary, potion, actorTerrain: attack && strike.actorTerrain, targetTerrain: attack && strike.targetTerrain, difficulty: difficulty - bonus, edge, criticalAt: hints.criticalAt, unable: hints.unable }
}

export function leagueEnemySaveChoices(state: EnemyExchange, key: string) {
  const strike = currentStrike(state, key)
  return strike?.choices.flatMap((save) => {
    const check = pendingSave({ ...strike, action: { ...strike.action, save } })
    return check ? [check] : []
  }) ?? []
}

export function selectLeagueEnemySave(state: EnemyExchange, key: string, save: GmSave): EnemyExchange | undefined {
  if (state.roll || !leagueEnemySaveChoices(state, key).some((option) => option.save === save)) return
  return { ...state, selectedSave: save }
}

export function leagueGuardOptions(state: EnemyExchange, key: string, hero: PartyHero | undefined, held: string[] = []) {
  const strike = currentStrike(state, key)
  if (!strike || !hero || hero.id !== strike.hero?.id || hero.choices.tracking?.wildShape || gmImmobile(strike.hero.conditions)) return []
  if (strike.engulf || leagueWebShot(strike.action)) return []
  const check = pendingSave(strike)
  if (check?.save !== 'reflex' || check.secondary || check.unable) return []
  const actor = linkedToken(state.encounter, { type: 'creature', id: strike.enemy.id })
  const target = linkedToken(state.encounter, { type: 'hero', id: hero.id })
  const unseen = strike.hero.conditions.includes('invisible') && actor && target && !leagueSensesInvisible(strike.enemy, actor, target)
  const sheet = deriveCharacter(hero.choices)
  return sheet.gear.attacks.flatMap((attack) => {
    if (!held.includes(attack.id) && !attack.properties.some(({ id, active }) => id === 'defense' && active)) return []
    const skill = preferredAttackSkill(attack.skills)
    const damage = damageDie(attack.mechanics.damage)
    const sides = quickDiceFaces.find((face) => face === damage.sides)
    if (skill?.difficulty == null || sides === undefined) return []
    const stat = sheet.stats.find(({ id }) => id === skills[skill.id].stat)?.value ?? 0
    const ranged = skill.id === 'ranged'
    const attacker = strike.enemy.conditions
    const defender = strike.hero!.conditions
    const favorable = Number(strike.exposed || attacker.some((id) => ['vulnerable', 'blinded', 'incapacitated', 'unconscious', 'restrained', 'paralyzed'].includes(id))
      || !ranged && attacker.includes('prone')) + Number(!!unseen)
    const hindered = Number(strike.targetTerrain || strike.draft.flankingBonus && gmFlankVulnerable(strike.hero) || defender.includes('vulnerable') || strike.unseenAttacker) + Number(defender.includes('confused')) + Number(strike.fog)
    const edge: QuickDiceEdge | undefined = favorable === hindered ? undefined : favorable > hindered ? 'favor' : 'hinder'
    const equipment = sheet.gear.equipped.find(({ line, copy }) => `${line.key}-${copy}` === attack.id)
    return [{ weapon: attack.id, names: [attack.name, equipment?.line.item.original ?? attack.name], sides, stat,
      skill, check: { ...check, edge, difficulty: skill.difficulty, criticalAt: attack.critic } }]
  })
}

function guardOption(state: EnemyExchange, key: string, hero?: PartyHero, weapon = state.guardWeapon, held?: string[]) {
  return weapon === undefined ? undefined : leagueGuardOptions(state, key, hero, held).find((option) => option.weapon === weapon)
}

function changeLuck(state: EnemyExchange, hero: GmHero | undefined, delta: number) {
  const combat = hero?.combat
  if (!hero || !combat || !Number.isSafeInteger((combat.luck ?? 0) + delta) || (combat.luck ?? 0) + delta < 0) return
  return state.heroes.map((entry) => entry.id === hero.id ? { ...hero, combat: { ...combat, luck: (combat.luck ?? 0) + delta } } : entry)
}

export function leagueEnemySave(state: EnemyExchange, key: string, hero?: PartyHero, held?: string[]) {
  const strike = currentStrike(state, key)
  return state.guardWeapon ? guardOption(state, key, hero, state.guardWeapon, held)?.check : strike && pendingSave(strike)
}

export function rollLeagueEnemySave(state: EnemyExchange, key: string, choice: SaveRoll, hero?: PartyHero, weapon?: string, held?: string[], blessed = false): EnemyExchange | undefined {
  const strike = currentStrike(state, key)
  if (weapon !== undefined && state.roll) return
  const guard = guardOption(state, key, hero, weapon, held)
  const save = weapon === undefined && !state.guardWeapon ? strike && pendingSave(strike) : guard?.check
  if (!strike || !save || save.unable) return
  if (choice === 'study' && (!hero || hero.id !== strike.hero?.id || !hero.choices.tracking?.counters?.study)) return
  if (choice === 'reroll-d4') {
    if (!state.blessing || !state.roll || guard) return
    const heroes = changeLuck(state, strike.hero, -1)
    if (!heroes) return
    const dice = leagueDice(state.random)
    return { ...state, heroes, blessing: blessingDie(dice), random: dice.state }
  }
  const favor = choice === 'favor' || choice === 'study'
  const prior = state.roll?.groups[0]
  const reroll = choice === 'reroll-d20' || choice === 'reroll-d6'
  if (!!prior !== reroll || choice === 'reroll-d6' && !prior?.edge || favor && save.edge === 'favor') return
  const heroes = choice === 'roll' || choice === 'study' ? state.heroes : changeLuck(state, strike.hero, -1)
  if (!heroes) return
  const dice = leagueDice(state.random)
  const edge: QuickDiceEdge | undefined = favor ? save.edge === 'hinder' ? undefined : 'favor' : save.edge
  const roll = prior ? { capped: false, groups: [choice === 'reroll-d20' ? {
    ...prior, dice: dice.roll([{ sides: 20, count: 1 }]).groups[0].dice,
  } : { ...prior, edge: { ...prior.edge!, faces: dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0] } }] }
    : dice.roll([{ sides: 20, count: 1, edge }])
  const blessing = !prior && blessed && !guard ? blessingDie(dice) : state.blessing
  return { ...state, heroes, random: dice.state, roll, blessing, guardWeapon: guard?.weapon }
}

export function acceptLeagueEnemySave(state: EnemyExchange, key: string, benefit?: 'luck' | 'avoid' | 'reduce', hero?: PartyHero, held?: string[]): EnemyExchange | undefined {
  const strike = currentStrike(state, key)
  const guard = guardOption(state, key, hero, state.guardWeapon, held)
  const check = state.guardWeapon ? guard?.check : strike && pendingSave(strike)
  if (!strike || !check) return
  const rolled = state.roll?.groups[0]
  if (!rolled && !check.unable) return
  const face = rolled?.dice[0][0]
  const total = rolled && edgedTotal(rolled.dice[0], rolled.edge, 0) + (state.blessing ?? 0)
  const critical = face !== undefined && face >= check.criticalAt
  if (critical !== !!benefit || guard && benefit === 'avoid' || !guard && benefit === 'reduce') return
  const gain = critical ? criticalLuck(hero, benefit === 'luck') : 0
  const heroes = gain ? changeLuck(state, strike.hero, gain) : state.heroes
  if (!heroes) return
  const passed = (total ?? -Infinity) >= check.difficulty
  const outcome = benefit === 'avoid' || passed ? 'pass' : 'fail'
  const mark = benefit === 'avoid' && !passed ? undefined : checkAccomplishment(state.roll, passed)
  const checkMarks = mark && !state.checkMarks?.includes(mark) ? [...state.checkMarks ?? [], mark] : state.checkMarks
  if (guard) {
    const dice = leagueDice(state.random)
    const reductionRoll = outcome === 'pass' ? dice.roll(leagueGuardOptions(state, key, hero, held)
      .map(({ sides }) => ({ sides, count: 1 }))) : undefined
    // gmResolutionPreview applies Shieldmaster once from the recorded modifier.
    const reduction = reductionRoll ? Math.max(...reductionRoll.groups.flatMap(({ dice }) => dice.flat())) : 0
    const draft: GmResolutionDraft = { ...strike.draft, defense: 'guard', roll: face, difficulty: check.difficulty,
      guardCrit: check.criticalAt, modifier: total! - face!, outcome: critical && outcome === 'pass' ? 'critical' : outcome,
      reduction: Math.max(0, reduction + (benefit === 'reduce' && reductionRoll ? guard.stat : 0)) }
    return { ...state, heroes, random: dice.state, roll: undefined, guardWeapon: undefined, selectedSave: undefined, checkMarks,
      incoming: reductionRoll && { guard: reductionRoll }, queue: [draft, ...state.queue.slice(1)] }
  }
  const draft: GmResolutionDraft = check.secondary ? { ...strike.draft, secondary: outcome }
    : { ...strike.draft, roll: face, difficulty: check.difficulty, modifier: total === undefined ? 0 : total - face!, outcome,
      ...(benefit === 'avoid' && { damage: 0, condition: 'none' }) }
  return { ...state, heroes, queue: [draft, ...state.queue.slice(1)], roll: undefined, blessing: undefined, selectedSave: undefined, checkMarks,
    earnedReaction: benefit === 'avoid' ? strike.hero?.id : state.earnedReaction }
}

export const diceTotal = (result: QuickDiceResult) => result.groups.reduce((sum, group) => sum + (group.damage?.fixed ?? 0)
  + group.dice.flat().reduce((total, face) => total + face, 0), 0)

function incomingPool(state: EnemyExchange, strike: NonNullable<ReturnType<typeof currentStrike>>,
  actedBeforeRound?: readonly number[], missedFirstTurn?: readonly number[]) {
  const { preview, action, draft, target, enemy } = strike
  const base = preview.rules.pool
  const round = state.encounter.time.round
  const priorActions = actedBeforeRound ?? (round > 1 ? state.encounter.heroIds : [])
  const actedThisRound = state.encounter.acted?.heroIds.includes(target.id)
    && (round > 1 || !missedFirstTurn?.includes(target.id))
  const ambusher = enemy.profileId === 'bugbear' && action.names[1] === 'Morningstar'
    && target.type === 'hero' && !priorActions.includes(target.id) && !actedThisRound
  const pool = base ? leagueStrikeDice(action, { ...draft, outcome: preview.outcome },
    ambusher ? [{ ...base[0], count: base[0].count + 1 }, ...base.slice(1)] : base, state.combo) : undefined
  const actor = state.encounter.tokens.find(t => t.enemyId === enemy.id)
  if (!actor?.shrunk || actor.shrunk.compressed || action.kind !== 'melee' && action.kind !== 'ranged') return pool
  return pool?.map(die => {
    if (die.sides <= 4) return { sides: 4 as const, count: 0, damage: { fixed: die.count + (die.damage?.fixed ?? 0), perDie: 0 } }
    const sides = die.sides === 12 ? 10 : die.sides === 10 ? 8 : die.sides === 8 ? 6 : 4
    return { ...die, sides: sides as 4 | 6 | 8 | 10, ...(die.explosion && { explosion: { from: sides, to: sides } }) }
  })
}

// Show the base dice before spending Luck. Never sample a roll or expose a
// queued attack, another recipient's result or the next enemy's intention.
export function leagueSaveRisk(state: EnemyExchange, key: string, acted?: readonly number[], missed?: readonly number[]) {
  const strike = currentStrike(state, key)
  if (!strike || strike.stoneCurse || strike.engulf || strike.petrifying || state.rustContact) return
  const { preview, target, action } = strike
  const { rules, damageDefense } = preview
  const secondary = preview.needsSecondary
  const condition = leagueWebShot(action) || strike.bind ? 'restrained' : strike.rider === 'shock' ? 'paralyzed'
    : strike.rider === 'spit' ? 'blinded' : strike.rider === 'sting' ? 'fatigued' : rules.condition
  const immune = condition && gmRecipientImmune(target, condition)
  const pool = !secondary ? incomingPool(state, strike, acted, missed) : undefined
  return {
    potionReduction: preview.potionReduction,
    resisted: immune ? condition : undefined,
    condition: immune ? undefined : condition,
    pulls: !immune && strike.bind === 'tongue',
    paralytic: !immune && (strike.spiderBite || strike.rider === 'paralysis') && !gmRecipientImmune(target, 'paralyzed'),
    fatiguing: !immune && strike.enemy.profileId?.startsWith('spider-giant-') && condition === 'sickened',
    twoClaws: strike.bind === 'two-claws',
    byFive: strike.rider === 'shock' || strike.rider === 'spit',
    duration: strike.rider === 'shock' ? 4 : rules.duration, save: !secondary && rules.secondary, half: rules.half,
    pool, fixed: !secondary ? fixedStrikeDamage(action) : undefined, fatigue: strike.fatigue?.pool,
    protected: !!damageDefense?.immune && !damageDefense.weak, weak: !!damageDefense?.weak && fixedStrikeDamage(action) !== 0,
  }
}

export function spendLimitedAction(board: GmEncounter, enemy: number, action: import('@vagabond/domain/gm-action-range').GmTacticalAction) {
  return Number.isFinite(leagueDailyLimit(action))
    ? patchGmEnemy(board, enemy, (entry) => {
      const previous = entry.dailyUses?.find(({ action: id }) => id === action.id)
      const dailyUses = (entry.dailyUses ?? []).filter(({ action: id }) => id !== action.id)
      return { ...entry, dailyUses: [...dailyUses, { action: action.id, spent: (previous?.spent ?? 0) + 1 }] }
    }) : board
}

export function applyLeagueEnemyStrike(state: EnemyExchange & { precision?: number }, key: string, offerWard = false,
  actedBeforeRound?: readonly number[], missedFirstTurn?: readonly number[]): EnemyExchange | undefined {
  const strike = currentStrike(state, key)
  if (!strike || state.ward || state.roll || strike.choices.length || !strike.preview.outcome || strike.preview.needsSecondary) return
  const { enemy, action, preview, draft, target } = strike
  const dice = leagueDice(state.random)
  const needsRoll = preview.requiresDamageRoll && draft.damage === undefined && draft.rawDamage === undefined
  const pool = needsRoll ? incomingPool(state, strike, actedBeforeRound, missedFirstTurn) : undefined
  if (needsRoll && !pool) return
  const activeArea = leaguePendingEnemyArea(state)
  const damage = pool && (activeArea?.damage ?? dice.roll(pool))
  const weakness = pool && preview.damageDefense?.weak
    ? activeArea?.weakness ?? dice.roll([pool[0].count ? { ...pool[0], count: 1, damage: undefined } : { sides: 4, count: 0, damage: { fixed: 1, perDie: 0 } }]) : undefined
  const area = activeArea ? { ...activeArea, damage: activeArea.damage ?? damage, weakness: activeArea.weakness ?? weakness } : state.area
  const rawDamage = damage ? diceTotal(damage) + (action.attackBonus ?? 0) : draft.rawDamage
  const venom = strike.spiderBite && draft.secondary === 'fail' && !state.incoming?.venom && rawDamage !== undefined
    ? dice.roll([{ sides: 8, count: 1 }]) : undefined
  const incoming = { ...state.incoming, ...(damage && { damage }), ...(weakness && { weakness }), ...(venom && { venom }) }
  const prepared = { ...draft,
    ...(rawDamage !== undefined && { rawDamage: rawDamage + (venom ? diceTotal(venom) : 0) }),
    ...(weakness && { weakRoll: diceTotal(weakness) }),
  }
  const rolledHit = gmResolutionPreview(prepared, action, enemy, target)
  if (rolledHit.needsSecondary) {
    return { ...state, area, incoming, random: dice.state, queue: [prepared, ...state.queue.slice(1)] }
  }
  if (offerWard && (action.kind === 'melee' || action.kind === 'ranged' || action.kind === 'cast') && (rolledHit.damage ?? 0) > 0) {
    return { ...state, area, incoming, ward: true, random: dice.state, queue: [prepared, ...state.queue.slice(1)] }
  }
  const mitigated = incoming.ward ? { ...prepared, damage: Math.max(0, (rolledHit.damage ?? 0) - diceTotal(incoming.ward)) } : prepared
  // Use the GM's final damage, including flank and Armor. Reuse the same roll
  // and original state for the bonus so riders and defeat resolve together.
  const strikeResult = gmResolveEncounterStrike(state.encounter, state.heroes, enemy.id, mitigated, action)
  const resolved = state.precision && strikeResult?.receipt.confirmedDamage && target.type === 'creature'
    ? gmResolveEncounterStrike(state.encounter, state.heroes, enemy.id,
      { ...mitigated, damage: strikeResult.receipt.confirmedDamage + state.precision }, action) : strikeResult
  if (!resolved) return
  let affected = resolved.hero
  let receipt = resolved.receipt
  if (rolledHit.potionReduction && rolledHit.requiresDamageRoll) {
    receipt = { ...receipt, armor: rolledHit.damageDefense?.weak ? 0 : receipt.armor ?? gmProtectedArmor(target.participant) }
  }
  const web = affected && target.token && leagueWebShot(action) && mitigated.condition !== 'none'
    && leagueStrikeHit(draft, receipt.confirmedOutcome) && !gmRecipientImmune(target, 'restrained')
    ? recordLeagueWeb(resolved.encounter, affected, target.token) : undefined
  if (web) {
    affected = web.hero
    receipt = { ...receipt, confirmedCondition: 'restrained' }
  }
  let petrified = false
  if (affected?.hp && strike.stoneCurse && mitigated.condition !== 'none'
    && (action.kind === 'cast' ? receipt.confirmedOutcome === 'fail' : draft.secondary === 'fail')
    && !gmRecipientImmune(target, 'incapacitated')) {
    const effects = affected.effects ?? []
    if (effects.length < gmLimits.counters && !effects.some(effect => effect.name === 'petrification' && effect.timing === 'manual')) {
      const endsCondition = !affected.conditions.includes('incapacitated')
        || effects.some(effect => effect.condition === 'incapacitated' && effect.endsCondition)
      affected = { ...affected, conditions: [...new Set([...affected.conditions, 'incapacitated' as const])],
        effects: [...effects, { id: nextGmId(effects), condition: 'incapacitated', endsCondition, name: 'petrification', timing: 'manual' }] }
      receipt = { ...receipt, confirmedCondition: 'incapacitated' }
      petrified = true
    }
  }
  if (affected && enemy.profileId === 'floating-eye' && (receipt.confirmedCondition === 'confused' || receipt.confirmedCondition === 'berserk')) {
    const name = receipt.confirmedCondition === 'confused' ? 'muddle' : 'enrage'
    affected = { ...affected, effects: affected.effects?.map((effect) => effect.condition === receipt.confirmedCondition
      && !strike.hero?.effects?.some(({ id }) => id === effect.id) ? { ...effect, name } : effect) }
  }
  if (affected && strike.petrifying && receipt.confirmedCondition === 'incapacitated') {
    const counter = affected.effects?.find((effect) => effect.condition === 'incapacitated'
      && !strike.hero?.effects?.some(({ id }) => id === effect.id))
    if (counter) {
      affected = { ...affected, effects: affected.effects?.map((effect) => effect === counter ? { ...effect, name: 'petrification' } : effect) }
      petrified = true
    } else if (strike.hero) {
      affected = { ...affected, conditions: strike.hero.conditions }
      receipt = { ...receipt, confirmedCondition: undefined }
    }
  }
  if (affected && action.kind === 'cast' && receipt.confirmedCondition) {
    const castHD = gmReferenceProfileById.get(enemy.profileId ?? '')?.hd
    if (castHD != null) affected = { ...affected, effects: affected.effects?.map(effect =>
      effect.condition === receipt.confirmedCondition && !strike.hero?.effects?.some(old => old.id === effect.id)
        ? { ...effect, castHD } : effect) }
  }
  const reach = action.range?.feet
  const doubleClaw = state.combo?.firstHit && state.combo.second === key && 'restrain' in state.combo.followUp
  const binding = strike.bind
  if (affected && reach != null && target.token && (strike.engulf || doubleClaw || binding && binding !== 'two-claws' || leagueSmallerTargetRestraint(action))
    && mitigated.condition !== 'none' && (receipt.confirmedOutcome === 'fail' || draft.defense === 'guard' && receipt.confirmedDamage > 0)
    && !gmRecipientImmune(target, 'restrained')) {
    const attacker = linkedToken(state.encounter, { type: 'creature', id: enemy.id })
    const formSize = gmProfileSize(target.form)
    const targetSize = formSize ? gmSizes.indexOf(formSize) : gmTokenSize(target.token, state.encounter.enemies, state.heroes)
    const limit = binding === 'medium' || binding === 'tongue' ? gmSizes.indexOf('medium')
      : attacker ? gmTokenSize(attacker, state.encounter.enemies, state.heroes) - Number(binding !== 'up-to-size') : -1
    if (attacker && (strike.engulf || doubleClaw || binding === 'any' || targetSize <= limit)) {
      const grabbed = recordLeagueRestraint(affected, { enemy: enemy.id, reach }, !!enemy.morphed)
      if (grabbed !== affected) receipt = { ...receipt, confirmedCondition: 'restrained' }
      affected = grabbed
    }
  }
  const duration = preview.rules.duration
  if (affected && duration && resolved.receipt.confirmedCondition === 'burning') {
    affected = recordLeagueBurn(affected, strike.hero?.effects ?? [], enemy.id, duration)
  }
  const sickness = leagueSicknessInterval(action)
  if (affected && duration && sickness && resolved.receipt.confirmedCondition === 'sickened') {
    affected = recordLeagueSickness(affected, strike.hero?.effects ?? [], sickness, duration, leagueSicknessIsPoison(action, enemy.profileId))
  }
  if (affected?.hp && (strike.spiderBite || strike.rider === 'paralysis') && receipt.confirmedCondition === 'sickened') {
    affected = recordLeagueSpiderVenom(affected, strike.hero?.effects ?? [], !gmRecipientImmune(target, 'paralyzed'))
  }
  if (affected?.hp && enemy.profileId?.startsWith('spider-giant-') && receipt.confirmedCondition === 'sickened') {
    affected = recordLeagueSpiderVenom(affected, strike.hero?.effects ?? [], false)
    affected = { ...affected, effects: affected.effects?.map(effect => effect.name === 'venom' &&
      !strike.hero?.effects?.some(previous => previous.id === effect.id)
      ? { ...effect, name: enemy.profileId === 'spider-giant-tarantella' ? 'tarantella' : 'fatiguing-venom' } : effect) }
  }
  const combat = affected?.combat
  const targetCombat = target.type === 'hero' ? (target.participant as GmHero | undefined)?.combat : undefined
  const fatigueRoll = strike.fatigue && combat && !targetCombat?.immunities?.includes('fatigued')
    && leagueStrikeHit(draft, resolved.receipt.confirmedOutcome) ? activeArea?.fatigueRoll ?? dice.roll(strike.fatigue.pool) : undefined
  const sting = strike.rider === 'sting' && draft.secondary === 'fail' && !targetCombat?.immunities?.includes('fatigued')
    && !gmRecipientImmune(target, 'sickened')
  const fatigue = sting ? 1 : fatigueRoll && combat ? Math.max(0, Math.min(5 - combat.fatigue, diceTotal(fatigueRoll))) : 0
  const exhausted = !!combat && combat.fatigue + fatigue === 5
  const hero = affected && combat && fatigue ? { ...affected, combat: { ...combat, fatigue: combat.fatigue + fatigue },
    ...(exhausted && { hp: 0, maxHp: 0 }) } : affected
  const defeated = hero?.hp === 0
  let combo = state.combo
  let queue = defeated && !area ? [] : state.queue.slice(1).filter((pending) => !defeated || pending.target?.id !== target.id)
  if (combo && leagueStrikeHit(draft, resolved.receipt.confirmedOutcome)) {
    if (combo.first === key) combo = { ...combo, firstHit: true }
    if (combo.firstHit && combo.second === key && 'key' in combo.followUp) {
      const { followUp } = combo
      combo = { ...combo, followUp: { ...followUp, triggered: true } }
      queue = queue.map((pending) => pending.key === followUp.key ? { ...pending, outcome: 'fail' } : pending)
    }
  }
  const heroes = hero ? state.heroes.map((entry) => entry.id === hero.id ? hero : entry) : state.heroes
  let resolvedBoard = receipt === resolved.receipt ? resolved.encounter
    : patchGmEnemy(web?.encounter ?? resolved.encounter, enemy.id, (entry) => ({ ...entry, lastResolution: receipt }))
  if (binding === 'tongue' && target.token) {
    const source = linkedToken(resolvedBoard, { type: 'creature', id: enemy.id })
    let victim = target.token
    if (source && receipt.confirmedCondition === 'restrained' && gmActionDistance(source, victim) > 5) {
      const fallen = new Set(heroes.filter(h => !h.hp).map(h => h.id))
      const pull = leaguePushDestination(resolvedBoard, source, victim, reach ?? 0, fallen, true)
      if (pull) {
        victim = recordLeagueTravel(victim, { ...victim, ...pull.to }, [pull.to])
        resolvedBoard = { ...resolvedBoard, tokens: resolvedBoard.tokens.map(t => t.id === victim.id ? victim : t) }
      }
    }
    if (!source || gmActionDistance(source, victim) > 5) queue = []
  }
  if (strike.rider === 'drain' && !enemyDoomed(resolvedBoard, enemy.id) && receipt.confirmedDamage && enemy.hp < enemy.maxHp) {
    const recovered = Math.min(receipt.confirmedDamage, strike.hero?.hp ?? 0)
    resolvedBoard = patchGmEnemy(resolvedBoard, enemy.id, row => ({ ...row, hp: Math.min(row.maxHp, row.hp + recovered) }))
  }
  const board = activeArea?.used ? resolvedBoard : spendLimitedAction(resolvedBoard, enemy.id, action)
  const encounter = queue.length ? board : { ...board, acted: {
    heroIds: board.acted?.heroIds ?? [], enemyIds: [...board.acted?.enemyIds ?? [], enemy.id],
  } }
  const last: NonNullable<EnemyExchange['last']> = { receipt, ...incoming,
    ...(rolledHit.potionReduction && rolledHit.requiresDamageRoll && { potionReduction: rolledHit.potionReduction }),
    ...(petrified && { petrified: true }),
    ...(fatigueRoll && { fatigue, fatigueRoll }), ...(sting && { fatigue }), ...(state.checkMarks && { checkMarks: state.checkMarks }) }
  recordLeagueDefense(state.encounter, enemy.id, last, action, confirmedImpact(mitigated, rolledHit),
    target.type === 'creature' ? encounter.enemies.some(e => e.id === target.id && !e.hp) : hero?.hp === 0, activeArea)
  return { ...state, encounter, heroes, random: dice.state, queue, combo,
    area: activeArea && area ? { ...area, fatigueRoll: fatigueRoll ?? area.fatigueRoll, used: true } : area,
    earnedReaction: undefined, incoming: undefined, checkMarks: undefined,
    reaction: defeated ? undefined : state.earnedReaction, last }
}

export function declineLeagueEnemyReaction(state: EnemyExchange, heroId: number): EnemyExchange {
  return state.reaction === heroId ? { ...state, reaction: undefined, held: undefined } : state
}
