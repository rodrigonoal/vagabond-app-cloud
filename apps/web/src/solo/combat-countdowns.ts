import type { GmCountdownFace, GmEncounter, GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'

const automaticDie = (effect: GmTimedEffect): effect is GmTimedEffect & { die: GmCountdownFace } =>
  effect.autoRound === true && effect.die !== undefined

export function battleRoundDice(before: GmEncounter | undefined, after: GmEncounter) {
  if (!before || after.time.round <= before.time.round) return []
  return after.enemies.flatMap(enemy => enemy.hp ? (enemy.effects ?? []).filter(automaticDie).map(effect => effect.die) : [])
}

export function applyBattleRoundCountdowns(before: GmEncounter | undefined, after: GmEncounter, faces: readonly number[]) {
  const dice = battleRoundDice(before, after)
  if (dice.length !== faces.length || !dice.every((die, index) => Number.isInteger(faces[index]) && faces[index]! >= 1 && faces[index]! <= die)) return
  if (!dice.length) return after
  if (after.time.round !== before!.time.round + 1) return
  let index = 0
  const enemies = after.enemies.map(enemy => {
    if (!enemy.hp) return enemy
    return (enemy.effects ?? []).filter(automaticDie).reduce((current, effect) => gmFinishEffect(current, effect, faces[index++]), enemy)
  })
  return { ...after, enemies }
}
