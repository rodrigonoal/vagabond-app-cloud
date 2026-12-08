import type { Text } from './catalog'
import { icemarkArtifacts, icemarkHuts, icemarkLocationHex, icemarkLocationId, icemarkPlace, icemarkRoute, icemarkStones, missionSurveySettlements, knownIcemarkPlaces, warbandSurveySettlements } from './icemark-world'
import type { Location } from './engine'
import { icemarkDistance, icemarkHexLabel, icemarkHexOnRay, icemarkNeighbors } from './icemark-geometry'

export const mainReputation = 50
export const mainRecoveryReputation = 40
export const borderPass = 'hex-48-36'
export const borderPatrol = [
  { profile: 'hobgoblin', name: ['Patrulheiro da Guarda do Gelo', 'Iceguard patrol member'], count: 5 },
  { profile: 'knight', name: ['Capitão da Guarda do Gelo', 'Iceguard captain'], count: 1 },
] as const satisfies readonly { profile: string; name: Text; count: number }[]

export const explorationDirections: readonly Text[] = [
  ['Norte', 'North'], ['Nordeste', 'Northeast'], ['Sudeste', 'Southeast'],
  ['Sul', 'South'], ['Sudoeste', 'Southwest'], ['Noroeste', 'Northwest'],
]
export const recoveryTitle: Text = ['Recuperar objeto roubado', 'Recover a stolen item']
const thieves: readonly { profile: string; name: Text }[] = [
  { profile: 'bandit', name: ['Bandido', 'Bandit'] },
  { profile: 'bandit', name: ['Bandido', 'Bandit'] },
  { profile: 'troll', name: ['Troll do gelo', 'Ice troll'] },
  { profile: 'goblin', name: ['Skulkrin', 'Skulkrin'] },
  { profile: 'orc', name: ['Guerreiro Ulrok', 'Ulrok warrior'] },
  { profile: 'brigand', name: ["Skraeth’khar", "Skraeth’khar"] },
] as const
export const recoveryEnemy = (face?: number) => face === undefined ? undefined : thieves[face - 1]

export function nearestMappedSite(sites: readonly string[], issuer?: string) {
  const start = icemarkLocationHex(issuer)
  if (!start) return
  return sites.map(id => ({ id, distance: icemarkDistance(start, icemarkLocationHex(id)!) }))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id))[0]?.id
}

export const nearestMappedCity = (issuer?: string) =>
  nearestMappedSite(knownIcemarkPlaces.filter(place => place.id !== issuer && place.settlementType === 'city').map(place => place.id), issuer)

export const nearestHut = (issuer?: string) => nearestMappedSite(icemarkHuts, issuer)
export const nearestStones = (issuer?: string) => nearestMappedSite(icemarkStones, issuer)

export const purgeTitle: Text = ['Eliminar as feras', 'Purge the beasts']
const redDragon: Text = ['Dragão vermelho', 'Red Dragon']
const stoneGiant: Text = ['Gigante de Pedra da Montanha', 'Mountain Stone Giant']
const iceMaw: Text = ['Fauce de Gelo', 'Ice Maw']
const ancientMaw: Text = ['Fauce de Gelo Ancestral', 'Ancient Ice Maw']

export const purgeMawDice = (members: number, rolls: readonly number[]) =>
  members - rolls.filter(face => face < 10).length - Number(rolls.includes(10))

export function purgeRoster(face: number, members: number, rolls: readonly number[]): EnemyGroup[] {
  const count = Math.max(1, members - 1)
  if (face <= 2) return [{ profile: 'dragon-hatchling', name: redDragon, count }]
  if (face <= 4) return [{ profile: 'giant', name: stoneGiant, count, armor: 3 }]
  const ancient = rolls.includes(10)
  const common = { profile: 'purple-worm', name: iceMaw, count: members - Number(ancient) }
  return [...(common.count ? [common] : []), ...(ancient ? [{ profile: 'purple-worm', name: ancientMaw, count: 1 }] : [])]
}

