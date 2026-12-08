import type { Text } from './catalog'
import { nearestMappedCity } from './icemark-missions'
import { icemarkAdjacent, icemarkPlace, icemarkRoute, verifiedRimehornTerrain, icemarkHuntingTerrain } from './icemark-world'
import type { EnemyGroup } from './icemark-missions'
import type { HuntTerrain } from './hunting'

export const wagonTitle: Text = ['Recuperar a cerveja da Coroa da Geada', 'Recover the Frostcrown Ale']

export function wagonRoad(issuer?: string) {
  const city = nearestMappedCity(issuer)
  const route = icemarkRoute(issuer, city)
  if (!city || route.length < 2) return
  const center = (route.length - 1) / 2
  const stretch = route.slice(1, -1).map((id, index) => ({ id, offset: Math.abs(index + 1 - center) }))
    .sort((a, b) => a.offset - b.offset || a.id.localeCompare(b.id))
  const suitable = (id: string) => {
    const place = icemarkPlace(id)
    return (!place || place.kind === 'outdoors') && wagonTerrain(id) !== undefined
  }
  const alongRoad = stretch.filter(item => item.offset <= 1.5 && suitable(item.id)).map(item => item.id)
  if (alongRoad.length) return { city, sites: alongRoad }
  const halfway = route[Math.round(center)]!
  const nearby = icemarkAdjacent(halfway).filter(id => id !== issuer && id !== city && suitable(id))
  if (nearby.length) return { city, sites: nearby }
}

export function wagonTerrain(site: string): HuntTerrain | undefined {
  return verifiedRimehornTerrain(site) ?? icemarkHuntingTerrain(site)
}

export const wagonDriver: Text = ['Cocheiro cúmplice', 'Complicit wagoner']

export function wagonBandits(roster: EnemyGroup[]) {
  const [first, ...rest] = roster
  if (!first) return roster
  // In the bandit result the driver is one of the drawn opponents.
  return [{ ...first, count: 1, name: first.namedId ? [wagonDriver[0] + ' · ' + first.name[0], wagonDriver[1] + ' · ' + first.name[1]] as Text : wagonDriver },
    ...(first.count > 1 ? [{ ...first, count: first.count - 1 }] : []), ...rest]
}

export function wagonIncident(face?: number): Text | undefined {
  if (face === 1) return ['Lobos cercam a carroça. O cocheiro se defende com um bastão sobre a carga.',
    'Wolves surround the wagon. The wagoner fends them off with a stick from atop the cargo.']
  if (face === 2 || face === 3) return ['Skulkrins bebem junto ao fogo. O cocheiro está amarrado. A embriaguez dá Vantagem a quem se defende dos ataques dos Skulkrins.',
    'Skulkrins drink around the fire. The wagoner is bound. Their intoxication grants Favor when defending against Skulkrin attacks.']
  if (face === 4) return ['Bandidos cercam a carroça. O cocheiro faz parte do bando e ataca com os cúmplices.',
    'Bandits surround the wagon. The wagoner is part of the gang and attacks alongside his accomplices.']
  if (face === 5 || face === 6) return ['O cocheiro está bêbado e dorme entre garrafas vazias. A carga restante está na carroça.',
    'The wagoner is drunk and asleep among empty bottles. The remaining cargo is on the wagon.']
}

