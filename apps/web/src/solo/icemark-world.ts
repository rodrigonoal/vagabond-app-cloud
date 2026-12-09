import { kilometersPerTravelUnit } from '@vagabond/domain/distance'
import locations from '../../../../docs/solo/icemark-locations.json' with { type: 'json' }
import huntingAtlas from './maps/icemark-hunting-terrain.json' with { type: 'json' }
import type { Location } from './engine'
import { tunnelGates } from './icemark-tunnels'

export type Realm = 'dwarven' | 'iceguard' | 'fey'
import { icemarkControl, icemarkDistance, icemarkHexKilometers, icemarkHexLabel, icemarkHexOnRay, icemarkNeighbors, readIcemarkHex } from './icemark-geometry'
import type { IcemarkHex } from './icemark-geometry'

export const icemarkLegUnits = icemarkHexKilometers / kilometersPerTravelUnit
export const icemarkLocationId = (hex: IcemarkHex) => 'hex-' + icemarkHexLabel(hex).replace(':', '-')

export function icemarkLocationHex(id?: string) {
  const match = id && /^hex-(\d{2})-(\d{2})$/.exec(id)
  return match ? readIcemarkHex(match[1] + ':' + match[2]) : undefined
}

const idFor = (label: string) => 'hex-' + label.replace(':', '-')
export const icemarkMountainBySettlement = new Map(locations.verifiedNearestMountains.map(({ settlement, mountain }) => [idFor(settlement), idFor(mountain)]))
export const icemarkBountyMountainBySettlement = new Map(Object.entries(locations.verifiedBountyMountains)
  .map(([settlement, mountain]) => [idFor(settlement), idFor(mountain)]))
const trollMountainsBySettlement = new Map(Object.entries(locations.verifiedTrollMountains)
  .map(([settlement, mountains]) => [idFor(settlement), mountains.map(idFor)]))
export const trollMountainsFrom = (id?: string) => id ? trollMountainsBySettlement.get(id) ?? [] : []
export const verifiedMountainHexes = [...new Set([
  ...icemarkMountainBySettlement.values(),
  ...icemarkBountyMountainBySettlement.values(),
  ...[...trollMountainsBySettlement.values()].flat(),
  ...locations.surfaceTerrain.filter(place => place.terrain === 'mountain').map(place => idFor(place.hex)),
  ...locations.verifiedRescueMountains.map(idFor),
])].sort()
export function distantTrollMountains(issuer?: string) {
  const origin = icemarkLocationHex(issuer)
  return origin ? verifiedMountainHexes.map(id => ({ id, distance: icemarkDistance(origin, icemarkLocationHex(id)!) }))
    .filter(({ distance }) => distance >= 10)
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)) : []
}
const mountainRegions = (() => {
  const regions: string[][] = []
  const remaining = new Set(verifiedMountainHexes)
  for (const id of verifiedMountainHexes) {
    if (!remaining.delete(id)) continue
    const connected = [id]
    for (let index = 0; index < connected.length; index++) {
      for (const nearby of icemarkAdjacent(connected[index])) {
        if (remaining.delete(nearby)) connected.push(nearby)
      }
    }
    if (connected.length >= 3) regions.push(connected.sort())
  }
  return regions
})()
export function nearestMountainRegion(issuer?: string) {
  const origin = icemarkLocationHex(issuer)
  if (!origin) return []
  return mountainRegions.map(region => ({ region, distance: Math.min(...region.map(id => icemarkDistance(origin, icemarkLocationHex(id)!))) }))
    .sort((a, b) => a.distance - b.distance || a.region[0]!.localeCompare(b.region[0]!))[0]?.region ?? []
}
export const wolfHillBySettlement = new Map(Object.entries(locations.verifiedWolfHills).map(([settlement, hill]) => [idFor(settlement), idFor(hill)]))
const woodForestBySettlement = new Map(Object.entries(locations.verifiedWoodForests).map(([settlement, forest]) => [idFor(settlement), idFor(forest)]))
export const woodForestFrom = (id?: string) => id ? woodForestBySettlement.get(id) : undefined
export const icemarkHillBySettlement = new Map(locations.verifiedNearestHills.map(({ settlement, hill }) => [idFor(settlement), idFor(hill)]))
export const icemarkOrigins = locations.startingSettlements.map(place => ({ ...place, id: idFor(place.hex) }))
export const icemarkArtifacts = locations.artifactSites.map(place => ({ ...place, id: idFor(place.hex) }))
export const icemarkSites = icemarkArtifacts.map(place => place.id)
export const icemarkHuts = locations.mappedHuts.map(idFor)
export const icemarkCaverns = locations.mappedCaverns.map(idFor)
export const icemarkRuins = locations.mappedRuins.map(idFor)
export const icemarkPalaces = locations.mappedPalaces.map(idFor)
export const icemarkTemples = locations.mappedTemples.map(idFor)
export const icemarkStones = locations.mappedWeatheredStones.map(idFor)

