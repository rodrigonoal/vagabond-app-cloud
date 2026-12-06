import { decodeGmArchive, gmLimits, mapGmUnderlays } from './gm-table'
import type { GmEncounter, GmSession, GmTable, GmUnderlay } from './gm-table'

type DeskImage = { id: string; name: string }
export type DeskHeader = Omit<GmTable, 'sessions' | 'mapLibrary'> & { sessionIds: number[]; mapLibrary?: DeskImage[] }
export type DeskSession = Omit<GmSession, 'encounters'> & { encounterIds: number[] }
type StoredLayer = Omit<GmUnderlay, 'src' | 'assetId'> & { assetId: string }
export type DeskEncounter = Omit<GmEncounter, 'underlay' | 'prepared'> & {
  underlay?: StoredLayer
  prepared?: Omit<NonNullable<GmEncounter['prepared']>, 'underlay'> & { underlay?: StoredLayer }
}
export type DeskSnapshot = {
  head: DeskHeader
  sessions: DeskSession[]
  encounters: { sessionId: number; state: DeskEncounter }[]
}
export type DeskPatch = {
  head?: DeskHeader
  sessions: DeskSession[]
  encounters: DeskSnapshot['encounters']
}

export function splitCloudDesk(table: GmTable): DeskSnapshot {
  const { sessions, mapLibrary, ...header } = table
  const head = { ...header, sessionIds: sessions.map(({ id }) => id), mapLibrary: mapLibrary?.map(({ id, name }) => ({ id, name })) }
  const strip = (layer: object) => {
    const { src: _src, assetId, ...position } = layer as GmUnderlay
    if (!assetId) throw new RangeError('Map images must be migrated to the library before cloud saving.')
    return { ...position, assetId } satisfies StoredLayer
  }
  return {
    head,
    sessions: sessions.map(({ encounters, ...session }) => ({ ...session, encounterIds: encounters.map(({ id }) => id) })),
    encounters: sessions.flatMap((session) => session.encounters.map((entry) => ({
      sessionId: session.id, state: mapGmUnderlays(entry, strip) as DeskEncounter,
    }))),
  }
}

const key = (sessionId: number, encounterId: number) => sessionId + ':' + encounterId
const structureImage = 'data:image/png;base64,iVBORw0KGgo='

export function restoreCloudDesk(snapshot: DeskSnapshot, images?: ReadonlyMap<string, string>) {
  const { sessionIds, mapLibrary, ...header } = snapshot.head
  const bySession = new Map(snapshot.sessions.map((session) => [session.id, session]))
  const byEncounter = new Map(snapshot.encounters.map(({ sessionId, state }) => [key(sessionId, state.id), state]))
  if (!Array.isArray(sessionIds) || sessionIds.length > gmLimits.sessions || sessionIds.length !== bySession.size
    || snapshot.sessions.length !== bySession.size || snapshot.encounters.length !== byEncounter.size) return
  const refs = new Set((mapLibrary ?? []).map(({ id }) => id))
  // The domain archive validator checks underlay geometry and identity together with the rest of the table.
  // A surrogate is used only when validating structure server-side, where image binaries are never persisted.
  const available = images ?? new Map((mapLibrary ?? []).map(({ id }) => [id, structureImage]))
  const sessions = []
  let encounterCount = 0
  for (const id of sessionIds) {
    const session = bySession.get(id)
    if (!session) return
    const { encounterIds, ...remaining } = session
    if (!Array.isArray(encounterIds) || encounterIds.length > gmLimits.encounters) return
    const encounters = []
    for (const encounterId of encounterIds) {
      const area = byEncounter.get(key(id, encounterId))
      if (!area) return
      for (const layer of [area.underlay, area.prepared?.underlay]) {
        if (layer && (!refs.has(layer.assetId) || Object.hasOwn(layer, 'src'))) return
      }
      encounters.push(area)
      encounterCount++
    }
    sessions.push({ ...remaining, encounters })
  }
  if (encounterCount !== snapshot.encounters.length) return
  return decodeGmArchive({ format: 'vagabond-gm-table', version: mapLibrary ? 3 : 2,
    table: { ...header, ...(mapLibrary && { mapLibrary }), sessions } }, available)
}

function byId<T extends { id: number }>(list: readonly T[], compare: readonly T[]) {
  const previous = new Map(compare.map((item) => [item.id, item]))
  return list.filter((item) => JSON.stringify(previous.get(item.id)) !== JSON.stringify(item))
}

export function diffCloudDesk(prior: DeskSnapshot, next: DeskSnapshot): DeskPatch {
  const known = new Map(prior.encounters.map((entry) => [key(entry.sessionId, entry.state.id), entry.state]))
  return {
    head: JSON.stringify(prior.head) !== JSON.stringify(next.head) ? next.head : undefined,
    sessions: byId(next.sessions, prior.sessions),
    encounters: next.encounters.filter(({ sessionId, state }) => JSON.stringify(known.get(key(sessionId, state.id))) !== JSON.stringify(state)),
  }
}

export function patchCloudDesk(prior: DeskSnapshot, patch: DeskPatch): DeskSnapshot | undefined {
  const head = patch.head ?? prior.head
  const sessions = new Map(prior.sessions.map((session) => [session.id, session]))
  const encounters = new Map(prior.encounters.map((entry) => [key(entry.sessionId, entry.state.id), entry]))
  for (const session of patch.sessions) sessions.set(session.id, session)
  for (const entry of patch.encounters) encounters.set(key(entry.sessionId, entry.state.id), entry)
  const wantedSessions: DeskSession[] = []
  const wantedEncounters: DeskSnapshot['encounters'] = []
  const sessionRefs = new Set(head.sessionIds)
  if (sessionRefs.size !== head.sessionIds.length || patch.sessions.some((session) => !sessionRefs.has(session.id))) return
  const usedEncounters = new Set<string>()
  for (const sessionId of head.sessionIds) {
    const session = sessions.get(sessionId)
    if (!session) return
    wantedSessions.push(session)
    for (const encounterId of session.encounterIds) {
      const id = key(sessionId, encounterId)
      const encounter = encounters.get(id)
      if (!encounter || usedEncounters.has(id)) return
      usedEncounters.add(id)
      wantedEncounters.push(encounter)
    }
  }
  if (patch.encounters.some((entry) => !usedEncounters.has(key(entry.sessionId, entry.state.id)))) return
  return { head, sessions: wantedSessions, encounters: wantedEncounters }
}
