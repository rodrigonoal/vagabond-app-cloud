import { spellSlingerThreshold, valorReduction } from './class-modifiers'
import { damageHeld, grapplePair, wieldedBeing, reconcileGrapples } from './gm-grapple'
import { resolveEnemyDeath } from './gm-remains'
import { shieldmasterDefenseBonus } from './attack-dice'
import { gmAttackDamageType, gmSpellDamageType } from './gm-hero-combat'
import { statusRules } from '@vagabond/rulebook/status'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import type { GmSave, GmTacticalAction } from './gm-action-range'
import { gmImmobile } from './gm-movement'
import { gmAddTimedCondition, gmCountdownFace } from './gm-tactical-events'
import { gmFlankers, gmProfileSize, gmTokenSize } from './gm-size'
import { gmDruidDamageDefense, gmDruidDamageTypes, gmDruidProfile, gmFormHero, gmHeroForm } from './gm-druid'
import type { GmDruidDamageType } from './gm-druid'
import { gmSizes, gmLimits, patchGmEncounter, patchGmEnemy } from './gm-table'
import type { gmDefenses, gmOutcomes } from './gm-table'
import type { GmCondition, GmDruidForm, GmEffectTiming, GmEncounter, GmEnemy, GmHero, GmTable, GmToken } from './gm-table'
import { quickDiceCountLimit, quickDiceFaces, rollQuickDice } from './quick-roll'
import type { QuickDieConfig } from './quick-roll'

type GmOutcome = typeof gmOutcomes[number]
type GmResolutionTarget = { type: 'hero' | 'creature' | 'marker'; id: number; name: string }
export type GmResolutionDraft = {
  combo?: import('./gm-combo').GmCombo
  key: string; action: string; target?: GmResolutionTarget; defense: typeof gmDefenses[number]
  outcome?: GmOutcome; roll?: number; difficulty?: number; modifier: number; usedLuck?: boolean; guardCrit?: number; bullyGuard?: number
  secondary?: GmOutcome; rawDamage?: number; armor?: number; reduction: number; damage?: number
  damageType?: GmDruidDamageType; damageSpell?: string; relicDamage?: boolean; weakRoll?: number
  condition?: GmCondition | 'none'; special: string; registerRecharge?: boolean; flankingBonus?: boolean
}
export type GmResolutionReceipt = GmResolutionDraft & {
  confirmedOutcome: GmOutcome; confirmedDamage: number; confirmedCondition?: GmCondition; round: number
}
export type GmResolutionRecipient = GmResolutionTarget & { participant?: GmHero | GmEnemy; token?: GmToken; form?: GmDruidForm }

const englishConditions = Object.entries(statusRules).map(([id, value]) => [id as GmCondition, value.en.name] as const)
const statusNames = new Map(englishConditions.map(([id, name]) => [name.toLowerCase(), id]))
statusNames.set('fatigue','fatigued')
const saveId = (name?: string): GmSave | undefined =>
  name === 'endure' ? 'fortitude' : name === 'reflex' ? 'reflex' : name === 'will' ? 'will' : undefined