export const warbandSurveySettlements = new Set(locations.warbandSurveySettlements)
export const missionSurveySettlements = new Set(locations.missionSurveySettlements.map(place => place.hex))

const caravanPlains = new Set(locations.verifiedCaravanPlains.map(idFor))
export const isCaravanPlain = (id: string) => caravanPlains.has(id)

const terrainByHex = new Map(locations.surfaceTerrain.map(place => [place.hex, place.terrain]))
const rimehornLandmarks = new Set(locations.rimehornLandmarks.map(idFor))
const rimehornTerrainByHex = new Map(Object.entries(locations.verifiedRimehornTerrain).map(([hex, terrain]) => [idFor(hex), terrain]))

export const obstructsRimehornHunt = (id: string) => rimehornLandmarks.has(id)
export function verifiedRimehornTerrain(id: string) {
  const terrain = rimehornTerrainByHex.get(id) ?? icemarkTerrain(id)
  if (terrain === 'mountain' || terrain === 'hill' || terrain === 'forest' || terrain === 'plains') return terrain
}

export function iceMawPlains(issuer?: string) {
  const origin = icemarkLocationHex(issuer)
  if (!origin) return []
  const verified = new Set([...caravanPlains, ...locations.surfaceTerrain
    .filter(place => place.terrain === 'plains').map(place => idFor(place.hex))])
  return [...verified].flatMap(id => {
    const hex = icemarkLocationHex(id)!
    const distance = icemarkDistance(origin, hex)
    return distance >= 4 && distance <= 6 && !isNamedIcemarkPlace(hex) ? [{ id, distance }] : []
  }).sort((a, b) => Math.abs(a.distance - 5) - Math.abs(b.distance - 5) || a.id.localeCompare(b.id))
}
export const icemarkDifficultTerrain = locations.surfaceTerrain.filter(({ terrain }) => terrain === 'forest' || terrain === 'mountain').map(({ hex }) => idFor(hex))
export function icemarkTerrain(id?: string) {
  const hex = icemarkLocationHex(id)
  return hex && terrainByHex.get(icemarkHexLabel(hex))
}
// The atlas estimates unverified terrain for activities that classify it. Verified campaign terrain wins.
export function icemarkHuntingTerrain(id?: string) {
  const hex = icemarkLocationHex(id)
  if (!hex) return
  const terrain = { P: 'plains', H: 'hill', F: 'forest', M: 'mountain' } as const
  const letter = huntingAtlas[hex.column - 1]?.[hex.row - 1]
  return caravanPlains.has(id!) ? 'plains' : letter && Object.hasOwn(terrain, letter) ? terrain[letter as keyof typeof terrain] : undefined
}
const sourcesByHex = new Map<string, { name: string; original?: string; kind: string; bookPage: number; realm?: Realm }>()
for (const [label, place] of icemarkControl) {
  const kind = locations.kindByControl[label as keyof typeof locations.kindByControl]
  if (kind) sourcesByHex.set(label, { name: place.name, kind, bookPage: place.bookPage })
}
for (const place of [...icemarkOrigins, ...locations.dwarvenSettlements]) sourcesByHex.set(place.hex, { ...place, realm: 'dwarven' })
for (const place of [...locations.frontier, ...locations.opposingSettlements]) {
  const realm = place.realm === 'iceguard' || place.realm === 'fey' ? place.realm : undefined
  sourcesByHex.set(place.hex, { ...place, realm })
}
for (const place of locations.artifactSites) {
  sourcesByHex.set(place.hex, { name: place.name, bookPage: place.artifactPage, kind: 'dungeon' })
}
for (const place of locations.surfaceTerrain) {
  if (place.place) sourcesByHex.set(place.hex, place.place)
}

