import { gmTokenSide } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, nextGmId, type GmEnemy } from '@vagabond/domain/gm-table'
import { leagueEnemyInAntimagic } from './enemy-antimagic'
import type { LeagueBattle } from './combat-round'

export const nativeSpeaker = (enemy: GmEnemy) =>
  ['goblin', 'bugbear', 'ogre', 'archer'].includes(enemy.profileId ?? '')

export function grantSpeech(enemy: GmEnemy, caster: number, focus: boolean): GmEnemy {
  const effects = enemy.effects ?? []
  const name = 'speak:' + caster
  return { ...enemy, ...(!nativeSpeaker(enemy) && { grantedSpeech: true as const }),
    ...(!focus && effects.length < gmLimits.counters && !effects.some(e => e.name === name)
      && { effects: [...effects, { id: nextGmId(effects), name, timing: 'round', remaining: 1 }] }) }
}

function speaksTo(state: LeagueBattle, enemy: GmEnemy, id: number) {
  return !leagueEnemyInAntimagic(state.encounter, enemy.id) &&
    (enemy.effects?.some(e => e.name === 'speak:' + id) ||
      state.focus?.[id]?.some(f => f.spell === 'speak' && f.enemies.includes(enemy.id) && f.paidThrough === state.encounter.time.round))
}

// A peaceful passage settles the whole encounter. A single creature
// cannot answer for unrelated enemies or the Dungeonheart.
export function understandsOpposition(state: LeagueBattle, hero: number) {
  const foes = state.encounter.enemies.filter(e => {
    const marker = linkedToken(state.encounter, { type: 'creature', id: e.id })
    return e.hp && marker && gmTokenSide(marker) === 'opposition'
  })
  return foes.length > 0 && foes.every(e => e.profileId !== 'dungeonheart' && !e.conditions.includes('unconscious')
    && !e.conditions.includes('berserk') && (nativeSpeaker(e) || speaksTo(state, e, hero)))
}
