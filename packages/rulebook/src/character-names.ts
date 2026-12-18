import type { CharacterGender } from './character-rules'
import { glossary } from './glossary'
import { nameInLanguage } from './editorial-names'
import { ancestries, classes, perks } from './people'

const masculine: Readonly<Record<string, string>> = { witch: 'Bruxo' }
const feminine: Readonly<Record<string, string>> = {
  human: 'Humana',
  dwarf: 'Anã',
  elf: 'Elfa',
  draken: 'Draconata',
  centaur: 'Centaura',
  'water-kindled': glossary.people['water-kindled-feminine'],
  'air-kindled': glossary.people['air-kindled-feminine'],
  barbarian: 'Bárbara',
  bard: 'Barda',
  jester: 'Arlequina',
  dancer: 'Dançarina',
  fighter: 'Guerreira',
  gunslinger: 'Pistoleira',
  hunter: 'Caçadora',
  luminary: 'Clériga',
  magus: 'Cavaleira Arcana',
  merchant: 'Mercadora',
  revelator: 'Paladina',
  rogue: 'Ladina',
  sorcerer: 'Feiticeira',
  wizard: 'Maga',
}

type NamedEntry = { id: string; name: string; original: string }

export function characterName(entry: NamedEntry, gender: CharacterGender = 'masculine', english = false) {
  if (english) return entry.original
  return (gender === 'feminine' ? feminine : masculine)[entry.id] ?? entry.name
}

export function namedForCharacter<T extends NamedEntry>(entry: T | undefined, gender?: CharacterGender): T | undefined {
  if (!entry) return undefined
  const name = characterName(entry, gender)
  return name === entry.name ? entry : { ...entry, name }
}

const formerAncestryNames = new Map([
  ['Primordial da Água', glossary.people['water-kindled']],
  ['Primordial do Fogo', glossary.people['flame-kindled']],
  ['Primordial do Ar', glossary.people['air-kindled']],
  ['Primordial do Gelo', glossary.people['frost-kindled']],
  ['Primordial do Relâmpago', glossary.people['spark-kindled']],
  ['Primordial do Ácido', glossary.people['acid-kindled']],
  ['Descendente Infernal', glossary.people.fiend],
  ['Cambiante', 'Dúplice'],
])

export const currentAncestryName = (name: string) => /^homem[- ]rato$/i.test(name.trim()) ? 'Ratazana' : formerAncestryNames.get(name) ?? name

export const englishPeopleNames = new Map([
  ...[...ancestries, ...classes].flatMap((entry) => [entry.name, characterName(entry, 'masculine'), characterName(entry, 'feminine')]
    .map((name) => [name, entry.original] as const)),
  ...perks.map((entry) => [entry.name, nameInLanguage(entry, true)] as const),
])
