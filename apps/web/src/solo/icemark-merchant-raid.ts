import type { Text } from './catalog'
import type { SoloState } from './engine'

export const merchantRaidName: Text = ['Os mercadores desamparados', 'The Desperate Merchants']

export type MerchantRaid = {
  key: string
  camp: string
  eventFaces: number[]
  companySize?: number
  recovered?: true
}

export type MerchantRaidCommand =
  | { type: 'merchantRaid'; action: 'accept'; key: string; distance: number; direction: number }
  | { type: 'merchantRaid'; action: 'battle'; key: string }

export function activeMerchantRaids(state: SoloState) {
  return (state.merchantRaids ?? []).filter(raid => !raid.recovered)
}

export function atRoadRequestSite(state: SoloState, site: string) {
  return state.current === site && !state.inside && !state.tunnel && !state.tower?.inside && !state.insideFountain
    && !state.pending && !state.travel && !state.travelCheck && !state.eventDue
}
