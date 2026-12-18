
import type { DeskSnapshot } from './gm-cloud'
import { gmMarkerFits } from './gm-table'
import type { GmToken } from './gm-table'

// Desk snapshots from JSONB are not guaranteed to preserve property order.
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([, value]) => value !== undefined)
      .sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)]))
  }
  return value
}
const equal = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b))
const position = ({ x, y }: GmToken) => ({ x, y })
const samePosition = (a: GmToken, b: GmToken) => a.x === b.x && a.y === b.y
const key = (entry: DeskSnapshot['encounters'][number]) => entry.sessionId + ':' + entry.state.id
const byEncounter = (desk: DeskSnapshot) => new Map(desk.encounters.map((entry) => [key(entry), entry]))

// The normal revision guard remains the authority for other changes. Only
// accepted changes to pawn positions and movement records can be replayed automatically.
export function rebaseGmLivePawns(
  base: DeskSnapshot, local: DeskSnapshot, remote: DeskSnapshot,
): { desk: DeskSnapshot; pawnsChanged: boolean } | undefined {
  if (!equal(base.head, remote.head) || !equal(base.sessions, remote.sessions)
    || base.encounters.length !== remote.encounters.length) return
  const proposed = byEncounter(local)
  const previous = byEncounter(base)
  let pawnsChanged = false

  for (const entry of remote.encounters) {
    const id = key(entry)
    const prior = previous.get(id)?.state
    if (!prior || prior.tokens.length !== entry.state.tokens.length) return
    const basePawns = new Map(prior.tokens.map((pawn) => [pawn.id, pawn]))
    const movements = new Map<number, GmToken>()
    const comparable = []
    for (const token of entry.state.tokens) {
      const was = basePawns.get(token.id)
      if (!was) return
      comparable.push({ ...token, ...position(was), movement: was.movement, movementMode: was.movementMode })
      if (!samePosition(was, token) || !equal(was.movement, token.movement) || was.movementMode !== token.movementMode) movements.set(token.id, token)
    }
    // Only the trigger transition caused by accepted player movement can
    // accompany a pawn rebase. Concurrent edits to a discovery need review.
    const triggered = !equal(prior.discoveries, entry.state.discoveries)
    if (triggered) {
      const expected = prior.discoveries?.map((d,i) => {
        const next = entry.state.discoveries?.[i]
        return d.kind === 'trap' && (d.state === 'hidden' || d.state === 'found') &&
          next?.triggeredBy && movements.has(next.triggeredBy)
          ? { ...d, state:'triggered', pending:true, triggeredBy:next.triggeredBy } : d
      })
      if (!equal(expected,entry.state.discoveries)) return
    }
    if (!equal(prior, { ...entry.state, tokens: comparable, discoveries:prior.discoveries })) return
    if (!movements.size) continue

    pawnsChanged = true
    const candidate = proposed.get(id)
    if (!candidate) continue
    if (triggered && !equal(candidate.state.discoveries,prior.discoveries)) return
    const tokens = []
    for (const token of candidate.state.tokens) {
      const moved = movements.get(token.id)
      if (!moved) { tokens.push(token); continue }
      const was = basePawns.get(token.id)!
      // Removed or replaced pawns retain GM intent. A simultaneous spatial
      // edit on the same pawn requires a refreshed view and a new command.
      if (token.instanceId !== was.instanceId) { tokens.push(token); continue }
      const positionChanged = !samePosition(was, moved)
      const trackingChanged = !equal(was.movement, moved.movement)
      const modeChanged = was.movementMode !== moved.movementMode
      if (positionChanged && !samePosition(token, was) && !samePosition(token, moved)) return
      if (trackingChanged && !equal(token.movement, was.movement) && !equal(token.movement, moved.movement)) return
      if (modeChanged && token.movementMode !== was.movementMode && token.movementMode !== moved.movementMode) return
      const next = { ...token, ...(positionChanged && position(moved)), ...(modeChanged && { movementMode: moved.movementMode }),
        ...(trackingChanged && { movement: moved.movement }) }
      if (!gmMarkerFits(candidate.state, next)) return
      tokens.push(next)
    }
    proposed.set(id, { ...candidate, state: { ...candidate.state, tokens, ...(triggered && { discoveries: entry.state.discoveries }) } })
  }
  return { desk: { ...local, encounters: [...proposed.values()] }, pawnsChanged }
}
