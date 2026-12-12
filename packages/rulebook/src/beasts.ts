import data from './beast-reference.json' with { type: 'json' }

export const beasts = data
export type Beast = Omit<typeof beasts[number], 'stats'> & {
  stats: { Speed: string; Armor: string }
    & Partial<Record<'Zone' | 'Morale' | '# Appearing' | 'Senses' | 'Immune' | 'Weak' | 'Status Immunities', string>>
}

// Alpha 5 pp. 37 and 97: Savagery increases the effective level at levels 4 and 8.
export const savageryBonus = (druidLevel: number) => Math.floor(druidLevel / 4)

export function maxBeastHitDice(druidLevel: number) {
  return druidLevel + savageryBonus(druidLevel)
}

export function druidLevelForBeast(hitDice: number) {
  return Math.max(1, Math.ceil(4 * hitDice / 5))
}


// Venom delivered by the attack in the Alpha 4 stat block, including venom that
// applies a condition. A bite that transmits a disease is a different case.
export const beastsWithVenomousAttacks = new Set([
  'centipede-giant',
  'scorpion-giant',
  'snake-cobra',
  'snake-pit-viper',
  'snake-giant-poisonous',
  'spider-giant-black-widow',
  'spider-giant-crab',
  'spider-giant-tarantella',
  'spider-giant',
])

export const mountSizes = new Set(['Large', 'Huge', 'Giant', 'Colossal'])
