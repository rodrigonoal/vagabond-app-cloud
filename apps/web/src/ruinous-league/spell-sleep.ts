import type { GmEnemy } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'

export const hexSleep = (enemy?: GmEnemy) => enemy?.effects?.some(e => e.name.startsWith('hex-sleep:'))

export const sleepRounds = (enemy?: GmEnemy) => hexSleep(enemy) ? Infinity :
  enemy?.effects?.find(effect => effect.name === 'sleep' && effect.condition === 'unconscious')?.remaining ?? 0

export function wakeSleeper(enemy: GmEnemy, elapsed = false) {
  for (const effect of enemy.effects ?? []) {
    if (effect.condition === 'unconscious' && (effect.name === 'sleep' || !elapsed && effect.name.startsWith('hex-sleep:')))
      enemy = gmFinishEffect(enemy, effect, undefined, true)
  }
  return enemy
}
