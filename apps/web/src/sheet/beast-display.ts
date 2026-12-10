import { formatDistance } from '@vagabond/domain/distance'

const sizes: Record<string, string> = {
  Small: 'Pequeno', Medium: 'Médio', Large: 'Grande', Huge: 'Enorme', Giant: 'Gigante',
  Colossal: 'Colossal', '[Small/Medium]': 'Pequeno ou médio',
}

export const creatureStatLabels: Record<string, string> = {
  Speed: 'Velocidade', Senses: 'Sentidos', Armor: 'Armadura', Immune: 'Imunidade', Weak: 'Fraqueza',
  'Status Immunities': 'Imunidade a condições',
}

const terms: Record<string, string> = {
  'as Unarmored plus Shield': 'sem armadura + escudo', 'as Chain plus Shield': 'como cota de malha + escudo',
  Unarmored: 'sem armadura', Leather: 'couro', Chain: 'cota de malha', Plate: 'placas', as: 'como',
  'with Glide': 'ao planar', Climb: 'Escalar', Cling: 'Aderir', Fly: 'Voar', Swim: 'Nadar',
  Echolocation: 'Ecolocalização', Darksight: 'Visão no escuro', Sickened: 'Enjoado',
  'Blunt from non-Relics': 'Contusão de fontes que não sejam relíquias',
  'Physical from non-Relics': 'Dano físico de fontes que não sejam relíquias',
  'Physical from Silvered Weapons': 'Dano físico de armas prateadas',
  'Damage from Silvered Weapons': 'Dano de armas prateadas',
  'damage from axes': 'dano de machados', 'See table below': 'Consulte a tabela na página indicada',
  'only in labyrinth mushrooms': 'somente nos cogumelos do labirinto',
  Allsight: 'Visão total', Blindsight: 'Visão cega', Seismicsense: 'Sentido sísmico', Telepathy: 'Telepatia',
  Far: 'Distante', Near: 'Próximo', Phase: 'Movimento em fase', Shield: 'escudo', Hide: 'peles', Bark: 'casca',
  plus: '+', Acid: 'Ácido', Blunt: 'Contusão', Cold: 'Frio', Fire: 'Fogo', Magic: 'Magia', Physical: 'Físico',
  Pierce: 'Perfuração', Poison: 'Veneno', Shock: 'Choque', Slash: 'Corte',
  Berserk: 'Em Fúria', Blinded: 'Cego', Blindness: 'Cegueira', Charmed: 'Enfeitiçado', Confused: 'Confuso',
  Dazed: 'Atordoado', Fatigued: 'Fadiga', Fatigue: 'Fadiga', Frightened: 'Amedrontado', Incapacitated: 'Incapacitado',
  Paralyzed: 'Paralisado', Prone: 'Caído', Restrained: 'Contido', Suffocating: 'Sufocando',
  Sufffocating: 'Sufocando', Unconscious: 'Inconsciente',
}
const statPattern = new RegExp(`\\b(?:${Object.keys(terms).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g')

export function beastSize(size: string, english: boolean) {
  return english ? size : sizes[size] ?? size
}

export function beastStatText(value: string, english: boolean) {
  const distances = value.replace(/(\d+)['’′]/g, (_, feet: string) => formatDistance(Number(feet), english, true))
  return english ? distances : distances.replace(statPattern, (term) => terms[term])
}

export function beastRuleText(line: string) {
  const separator = line.indexOf(':')
  if (separator < 0) return { name: line, text: '' }
  return { name: line.slice(0, separator), text: line.slice(separator + 1).trim() }
}
