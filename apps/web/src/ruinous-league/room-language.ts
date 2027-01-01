import { itemById } from '@vagabond/domain/gear'
import { withTravelLabel } from './league-travel'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'

const objects = new Map([
  ['Fragmentos', 'Fragments'], ['Cascalho', 'Gravel'], ['Escada para o exterior', 'Stairs to the surface'], ['Linha de energia', 'Leyline'],
  ['Mercador', 'Merchant'], ['Mercadorias no chão', 'Abandoned wares'], ['Recipiente', 'Container'],
  ['Armadilha', 'Trap'], ['Água', 'Water'], ['Gelo', 'Ice'], ['Teia', 'Web'],
])

export function leagueEnemyName(enemy: GmEnemy | undefined, english: boolean, showId = false) {
  const profile = enemy?.profileId && gmEncounterCreatureById.get(enemy.profileId)
  if (!profile || !enemy) return enemy?.name
  if (enemy.morphed) return english ? profile.original : profile.name
  const role = enemy.goblinRole
  const base = profile.name + (role === 'mage' ? ' Mago' : role === 'warrior' ? ' Guerreiro' : '')
  const suffix = enemy.name.slice(base.length)
  if (!enemy.name.startsWith(base) || suffix && !/^ \d+$/.test(suffix)) return enemy.name
  // Encounter-generated ordinals can differ from the actual board ID on revisits.
  const label = english ? profile.original + (role === 'mage' ? ' Mage' : role === 'warrior' ? ' Warrior' : '') : base
  return showId ? label : label + suffix
}

// Localize the displayed board only. Preserve player names, custom fixtures and saved encounter identities.
export function leagueRoomLabels(room: GmEncounter, english: boolean, showId = false): GmEncounter {
  if (!english && !showId) return room
  const enemies = room.enemies.map(enemy => ({ ...enemy, name: leagueEnemyName(enemy, english, showId) ?? enemy.name }))
  const tokens = room.tokens.map(token => {
    if (token.heroId !== undefined) return token
    const name = token.enemyId === undefined ? english && (token.forged ? itemById.get(token.forged.item)?.original : objects.get(token.name)) : enemies.find(enemy => enemy.id === token.enemyId)?.name
    return name && name !== token.name ? withTravelLabel(token, name) : token
  })
  return { ...room, enemies, tokens }
}
