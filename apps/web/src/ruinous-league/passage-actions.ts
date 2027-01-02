import { deriveCharacter } from '@vagabond/domain/character'
import { handLoadout } from '@vagabond/domain/gear-actions'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { leagueDoorCanReach } from './doors'
import { advanceExploration, type leagueExploreMoves } from './exploration'
import type { PartyHero, PartySave } from './party-save'

// The movement search returns legal destinations in cost order. Keep the same
// blockers, visibility and occupied squares as a click on the shared GM board.
export function approachDoor(board: GmEncounter, actor: GmToken, door: GmToken, moves: ReturnType<typeof leagueExploreMoves>) {
  if (leagueDoorCanReach(board, actor, door)) return
  return moves.find(({ x, y }) => {
    const moved = { ...actor, x, y }
    return gmActionDistance(moved, door) <= rangeLimits.close && leagueDoorCanReach(board, moved, door)
  })
}

// In exploration all three commands are free. Only offer this as a single save
// if the exact same weapon, copy and grip can go back into the hero's hands.
export function openAndReequip(party: PartySave, member: PartyHero, door: number) {
  const { choices, id: hero } = member
  const held = handLoadout(choices, deriveCharacter(choices).gear).left
  if (held?.kind !== 'weapon' || held.hands !== 2) return
  const empty = advanceExploration(party, { kind: 'hand-change', hero, hand: 'left', item: '' })
  const opened = empty && advanceExploration(empty, { kind: 'door-open', hero, door })
  const ready = opened && advanceExploration(opened, { kind: 'hand-change', hero, hand: 'left', item: held.id })
  if (!ready) return
  const after = ready.heroes.find(h => h.id === hero)!.choices
  if (handLoadout(after, deriveCharacter(after).gear).left?.id !== held.id) return
  // Preserve even legacy loadouts with no explicit hand assignment. A free
  // open changes the room only, and never requires a second equipment write.
  return { weapon: held.line.item, party: { ...ready, heroes: party.heroes } }
}
