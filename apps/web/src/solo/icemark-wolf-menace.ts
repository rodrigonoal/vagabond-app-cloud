import type { Text } from './catalog'
import type { SoloState } from './engine'

// Icemark p. 310, T16 #109.
export const wolfMenaceName: Text = ['A ameaça dos lobos', 'The Wolf-Menace']
export const wolfMenaceReward = 15
export const wolfMenaceOffer: Text = [
  'Os pastores mostram o gado morto e oferecem 15 pratas para quem derrotar a matilha.',
  'The herders show you the dead livestock. They offer 15 silver to whoever defeats the pack.',
]
export const wolfMenaceBattle: Text = [
  'Os rastros levam à matilha que atacou o gado dos pastores.',
  'The tracks lead to the pack that attacked the herders’ livestock.',
]

export type WolfMenace = {
  key: string
  origin: string
  mountain: string
  eventFaces: number[]
  companySize?: number
  defeated?: true
  claimed?: true
}

export type WolfMenaceCommand =
  | { type: 'wolfMenace'; action: 'hunt'; key: string }
  | { type: 'wolfMenace'; action: 'claim'; key: string; hero: string; receipt?: string }

export const activeWolfMenaces = (state: SoloState) => (state.wolfMenaces ?? []).filter(hunt => !hunt.claimed)
export const wolfMenaceDestination = (hunt: WolfMenace) => hunt.defeated ? hunt.origin : hunt.mountain
