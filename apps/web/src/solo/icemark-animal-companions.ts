import { creatureVariants, gmCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { CheckRoll } from './checks'

type RescueCheck = { actor: string; difficulty: number }
export type AnimalRescue = {
  freeing?: RescueCheck
  strength?: CheckRoll
  taming?: RescueCheck & { payer: string; key: string }
  handling?: CheckRoll
  nameRoll?: [number, number]
  adopted?: true
  name?: readonly [string, string]
}
export type AnimalRescueCommand =
  | { type: 'beginWolfTrap'; actor: string; difficulty: number }
  | { type: 'offerWolfRation'; actor: string; difficulty: number; payer: string; key?: string }
  | { type: 'offerHoundRation'; actor: string; difficulty: number; payer: string; key?: string }
  | { type: 'recordWolfCheck' | 'recordHoundCheck' }
  | { type: 'adoptHound'; generated?: true }

export type AnimalCompanion = { namedId: string; hp: number; hound?: true; name?: readonly [string, string] }
export const wolfTamingDifficulty = (survival: number) => survival + 3
export const houndTamingDifficulty = (survival: number) => survival - 2
export const houndMaxHp = 8

// T25 offers an independent d10 for each half of a name.
const starts = [
  ['Sombrio', 'Grim'], ['de Gelo', 'Frost'], ['Escuro', 'Dark'], ['de Sangue', 'Blood'], ['de Ferro', 'Iron'],
  ['de Neve', 'Snow'], ['de Cinza', 'Ash'], ['de Pedra', 'Stone'], ['de Espinho', 'Thorn'], ['Negro', 'Black'],
] as const
const ends = [
  ['Queixo', 'jaw'], ['Garra', 'claw'], ['Presa', 'fang'], ['Pele', 'hide'], ['Bocarra', 'maw'],
  ['Chifre', 'horn'], ['Pata', 'paw'], ['Mordida', 'bite'], ['Dorso', 'back'], ['Olho', 'eye'],
] as const

export function tamedBeastName([first, second]: [number, number]) {
  const start = starts[first - 1]
  const end = ends[second - 1]
  if (!start || !end) return
  const feminine = [2, 3, 4, 5, 7, 8].includes(second)
  const adjective = feminine && start[0].endsWith('o') && !start[0].startsWith('de ') ? start[0].slice(0, -1) + 'a' : start[0]
  return [end[0] + ' ' + adjective, start[1] + end[1]] as const
}

const profile = gmCreatureById.get('wolf')!
export const wolfMaxHp = creatureVariants(profile)[0]!.hp
export const wolfBite = { title: ['Mordida do lobo', 'Wolf bite'] as const, description: [
  'O lobo morde quem tentou abrir a armadilha.',
  'The wolf bites the character who tried to open the trap.',
] as const, sides: 3 as const, directHit: true as const }
export const animalCompanion = (animal: AnimalCompanion) => animal.hound
  ? { namedId: animal.namedId, hp: animal.hp, profileId: 'dog', variant: 1, armor: 0,
    name: animal.name ?? ['Cão resgatado', 'Rescued hound'] as const, maxHp: houndMaxHp }
  : { namedId: animal.namedId, hp: animal.hp, profileId: profile.id, armor: profile.armor ?? undefined,
    name: ['Lobo resgatado', 'Rescued wolf'] as const, maxHp: wolfMaxHp }
