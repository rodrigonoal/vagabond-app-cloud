import type { Text } from './catalog'
import { dwarvenCapital } from './icemark-missions'

export type CourtPatron = { id: string; site: string; name: Text; role: Text; description?: Text }
export type KnownPatron = CourtPatron & { firstSeen: number; lastSeen: number; meetings: number; missions: string[] }

export function courtPatron(site: string): CourtPatron {
  if (site === dwarvenCapital) return {
    id: 'glormane-the-dwarf', site, name: ['Glormane, o Anão', 'Glormane the Dwarf'],
    role: ['Soberano dos Anões', 'Dwarven sovereign'],
    description: ['Sua corte fica na capital dos Anões. Icemark p. 66.', 'His court is in the Dwarven capital. Icemark p. 66.'],
  }
  return { id: 'ruler-' + site, site, name: ['Governante local', 'Local ruler'], role: ['Governante dos Anões', 'Dwarven ruler'] }
}

export function recordAudience(known: SoloStatePatrons | undefined, patron: CourtPatron, mission: string, minute: number): SoloStatePatrons {
  const earlier = known?.[patron.id]
  return { ...known, [patron.id]: { ...patron,
    firstSeen: earlier?.firstSeen ?? minute, lastSeen: minute,
    meetings: (earlier?.meetings ?? 0) + 1,
    missions: [...new Set([...(earlier?.missions ?? []), mission])],
  } }
}

export type SoloStatePatrons = Record<string, KnownPatron>