export function gmActionConsequences(action?: GmTacticalAction, packHunter = false) {
  const procedure = action?.procedure ?? ''
  const damage = /^(\d+)\s*\((\d*)d(\d+)(!)?(?:\s*([+-])\s*(\d+))?\)\s*/i.exec(procedure)
  const damageSuffix = damage ? procedure.slice(damage[0].length) : ''
  const printedType = gmDruidDamageTypes.find((type) => new RegExp(`^${type}\\b`, 'i').test(damageSuffix))
  const dealsHp = !!damage && !/^(?:Fatigue|(?:extra )?Luck|Mana)\b/i.test(damageSuffix)
  const damageType: GmDruidDamageType | undefined = action?.names[1]==='Choque' ? 'shock' : action?.names[1]==='Bola de gelo' ? 'cold' : printedType ?? (dealsHp && action
    ? gmAttackDamageType(action.names) ?? (action.kind === 'cast' ? 'magic' : undefined) : undefined)
  const printedSides = Number(damage?.[3])
  const raised = packHunter && printedSides >= 4 && printedSides < 12
  const sides = quickDiceFaces.find(face => face !== 20 && face !== 66 && face === printedSides + (raised ? 2 : 0))
  const count = Number(damage?.[2] || 1)
  const overflow = Number(packHunter && printedSides === 12)
  const fixed = overflow + Number(damage?.[6] ?? 0) * (damage?.[5] === '-' ? -1 : 1)
  const pool: QuickDieConfig[] | undefined = dealsHp && sides && count <= quickDiceCountLimit
    ? [{ count, sides, ...(fixed && { damage: { fixed, perDie: 0 } }), ...(damage?.[4] && { explosion: { from: sides, to: sides } }) }] : undefined
  const secondSave = /\b(?:pass|make)\s+(?:an?\s+)?\[?(Endure|Reflex|Will)\b/i.exec(procedure)
  const explicit = !secondSave && action?.save ? procedure : secondSave && secondSave.index !== undefined ? procedure.slice(secondSave.index) : ''
  // Only short, unambiguous clauses can prefill a condition. Other effects are shown as printed.
  const conditionClause = /^(?:\S+ damage and\s+|(?:\d+\s*\([^)]*\))\s+and\s+|pass \[?(?:Endure|Reflex|Will)\]? or (?:become |be )?)?([A-Z][a-z]+)(?:\s*\((Cd\d+)\b[^)]*\))?[.!]?\s*$/i.exec(explicit)
  const explosion = action?.names[1]==='Boom' && /Sickened \(Cd4 damage\)/.test(procedure)
  const condition = explosion ? 'sickened' as const : conditionClause && statusNames.get(conditionClause[1].toLowerCase()) || undefined
  const half = /\bhalf (?:damage )?on (?:a )?pass\b/i.test(procedure)
  const avoidOnCrit = /\b(?:not|no damage on) a Crit\b/i.test(procedure)
  const recharge = /\bCd(\d+)\b/i.exec(action?.recharge ?? '')
  const timing = /\bCd\d+\s*(days?|hours?|minutes?|shifts?|scenes?)\b/i.exec(explicit)?.[1]?.toLowerCase().replace(/s$/, '')
  const durationUnit: GmEffectTiming = timing === 'day' || timing === 'hour' || timing === 'minute' || timing === 'shift' || timing === 'scene' ? timing : 'round'
  return { dealsHp, average: dealsHp ? Number(damage![1]) + (raised ? count : overflow) + (action?.attackBonus ?? 0) : undefined, pool, damageDice: dealsHp ? count : 0, damageType, half, avoidOnCrit,
    secondary: saveId(secondSave?.[1].toLowerCase()), condition, duration: gmCountdownFace(explosion ? 'Cd4' : conditionClause?.[2]),
    timing: durationUnit,
    recharge: action?.recharge ? gmCountdownFace(recharge?.[0]) ?? null : undefined }
}

export function gmResolutionRecipients(encounter: GmEncounter, heroes: readonly GmHero[], enemyId: number): GmResolutionRecipient[] {
  return [
    ...heroes.filter((hero) => !hero.archived && encounter.heroIds.includes(hero.id)).map((hero) => ({
      type: 'hero' as const, id: hero.id, name: hero.name, participant: gmFormHero(hero, gmHeroForm(encounter, hero.id)), form: gmHeroForm(encounter, hero.id),
      token: encounter.tokens.find((token) => token.heroId === hero.id),
    })),
    ...encounter.enemies.filter(({ id, remains }) => id !== enemyId && !remains).map((enemy) => ({
      type: 'creature' as const, id: enemy.id, name: enemy.name, participant: enemy, token: encounter.tokens.find((token) => token.enemyId === enemy.id),
    })),
    ...encounter.tokens.filter((token) => token.kind !== 'object' && token.heroId === undefined && token.enemyId === undefined).map((token) => ({
      type: 'marker' as const, id: token.id, name: token.name, token,
    })),
  ]
}