export const iceMawTitle: Text = ['Conter o ataque das Fauces de Gelo', 'Stop the Ice Maw attacks']
export function iceMawRoster(members: number, rolls: readonly number[]): EnemyGroup[] {
  const ancient = rolls.includes(10)
  const common = members - Number(ancient)
  return [...(common > 0 ? [{ profile: 'ice-maw', name: iceMaw, count: common }] : []),
    ...(ancient ? [{ profile: 'ice-maw-ancient', name: ancientMaw, count: 1 }] : [])]
}

export const expeditionTitle: Text = ['Explorar a região dos desaparecimentos', 'Explore the region of the disappearances']
export const sacredEscortTitle: Text = ['Escoltar os sacerdotes e a relíquia', 'Escort the priests and relic']
export const graveyardTitle: Text = ['Investigar o cemitério assombrado', 'Investigate the haunted graveyard']
export const escortTitle: Text = ['Escoltar uma pessoa até outra cidade', 'Escort a person to another city']
export const dispatchTitle: Text = ['Entregar um objeto lacrado', 'Deliver a sealed object']
export const borderTitle: Text = ['Pacificar a fronteira', 'Pacify the border']
export const investigationTitle: Text = ['Investigar o desaparecimento dos mercadores', 'Investigate the missing merchants']
export const missingPersonTitle: Text = ['Localizar a pessoa desaparecida', 'Find the missing person']
export const provisionsTitle: Text = ['Abastecer o assentamento com carne', 'Supply the settlement with meat']
export const dispatchCargo: readonly Text[] = [
  ['Envelope lacrado', 'Sealed envelope'],
  ['Caixa fechada', 'Closed box'],
  ['Mapa enrolado', 'Rolled map'],
]

export const dwarvenCapital = 'hex-30-43'
export const enemyRealms = ['iceguard', 'fey'] as const
export type Opposition = typeof enemyRealms[number]
export const enemyRealmName: Record<Opposition, Text> = { iceguard: ['Império Congelado', 'Frozen Empire'], fey: ['Fey', 'Fey'] }
export const mainOrder = ['border', 'reprisal', 'strongholds'] as const
export type MainKind = typeof mainOrder[number]
export const mainTitles: Record<MainKind, Text> = {
  border: borderTitle, reprisal: ['Punir nossos inimigos', 'Punish our enemies'],
  strongholds: ['Conquistar as fortalezas', 'Conquer the strongholds'],
}
export const epicTitle: Text = ['Os cinco artefatos de poder', 'The five artifacts of power']

export const warTargets: Record<'reprisal' | 'strongholds', Record<Opposition, readonly string[]>> = {
  reprisal: { iceguard: ['hex-52-35', 'hex-47-27'], fey: ['hex-30-56'] },
  strongholds: { iceguard: ['hex-29-09', 'hex-62-04'], fey: ['hex-30-57', 'hex-43-60'] },
}

export type EnemyGroup = { profile: string; name: Text; count: number; armor?: number; morale?: number | null; namedId?: string; weapon?: string; undead?: true }
export function hostileRoster(realm: Opposition, stronghold: boolean, reinforcement: boolean): readonly EnemyGroup[] {
  const followers: EnemyGroup = realm === 'iceguard' ? { ...borderPatrol[0] } : {
    profile: 'archer', name: ['Batedor Fey', 'Fey scout'], count: 5,
  }
  if (reinforcement) return [{ ...followers, count: 6 }]
  if (!stronghold) return [followers]
  const leader: EnemyGroup = realm === 'iceguard'
    ? { profile: 'knight', name: ['Castelão da Guarda do Gelo', 'Iceguard castellan'], count: 1 }
    : { profile: 'mage-frost', name: ['Senhor da fortaleza Fey', 'Lord of the Fey stronghold'], count: 1 }
  return [followers, leader]
}

