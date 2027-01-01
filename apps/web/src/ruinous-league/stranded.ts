import { advanceExplorationScene, explorationClockLimit } from './exploration-clock'
import type { PartySave } from './party-save'

// A living companion can still carry a statue home. A pending decision may
// also change the outcome, so never allow retirement during one.
export function strandedOutcome(party: PartySave) {
  const room = party.exploration
  if (party.distanceFromTown === 0 || party.road?.pending || party.battle
    || room?.check || room?.tracking || room?.pickpocket || room?.trap || room?.knock
    || party.heroes.some(hero => !hero.fallen && !hero.stoneCurse)) return
  if (room && !room.outside) {
    // When everyone is dead the normal dungeon defeat flow handles resurrection.
    if (room.collapse || !party.heroes.some(hero => !hero.fallen)) return
    if (!room.conclusion) return 'collapse'
  }
  return 'retire'
}

export function settleStrandedParty(party: PartySave): PartySave | undefined {
  const outcome = strandedOutcome(party)
  if (!outcome) return
  if (outcome === 'collapse') {
    // Resolve elapsed Scenes individually so sickness can still kill before collapse.
    let next = party
    for (let i = party.exploration!.progress ?? 0; i < explorationClockLimit; i++) {
      const room = next.exploration!
      next = advanceExplorationScene({ ...next, exploration: { ...room, scenes: room.scenes + 1 } }, 1, 'petrification')
      if (next.heroes.every(hero => hero.fallen)) break
    }
    const room = next.exploration!
    return room.collapse ? { ...next, exploration: { ...room,
      collapse: { ...room.collapse, from: party.exploration!.progress ?? 0 } } } : next
  }

  // This is a confirmed retirement, not an arrival. No treasure or XP is
  // credited to replacements. Keep the world, weather and pending shrine returns.
  const room = party.exploration
  return { ...party, distanceFromTown: 0, heroes: party.heroes.filter(hero => hero.dungeonDeathDawn !== undefined),
    exploration: room && { ...room, outside: true, tracks: undefined, tracksRoom: undefined },
    expedition: undefined, lastExpedition: undefined, lastDawn: undefined, lastRecovery: undefined, lastHands: undefined,
    lastRegeneration: undefined, lastSickness: undefined,
    road: party.road && { ...party.road, last: undefined, receipts: undefined } }
}
