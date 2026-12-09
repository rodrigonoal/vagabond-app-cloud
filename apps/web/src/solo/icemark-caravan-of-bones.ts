import { gmFootprintDistance } from '@vagabond/domain/gm-grid'
import { linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { Text } from './catalog'

export const skeletonWarriorProfile = 'skeleton-warrior-icemark'
export const skeletonWarriorName: Text = ['Guerreiro Esqueleto', 'Skeleton Warrior']

// Icemark p. 406. Bone Guard is positional and applies once regardless of formation size.
export function syncSkeletonGuard(board: GmEncounter): GmEncounter {
  if (!board.enemies.some(enemy => enemy.profileId === skeletonWarriorProfile)) return board
  const livingUndead = board.enemies.flatMap(enemy => {
    if (enemy.hp <= 0 || !enemy.undead && gmCreatureById.get(enemy.profileId ?? '')?.type !== 'Undead') return []
    const marker = linkedToken(board, { id: enemy.id, type: 'creature' })
    return marker ? [marker] : []
  })
  const hex = board.grid?.mode === 'hex'
  const enemies = board.enemies.map(enemy => {
    if (enemy.profileId !== skeletonWarriorProfile) return enemy
    const marker = livingUndead.find(token => token.enemyId === enemy.id)
    const guarded = !!marker && livingUndead.some(other => other !== marker && gmFootprintDistance(marker, other, hex) === 1)
    const armor = guarded ? 2 : 1
    return armor === enemy.armor ? enemy : { ...enemy, armor }
  })
  return enemies.some((enemy, index) => enemy !== board.enemies[index]) ? { ...board, enemies } : board
}