const chambers: Record<string, { guardian: string; enemies: readonly EnemyGroup[] }> = {
  'hex-31-11': { guardian: 'Vaelgor', enemies: [
    { profile: 'wight', name: ['Vaelgor', 'Vaelgor'], count: 1 },
    { profile: 'skeleton', name: ['Seguidor de Vaelgor', 'Follower of Vaelgor'], count: 3 },
  ] },
  'hex-11-22': { guardian: 'Xerath', enemies: [
    { profile: 'mage-shock', name: ['Xerath', 'Xerath'], count: 1 },
    { profile: 'cultist', name: ['Cultista de Tarilane', 'Tarilane cultist'], count: 3 },
  ] },
  'hex-36-30': { guardian: 'Drogath Skullhammer', enemies: [
    { profile: 'ogre', name: ['Drogath Skullhammer', 'Drogath Skullhammer'], count: 1 },
    { profile: 'orc', name: ['Guerreiro Ulrok', 'Ulrok warrior'], count: 3 },
  ] },
  'hex-59-58': { guardian: 'Vaelthir', enemies: [
    { profile: 'mage-frost', name: ['Vaelthir', 'Vaelthir'], count: 1 },
    { profile: 'archer', name: ['Arqueiro da cidade velada', 'Archer of the veiled city'], count: 3 },
  ] },
  'hex-01-63': { guardian: 'Devourer of Thangrun', enemies: [
    { profile: 'purple-worm', name: ['Devorador de Thangrun', 'Devourer of Thangrun'], count: 1 },
  ] },
}

export function icemarkChamber(site?: string) {
  const artifact = icemarkArtifacts.find(entry => entry.id === site)
  const chamber = artifact && chambers[artifact.id]
  return artifact && chamber ? { ...artifact, ...chamber } : undefined
}

type ChamberDefender = readonly [last: number, profile: string, name: Text, unique?: true]

// Icemark pp. 176–189. The creature profiles supply Vagabond stats and actions.
const chamberDefenderTables: Record<string, readonly ChamberDefender[]> = {
  'hex-31-11': [
    [3, 'zombie', ['Prisioneiro Acorrentado', 'Shackled Wretch']],
    [6, 'skeleton', ['Seguidor de Vaelgor', 'Vaelgor Follower']],
    [8, 'ghoul', ['Carcereiro Eterno', 'Eternal Jailor']],
    [9, 'skeleton-giant', ['Sentinela de Ossos Negros', 'Blackbone Sentinel']],
    [10, 'wight', ['Carrasco da Geada', 'Frostbound Executioner']],
  ],
  'hex-11-22': [
    [4, 'cultist', ['Assassino do Culto', 'Cult Cutthroat']],
    [6, 'acolyte', ['Adepto do Ritual', 'Ritual Adept']],
    [8, 'berserker', ['Fanático do Culto', 'Fanatical Zealot']],
    [10, 'commander', ['Comandante do Culto', 'Cult Warmonger']],
  ],
  'hex-36-30': [
    [5, 'orc', ['Guerreiro Ulrok', 'Ulrok Warrior']],
    [7, 'hobgoblin', ['Quebra-Ferro Ulrok', 'Ulrok Ironbreaker']],
    [9, 'acolyte', ['Alto Xamã Ulrok', 'Ulrok High Shaman']],
    [10, 'commander', ['Chefe Ulrok', 'Ulrok Chieftain'], true],
  ],
  'hex-59-58': [
    [5, 'assassin', ['Lâmina Sombria', 'Dark Elf Shadowblade']],
    [7, 'guard', ['Guarda Lunar', 'Moon Guard']],
    [10, 'mage-shock', ['Feiticeiro do Véu', 'Veil Sorcerer']],
  ],
  'hex-01-63': [
    [5, 'leech-giant', ['Sanguessuga da Catacumba', 'Catacomb Nightleech']],
    [7, 'leech-giant', ['Sanguessuga Sepulcral', 'Grave-Touched Nightleech']],
    [9, 'leech-giant', ['Sanguessuga Pálida', 'Pale Nightleech']],
    [10, 'leech-giant', ['Sanguessuga Alfa', 'Thangrun Alpha Nightleech'], true],
  ],
}

