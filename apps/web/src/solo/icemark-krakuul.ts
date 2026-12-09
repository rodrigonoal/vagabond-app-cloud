import type { Text } from './catalog'
import type { SupportingCreature } from './tactical-setup'

// Icemark pp. 308–309. Krakuul's companion statistics are specific to this encounter.
export const krakuulRansom = 20
export const krakuulId = 'icemark-krakuul'
export const krakuulMaxHp = 16
export type ShackledOutcome = 'decline' | 'free' | 'recruit' | 'recorded'
type PaidDecision = { decision: 'free' | 'recruit'; hero: string; key?: string }
type UnpaidDecision = { decision: 'decline' | 'pass'; hero?: never; key?: never }
export type ShackledDecision = PaidDecision | UnpaidDecision
export type ShackledCommand = { type: 'resolveShackledStrength' } & ShackledDecision

export function krakuulAlly(hp: number): Omit<SupportingCreature, 'name'> & { name: Text } {
  return { namedId: krakuulId, profileId: krakuulId, name: ['Krakuul', 'Krakuul'], hp, maxHp: krakuulMaxHp, armor: 0 }
}

export const shackledOffer: Text = [
  'Um traficante oferece por 20 pratas a liberdade do Troll do Gelo que carrega acorrentado.',
  'A slave trader asks 20 silver for the freedom of the Ice Troll he holds in chains.',
]
export const hangingCages: Text = [
  'Gaiolas de ferro balançam nos galhos. Esqueletos jazem lá dentro, cobertos pela geada.',
  'Iron cages sway from the branches. Frost covers the skeletons inside.',
]
