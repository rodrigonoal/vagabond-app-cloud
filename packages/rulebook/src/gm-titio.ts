import bestiary from './titio.json' with { type: 'json' }

// The 2024 text stays in Portuguese. Translate only the indexes used by the
// existing movement, search, zone and action parsers. There is no printed TL.
const movement: Record<string, string> = {
  '— (Natação 2× Padrão)': "0' (Swim 60')",
  'Padrão (Natação)': "30' (Swim 30')",
  '½ Padrão (Voo Padrão)': "15' (Fly 30')",
  '½ Padrão (Natação)': "15' (Swim 15')",
  '0 (Natação Padrão)': "0' (Swim 30')",
  '½ Padrão (Natação Padrão)': "15' (Swim 30')",
  '—': "0'",
}
const vocabulary: Record<string, string> = {
  Sentidos: 'Senses',
  Armadura: 'Armor',
  Imunidade: 'Immune',
  Imunidades: 'Immune',
  Fraqueza: 'Weak',
  Fraquezas: 'Weak',
  'Imunidades a condições': 'Status Immunities',
  Frio: 'Cold',
  Fogo: 'Fire',
  Choque: 'Shock',
  Veneno: 'Poison',
  Ácido: 'Acid',
  Contusão: 'Blunt',
  Cego: 'Blinded',
  Fadiga: 'Fatigue',
  Caído: 'Prone',
  Enjoado: 'Sickened',
  Enfeitiçado: 'Charmed',
  Paralisado: 'Paralyzed',
  Inconsciente: 'Unconscious',
  'Em Fúria': 'Berserk',
  Confuso: 'Confused',
  Amedrontado: 'Frightened',
  Sufocando: 'Suffocating',
}
const tags: Record<string, string> = {
  'Ataque corpo a corpo': 'Melee Attack',
  'Ataque à distância': 'Ranged Attack',
  Ataque: 'Attack',
  Conjurar: 'Cast',
  'Aura Próxima': 'Near Aura',
  'Aura Imediata': 'Close Aura',
  Próximo: 'Near',
  Fortitude: 'Endure',
}
function indexedAction(line: string) {
  return line.replace(
    /\[([^\]]+)\]/,
    (_, text: string) =>
      '[' +
      text
        .split(/(, | \| | \()/)
        .map((k) => tags[k] ?? k)
        .join('') +
      ']',
  )
}
export const winterProfiles = bestiary.map((entry) => {
  const { key, name, hd, hp, kind, zone, morale, speed, description, traits, actions, abilities } = entry
  const stats: Record<string, string> = {
    HD: String(hd),
    HP: String(hp),
    Speed: movement[speed],
    Zone: zone === 'Retaguarda' ? 'Backline' : zone === 'Linha intermediária' ? 'Midline' : 'Frontline',
    Morale: String(morale),
  }
  for (const [label, value] of traits)
    stats[vocabulary[label]] = value
      .replace(/\.$/, '')
      .split(', ')
      .map((v) => vocabulary[v] ?? v)
      .join(', ')
  const type = kind.startsWith('Feérico')
    ? kind.includes('Wyrm')
      ? 'Fae (Wyrm)'
      : 'Fae'
    : kind.startsWith('Morto-Vivo')
      ? 'Undead'
      : kind.split(' ')[0]
  const size = kind.includes('Enorme') ? 'Huge' : kind.includes('Grande') ? 'Large' : 'Medium'
  return {
    id: 'titio-' + key,
    name,
    original: name,
    hd,
    hp,
    type,
    size,
    source: 'titio' as const,
    homebrew: true as const,
    page: 0,
    entry,
    stats,
    description,
    threat: '',
    translation: [...actions, ...abilities],
    actions: ['ACTIONS', ...actions.map(indexedAction), 'ABILITIES', ...abilities],
  }
})
export const winterById = new Map(winterProfiles.map((p) => [p.id, p]))