export function dungeonDefenders(site: string, rolls: readonly number[], count: number) {
  const table = chamberDefenderTables[site]!
  const groups = new Map<ChamberDefender, number>()
  let remaining = count
  for (const face of rolls) {
    if (!remaining) break
    const row = table.find(([last]) => face <= last)!
    const count = groups.get(row) ?? 0
    if (row[3] && count) continue
    groups.set(row, count + 1)
    remaining -= 1
  }
  const roster: EnemyGroup[] = [...groups].map(([[, profile, name], count]) => ({ profile, name, count }))
  return { remaining, roster }
}

export function chamberDefenders(site: string, rolls: readonly number[]) {
  const { remaining, roster } = dungeonDefenders(site, rolls, 5)
  return { remaining, roster: [...roster, chambers[site]!.enemies[0]!] }
}

export const rollPercentile = (faces: readonly number[]) => ((faces[0]! % 10) * 10 + faces[1]! % 10) || 100

export function expeditionDestination(issuer: string | undefined, face: number, steps: 6 | 10 = 6): { site: string } | { blocked: 'edge' | 'settlement' } {
  const origin = icemarkLocationHex(issuer)
  const target = origin && icemarkHexOnRay(origin, face, steps)
  if (!target) return { blocked: 'edge' }
  const adjacentToSettlement = [target, ...icemarkNeighbors(target)].some(hex => {
    const label = icemarkHexLabel(hex)
    return missionSurveySettlements.has(label) || steps === 10 && warbandSurveySettlements.has(label)
      || icemarkPlace(icemarkLocationId(hex))?.kind === 'settlement'
  })
  return adjacentToSettlement ? { blocked: 'settlement' } : { site: icemarkLocationId(target) }
}

export const expeditionPossible = (issuer: string | undefined, steps: 6 | 10 = 6) =>
  explorationDirections.some((_, index) => 'site' in expeditionDestination(issuer, index + 1, steps))

export function nearestAlliedCity(issuer: string, sites: readonly Location[]) {
  return dispatchDestination(issuer, sites, 2)
}

export function nearestAlliedSettlement(issuer: string, sites: readonly Location[]) {
  const city = nearestAlliedCity(issuer, sites)
  const fortress = nearestAlliedFortress(issuer, sites)
  if (!city || !fortress) return city ?? fortress
  const difference = icemarkRoute(issuer, city.id).length - icemarkRoute(issuer, fortress.id).length
  return (difference || city.id.localeCompare(fortress.id)) < 0 ? city : fortress
}

export function nearestAlliedFortress(issuer: string, sites: readonly Location[]) {
  return sites.filter(site => site.id !== issuer && site.realm === 'dwarven' && site.settlementType === 'fortress')
    .map(site => ({ site, distance: icemarkRoute(issuer, site.id).length }))
    .filter(({ distance }) => distance > 1)
    .sort((a, b) => a.distance - b.distance || a.site.id.localeCompare(b.site.id))[0]?.site
}

export function dispatchDestination(issuer: string, sites: readonly Location[], face: number) {
  const settlementType = face % 2 ? 'fortress' : 'city'
  return sites
    .filter(site => site.id !== issuer && site.realm === 'dwarven' && site.settlementType === settlementType)
    .map(site => ({ site, distance: icemarkRoute(issuer, site.id).length }))
    .sort((a, b) => a.distance - b.distance || a.site.id.localeCompare(b.site.id))
    [Math.floor((face - 1) / 2)]?.site
}
