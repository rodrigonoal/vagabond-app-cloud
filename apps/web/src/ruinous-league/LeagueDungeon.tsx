import LeagueCombat from './LeagueCombat'
import LeagueExploration from './LeagueExploration'
import LeagueRoom from './LeagueMap'
import { leaveEncounter } from './expedition-xp'
import { returnFromDungeonDefeat, saveExplorationBattle, settleExplorationBattle } from './exploration'
import type { PartySave } from './party-save'

// Load both controllers together. The same GM scene stays mounted across a
// door, an encounter and its aftermath. Only the local action selection resets.
export default function LeagueDungeon({ party, commit, writeIssue }: {
  party: PartySave; commit: (party: PartySave) => boolean; writeIssue: boolean
}) {
  const room = party.exploration?.outside ? undefined : party.exploration
  const battle = party.battle
  return <LeagueRoom combat={!!battle}>
    {battle ? <LeagueCombat key={room?.current ?? 'road'} room={room} merchants={room?.merchants} battle={battle}
      save={(updated) => commit(saveExplorationBattle(party, updated))}
      returnAtDawn={room ? () => {
        const restored = returnFromDungeonDefeat(party)
        if (restored) commit(restored)
      } : undefined}
      leave={() => {
        const next = leaveEncounter(party)
        const settled = next && settleExplorationBattle(next, battle)
        if (settled) commit(settled)
      }} />
      : room && <LeagueExploration key={room.current} exploration={room} party={party} save={commit} writeIssue={writeIssue} />}
  </LeagueRoom>
}