export const gmRecipientKey = (target: Pick<GmResolutionTarget, 'type' | 'id'>) => `${target.type}-${target.id}`
export function gmMatchingRecipient(recipients: readonly GmResolutionRecipient[], target?: GmResolutionTarget) {
  return target && recipients.find((candidate) => candidate.type === target.type && candidate.id === target.id && candidate.name === target.name)
}

function gmGenerallyVulnerable(conditions: readonly GmCondition[]) {
  return gmImmobile(conditions) || conditions.some((id) => id === 'vulnerable' || id === 'blinded' || id === 'restrained')
}

export function gmResistanceHints(actor: GmEnemy, target: GmResolutionRecipient | undefined, action: GmTacticalAction | undefined, save = action?.save) {
  const conditions = target?.participant?.conditions ?? []
  const hero = target?.type === 'hero' ? target.participant as GmHero : undefined
  const combat = hero?.combat
  const attack = gmIsAttack(action)
  const base = save === 'reflex' ? combat?.reflexCrit ?? 20 : 20
  const classThreshold = action?.kind === 'cast' ? spellSlingerThreshold(combat?.classId, hero?.level ?? 1)
    : attack ? 20 - valorReduction(combat?.classId, hero?.level ?? 1) : 20
  const check = {
    ward: conditions.includes('confused'),
    exposed: attack && (gmGenerallyVulnerable(conditions) || action?.kind === 'melee' && conditions.includes('prone'))
      || save === 'reflex' && conditions.includes('prone'),
    unable: save === 'reflex' && gmImmobile(conditions),
    enemyExposed: attack && gmGenerallyVulnerable(actor.conditions) || actor.conditions.includes('confused'),
    confusedActor: actor.conditions.includes('confused'),
    saveNotes: combat?.saveNotes ?? [],
    ignoresReflexHinder: !!combat?.ignoresReflexHinder && save === 'reflex',
    criticalAt: Math.min(base, classThreshold),
  }
  return check
}

export const gmIsAttack = (action?: GmTacticalAction) =>
  action?.kind === 'melee' || action?.kind === 'ranged' || /\bAttack\b/i.test(action?.header ?? '')

type Consequences = ReturnType<typeof gmActionConsequences>
export function gmPotionResistance(hero?: GmHero, type?: GmDruidDamageType) {
  return !!hero?.potionResistances?.some(element => element === type)
}

export function gmHeroDamageDefense(hero: GmHero, form: GmDruidForm | undefined, damageType?: GmDruidDamageType, relic = false) {
  const druid = gmDruidDamageDefense(hero, form, damageType, relic)
  const ancestry = form ? undefined : hero.combat
  const immune = !!damageType && !!ancestry?.damageImmunities?.includes(damageType)
  const half = !!damageType && ancestry?.halfDamageType === damageType
  const poisonReduction = damageType === 'poison' && hero.combat?.perks.includes('mithridatism') ? 2 : 0
  const inherited = ancestry?.damageReduction
  const inheritedType = inherited?.type ?? gmSpellDamageType(inherited?.spellId)
  const ancestryReduction = inherited && damageType && inheritedType === damageType ? inherited.amount : 0
  return {
    defense: { ...druid, immune: druid.immune || immune, reduction: druid.reduction + ancestryReduction + poisonReduction },
    druidReduction: druid.reduction, ancestryReduction, poisonReduction, half,
  }
}

export function gmDamageAfterProtection(raw: number, armor: number, reduction: number, half = false, bonus = 0) {
  return Math.max(0, (half ? Math.floor(raw / 2) : raw) + bonus - armor - reduction)
}

