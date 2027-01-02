import { gmLimits, nextGmId, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import type { LeagueBattle } from './combat-round'

export function doomActive(battle: Pick<LeagueBattle, 'effects' | 'encounter'>, id: number) {
  return blocksHealing(battle.effects[id]) && !leagueHeroInAntimagic(battle.encounter, id)
}

export function enemyDoomed(board: LeagueBattle['encounter'], id: number) {
  return blocksHealing(board.enemies.find(enemy => enemy.id === id)?.effects) && !leagueEnemyInAntimagic(board, id)
}

function blocksHealing(effects?: GmTimedEffect[]) {
  return effects?.some(e => e.name === 'doom' || e.name === 'doom-focus' || e.name.startsWith('hex-doom:')) ?? false
}

// Each duration has its own owner. Removing Focus cannot release a round spell or Hex.
export function recordDoom(effects: GmTimedEffect[] = [], name: 'doom' | 'doom-focus' = 'doom'): GmTimedEffect[] {
  return effects.length >= gmLimits.counters || effects.some(e => e.name === name)
    ? effects : [...effects, { id: nextGmId(effects), name, timing: 'round', remaining: 1 }]
}
