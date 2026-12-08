import type { Text } from './catalog'
import { icemarkHexOnRay } from './icemark-geometry'
import { icemarkAdjacent, icemarkHuntingTerrain, icemarkLocationHex, icemarkLocationId, isNamedIcemarkPlace, obstructsRimehornHunt, verifiedRimehornTerrain } from './icemark-world'
import { purgeMawDice } from './icemark-missions'
import type { EnemyGroup } from './icemark-missions'
import { wolfFang, wolfPack, wolfSpoils } from './icemark-wolves'

export const rimehornTitle: Text = ['Caçar Rimehorns para o curandeiro', 'Hunt Rimehorns for the healer']
export const rimehornName: Text = ['Rimehorn', 'Rimehorn']
export const rimehornHorn: Text = ['Chifre de Rimehorn', 'Rimehorn Horn']
export const frosthide: Text = ['Couro da Geada', 'Frosthide']
export const rimehornQuota = 2
export const frostRatTail: Text = ['Cauda de Rato da Geada', 'Frost Rat Tail']
export const frostRatPelt: Text = ['Pele de Rato da Geada', 'Frost Rat Pelt']

function huntableHex(id: string) {
  const hex = icemarkLocationHex(id)
  return hex && !isNamedIcemarkPlace(hex) && !obstructsRimehornHunt(id) && !!(verifiedRimehornTerrain(id) ?? icemarkHuntingTerrain(id))
}

export const corruptedTitle: Text = ['Caçar as feras corrompidas', 'Hunt the corrupted beasts']

export function corruptedGround(issuer: string | undefined, dice: readonly number[]) {
  const [first, second, direction] = dice
  if (dice.length !== 3 || !first || !second || !direction) return
  const origin = icemarkLocationHex(issuer)
  const hex = origin && icemarkHexOnRay(origin, direction, first + second)
  const site = hex && icemarkLocationId(hex)
  if (site && huntableHex(site)) return { site, terrain: (verifiedRimehornTerrain(site) ?? icemarkHuntingTerrain(site))! }
}

function corruptedRoutes(issuer?: string) {
  const routes: [number, number, number][] = []
  for (let first = 1; first <= 6; first++) {
    for (let second = 1; second <= 6; second++) {
      for (let direction = 1; direction <= 6; direction++) {
        const dice = [first, second, direction] as const
        if (corruptedGround(issuer, dice)) routes.push([...dice])
      }
    }
  }
  return routes
}

export const canLocateCorrupted = (issuer?: string) => corruptedRoutes(issuer).length > 0
export function rollCorruptedSurvey(issuer?: string) {
  const routes = corruptedRoutes(issuer)
  return routes[Math.floor(Math.random() * routes.length)]
}

const boneHide: Text = ['Pele de Rói-Ossos', 'Bone Gnasher Hide']
const houndHide: Text = ['Pele de Cão da Geada', 'Frost Hound Hide']
const wolfFamily = { name: ['Lobos', 'Wolves'] as Text, trophy: wolfFang }
const corruptedFamilies = [
  { id: 'bone-gnasher', name: ['Rói-Ossos', 'Bone Gnashers'], trophy: boneHide,
    regular: ['Rói-Ossos', 'Bone Gnasher'], leader: ['Rói-Ossos líder', 'Bone Gnasher Leader'],
    spoils: [boneHide, ['Sangue de Rói-Ossos', 'Bone Gnasher Blood']] },
  { id: 'frost-hound', name: ['Cães da Geada', 'Frost Hounds'], trophy: houndHide,
    regular: ['Cão da Geada', 'Frost Hound'], leader: ['Cão da Geada líder', 'Frost Hound Leader'],
    spoils: [['Osso de Cão da Geada', 'Frost Hound Bone'], houndHide, ['Sangue de Cão da Geada', 'Frost Hound Blood']] },
] as const satisfies readonly { id: string; name: Text; trophy: Text; regular: Text; leader: Text; spoils: readonly Text[] }[]

export function corruptedFamily(face: number): { name: Text; trophy: Text } {
  return face <= 4 ? corruptedFamilies[face <= 2 ? 0 : 1]! : wolfFamily
}

// Icemark pp. 334, 353 and 420. A duplicate leader leaves a slot open.
export function corruptedPack(face: number, count: number, rolls: readonly number[]) {
  if (face >= 5) return wolfPack(count, rolls)
  const family = corruptedFamilies[face <= 2 ? 0 : 1]!
  const leader = rolls.includes(10)
  const regulars = Math.min(count - Number(leader), rolls.filter(roll => roll < 10).length)
  const roster: EnemyGroup[] = []
  if (leader) roster.push({ profile: family.id + '-leader', name: family.leader, count: 1 })
  if (regulars) roster.push({ profile: family.id, name: family.regular, count: regulars })
  return { roster, remaining: count - Number(leader) - regulars }
}

export function corruptedSpoils(face: number, rolls: readonly number[]) {
  const items = rolls.map(roll => face <= 2 ? corruptedFamilies[0]!.spoils[roll <= 3 ? 0 : 1]!
    : face <= 4 ? corruptedFamilies[1]!.spoils[Math.floor((roll - 1) / 2)]! : wolfSpoils(roll))
  const trophy = corruptedFamily(face).trophy
  return { trophies: items.filter(item => item === trophy).length,
    results: [items.map(([pt]) => pt).join(' · '), items.map(([, en]) => en).join(' · ')] as Text }
}

export function rimehornGround(issuer?: string) {
  const origin = icemarkLocationHex(issuer)
  if (!origin) return
  for (let direction = 1; direction <= 6; direction++) {
    const target = icemarkHexOnRay(origin, direction, 6)
    if (!target) continue
    const id = icemarkLocationId(target)
    if (huntableHex(id)) return { id, direction }
  }
}

export function nearbyRimehornGround(from: string, hunted: readonly string[]) {
  const sites = icemarkAdjacent(from).filter(huntableHex)
  const unsearched = sites.filter(id => !hunted.includes(id))
  return unsearched.length ? unsearched : sites
}

export function frostRatRoster(count: number, rolls: readonly number[]) {
  const matron = rolls.includes(10)
  const common = count - Number(matron)
  const roster = [
    { profile: 'frost-rat', name: ['Rato da Geada', 'Frost Rat'] as Text, count: common },
    { profile: 'frost-rat-matron', name: ['Matriarca dos Ratos da Geada', 'Frost Rat Matron'] as Text, count: Number(matron) },
  ].filter(group => group.count > 0)
  return { roster, remaining: purgeMawDice(count, rolls), leader: matron, namedSlot: false, needsName: false }
}