export function gmResolutionPreview(draft: GmResolutionDraft, action: GmTacticalAction | undefined, actor: GmEnemy, target: GmResolutionRecipient) {
  const packHunter = !!draft.flankingBonus && gmIsAttack(action)
    && !!gmReferenceProfileById.get(actor.profileId ?? '')?.actions.some(line => line.startsWith('Pack Hunter:'))
  const rules = gmActionConsequences(action, packHunter)
  const save = draft.defense === 'save' ? action?.save : undefined
  const hints = gmResistanceHints(actor, target, action, save)
  const hero = target.type === 'hero' ? target.participant as GmHero : undefined
  const difficulty = draft.difficulty ?? (save ? hero?.saves[save] : null)
  const score = draft.roll === undefined ? undefined : draft.roll + draft.modifier
  const guard = draft.defense === 'guard'
  const combo = draft.combo
  const consecutive = combo && combo.victim === gmRecipientKey(target) && combo.hits === combo.index
  const bearBite = actor.profileId === 'bear' && consecutive && combo?.index === 2
  const autoHit = (action?.alwaysHits || bearBite) && draft.defense === 'save'
  const outcome = draft.outcome ?? (autoHit || hints.unable || guard && gmImmobile(target.participant?.conditions ?? []) ? 'fail'
    : draft.roll === undefined || draft.defense === 'manual' ? undefined
    : draft.roll >= (guard ? draft.guardCrit ?? 20 : hints.criticalAt) ? 'critical'
      : difficulty != null && score !== undefined ? score >= difficulty ? 'pass' : 'fail' : undefined)
  if (actor.profileId?.startsWith('titio-')) {
    const size = target.token ? gmTokenSize(target.token, target.type==='creature' ? [target.participant as GmEnemy] : [], hero ? [hero] : []) : hero?.combat?.size ?? 1
    const name = action?.names[1]
    if (actor.profileId==='titio-rodolpho' && size<=2) rules.condition = name==='Mordida' ? 'restrained' : name==='Pancada' ? 'prone' : undefined
    if (name==='Agarrar' || actor.profileId==='titio-embrulhadora' && name==='Braço' && size<=1) rules.condition='restrained'
    if (name==='Choque' && difficulty!=null && score!==undefined && difficulty-score>=5) {
      rules.condition='paralyzed'
      rules.duration=4
    }
    if (name==='Consumir') {
      rules.condition='burning'
      rules.duration=8
    }
  }
  const secondClaw = consecutive && combo?.index === 1
  const extra = secondClaw && actor.profileId === 'owl-bear' ? 9 : 0
  if (consecutive && combo?.index === 2 && actor.profileId === 'hag-grove' ||
      secondClaw && ['werewolf', 'werewolf-dire', 'yeti'].includes(actor.profileId ?? '') ||
      secondClaw && actor.profileId === 'mantis-giant' && hero && (hero.combat?.size ?? 1) < gmSizes.indexOf(gmProfileSize(actor) ?? 'medium'))
    rules.condition = 'restrained'
  const half = !guard && rules.half && (outcome === 'pass' || outcome === 'critical' && !rules.avoidOnCrit)
  const due = !!outcome && (guard || outcome === 'fail' || half)
  const damageType = draft.damageType ?? gmSpellDamageType(draft.damageSpell) ?? rules.damageType
  const protection = hero && gmHeroDamageDefense(hero, target.form, damageType, !!draft.relicDamage)
  const victim = target.type==='creature' ? target.participant as GmEnemy : undefined
  const stats = gmReferenceProfileById.get(victim?.profileId ?? '')?.stats
  const matches = (entry?:string) => !!damageType && !!entry?.toLowerCase().split(/[,;]\s*/).includes(damageType)
  // Gaseous Form prevents the damage of ordinary attacks. Status riders
  // and saves still resolve. Area hazards and Relic hits are unaffected.
  const damageDefense = hero?.gaseous && gmIsAttack(action) && !draft.relicDamage
    ? { immune: true, weak: false, reduction: 0 }
    : protection?.defense ?? (victim?.conjured || actor.conjured && victim || victim?.profileId?.startsWith('titio-') ? {
    immune:!!victim?.raisedBy && damageType==='poison' || matches(stats?.Immune), weak:matches(stats?.Weak) || damageType==='fire' && victim?.profileId==='titio-quebra-nozes', reduction:0,
  } : undefined)
  const ancestryHalf = protection?.half ?? false
  const shieldmaster = guard && outcome !== 'fail' && draft.reduction > 0 && hero?.combat?.perks.includes('shieldmaster')
    ? shieldmasterDefenseBonus(draft.modifier) : 0
  const potionReduction = gmPotionResistance(hero, damageType) && rules.damageDice
    ? rules.damageDice + Number(!!damageDefense?.weak) : 0
  const reduction = (guard && outcome === 'fail' ? 0 : draft.reduction + shieldmaster) + potionReduction
  const damage = due && damageDefense?.immune && !damageDefense.weak ? 0
    : due && damageDefense?.weak && draft.weakRoll === undefined ? undefined
    : due && draft.rawDamage !== undefined
    ? gmMitigateDamage(draft, rules, actor, target, half, reduction, (draft.flankingBonus && gmIsAttack(action) ? 2 : 0) + extra, damageDefense)
    : due && rules.dealsHp ? undefined : 0
  const mitigated = damage !== undefined && ancestryHalf ? Math.floor(damage / 2) : damage
  const inferred = (outcome === 'fail' || guard && (mitigated ?? 0) > 0) && (!rules.secondary || draft.secondary === 'fail') ? rules.condition : undefined
  const selected = draft.condition === 'none' ? undefined : draft.condition ?? inferred
  const immunity = selected && gmRecipientImmune(target, selected)
  return { difficulty, score, outcome, autoHit, extra, damageDue: due, halfDamage: half, damage: draft.damage ?? mitigated, condition: immunity && !draft.condition ? undefined : selected,
    immunity, hints, rules, damageType, damageDefense, potionReduction, requiresDamageRoll: due && rules.dealsHp && !(damageDefense?.immune && !damageDefense.weak),
    druidReduction: protection?.druidReduction, ancestryReduction: protection?.ancestryReduction ?? 0, poisonReduction: protection?.poisonReduction ?? 0, ancestryHalf,
    needsSecondary: (outcome === 'fail' || guard && (mitigated ?? 0) > 0)
      && !!rules.secondary && draft.secondary === undefined && draft.condition === undefined }
}

