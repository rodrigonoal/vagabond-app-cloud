import type { GmEnemy } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'

export const sleepRounds = (enemy?: GmEnemy) =>
  enemy?.effects?.find(effect => effect.name === 'sleep' && effect.condition === 'unconscious')?.remaining ?? 0

export function wakeSleeper(enemy: GmEnemy) {
  const sleep = enemy.effects?.find(effect => effect.name === 'sleep' && effect.condition === 'unconscious')
  return sleep ? gmFinishEffect(enemy, sleep, undefined, true) : enemy
}