for (const hex of locations.mappedHuts) sourcesByHex.set(hex, { kind: 'hut', name: 'Cabana · ' + hex, original: 'Hut · ' + hex, bookPage: 30 })
for (const hex of locations.mappedWeatheredStones) sourcesByHex.set(hex, {
  kind: 'stones', name: 'Pedras Desgastadas · ' + hex, original: 'Weathered Stones · ' + hex, bookPage: 31,
})
for (const hex of locations.mappedFountains) sourcesByHex.set(hex, {
  kind: 'fountain', name: 'Fonte · ' + hex, original: 'Fountain · ' + hex, bookPage: 31,
})
for (const hex of locations.mappedTowers) sourcesByHex.set(hex, {
  kind: 'tower', name: 'Torre · ' + hex, original: 'Tower · ' + hex, bookPage: 30,
})
for (const [hex, name] of tunnelGates) sourcesByHex.set(hex, { kind: 'gate', name: 'Portão de ' + name, original: 'Gate of ' + name, bookPage: 192 })

export function icemarkSiteEventKind(id?: string) {
  const hex = icemarkLocationHex(id)
  const kind = hex && sourcesByHex.get(icemarkHexLabel(hex))?.kind
  return kind === 'stones' || kind === 'fountain' || kind === 'tower' ? kind : undefined
}

export function icemarkPlace(id?: string): Location | undefined {
  const hex = icemarkLocationHex(id)
  if (!id || !hex) return
  const label = icemarkHexLabel(hex)
  const place = sourcesByHex.get(label)
  const terrain = terrainByHex.get(label)
  const terrainDescription = terrain === 'forest' ? ['Floresta', 'Forest'] : terrain === 'mountain' ? ['Montanha', 'Mountains']
    : terrain === 'hill' ? ['Colina', 'Hill'] : terrain === 'plains' ? ['Planície', 'Plains'] : ['Terreno sem classificação', 'Terrain unclassified']
  return { id, name: [place?.name ?? 'Hexágono ' + label, place?.original ?? place?.name ?? 'Hex ' + label],
    kind: place?.kind === 'city' || place?.kind === 'fortress' ? 'settlement' : place?.kind === 'dungeon' ? 'site' : 'outdoors',
    description: [label + ' · ' + terrainDescription[0] + (place ? ' · Icemark p. ' + place.bookPage : ''),
      label + ' · ' + terrainDescription[1] + (place ? ' · Icemark p. ' + place.bookPage : '')],
    realm: place?.realm, settlementType: place?.kind === 'city' || place?.kind === 'fortress' ? place.kind : undefined,
    hazardous: terrain === 'forest' || terrain === 'mountain', visited: false }
}

export const hasMappedCavern = (id?: string) => id !== undefined && icemarkCaverns.includes(id)
export const hasMappedRuin = (id?: string) => id !== undefined && icemarkRuins.includes(id)
const otherSettlementHexes = new Set([...locations.otherSettlementHexes, ...locations.warbandSurveySettlements])
export function isOutdoorIcemarkHex(hex: IcemarkHex) {
  const label = icemarkHexLabel(hex)
  const place = sourcesByHex.get(label)
  const id = icemarkLocationId(hex)
  return !otherSettlementHexes.has(label) && (!place || ['pass', 'plains', 'hill', 'forest', 'mountain', 'tower', 'fountain'].includes(place.kind))
    && !hasMappedCavern(id) && !hasMappedRuin(id) && !icemarkPalaces.includes(id) && !icemarkTemples.includes(id)
}
export type DungeonDiscovery = true | 'cavern'
export const dungeonDiscovery = (place?: { discoveredRuin?: true; discoveredCavern?: true }): DungeonDiscovery | undefined =>
  place?.discoveredCavern ? 'cavern' : place?.discoveredRuin