function gmMitigateDamage(draft: GmResolutionDraft, rules: Consequences, actor: GmEnemy, target: GmResolutionRecipient,
  half: boolean, reduction: number, flank: number, defense?: ReturnType<typeof gmDruidDamageDefense>) {
  const frightened = actor.conditions.includes('frightened') && !actor.conditions.includes('berserk')
    ? 2 * (rules.damageDice + Number(!!defense?.weak)) : 0
  const extra = defense?.weak ? draft.weakRoll ?? 0 : 0
  const raw = Math.max(0, draft.rawDamage! + extra - frightened)
  const armor = defense?.weak ? 0 : draft.armor ?? gmProtectedArmor(target.participant)
  const rageReduction = target.type === 'hero' ? (target.participant as GmHero | undefined)?.combat?.rageReduction : undefined
  const damageReduction = (defense?.reduction ?? 0) + (rageReduction ? rules.damageDice : 0)
  return gmDamageAfterProtection(raw, armor, reduction + damageReduction, half, flank)
}

export function gmProtectedArmor(entity?: GmHero | GmEnemy) {
  return (entity?.armor ?? 0) + Number(!!entity?.effects?.some(fx => fx.wardCaster))
}

export function gmRecipientImmune(target: GmResolutionRecipient, condition: GmCondition) {
  if (condition === 'frightened' && target.participant?.conditions.includes('berserk')) return true
  if (target.participant?.effects?.some(e=>e.immunities?.includes(condition))) return true
  if (target.type === 'hero') {
    const shape = gmDruidProfile(target.form)
    return !!shape?.immunities.includes(condition) || !!(target.participant as GmHero | undefined)?.combat?.immunities?.includes(condition)
  }
  if (target.type !== 'creature') return false
  if (condition === 'sickened' && (target.participant as GmEnemy | undefined)?.raisedBy) return true
  const profile = gmReferenceProfileById.get((target.participant as GmEnemy | undefined)?.profileId ?? '')
  const printed = profile?.stats['Status Immunities'] ?? ''
  return printed.split(/[,;]\s*/).some((entry) => statusNames.get(entry.toLowerCase()) === condition)
}

