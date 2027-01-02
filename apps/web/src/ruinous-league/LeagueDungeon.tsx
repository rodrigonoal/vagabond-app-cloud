import type { ReactNode } from 'react'
import LeagueCombat from './LeagueCombat'
import LeagueExploration from './LeagueExploration'
import LeagueRoom from './LeagueMap'
import { leaveEncounter } from './expedition-xp'
import { returnFromDungeonDefeat, saveExplorationBattle, settleExplorationBattle } from './exploration'
import type { PartySave } from './party-save'

// Only local, persisted decisions can reveal an actor. A reload or a
// storage event in another tab supplies a different object.
const decisions = new WeakSet<PartySave>()

// Load both controllers together. The same GM scene stays mounted across a
// door, an encounter and its aftermath. Only the local action selection resets.
export default function LeagueDungeon({ party, commit, resume }: {
  resume?: ReactNode
  party: PartySave; commit: (party: PartySave) => boolean
}) {
  const room = party.exploration?.outside ? undefined : party.exploration
  const battle = party.battle
  function play(next: PartySave) {
    if (!commit(next)) return false
    decisions.add(next)
    return true
  }
  return <LeagueRoom resume={resume} compact={party.heroes.length <= 2} combat={!!battle} live={!!battle && decisions.has(party)}>
    {battle ? <LeagueCombat key={room?.current ?? 'road'} room={room} merchants={room?.merchants} battle={battle}
      save={(updated) => play(saveExplorationBattle(party, updated))}
      returnAtDawn={() => {
        const restored = returnFromDungeonDefeat(party)
        if (restored) commit(restored)
      }}
      leave={() => {
        const next = leaveEncounter(party)
        const settled = next && settleExplorationBattle(next, battle)
        if (settled) play(settled)
      }} />
      : room && <LeagueExploration key={room.current} exploration={room} party={party} save={play} />}
  </LeagueRoom>
}
