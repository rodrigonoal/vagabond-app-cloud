import { gmLimits, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmCondition, GmEncounter, GmEnemy, GmSpellDuration, GmTimedEffect, GmToken } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import type { Decisions } from '@vagabond/domain/choices'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { FocusSpell } from './spell-focus'

export type SpellCondition = 'dazed' | 'paralyzed' | 'unconscious' | 'blinded' | 'confused' | 'charmed' | 'invisible' | 'frightened' | 'berserk' | 'restrained'
export type HeroSpellCondition = { actor: number; token: number; condition: SpellCondition; duration: GmSpellDuration; outsideArea?: true; web?: number; grip?: number }
export type TempoDirection = 'faster' | 'slower'
export const isTempoDirection = (value: unknown): value is TempoDirection => value === 'faster' || value === 'slower'
export type ObjectHold = { token: number; duration: GmSpellDuration; outsideArea?: true }
export type ObjectTint = ObjectHold & { color: GmToken['color'] }
export type SpellProtection = ObjectHold & { spell: 'cure' | 'hymn' }

export function protectedConditions(protections: readonly SpellProtection[] | undefined, token?: number) {
  return new Set(protections?.flatMap(protection => protection.token === token && !protection.outsideArea
    ? cleansedConditions(protection.spell) ?? [] : []))
}

export function recordSpellProtections(protections: SpellProtection[] | undefined, spell: string, duration: GmSpellDuration, tokens: readonly number[]) {
  if ((spell !== 'cure' && spell !== 'hymn') || !tokens.length) return protections
  const added = tokens.filter(token => !protections?.some(protection => protection.token === token && protection.duration.key === duration.key))
    .map((token): SpellProtection => ({ token, spell, duration }))
  return added.length ? [...protections ?? [], ...added] : protections
}

export function applyCreatureProtections(board: GmEncounter, protections?: readonly SpellProtection[]) {
  if (!protections?.length) return board
  const enemies = board.enemies.map(enemy => {
    const marker = board.tokens.find(token => token.enemyId === enemy.id)
    const immune = protectedConditions(protections, marker?.id)
    return removeEnemyConditions(enemy, immune)
  })
  return enemies.some((enemy, index) => enemy !== board.enemies[index]) ? { ...board, enemies } : board
}

export const debuffCondition = (spell: string): SpellCondition | undefined =>
  spell === 'color' ? 'blinded' : spell === 'confuse' ? 'confused'
    : spell === 'charm' ? 'charmed' : spell === 'fade' ? 'invisible'
      : spell === 'fear' ? 'frightened' : spell === 'apoplex' ? 'berserk' : undefined

const removedBySpell: Record<string, readonly GmCondition[]> = {
  cure: ['blinded', 'sickened'],
  hymn: ['berserk', 'charmed', 'confused', 'frightened'],
}
export const cleansedConditions = (spell: string) => Object.hasOwn(removedBySpell, spell) ? removedBySpell[spell] : undefined

export function spellCheckHinder(conditions?: readonly string[]) {
  return Number(!!conditions?.includes('blinded')) + Number(!!conditions?.includes('confused'))
}

export function holdCriticalDuration(board: GmEncounter, key: string): GmSpellDuration {
  const round = board.time.round
  return { key, round, lastRound: Math.min(gmLimits.number, round + 5) }
}

export function spellConditionActive(duration: GmSpellDuration, round: number, focus: readonly FocusSpell[] = []) {
  return duration.focus ? focus.some(spell => spell.key === duration.focus)
    : round >= duration.round && (duration.continual || round <= (duration.lastRound ?? duration.round))
}

export function enemyCanReceiveShockCondition(enemy: GmEnemy, condition: SpellCondition) {
  const immune = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats.Immune ?? ''
  return !/\bShock\b/i.test(immune) && !enemyImmuneToCondition(enemy, condition)
}

export function enemyImmuneToCondition(enemy: GmEnemy, condition: GmCondition) {
  if (condition === 'frightened' && enemy.conditions.includes('berserk')) return true
  const profile = gmReferenceProfileById.get(enemy.profileId ?? '')
  if (profile?.id === 'cultist' && (condition === 'charmed' || condition === 'frightened')) return true
  const stats = profile?.stats
  const status = condition
  return new RegExp(`\\b${status}\\b`, 'i').test((stats?.Immune ?? '') + ' ' + (stats?.['Status Immunities'] ?? ''))
}