export const ordinaryDungeonType = (id?: string, discovery?: DungeonDiscovery) => (hasMappedCavern(id) || discovery === 'cavern') ? 'cavern'
  : (hasMappedRuin(id) || discovery === true) ? 'ruin'
  : id === undefined ? undefined : icemarkPalaces.includes(id) ? 'palace' : icemarkTemples.includes(id) ? 'temple'
    : icemarkPlace(id)?.settlementType === 'city' ? 'sewer' : undefined

export const isNamedIcemarkPlace = (hex: IcemarkHex) => sourcesByHex.has(icemarkHexLabel(hex))

export const knownIcemarkPlaces = [...sourcesByHex.keys()].map(label => icemarkPlace(idFor(label))!)

export function icemarkAdjacent(id?: string) {
  const hex = icemarkLocationHex(id)
  return hex ? icemarkNeighbors(hex).map(icemarkLocationId) : []
}

export function icemarkRoute(from?: string, to?: string, blocked?: (id: string) => boolean) {
  const start = icemarkLocationHex(from)
  const goal = icemarkLocationHex(to)
  if (!start || !goal) return []
  let hex = start
  const route = [icemarkLocationId(hex)]
  let remaining = icemarkDistance(hex, goal)
  while (remaining > 0) {
    const next = icemarkNeighbors(hex).find(neighbor => icemarkDistance(neighbor, goal) < remaining)
    if (!next) return []
    hex = next
    route.push(icemarkLocationId(hex))
    remaining--
  }
  return blocked && route.slice(1).some(blocked) ? routeAround(route[0]!, route.at(-1)!, blocked) : route
}

export function icemarkCampSite(origin: string, distance: number, direction: number) {
  if (![distance, direction].every(face => Number.isInteger(face) && face >= 1 && face <= 6)) return
  const hex = icemarkLocationHex(origin)
  const camp = hex && icemarkHexOnRay(hex, direction, distance)
  if (!camp) return
  const id = icemarkLocationId(camp)
  if (icemarkRoute(origin, id).length) return id
}

function routeAround(start: string, goal: string, blocked: (id: string) => boolean) {
  if (blocked(goal)) return []
  const frontier = [start]
  const cameFrom = new Map<string, string>([[start, start]])
  for (let index = 0; index < frontier.length && !cameFrom.has(goal); index++) {
    const current = frontier[index]!
    for (const neighbor of icemarkAdjacent(current)) {
      if (cameFrom.has(neighbor) || blocked(neighbor)) continue
      cameFrom.set(neighbor, current)
      frontier.push(neighbor)
    }
  }
  if (!cameFrom.has(goal)) return []
  const route = [goal]
  while (route.at(-1) !== start) route.push(cameFrom.get(route.at(-1)!)!)
  return route.reverse()
}

export function isIcemarkRoute(route: readonly string[], from?: string, to?: string) {
  return route.length >= 2 && route.length <= 160 && route[0] === from && route.at(-1) === to
    && new Set(route).size === route.length && route.slice(1).every((id, index) => icemarkAdjacent(route[index]).includes(id))
}

export function advanceIcemarkRoute(route: readonly string[], distance: number, budget: number,
  isDifficult: (from: string, to: string) => boolean, stopAfterEntry?: (site: string, spent: number) => boolean) {
  const initialBudget = budget
  const originIndex = Math.floor(distance / icemarkLegUnits)
  let index = originIndex
  while (budget > 0 && index < route.length - 1) {
    const remaining = (index + 1) * icemarkLegUnits - distance
    const multiplier = isDifficult(route[index]!, route[index + 1]!) ? 2 : 1
    const cost = remaining * multiplier
    if (budget < cost) {
      distance += budget / multiplier
      budget = 0
      break
    }
    budget -= cost
    index++
    distance = index * icemarkLegUnits
    if (stopAfterEntry?.(route[index]!, initialBudget - budget)) break
  }
  return { distance, spent: initialBudget - budget, current: route[index]!, visited: route.slice(originIndex + 1, index + 1), arrived: index === route.length - 1 }
}
