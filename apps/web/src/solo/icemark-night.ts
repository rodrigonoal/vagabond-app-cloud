import type { Text } from './catalog'
import type { EnemyGroup } from './icemark-missions'
import { nightleechWarband } from './icemark-dungeon-contracts'
import { wolfPack } from './icemark-wolves'

export type NightKind = 'mosqkrins' | 'wolves' | 'nightleeches' | 'undead' | 'wolfshadows'

// Icemark v1.4, T2, pp. 426–427, Night column.
const table: readonly NightKind[] = [
  'mosqkrins', 'wolves', 'nightleeches', 'nightleeches', 'undead', 'undead', 'undead',
  'wolfshadows', 'wolfshadows', 'wolfshadows',
]
export const nightKind = (face?: number) => face === undefined ? undefined : table[face - 1]
export const nightTitle: Record<NightKind, Text> = {
  mosqkrins: ['Mosqkrins', 'Mosqkrins'],
  wolves: ['Lobos', 'Wolves'],
  nightleeches: ['Sanguessugas noturnas', 'Nightleeches'],
  undead: ['Mortos-vivos', 'Undead'],
  wolfshadows: ['Lobos-sombra', 'Wolfshadows'],
}

export function nightPack(kind: Exclude<NightKind, 'undead'>, companySize: number, faces: readonly number[]) {
  const count = Math.max(3, companySize)
  if (kind === 'wolves') return wolfPack(count, faces, true)
  if (kind === 'nightleeches') return nightleechWarband(count, faces)
  if (kind === 'wolfshadows') return {
    roster: [{ profile: 'wolfshadow', name: ['Lobo-sombra', 'Wolfshadow'], count, undead: true }],
    remaining: 0,
  } satisfies { roster: EnemyGroup[]; remaining: number }
  const ordinary = faces.filter(face => face <= 8).length
  const venom = faces.length - ordinary
  const roster: EnemyGroup[] = [
    { profile: 'mosqkrin', name: ['Mosqkrin', 'Mosqkrin'], count: ordinary },
    { profile: 'mosqkrin-venom', name: ['Mosqkrin venenoso', 'Venom Mosqkrin'], count: venom },
  ]
  return { roster: roster.filter(group => group.count > 0), remaining: count + 2 - faces.length }
}
