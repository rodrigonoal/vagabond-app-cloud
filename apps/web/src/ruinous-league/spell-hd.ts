import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmLimits, type GmEncounter, type GmEnemy } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'

export type HitDiceSpell = 'sleep' | 'hold'
export const usesHitDice = (spell: unknown): spell is HitDiceSpell => spell === 'sleep' || spell === 'hold'

export function targetHitDice(spell: HitDiceSpell, enemy?: GmEnemy) {
  const profile = gmReferenceProfileById.get(enemy?.profileId ?? '')
  if (!enemy?.hp || !profile?.hd) return 'unknown'
  const recipient = { type: 'creature' as const, id: enemy.id, name: enemy.name, participant: enemy }
  if (spell === 'hold') {
    if (gmRecipientImmune(recipient, 'paralyzed')) return 'immune'
  } else {
    if (enemy.conditions.includes('unconscious')) return 'asleep'
    if (enemy.raisedBy || profile.types.includes('Undead')) return 'undead'
    if (gmRecipientImmune(recipient, 'charmed') || gmRecipientImmune(recipient, 'unconscious')) return 'immune'
  }
  if ((enemy.effects?.length ?? 0) >= gmLimits.counters) return 'full'
  return profile.hd
}

// The player nominates targets in order. A non-critical Cast can still
// affect the ones that fit. Never spend the HD budget on a blocked target.
export function planHitDice(spell: HitDiceSpell, board: GmEncounter, ids: number[], level: number, caster?: number) {
  // Widdershins adds one level only against the Witch's own Hex.
  const hex = board.hexes?.find(row => row.heroId === caster)?.enemyId
  const bonus = level >= 2 && hex && ids.includes(hex) ? 1 : 0
  const limit = 1 + level + bonus
  const critical = spell === 'sleep' ? 1 + 2 * (level + bonus) : limit
  const targets = ids.map(id => ({ id, hd: targetHitDice(spell, board.enemies.find(enemy => enemy.id === id)) }))
  const blocked = targets.find(target => typeof target.hd !== 'number')
  const total = targets.reduce((sum, { hd }) => sum + (typeof hd === 'number' ? hd : 0), 0)
  const affected = (doubled: boolean, reached = ids) => {
    let remaining = doubled ? critical : limit
    let extra = bonus * (doubled && spell === 'sleep' ? 2 : 1)
    return targets.flatMap(({ id, hd }) => {
      if (!reached.includes(id) || typeof hd !== 'number' || hd > remaining - (id === hex ? 0 : extra)) return []
      if (id === hex) extra -= Math.min(extra, hd)
      remaining -= hd
      return [id]
    })
  }
  return { limit, critical, total, blocked, valid: !blocked && total > 0 && total <= critical && affected(true).length === ids.length, affected }
}