export function gmApplyResolution(table: GmTable, sessionId: number, encounterId: number, enemyId: number, draft: GmResolutionDraft, action: GmTacticalAction) {
  let intercepted: { held: GmToken; damage: number } | undefined
  let updatedHero: GmHero | undefined
  const next = patchGmEncounter(table, sessionId, encounterId, (encounter) => {
    if (encounter.enemies.find(({ id }) => id === enemyId)?.pendingResolution !== draft) return encounter
    const resolved = gmResolveEncounterStrike(encounter, table.heroes, enemyId, draft, action)
    intercepted = resolved?.intercepted
    updatedHero = resolved?.hero
    if (!resolved) return encounter
    // Only a confirmed physical hold links actors. Spells, webs and manually marked conditions stay independent.
    if (resolved.receipt.confirmedCondition !== 'restrained' || action.kind !== 'melee'
      || !/\b(?:restrained|grappled|contido)\b/i.test(action.procedure ?? '') || /\b(?:web|net|ice|spell)\b/i.test(action.names[1])) return resolved.encounter
    const attacker = encounter.tokens.find(t => t.enemyId === enemyId)
    const target = gmMatchingRecipient(gmResolutionRecipients(encounter, table.heroes, enemyId), draft.target)?.token
    const pair = attacker && target && grapplePair(encounter, table.heroes, attacker.id, target.id)
    if (!pair || pair.held.grapple) return resolved.encounter
    const impose = !pair.being.conditions.includes('restrained')
    const grapple = { by: pair.carrier.id, ...(impose && { imposed: true as const }) }
    return { ...resolved.encounter, tokens: resolved.encounter.tokens.map(t => t.id === pair.held.id ? { ...t, grapple } : t) }
  })
  if (next === table) return table
  const applied = updatedHero ? { ...next, heroes: next.heroes.map((hero) => hero.id === updatedHero!.id ? updatedHero! : hero) } : next
  return reconcileGrapples(intercepted ? damageHeld(applied, sessionId, encounterId, intercepted.held, intercepted.damage) : applied)
}

export function winterTargetAllowed(encounter:GmEncounter, enemy:GmEnemy, action:GmTacticalAction, target:GmResolutionRecipient) {
  if (action.names[1]!=='Mordida') return true
  if (enemy.profileId==='titio-quebra-nozes') return !!target.participant?.conditions.includes('restrained')
  if (enemy.profileId!=='titio-rodolpho') return true
  const source = encounter.tokens.find(t=>t.enemyId===enemy.id)
  return !source || !encounter.tokens.some(t=>t.grapple?.by===source.id) || target.token?.grapple?.by===source.id
}

