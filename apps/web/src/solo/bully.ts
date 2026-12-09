import type { GmEncounter } from '@vagabond/domain/gm-table'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { CombatMovement } from './combat-movement'
import { creatureSize, gripDistance, liveCreatureGrip } from './combat-contact'

export const bullyWeaponId = (token: number) => 'bully-' + token

export function heldBullyCreature(board: GmEncounter, actor: number, movement?: CombatMovement, small = false) {
  const marker = linkedToken(board, { id: actor, type: 'hero' })
  const grip = marker && liveCreatureGrip(board, marker, movement)
  if (!marker || grip?.kind !== 'hero-grapple' || gripDistance(board, marker, grip.victim) > 1) return
  const enemy = board.enemies.find(enemy => enemy.id === grip.victim.enemyId && enemy.hp > 0)
  if (!enemy || creatureSize(board, grip.victim) > creatureSize(board, marker, small)) return
  return { marker: grip.victim, enemy }
}

export function validBullyGrip(board: GmEncounter, actor: number, token: number, movement?: CombatMovement) {
  const captive = heldBullyCreature(board, actor, movement)
  if (captive?.marker.id === token) return captive.enemy
}
