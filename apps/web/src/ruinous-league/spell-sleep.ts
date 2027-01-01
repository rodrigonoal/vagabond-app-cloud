import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmLimits, type GmEncounter, type GmEnemy } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'

export const sleepRounds = (enemy?: GmEnemy) =>
  enemy?.effects?.find(effect => effect.name === 'sleep' && effect.condition === 'unconscious')?.remaining ?? 0

export function wakeSleeper(enemy: GmEnemy) {
  const sleep = enemy.effects?.find(effect => effect.name === 'sleep' && effect.condition === 'unconscious')
  return sleep ? gmFinishEffect(enemy, sleep, undefined, true) : enemy
}

export function sleepTarget(enemy?: GmEnemy) {
  const profile = gmReferenceProfileById.get(enemy?.profileId ?? '')
  if (!enemy?.hp || !profile?.hd) return 'unknown'
  if (enemy.conditions.includes('unconscious')) return 'asleep'
  if (enemy.raisedBy || profile.types.includes('Undead')) return 'undead'
  const recipient = { type: 'creature' as const, id: enemy.id, name: enemy.name, participant: enemy }
  if (gmRecipientImmune(recipient, 'charmed') || gmRecipientImmune(recipient, 'unconscious')) return 'immune'
  if ((enemy.effects?.length ?? 0) >= gmLimits.counters) return 'full'
  return profile.hd
}

// The player nominates targets in order. A non-critical Cast can still
// affect the ones that fit. Never spend the HD budget on a blocked target.
export function planSleep(board: GmEncounter, ids: number[], level: number) {
  const limit = 1 + level
  const critical = 1 + 2 * level
  const targets = ids.map(id => ({ id, hd: sleepTarget(board.enemies.find(enemy => enemy.id === id)) }))
  const blocked = targets.find(target => typeof target.hd !== 'number')
  const total = targets.reduce((sum, { hd }) => sum + (typeof hd === 'number' ? hd : 0), 0)
  const affected = (doubled: boolean, reached = ids) => {
    let remaining = doubled ? critical : limit
    return targets.flatMap(({ id, hd }) => {
      if (!reached.includes(id) || typeof hd !== 'number' || hd > remaining) return []
      remaining -= hd
      return [id]
    })
  }
  return { limit, critical, total, blocked, valid: !blocked && total > 0 && total <= critical, affected }
}
