import type { Text } from './catalog'
import type { SoloState } from './engine'
import { nearestAlliedSettlement } from './icemark-missions'

export const lostChildName: Text = ['Escolta da criança perdida', 'Escort the lost child']
export type LostChildEscort = { key: string; destination: string; silver?: number; deliveredAt?: number }
export type LostChildCommand =
  | { type: 'lostChild'; action: 'escort'; key: string }
  | { type: 'lostChild'; action: 'roll'; key: string; face: number }
  | { type: 'lostChild'; action: 'deliver'; key: string; hero: string }

// Icemark pp. 288–289. This incident runs alongside the company's contracts.
export function lostChildDestination(state: SoloState) {
  return state.geographicHome && state.current ? nearestAlliedSettlement(state.current, state.locations) : undefined
}

export function lostChildEscorts(state: SoloState) {
  return state.lostChildren?.filter(escort => escort.deliveredAt === undefined) ?? []
}

export function lostChildAtDestination(state: SoloState, escort: LostChildEscort) {
  return state.current === escort.destination && !state.inside && !state.tunnel && !state.insideFountain && !state.tower?.inside
    && !state.travel && !state.travelCheck && !state.eventDue
}
