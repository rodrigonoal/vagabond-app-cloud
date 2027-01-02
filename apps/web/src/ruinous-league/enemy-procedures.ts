import { itemById } from '@vagabond/domain/gear'
import { gmCreatureActions } from '@vagabond/domain/gm-action-range'
import type { GmSave, GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import type { GmResolutionDraft } from '@vagabond/domain/gm-resolution'
import type { QuickDieConfig } from '@vagabond/domain/quick-roll'
import type { GmEnemy } from '@vagabond/domain/gm-table'

export function leagueEnemyActions(enemy?: GmEnemy) {
  if (enemy?.conjured?.object) {
    const item = itemById.get(enemy.conjured.object.item)
    const weapon = item?.weapon
    if (item && weapon && !weapon.ammo) return [{
      id: 'animated', names: [item.name, item.original], kind: 'melee', header: item.original + ' [Melee Attack]',
      range: { feet: 5 }, save: 'reflex', procedure: weapon.die ? Math.floor(weapon.damage / 2) + ' (d' + weapon.damage + ')' : String(weapon.damage),
    } satisfies GmTacticalAction]
  }
  if (enemy?.conjured?.spell === 'animate' || enemy?.conjured?.spell === 'hand') return [{
    id: 'unarmed', names: ['Desarmado', 'Unarmed'], kind: 'melee', header: 'Unarmed [Melee Attack]',
    range: { feet: 5 }, save: 'reflex', procedure: '1',
  } satisfies GmTacticalAction]
  const actions = gmCreatureActions(enemy)
  // Keep the original melee action ID for a saved defense. Both dagger
  // attacks use one object. Once it breaks only an unarmed strike remains.
  if (enemy?.brokenWeapon && !enemy.morphed) {
    const melee = actions.find(a => a.kind === 'melee') ?? actions[0]
    if (melee) return [...actions.filter(a => a.id !== 'manual' && a.kind !== 'melee' && a.kind !== 'ranged'), {
      id: melee.id, names: ['Desarmado', 'Unarmed'], kind: 'melee', header: 'Unarmed [Melee Attack]',
      range: { feet: 5 }, save: 'reflex', procedure: '1',
    } satisfies GmTacticalAction]
  }
  if (enemy?.profileId === 'dog') {
    return actions.map(action => action.names[1] === 'Bite'
      ? { ...action, procedure: enemy.variant ? '2 (d4)' : '1' } : action)
  }
  if (enemy?.profileId === 'basilisk') {
    // Sight, with no printed distance limit. Facing and obstructions are checked in enemy-turn.
    return actions.map(action => action.names[1] === 'Gaze' ? { ...action, range: { feet: null } } : action)
  }
  if (enemy?.profileId === 'dragon-turtle') {
    // Burning is part of the failed Save, as for other damage-with-condition strikes.
    return actions.map((action) => action.names[1] === 'Steam Breath'
      ? { ...action, procedure: action.procedure?.replace(', and Burning (Cd6) if failed', ' and Burning (Cd6)') } : action)
  }
  if (enemy?.split && enemy.profileId === 'ochre-jelly') {
    return actions.map((action) => action.names[1] === 'Pseudopod' ? { ...action, procedure: '3 (d6)' } : action)
  }
  if (enemy?.profileId === 'skeleton') {
    return actions.map((action) => action.names[1] === 'Weapon'
      ? { ...action, procedure: action.procedure?.replace(/ or \(by Weapon\)$/i, '') } : action)
  }
  if (enemy?.morphed || enemy?.conjured?.spell === 'beast') return actions.map(action => beastProcedure(enemy.profileId, action))
  return actions
}

function beastProcedure(id: string | undefined, action: GmTacticalAction): GmTacticalAction {
  const name = action.names[1]
  if (id === 'snake-giant-constrictor' && name === 'Constrict')
    return { ...action, kind: 'melee', save: 'fortitude', range: { feet: 5 } }
  if (id === 'weasel-giant' && name === 'Drain')
    return { ...action, range: { feet: 5 }, alwaysHits: true }
  if (id === 'electric-eel' && name === 'Bite')
    return { ...action, kind: 'melee', range: { feet: 5 } }
  if (id === 'centipede-giant' && name === 'Bite')
    return { ...action, procedure: 'Pass [Endure] or become Sickened (Cd4)' }
  if (id === 'scorpion-giant' && name === 'Sting')
    return { ...action, procedure: '2 (d4) and pass [Endure] or gain 1 Fatigue' }
  if (id === 'rat' && name === 'Bite')
    return { ...action, procedure: 'Sickened (Cd6 Days)', attackBonus: 1 }
  if (id?.startsWith('spider-giant-') && name === 'Bite' && action.procedure?.includes('Fatigue each Round'))
    return { ...action, procedure: action.procedure.split(' and pass')[0] + ' and pass [Endure] or become Sickened (Cd4)' }
  return action
}

// Text here is the original English procedure from the GM catalog. Match
// only clauses for which the League also implements the secondary effect.
export function beastRestraint(action: GmTacticalAction) {
  const text = action.procedure ?? ''
  if (text.endsWith("if its the second of this Being's Claw to hit it this Turn")) return 'two-claws'
  if (text.includes('if the Target is its size or smaller')) return 'up-to-size'
  if (text.includes('Restrained if it is smaller. This always hits')) return 'smaller'
  if (text.endsWith('Restrained if Medium or smaller')) return 'medium'
  if (text === 'Restrained and pulled Close') return 'tongue'
  if (/^(?:\d+ \(\d*d\d+\) and )?Restrained[.]?$/.test(text)) return 'any'
}

export function beastStrikeEffect(action: GmTacticalAction) {
  switch (action.procedure) {
    case '7 (2d6), half on pass and not a Crit.': return 'gas'
    case '7 (2d6), Paralyzed (Cd4) if failed by 5 or more.': return 'shock'
    case '0 and, if failed by 5 or more, Blinded': return 'spit'
    case '2 (d4) healing this Being for the damage': return 'drain'
    case 'Pass [Endure] or become Sickened (Cd4)': return 'paralysis'
    case '2 (d4) and pass [Endure] or gain 1 Fatigue': return 'sting'
  }
}

export type ComboFollowThrough = {
  first: string; second: string; firstHit?: true
  followUp: { key: string; triggered?: true } | { dice: QuickDieConfig[] } | { restrain: true }
}

const simpleDamage = /^\d+\s*\(\d*d\d+!?(?:\s*[+-]\s*\d+)?\)(?:\s+(?:Acid|Blunt|Cold|Fire|Magic|Pierce|Poison|Shock|Slash)(?: damage)?)?[.!]?$/i
const damageWithCondition = /^\d+\s*\(\d*d\d+!?(?:\s*[+-]\s*\d+)?\)\s+and (?:pass \[(?:Endure|Reflex|Will)\] or (?:become |be )?)?\w+(?: \(Cd\d+(?: (?:days?|hours?|minutes?|shifts?|scenes?))?\))?[.!]?$/i
const timedCondition = /^(?:Confused|Berserk) \(Cd\d+\)[.!]?$/i
const damageVariant = /^\d+\s*\(\d*d\d+!?\)(?:, or (\d+\s*\(\d*d\d+!?\)) if failed (?:on|as) a 1| plus (\d+\s*\(\d*d\d+!?\)) if failed by (\d+) or more)[.!]?$/i
const alternateCountdown = /\((Cd\d+), or (Cd\d+) if failed (?:as|on) a 1\)([.!]?)$/i
const fatigueClause = /^(?:(.+?)\s+and\s+\+?)?(\d+\s*\(\d*d\d+(?:\s*[+-]\s*\d+)?\))\s+Fatigue[.!]?$/i
const damagingSickness = /^\d+\s*\(\d*d\d+!?(?:\s*[+-]\s*\d+)?\)\s+and\s+(?:pass \[(?:Endure|Reflex|Will)\] or (?:become |be )?)?Sickened\s*\(Cd\d+ (?:damage|dmg)(?: each (round|minute))?\)[.!]?$/i
export const leagueSmallerTargetRestraint = (action: GmTacticalAction) =>
  /^\d+\s*\(\d*d\d+\) and Restrained if (?:it is )?smaller[.!]?$/i.test(action.procedure ?? '')
export const leagueCorrodingStrike = (action: GmTacticalAction) =>
  /^\d+\s*\(\d*d\d+\) and Corroding[.!]?$/i.test(action.procedure ?? '')
export const leagueWebShot = (action: GmTacticalAction) =>
  action.names[1] === 'Web Shot' && /^Restrained by Webs[.!]?$/i.test(action.procedure ?? '')
export const leagueSpiderBite = (action?: GmTacticalAction) => action?.names[1] === 'Bite'
  && /^4 \(d8\) and pass \[Endure\] against Sickened or take another 4 \(d8\) damage and be Sickened \(Cd8, Paralyzed\)[.!]?$/i.test(action.procedure ?? '')
export const leagueRustTouch = (action?: GmTacticalAction) =>
  action?.kind === 'cast' && action.range?.feet != null && /^Rust Touch[.!]?$/i.test(action.procedure ?? '')
export const leagueEngulf = (action: GmTacticalAction) =>
  action.names[1] === 'Engulf' && action.procedure === 'Restrained'
export const leagueStoneCurse = (action: GmTacticalAction) =>
  !!action.procedure?.endsWith('Cursed (Continual, turned to stone)')
const stoneStatue = /^Transformed into a stone statue \((Cd\d+)\)[.!]?$/i
export const leaguePetrifyingStrike = (action: GmTacticalAction) =>
  !!action.save && stoneStatue.test(action.procedure ?? '')

export function leagueSicknessInterval(action: GmTacticalAction): 1 | 6 | undefined {
  const clause = damagingSickness.exec(action.procedure ?? '')
  if (clause) return clause[1]?.toLowerCase() === 'minute' ? 6 : 1
}

const venomousSnakes = new Set(['snake-cobra', 'snake-pit-viper', 'snake-giant-poisonous'])

export function leagueSicknessIsPoison(action: GmTacticalAction, profile?: string): true | undefined {
  if (gmActionConsequences(action).damageType === 'poison' || /\b(?:Poison|Venom)\b/i.test(action.names[1])
    || profile && venomousSnakes.has(profile) && action.names[1] === 'Bite') return true
}

export function leagueStrikeFatigue(action: GmTacticalAction) {
  const parsed = fatigueClause.exec(action.procedure ?? '')
  if (!parsed) return
  const [, damage, fatigue] = parsed
  if (damage && !simpleDamage.test(damage)) return
  const pool = gmActionConsequences({ ...action, procedure: fatigue }).pool
  return pool && { pool, damage }
}

export function leagueStrikeProcedure(action: GmTacticalAction, draft?: GmResolutionDraft) {
  // Engulf has a source-bound restraint. Avoid also recording a permanent, unowned condition.
  if (leagueEngulf(action)) return { ...action, procedure: undefined }
  if (leagueSpiderBite(action)) return { ...action, procedure: '4 (d8) and pass [Endure] or be Sickened (Cd8)' }
  const fatigue = leagueStrikeFatigue(action)
  if (fatigue) return { ...action, procedure: fatigue.damage }
  const procedure = action.procedure
  const petrification = procedure?.match(stoneStatue)
  if (petrification) return { ...action, procedure: `Incapacitated (${petrification[1]})` }
  const matches = procedure?.match(alternateCountdown)
  if (!procedure || !matches) return action
  const [, normal, alternate, punctuation] = matches
  const countdown = draft?.outcome === 'fail' && draft.roll === 1 ? alternate : normal
  return { ...action, procedure: procedure.replace(alternateCountdown, '(' + countdown + ')' + punctuation) }
}

function conditionalDamage(action: GmTacticalAction) {
  const parsed = damageVariant.exec(action.procedure ?? '')
  if (!parsed) return
  const [, replacement, extra, margin] = parsed
  const dice = gmActionConsequences({ ...action, procedure: replacement ?? extra }).pool
  if (dice) return { dice, replacement: !!replacement, margin: Number(margin) }
}

export function fixedStrikeDamage(action: GmTacticalAction) {
  if (action.procedure === 'Sickened (Cd6 Days)' && action.attackBonus === 1) return 1
  const match = action.procedure?.match(/^(\d+)(?:[.!]?| and (?:pass \[Endure\] or become )?Sickened \(Cd6 days\)[.!]?)$/i)
  if (match && (action.kind === 'melee' || action.kind === 'ranged')) return Number(match[1])
}

export function leagueSupportsStrike(action: GmTacticalAction) {
  if (beastRestraint(action) || beastStrikeEffect(action) || fixedStrikeDamage(action) !== undefined || leagueEngulf(action) || leagueStoneCurse(action)) return true
  if (leagueRustTouch(action) || leagueStrikeFatigue(action) || leaguePetrifyingStrike(action) || leagueWebShot(action)) return true
  action = leagueStrikeProcedure(action)
  const procedure = action.procedure ?? ''
  const rules = gmActionConsequences(action)
  if (action.save && rules.duration !== undefined && timedCondition.test(procedure)) return true
  return !!rules.pool && (simpleDamage.test(procedure) || !!conditionalDamage(action) || leagueSmallerTargetRestraint(action) || leagueCorrodingStrike(action)
    || leagueSicknessInterval(action) !== undefined && rules.condition === 'sickened' && rules.duration !== undefined
    || damageWithCondition.test(procedure) && !!rules.condition && rules.condition !== 'suffocating'
      && (rules.condition !== 'burning' || rules.timing === 'round' && rules.duration !== undefined)
      && (rules.secondary !== undefined || rules.duration !== undefined))
}

const saveByLabel = { endure: 'fortitude', reflex: 'reflex', will: 'will' } as const

export function leagueSaveChoices(action: GmTacticalAction): readonly GmSave[] {
  const clause = /\|\s*((?:Endure|Reflex|Will)(?:\s+or\s+(?:Endure|Reflex|Will))+)[^\S\r\n]*\]/i.exec(action.header ?? '')?.[1]
  if (!clause || !action.save) return []
  return [...new Set(clause.toLowerCase().split(/\s+or\s+/).map((label) => saveByLabel[label as keyof typeof saveByLabel]))]
}

