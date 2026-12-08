import type { Text } from './catalog'
import { icemarkHexOnRay } from './icemark-geometry'
import type { EnemyGroup } from './icemark-missions'
import type { WarbandFamily } from './icemark-warband'
import { icemarkLocationHex, icemarkLocationId, icemarkPlace } from './icemark-world'

export const cursedTitle: Text = ['Investigar um lugar amaldiçoado', 'Investigate a cursed site']
export const mountainBountyTitle: Text = ['Eliminar um bandido procurado', 'Eliminate a wanted bandit']
export const shatteredMonolith: Text = ['Restam apenas fragmentos do monólito destruído.', 'Only fragments of the shattered monolith remain.']

const incidents = [
  { rumor: ['Um monólito negro brilha em vermelho à noite.', 'A black monolith glows red at night.'],
    arrival: ['Espectros emergem do monólito.', 'Spectres emerge from the monolith.'] },
  { rumor: ['Uma luz púrpura ilumina as ruínas de um templo.', 'A purple light shines in the ruins of a temple.'],
    arrival: ['Guerreiros esqueletos avançam pelas ruínas.', 'Skeleton warriors advance through the ruins.'] },
  { rumor: ['Os mortos de um antigo pântano estão inquietos.', 'The dead in an ancient marsh are restless.'],
    arrival: ['Mortos-vivos emergem do pântano.', 'Undead emerge from the marsh.'], family: 'undead' },
  { rumor: ['Estacas cercam um túmulo antigo.', 'Stakes surround an ancient burial mound.'],
    arrival: ['A chegada da companhia interrompe um ritual Ulrok.', 'The company interrupts an Ulrok ritual.'], family: 'ulrok' },
  { rumor: ['Animais apareceram sem sangue numa propriedade abandonada.', 'Animals were found drained of blood at an abandoned farm.'],
    arrival: ['Mortos-vivos emboscam a companhia entre as construções.', 'Undead ambush the company among the farm buildings.'], family: 'undead' },
  { rumor: ['Há movimento num antigo campo de batalha.', 'Movement was spotted on an old battlefield.'],
    arrival: ['Guerreiros esqueletos se erguem no campo de batalha.', 'Skeleton warriors rise on the battlefield.'] },
] as const satisfies readonly { rumor: Text; arrival: Text; family?: WarbandFamily }[]

export const cursedIncident = (face?: number) => face === undefined ? undefined : incidents[face - 1]
export function cursedFamily(face: number) {
  const incident = cursedIncident(face)
  return incident && 'family' in incident ? incident.family : undefined
}

export function cursedSite(issuer: string | undefined, faces: readonly number[]) {
  const [first, second, direction] = faces
  const origin = icemarkLocationHex(issuer)
  const hex = origin && first && second && direction && icemarkHexOnRay(origin, direction, first + second)
  if (!hex) return
  const id = icemarkLocationId(hex)
  return icemarkPlace(id)?.kind === 'settlement' ? undefined : id
}

export function cursedFixedRoster(face: number, company: number): EnemyGroup[] | undefined {
  if (face === 1) return [
    { profile: 'wraith', name: ['Feiticeiro Espectral', 'Spectre Sorcerer'], count: 1, undead: true },
    ...(company > 1 ? [{ profile: 'wight', name: ['Guerreiro Espectral', 'Spectre Warrior'] as Text, count: company - 1, undead: true as const }] : []),
  ]
  if (face === 2 || face === 6) return [
    { profile: 'skeleton', name: ['Guerreiro Esqueleto', 'Skeleton Warrior'], count: company, weapon: 'longsword', undead: true },
  ]
}
