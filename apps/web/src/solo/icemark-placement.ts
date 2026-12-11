import type { Location, SoloState } from './engine'
import { icemarkLocationHex, icemarkPlace, isNamedIcemarkPlace, knownIcemarkPlaces } from './icemark-world'

export type IcemarkPlacement = { location: string; hex: string }

export function canPlaceCampaign(state: SoloState) {
  return !!state.current && !state.geographicHome
    && !state.inside && !state.pending && !state.travel && !state.travelCheck && !state.eventDue
}

export function canPlaceLocation(location: Location, id: string) {
  const hex = icemarkLocationHex(id)
  return hex && (!isNamedIcemarkPlace(hex) || icemarkPlace(id)?.kind === location.kind)
}

export function placeCampaign(state: SoloState, placements: readonly IcemarkPlacement[], home: string): SoloState | undefined {
  if (!canPlaceCampaign(state) || placements.length !== state.locations.length) return
  const ids = new Map(placements.map(({ location, hex }) => [location, hex]))
  if (new Set(ids.values()).size !== placements.length) return
  const current = ids.get(state.current!)
  const geographicHome = ids.get(home)
  if (!current || !geographicHome) return
  const locations = new Map(knownIcemarkPlaces.map(place => [place.id, place]))
  for (const location of state.locations) {
    const id = ids.get(location.id)
    if (!id || !canPlaceLocation(location, id)) return
    const printed = icemarkPlace(id)!
    locations.set(id, { ...printed, ...location, id, placed: true, hazardous: printed.hazardous || location.hazardous })
  }
  const remap = (id: string) => ids.get(id) ?? id
  return {
    ...state, current, geographicHome, locations: [...locations.values()],
    previous: state.previous && remap(state.previous),
    enteredFrom: state.enteredFrom && remap(state.enteredFrom),
    siteVisit: state.siteVisit && remap(state.siteVisit),
    missions: state.missions.map(mission => mission.kind ? mission : { ...mission, destination: ids.get(mission.id) }),
    weather: state.weather.map(effect => ({ ...effect, origin: remap(effect.origin), affected: effect.affected.map(remap) })),
    wildernessGathering: state.wildernessGathering && { ...state.wildernessGathering, site: remap(state.wildernessGathering.site) },
    marketDebt: state.marketDebt && { ...state.marketDebt, site: remap(state.marketDebt.site) },
    detentions: state.detentions && Object.fromEntries(Object.entries(state.detentions).map(([hero, entry]) =>
      [hero, { ...entry, site: remap(entry.site) }])),
    settlementVisits: state.settlementVisits && Object.fromEntries(Object.entries(state.settlementVisits).map(([site, entry]) => [remap(site), entry])),
    journal: state.journal.map(entry => {
      if (!entry.place) return entry
      const matches = state.locations.filter(place => place.name[0] === entry.place![0] && place.name[1] === entry.place![1])
      return matches.length === 1 ? { ...entry, site: ids.get(matches[0]!.id) } : entry
    }),
  }
}