export function enemyHitDice(enemy: GmEnemy) {
  const id = enemy.profileId ?? ''
  const profile = gmReferenceProfileById.get(id)
  return gmCreatureById.get(id)?.hd ?? profile?.hd ?? undefined
}

export function spellTargetLevel(board: GmEncounter, token: GmToken, partyLevels: readonly (number | null)[]) {
  if (token.heroId !== undefined) return partyLevels[token.heroId - 1] ?? undefined
  const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
  return enemy && enemyHitDice(enemy)
}

export function canControlTarget(board: GmEncounter, token: GmToken, effectiveLevel: number, partyLevels: readonly (number | null)[]) {
  if (token.kind === 'object') return true
  const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
  return enemy ? canControlEnemy(enemy, effectiveLevel) : (spellTargetLevel(board, token, partyLevels) ?? Infinity) < effectiveLevel
}

export const canControlEnemy = (enemy: GmEnemy, effectiveLevel: number) =>
  (enemyHitDice(enemy) ?? Infinity) < effectiveLevel && !enemyImmuneToCondition(enemy, 'charmed')

export function sleepTargetTotal(board: GmEncounter, tokens: readonly GmToken[], levels: readonly (number | null)[]) {
  let total = 0
  for (const token of tokens) {
    if (token.kind === 'object' || board.enemies.some(enemy => enemy.id === token.enemyId && !enemy.hp)) continue
    const level = spellTargetLevel(board, token, levels)
    if (level === undefined) return
    total += level
  }
  return total
}

export const preventsSpellActions = (conditions: readonly SpellCondition[]) =>
  conditions.includes('paralyzed') || conditions.includes('unconscious')

export const forbidsOtherActions = (conditions: readonly string[]) =>
  conditions.includes('berserk') || conditions.some(condition => condition === 'paralyzed' || condition === 'unconscious')

export const isSleepEffect = (effect: GmTimedEffect) => effect.condition === 'unconscious' && !!effect.spell

export const breaksOnDamage = (condition: SpellCondition | GmCondition | undefined, duration?: GmSpellDuration) =>
  !!duration && (condition === 'unconscious' || condition === 'charmed' && duration.charmCaster !== undefined && !duration.control)

export function stopEnemySpellEffects(enemy: GmEnemy, keys: ReadonlySet<string>) {
  return (enemy.effects ?? []).reduce((value, effect) => effect.spell && keys.has(effect.spell.key)
    ? gmFinishEffect(value, effect, undefined, true) : value, enemy)
}

export function canCharmedEnemyAttack(enemy: GmEnemy, targetHero?: number) {
  if (!enemy.conditions.includes('charmed')) return true
  const charms = enemy.effects?.filter(effect => effect.condition === 'charmed' && !effect.spell?.outsideArea && effect.spell?.charmCaster !== undefined)
  return !!charms?.length && !charms.some(effect => effect.spell?.charmCaster === targetHero)
}

export function charmerOf(effects: readonly HeroSpellCondition[] | undefined, actor: number, targetHero: number) {
  return !!effects?.some(effect => effect.actor === actor && !effect.outsideArea && effect.duration.charmCaster === targetHero)
}

export function sleepingToken(board: GmEncounter, effects: readonly HeroSpellCondition[] | undefined, target: GmToken) {
  return target.heroId !== undefined
    ? !!effects?.some(effect => effect.token === target.id && effect.condition === 'unconscious' && !effect.outsideArea)
    : board.enemies.some(enemy => enemy.id === target.enemyId && enemy.hp > 0
      && enemy.conditions.includes('unconscious') && enemy.effects?.some(isSleepEffect))
}

export function applyEnemySpellCondition(board: GmEncounter, id: number, condition: SpellCondition, duration: GmSpellDuration, name: string) {
  return patchGmEnemy(board, id, enemy => {
    if (!enemy.hp || enemyImmuneToCondition(enemy, condition)) return enemy
    const effects = enemy.effects ?? []
    const previous = effects.find(effect => effect.spell?.key === duration.key)
    if (previous) return duration.continual && !previous.spell?.continual ? { ...enemy,
      effects: effects.map(effect => effect === previous ? { ...previous, spell: duration, timing: 'manual' } : effect) } : enemy
    if (effects.length >= gmLimits.counters) return enemy
    const existing = enemy.conditions.includes(condition)
    const endsCondition = !existing || effects.some(effect => effect.condition === condition && effect.endsCondition)
    return { ...enemy, conditions: existing ? enemy.conditions : [...enemy.conditions, condition], effects: [...effects, {
      id: nextGmId(effects), condition, name, timing: duration.focus || duration.continual ? 'manual' : 'round', endsCondition, spell: duration,
    }] }
  })
}

