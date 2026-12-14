import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmImmobile } from './gm-movement'
import { gmCountdownFaces, gmLimits, nextGmId } from './gm-table'
import type { GmCondition, GmCountdownFace, GmEffectTiming, GmEncounter, GmEnemy, GmHero, GmMoraleRecord, GmTimedEffect } from './gm-table'

export function gmCountdownFace(value?: number | string | null) {
  return gmCountdownFaces.find((size) => size === (typeof value === 'string' ? Number(value.replace(/^Cd/i, '')) : value))
}

export function gmStepCountdown(die: GmCountdownFace, face: number) {
  if (!Number.isInteger(face) || face < 1 || face > die) return die
  return face === 1 ? gmCountdownFaces[gmCountdownFaces.indexOf(die) - 1] : die
}

export function gmAddTimedCondition<T extends GmHero | GmEnemy>(entity: T, condition: GmCondition, die: GmCountdownFace, timing: GmEffectTiming): T {
  const effects = entity.effects ?? []
  if (effects.length >= gmLimits.counters) return entity
  const endsCondition = !entity.conditions.includes(condition) || effects.some((entry) => entry.condition === condition && entry.endsCondition
    || condition === 'paralyzed' && entry.sicknessDamage?.paralysis === true)
  return { ...entity, effects: [...effects, { id: nextGmId(effects), condition, name: '', die, timing, endsCondition }] }
}

export function gmFinishEffect<T extends GmHero | GmEnemy>(entity: T, effect: GmTimedEffect, face?: number, expire = false): T {
  if (!entity.effects?.includes(effect)) return entity
  if (!expire && effect.die !== undefined && (!Number.isInteger(face) || face! < 1 || face! > effect.die)) return entity
  const die = effect.die !== undefined && face !== undefined ? gmStepCountdown(effect.die, face) : effect.die
  const remaining = effect.remaining === undefined ? undefined : effect.remaining - 1
  const ended = expire || effect.die !== undefined && die === undefined || remaining === 0
  const effects = ended ? entity.effects.filter((entry) => entry !== effect)
    : entity.effects.map((entry) => entry === effect ? { ...effect, die, remaining, lastRoll: face } : entry)
  const conditions = ended ? entity.conditions.filter((condition) => {
    const paralysis = condition === 'paralyzed'
    const ends = condition === effect.condition && effect.endsCondition || paralysis && effect.sicknessDamage?.paralysis === true
    return !ends || effects.some((other) => other.condition === condition || paralysis && other.sicknessDamage?.paralysis !== undefined)
  }) : entity.conditions
  return { ...entity, effects, conditions }
}

export const gmTacticalConditions = <T extends GmHero | GmEnemy>(entity: T, conditions: GmCondition[]): T => ({
  ...entity, conditions, effects: entity.effects?.filter((effect) => !effect.condition || conditions.includes(effect.condition)),
})

export function gmMoraleStatus(encounter: GmEncounter, enemy: GmEnemy, damageFree: boolean) {
  const group = enemy.group ?? ''
  const prior = encounter.moraleRecords?.find((record) => record.group === group)
  const members = encounter.enemies.filter((entry) => entry.kind !== 'npc' && (entry.group ?? '') === group)
  const standing = members.filter((entry) => entry.hp > 0 && !gmImmobile(entry.conditions))
  const eligible = standing.filter((entry) => entry.morale !== null && !entry.conditions.includes('berserk'))
  const target = eligible.length ? Math.max(...eligible.map((entry) => entry.morale!)) : undefined
  const leader = members.filter((entry) => entry.moraleLeader || /\bLeadership:/.test(gmReferenceProfileById.get(entry.profileId ?? '')?.actions.join(' ') ?? ''))
  const guaranteed = leader.find((entry) => standing.includes(entry) && !entry.conditions.includes('invisible') &&
    /\bLeadership:/.test(gmReferenceProfileById.get(entry.profileId ?? '')?.actions.join(' ') ?? ''))
  const candidates = [
    ...(members.some((entry) => entry.hp === 0) ? [{ id: 'first-fall', reason: 'first-fall' as const }] : []),
    ...members.filter((entry) => entry.hp > 0 && entry.hp * 2 < entry.maxHp)
      .map((entry) => ({ id: `half-hp-${entry.id}`, reason: 'half-hp' as const, name: entry.name })),
    ...(members.length - standing.length >= Math.ceil(members.length / 2) ? [{ id: 'half-disabled', reason: 'half-disabled' as const }] : []),
    ...leader.filter((entry) => entry.hp === 0).map((entry) => ({ id: `leader-${entry.id}`, reason: 'leader' as const, name: entry.name })),
    ...(damageFree ? [{ id: `damage-free-${encounter.time.round}`, reason: 'damage-free' as const }] : []),
  ]
  const triggers = candidates.filter(({ id }) => !prior?.checked.includes(id))
  return { group, prior, target, triggers, guaranteed }
}

export function gmRecordMorale(encounter: GmEncounter, enemy: GmEnemy, damageFree: boolean, roll?: number) {
  const { group, prior, target, triggers, guaranteed } = gmMoraleStatus(encounter, enemy, damageFree)
  if (!triggers.length || target === undefined || (prior?.passes ?? 0) >= 3 ||
    (roll === undefined ? !guaranteed : !Number.isInteger(roll) || roll < 2 || roll > 12)) return encounter
  const passed = roll === undefined || roll <= target
  const checked = [...prior?.checked ?? [], ...triggers.map(({ id }) => id)].filter((id) =>
    !id.startsWith('damage-free-') || id === `damage-free-${encounter.time.round}`)
  const record: GmMoraleRecord = { group, checked, passes: (prior?.passes ?? 0) + Number(passed),
    last: { ...(roll === undefined ? { leader: guaranteed?.name } : { roll }), passed, target, round: encounter.time.round } }
  const records = encounter.moraleRecords ?? []
  return { ...encounter, moraleRecords: [...records.filter((entry) => entry.group !== group).slice(1 - gmLimits.enemies), record] }
}