export const leagueSupportsAreaStrike = (action: GmTacticalAction) =>
  !!action.save && leagueSupportsStrike(action) && !conditionalDamage(action)
  && !/1\/2\s*(?:dmg|damage)\s+on\s+pass/i.test(action.header ?? '')

export const leagueDailyLimit = (action: GmTacticalAction) => Number(/\b(\d+)\s*\/\s*Day\b/i.exec(action.header ?? '')?.[1] ?? Infinity)

export function leagueStrikeDice(action: GmTacticalAction, draft: GmResolutionDraft, base: QuickDieConfig[], combo?: ComboFollowThrough) {
  const variant = conditionalDamage(action)
  const failedBy = draft.difficulty === undefined || draft.roll === undefined ? 0 : draft.difficulty - draft.roll - draft.modifier
  const conditional = variant && draft.outcome === 'fail' && (variant.replacement ? draft.roll === 1 : failedBy >= variant.margin)
  const configured = !conditional ? base : variant.replacement ? variant.dice : [...base, ...variant.dice]
  return combo?.firstHit && combo.second === draft.key && 'dice' in combo.followUp && leagueStrikeHit(draft, draft.outcome)
    ? [...configured, ...combo.followUp.dice] : configured
}

export const leagueStrikeHit = (draft: GmResolutionDraft, outcome: GmResolutionDraft['outcome']) =>
  draft.defense === 'guard' || outcome === 'fail'