export function expireEnemySpellConditions(board: GmEncounter, focus?: readonly FocusSpell[], areas?: ReadonlyMap<string, ReadonlySet<number>>) {
  const enemies = board.enemies.map(enemy => {
    const updated = (enemy.effects ?? []).reduce((value, effect) => effect.spell && !spellConditionActive(effect.spell, board.time.round, focus)
      ? gmFinishEffect(value, effect, undefined, true) : value, enemy)
    if (!areas?.size) return updated
    const effects = updated.effects?.filter(effect => effect.spell && effect.condition) ?? []
    if (!effects.some(effect => effect.spell?.focus && areas.has(effect.spell.focus))) return updated
    const token = board.tokens.find(marker => marker.enemyId === enemy.id)?.id
    const active = new Set(effects.filter(effect => !outsideSpellArea(effect.spell!, token, areas)).map(effect => effect.condition))
    const managed = new Set(effects.filter(effect => effect.endsCondition).map(effect => effect.condition))
    const conditions = updated.conditions.filter(condition => !managed.has(condition) || active.has(condition)
      || updated.effects?.some(effect => !effect.spell && effect.condition === condition))
    for (const condition of active) if (condition && !conditions.includes(condition)) conditions.push(condition)
    const timed = updated.effects?.map(effect => {
      if (!effect.spell?.focus || !areas.has(effect.spell.focus)) return effect
      const outside = outsideSpellArea(effect.spell, token, areas)
      return outside === !!effect.spell.outsideArea ? effect
        : { ...effect, spell: { ...effect.spell, outsideArea: outside ? true as const : undefined } }
    })
    return { ...updated, conditions, effects: timed }
  })
  return enemies.some((enemy, index) => enemy !== board.enemies[index]) ? { ...board, enemies } : board
}

export function outsideSpellArea(duration: GmSpellDuration, token: number | undefined, areas?: ReadonlyMap<string, ReadonlySet<number>>) {
  const area = duration.focus ? areas?.get(duration.focus) : undefined
  return !!area && (token === undefined || !area.has(token))
}

export function activeSpellTargets<T extends ObjectHold>(effects: T[] | undefined, round: number,
  focus: readonly FocusSpell[] | undefined, areas: ReadonlyMap<string, ReadonlySet<number>>) {
  if (!effects?.length) return effects
  const active = effects.filter(effect => spellConditionActive(effect.duration, round, focus)).map(effect => {
    const outside = outsideSpellArea(effect.duration, effect.token, areas)
    return outside === !!effect.outsideArea ? effect : { ...effect, outsideArea: outside ? true as const : undefined }
  })
  if (!active.length) return undefined
  return active.length === effects.length && active.every((effect, index) => effect === effects[index]) ? effects : active
}

export function heroSpellConditionIds(effects: readonly HeroSpellCondition[] | undefined, actor: number) {
  return [...new Set(effects?.filter(entry => entry.actor === actor && !entry.outsideArea).map(entry => entry.condition))]
}

export function withHeroSpellConditions(choices: Decisions, effects: readonly HeroSpellCondition[] | undefined, actor: number) {
  const conditions = choices.tracking?.conditions ?? []
  const added = heroSpellConditionIds(effects, actor).filter(id => !conditions.some(condition => condition.id === id))
  return added.length ? { ...choices, tracking: { ...choices.tracking,
    conditions: [...conditions, ...added.map(id => ({ id, note: '' }))] } } : choices
}

function removeEnemyConditions(enemy: GmEnemy, removed: ReadonlySet<GmCondition>) {
  const active = new Set(enemy.conditions.filter(condition => removed.has(condition)))
  if (!active.size) return enemy
  return { ...enemy, conditions: enemy.conditions.filter(condition => !active.has(condition)),
    effects: enemy.effects?.filter(effect => !effect.condition || !active.has(effect.condition)) }
}

export function cleanseEnemy(board: GmEncounter, enemy: number, removed: readonly GmCondition[]) {
  return patchGmEnemy(board, enemy, value => removeEnemyConditions(value, new Set(removed)))
}
