import { rollQuickDice } from '@vagabond/domain/quick-roll'
import type { Text } from './catalog'

export const structureNames = {
  tavern: ['Taverna', 'Tavern'], guardhouse: ['Casa da Guarda', 'Guardhouse'], hall: ['Salão do Governante', 'Lord’s Hall'],
  sewers: ['Entrada dos esgotos', 'Sewer entrance'], arena: ['Arena', 'Arena'], academy: ['Academia', 'Academy'],
  armoury: ['Arsenal', 'Armoury'], crafters: ['Guilda de Artesãos', 'Crafters’ Guild'], market: ['Bairro do Mercado', 'Market Quarter'],
  temple: ['Templo', 'Temple'], plaza: ['Praça Pública', 'Public Plaza'], warehouses: ['Armazéns', 'Warehouses'],
  stables: ['Estábulos Militares', 'Military Stables'], trainingGrounds: ['Campo de Treino', 'Training Grounds'],
} as const satisfies Record<string, Text>

export type Structure = keyof typeof structureNames
export type UrbanSite = { name: Text; settlementType?: 'city' | 'fortress'; realm?: string }
export type Settlement = { establishments: Structure[]; rolls: number[]; generatedAt: number }

const capitals = new Set(['Imgorad', 'Glormane', 'Carangrane', 'Imiriel'])
const city: readonly Structure[] = ['academy', 'armoury', 'crafters', 'market', 'market', 'market', 'temple', 'plaza', 'arena', 'warehouses']
const fortress: readonly Structure[] = ['armoury', 'market', 'temple', 'stables', 'trainingGrounds', 'warehouses']

export const settlementDice = (site: UrbanSite) => site.settlementType === 'city' ? { count: 6, sides: 10 as const } : { count: 4, sides: 6 as const }

export function settlementLayout(site: UrbanSite, rolls: readonly number[]) {
  const citySite = site.settlementType === 'city'
  const mandatory: Structure[] = ['tavern', 'guardhouse', 'hall']
  if (citySite) mandatory.push('sewers')
  const capital = citySite && capitals.has(site.name[1])
  if (capital) mandatory.push('arena')
  const table = citySite ? city : fortress
  const accepted = [...new Set(rolls)].filter(face => table[face - 1] && (face !== 9 || !capital && site.realm !== 'fey'))
  const establishments = [...new Set([...mandatory, ...accepted.map(face => table[face - 1]!)])]
  return { establishments, remaining: Math.max(0, settlementDice(site).count - accepted.length) }
}

export function rollSettlement(site: UrbanSite, previous: readonly number[]) {
  const { sides } = settlementDice(site)
  const faces: number[] = []
  while (faces.length < 120 && settlementLayout(site, [...previous, ...faces]).remaining) {
    faces.push(rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!)
  }
  return faces
}
