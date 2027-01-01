import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import { rangeLimits } from '@vagabond/domain/gear'
import type { GmCondition, GmEnemy, GmToken } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'

// Detection never grants line of effect. Attack and area geometry still check walls.
export function detectingSense(enemy: Pick<GmEnemy, 'profileId' | 'conditions' | 'effects'>, actor: GmToken, target: GmToken) {
  const senses = gmReferenceProfileById.get(enemy.profileId ?? '')?.stats.Senses
  if (!senses) return
  const distance = gmActionDistance(actor, target)
  return senses.split(',').find((entry) => {
    const sense = entry.trim()
    const feet = sense.match(/(\d+)'/)
    if (feet && distance > Number(feet[1]) || sense.includes('(Near)') && distance > rangeLimits.near) return false
    if (sense === 'Blindsight') return true
    if (sense === 'Echolocation') return !enemy.effects?.some(e =>
      e.name === 'thunderstone' || e.name === 'mute-focus' || e.name.startsWith('mute:') || e.name.startsWith('continual:mute:'))
    if (sense === 'Allsight') return !enemy.conditions.includes('blinded')
    if (sense.startsWith('Telepathy')) return target.heroId !== undefined
    return sense.startsWith('Seismicsense') && [actor, target].every(({ movementMode }) => !movementMode || movementMode === 'walk')
  })?.trim()
}

export const leagueSensesInvisible = (...args: Parameters<typeof detectingSense>) => !!detectingSense(...args)

export function leaguePerceived(enemy: GmEnemy, actor: GmToken, target: GmToken, conditions: readonly GmCondition[]) {
  return !enemy.conditions.includes('blinded') && !conditions.includes('invisible') || leagueSensesInvisible(enemy, actor, target)
}
