import type { Text } from './catalog'

// Named Iceguards, Icemark pp. 367–368. Identity follows the published d6.
const iceguard = [
  { id: 'vaelor-grimm', name: 'Vaelor Grimm', role: ['Capitão', 'Captain'], profile: 'knight', page: 367 },
  { id: 'serka-frostveil', name: 'Serka Frostveil', role: ['Duelista', 'Duelist'], profile: 'knight', page: 368 },
  { id: 'dravik-coldbane', name: 'Dravik Coldbane', role: ['Comandante', 'Commander'], profile: 'knight', page: 368 },
  { id: 'ilyra-snowmark', name: 'Ilyra Snowmark', role: ['Arqueira', 'Archer'], profile: 'archer', page: 368 },
  { id: 'halvorn-icebrand', name: 'Halvorn Icebrand', role: ['Comandante', 'Commander'], profile: 'knight', page: 368 },
  { id: 'kael-draven', name: 'Kael Draven', role: ['Justicar', 'Justicar'], profile: 'knight', page: 368 },
] as const satisfies readonly { id: string; name: string; role: Text; profile: string; page: number }[]

export type NamedIceguard = typeof iceguard[number]
export type NamedSightings = Partial<Record<NamedIceguard['id'], { at: number; site: string; sightings: number; defeatedAt?: number }>>
export const iceguardOn = (face: number) => iceguard[face - 1]
export const findIceguard = (id?: string) => iceguard.find(entry => entry.id === id)
export const allNamedIceguardDefeated = (people?: NamedSightings) => iceguard.every(entry => people?.[entry.id]?.defeatedAt !== undefined)
export const knownIceguard = (people?: NamedSightings) => iceguard.flatMap(entry => {
  const record = people?.[entry.id]
  return record ? [{ ...entry, ...record }] : []
})
