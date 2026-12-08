import { dayMinutes } from './livestock'
import type { Text } from './catalog'
import { icemarkHexOnRay } from './icemark-geometry'
import { icemarkLocationHex, icemarkLocationId, isCaravanPlain } from './icemark-world'
import type { WarbandFamily } from './icemark-warband'

export const caravanTitle: Text = ['Recuperar uma caravana perdida', 'Recover a lost caravan']

const incidents = [
  { family: 'bandit', detail: ['Bandidos emboscaram a caravana e levaram a carga.', 'Bandits ambushed the caravan and took the cargo.'] },
  { family: 'troll', detail: ['Trolls do gelo atacaram a caravana e rondam os destroços.', 'Ice trolls attacked the caravan and still prowl around the wreckage.'] },
  { family: 'skulkrin', detail: ['Skulkrins vasculham o que restou da caravana.', 'Skulkrins scavenge what remains of the caravan.'] },
  { family: 'skraeth', detail: ['Os Skraeth’khar exigem resgate por quem capturaram.', 'The Skraeth’khar demand ransom for their captives.'] },
] as const satisfies readonly { family: WarbandFamily; detail: Text }[]

export const caravanIncident = (face: number) => face >= 1 && face <= 6 ? incidents[Math.max(0, face - 3)] : undefined

export function caravanSite(issuer: string | undefined, first: number, second: number, direction: number) {
  const start = icemarkLocationHex(issuer)
  const site = start && icemarkHexOnRay(start, direction, first + second)
  const id = site && icemarkLocationId(site)
  return id && isCaravanPlain(id) ? id : undefined
}

function caravanDistances(issuer: string | undefined) {
  const options: [number, number, number][] = []
  for (let first = 1; first <= 6; first++) {
    for (let second = 1; second <= 6; second++) {
      for (let direction = 1; direction <= 6; direction++) {
        if (caravanSite(issuer, first, second, direction)) options.push([first, second, direction])
      }
    }
  }
  return options
}

export const canLocateCaravan = (issuer?: string) => caravanDistances(issuer).length > 0

// Each valid ordered combination of the distance and direction dice is equally likely.
export function rollCaravanSurvey(issuer?: string) {
  const options = caravanDistances(issuer)
  const route = options[Math.floor(Math.random() * options.length)]
  if (route) return [...route, 1 + Math.floor(Math.random() * 6)]
}

export const caravanLastDay = (acceptedAt: number) => Math.floor(acceptedAt / dayMinutes) + 2
export const caravanWorkersAlive = (acceptedAt: number, arrivedAt: number) => arrivedAt < caravanLastDay(acceptedAt) * dayMinutes