export function gmResolveEncounterStrike(encounter: GmEncounter, heroes: readonly GmHero[], enemyId: number,
  draft: GmResolutionDraft, action: GmTacticalAction) {
  const enemy = encounter.enemies.find(({ id }) => id === enemyId)
  if (!enemy || action.id !== draft.action) return
  const target = gmMatchingRecipient(gmResolutionRecipients(encounter, heroes, enemyId), draft.target)
  if (!target) return
  // Resolve against current positions, including drafts opened before a move.
  const flank = gmIsAttack(action) && !!target.token && gmFlankers(encounter, target.token, heroes).length > 0
  draft = { ...draft, flankingBonus: flank || undefined }
  const preview = gmResolutionPreview(draft, action, enemy, target)
  if (!winterTargetAllowed(encounter,enemy,action,target)) return
  if (!preview.outcome || preview.damage === undefined || preview.needsSecondary) return
  const { outcome: confirmedOutcome, damage: confirmedDamage, condition: confirmedCondition, rules } = preview
  let intercepted: { held: GmToken; damage: number } | undefined
  if (draft.bullyGuard !== undefined) {
    const grip = target.token && wieldedBeing(encounter, heroes, target.token.id)
    if (!grip || grip.held.id !== draft.bullyGuard || draft.defense !== 'guard' || action.save !== 'reflex' || action.alwaysHits) return
    if (confirmedOutcome !== 'fail' && draft.reduction > 0) {
      if (draft.rawDamage === undefined) return
      intercepted = { held: grip.held, damage: draft.rawDamage }
    }
  }
  const affected = <T extends GmHero | GmEnemy>(entity: T): T => {
    const withEffect = confirmedCondition && confirmedCondition === rules.condition && rules.duration
      ? gmAddTimedCondition(entity, confirmedCondition, rules.duration, rules.timing) : entity
    return {
      ...withEffect, hp: entity.hp === null ? null : Math.max(0, entity.hp - confirmedDamage),
      conditions: confirmedCondition && !entity.conditions.includes(confirmedCondition) ? [...entity.conditions, confirmedCondition] : entity.conditions,
    }
  }
  const base = target.type === 'hero' ? heroes.find(({ id }) => id === target.id) : undefined
  const receipt = { ...draft, round: encounter.time.round, confirmedOutcome, confirmedDamage, confirmedCondition }
  const afterDamage = target.type === 'creature' ? patchGmEnemy(encounter, target.id,
    (victim) => {
      const after = affected(victim)
      if (victim.profileId==='titio-quebra-nozes' && victim.hp && !victim.winter?.sunlight && !preview.damageDefense?.weak && !after.hp) after.hp=1
      return resolveEnemyDeath(victim, after, preview.damageType)
    }) : encounter
  return { intercepted, hero: base && affected(base), receipt, encounter: patchGmEnemy(afterDamage, enemy.id, (current) => ({
    ...current, pendingResolution: undefined, lastResolution: receipt,
    recharges: draft.registerRecharge && rules.recharge !== undefined && !current.recharges?.some(({ action }) => action === draft.action)
      ? [...current.recharges ?? [], { action: draft.action, die: rules.recharge }] : current.recharges,
  })) }
}

// Roll only on a GM action. Preview, persistence and confirmation reuse the stored values.
export function rollGmEnemyDamage(action: GmTacticalAction, extra = false, readFace?: (sides: number) => number, rules = gmActionConsequences(action)) {
  const die = rules.pool?.[0]
  if (!die) return
  const pool = extra ? { ...die, count: 1, damage: undefined } : die
  const { groups } = rollQuickDice([pool], readFace)
  const total = groups[0].dice.flat().reduce((sum, face) => sum + face, 0)
  return Math.max(0, gmCombatValue(total + (extra ? 0 : (die.damage?.fixed ?? 0) + (action.attackBonus ?? 0))))
}

export function prepareGmEnemyDamage(draft: GmResolutionDraft, action: GmTacticalAction, actor: GmEnemy,
  target: GmResolutionRecipient, previous?: GmResolutionDraft) {
  const review = gmResolutionPreview(draft, action, actor, target)
  if (!review.requiresDamageRoll || review.rules.average === undefined) return draft
  // Leave an intentionally cleared field empty for manual entry.
  const before = previous && gmResolutionPreview(previous, action, actor, target)
  const rawDamage = draft.rawDamage ?? (!before?.requiresDamageRoll ? review.rules.average : undefined)
  const weakRoll = draft.weakRoll ?? (review.damageDefense?.weak && !(before?.requiresDamageRoll && before.damageDefense?.weak)
    ? rollGmEnemyDamage(action, true, undefined, review.rules) : undefined)
  return { ...draft, rawDamage, weakRoll }
}

export function newGmResolution(action: GmTacticalAction, key: string): GmResolutionDraft {
  return { key, action: action.id, defense: 'save', modifier: 0, reduction: 0, special: '',
    registerRecharge: !!action.recharge }
}

export const gmCombatValue = (number: number) => Math.min(gmLimits.number, Math.max(-gmLimits.number, Math.trunc(number)))
