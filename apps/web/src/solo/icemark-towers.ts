import type { Text } from './catalog'
import type { SoloState } from './engine'

export type TowerBlessing = 'sustenance' | 'firstStrike' | 'healer' | 'pathfinder' | 'shelter' | 'blades'
export type TowerState = {
  inside?: string
  expelledUntil?: Record<string, number>
  blessings?: Partial<Record<TowerBlessing, number>>
}

export const towerSource = 'Icemark v1.4 · pp. 98–99, 104, 449 (T14)'

export const towerBlessings: Record<TowerBlessing, { title: Text; effect: Text; clue: Text }> = {
  sustenance: {
    title: ['Sustento da Torre', 'Sustenance of the Tower'],
    effect: ['Acampe sem gastar rações até o fim deste dia.', 'Camp without spending rations through the end of today.'],
    clue: ['Só os túneis levam à cidade de Imiriel.', 'Only the tunnels lead to the city of Imiriel.'],
  },
  firstStrike: {
    title: ['Primeiro Golpe', 'First Strike'],
    effect: ['A companhia age primeiro, mesmo se for surpreendida, até o fim do próximo dia.', 'The company acts first, even if surprised, through the end of tomorrow.'],
    clue: ['Procure a prisão de Thulad Deep na Floresta de Farorn.', 'Seek the prison of Thulad Deep in the Forest of Farorn.'],
  },
  healer: {
    title: ['Toque do Curandeiro', 'Healer’s Touch'],
    effect: ['Vantagem nos testes de Medicina até o fim do próximo dia.', 'Favor on Medicine Checks through the end of tomorrow.'],
    clue: ['Procure a torre de Tarilane na Passagem de Thudrane.', 'Seek the tower of Tarilane in the Pass of Thudrane.'],
  },
  pathfinder: {
    title: ['Intuição do Guia', 'Pathfinder’s Insight'],
    effect: ['Vantagem em Sobrevivência para se orientar até o fim do próximo dia.', 'Favor on Survival to regain your bearings through the end of tomorrow.'],
    clue: ['Procure as minas anãs de Anvulane nas Montanhas de Anvulane.', 'Seek the dwarven mines of Anvulane in the Mountains of Anvulane.'],
  },
  shelter: {
    title: ['Maestria de Abrigo', 'Shelter Mastery'],
    effect: ['Vantagem em Sobrevivência para acampar até o fim do próximo dia.', 'Favor on Survival to make camp through the end of tomorrow.'],
    clue: ['Procure a cidade subterrânea de Toruliel na Floresta de Fangrim.', 'Seek the underground city of Toruliel in the Forest of Fangrim.'],
  },
  blades: {
    title: ['Lâminas da Fúria', 'Blades of Fury'],
    effect: ['As armas causam +1 de dano até o fim do próximo dia.', 'Weapons deal +1 damage through the end of tomorrow.'],
    clue: ['Procure as catacumbas de Thangrun na Floresta de Thangrun.', 'Seek the catacombs of Thangrun in the Forest of Thangrun.'],
  },
}

const byFace = ['sustenance', 'firstStrike', 'healer', 'pathfinder', 'shelter', 'blades'] as const
const dayMinutes = 24 * 60

export function towerEvent(face: number, minute: number) {
  if (!Number.isInteger(face) || face < 1 || face > 10) return
  const endOfToday = (Math.floor(minute / dayMinutes) + 1) * dayMinutes
  const blessing = byFace[face - 5]
  return { blessing, until: endOfToday + (blessing && blessing !== 'sustenance' ? dayMinutes : 0) }
}

export function towerEntryBlocked(state: SoloState, site = state.current) {
  return !!site && (state.tower?.expelledUntil?.[site] ?? 0) > state.minute
}

export function hasTowerBlessing(state: SoloState, blessing: TowerBlessing) {
  return (state.tower?.blessings?.[blessing] ?? 0) > state.minute
}

export function towerBlessingLastDay(state: SoloState, blessing: TowerBlessing) {
  const until = state.tower?.blessings?.[blessing]
  return until === undefined ? undefined : until / dayMinutes
}

export function towerBonusText(state: SoloState, blessing: TowerBlessing): Text | undefined {
  return hasTowerBlessing(state, blessing) ? towerBlessings[blessing].title : undefined
}