const automaticFollowUp = /^If both ([\w '-]+) hit the same Target, the ([\w '-]+) can automatically hit the Target[.!]?$/i
const damageFollowUp = /^If both ([\w '-]+) hit, it takes an extra (\d+\s*\(\d*d\d+!?\))[.!]?$/i
const actionName = (name: string) => name.trim().toLowerCase().replace(/s$/, '')

export function leagueComboRule(gambit: GmTacticalAction, actions: readonly GmTacticalAction[], drafts: readonly GmResolutionDraft[]) {
  if (gambit.kind !== 'combo') return {}
  if (drafts.length === 3 && actions.some(a => a.id === drafts[0].action && beastRestraint(a) === 'two-claws'))
    return { combo: { first: drafts[0].key, second: drafts[1].key, followUp: { restrain: true } } satisfies ComboFollowThrough }
  const procedure = gambit.procedure ?? ''
  const separator = procedure.search(/[.!?]\s+\S/)
  if (separator < 0) return {}
  const suffix = procedure.slice(separator + 1).trim()
  const automatic = automaticFollowUp.exec(suffix)
  const extra = damageFollowUp.exec(suffix)
  const restrain = /^If both (Claws) hit, the Target is Restrained[.!]?$/i.exec(suffix)
  const label = automatic?.[1] ?? extra?.[1] ?? restrain?.[1]
  if (!label) return
  const trigger = actions.find(({ names }) => actionName(names[1]) === actionName(label))
  const hits = drafts.filter(({ action }) => action === trigger?.id)
  if (hits.length !== 2) return
  const [first, second] = hits
  if (restrain) return { combo: { first: first.key, second: second.key, followUp: { restrain: true } } satisfies ComboFollowThrough }
  if (automatic) {
    const tailName = actionName(automatic[2])
    const tail = actions.find(({ names }) => actionName(names[1]) === tailName)
    const final = drafts.slice(drafts.indexOf(second) + 1).find(({ action }) => action === tail?.id)
    if (final) return { combo: { first: first.key, second: second.key, followUp: { key: final.key } } satisfies ComboFollowThrough }
    return
  }
  const dice = gmActionConsequences({ ...gambit, procedure: extra![2] }).pool
  return dice && { combo: { first: first.key, second: second.key, followUp: { dice } } satisfies ComboFollowThrough }
}
