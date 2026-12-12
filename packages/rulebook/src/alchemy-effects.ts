import type { DamageBase } from './magic'

type AlchemyDamage = { type?: DamageBase; dice: string; trigger?: 'countdown' }

const acidHit = { type: 'Ácido', dice: 'd6' } as const
const sickeningPoison = { type: 'Veneno', dice: 'Cd4', trigger: 'countdown' } as const

// Only damage inflicted by the item or its own effect is shown on the card.
export const alchemyDamage: Partial<Record<string, AlchemyDamage>> = {
  'acid-basic': acidHit,
  'acid-defoliator': acidHit,
  'acid-oxidizing': acidHit,
  'alchemists-fire': { type: 'Fogo', dice: 'd6' },
  'frigid-azote': { type: 'Frio', dice: 'd6' },
  'holy-water': { dice: 'd6' },
  'levin-shell': { type: 'Choque', dice: 'd6' },
  'oil-basic': { type: 'Fogo', dice: 'Cd4', trigger: 'countdown' },
  'oil-bladefire': { type: 'Fogo', dice: 'Cd4', trigger: 'countdown' },
  'poison-basic': sickeningPoison,
  'poison-deadly-nightshade': sickeningPoison,
}

export const alchemyHealing: Partial<Record<string, string>> = {
  'potion-healing-i': 'd6 + 1', 'potion-healing-ii': '2d6 + 2', 'potion-healing-iii': '3d6 + 3',
  'potion-regeneration-i': 'Cd4', 'potion-regeneration-ii': 'Cd6', 'potion-regeneration-iii': 'Cd8',
}

const alchemyByEffect = {
  healing: [
    'potion-healing-i', 'potion-healing-ii', 'potion-healing-iii',
    'potion-regeneration-i', 'potion-regeneration-ii', 'potion-regeneration-iii',
  ],
  mana: ['potion-mana-i', 'potion-mana-ii', 'potion-mana-iii'],
  protection: [
    'candle-calming', 'candle-restful', 'clearbreath', 'ice-skin', 'potion-freedom',
    'potion-invulnerability-i', 'potion-invulnerability-ii', 'potion-invulnerability-iii',
    'potion-cold-resistance', 'potion-fire-resistance', 'potion-shock-resistance',
  ],
  buff: [
    'antitoxin', 'smelling-salts', 'oil-anointing', 'oil-bladefire', 'oil-bloodletter', 'oil-ghostflame',
    'oil-wyrmwound', 'potion-anger-i', 'potion-anger-ii', 'potion-anger-iii', 'potion-flying',
    'potion-giant-strength', 'potion-growth', 'potion-invisibility', 'potion-levitation', 'longbreath',
    'potion-speed-i', 'potion-speed-ii', 'potion-speed-iii',
  ],
  debuff: [
    'acid-basic', 'acid-defoliator', 'acid-oxidizing', 'alchemists-fire', 'dwarfblind-stone',
    'frigid-azote', 'gravebane', 'holy-water', 'levin-shell', 'oil-crones-ire', 'poison-basic',
    'poison-deadly-nightshade', 'poison-truth-serum', 'potion-control-beast', 'potion-control-person',
    'potion-control-monster', 'tanglefoot-bag', 'thunderstone', 'torch-repel-beast', 'torch-sentry',
  ],
} as const

type AlchemyEffect = keyof typeof alchemyByEffect | 'utility'

const effectByItem = new Map<string, AlchemyEffect>(Object.entries(alchemyByEffect).flatMap(([effect, ids]) =>
  ids.map((id) => [id, effect as AlchemyEffect] as const)))

export function effectOfAlchemyItem(id: string): AlchemyEffect | undefined {
  return effectByItem.get(id) ?? (alchemyDamage[id] ? undefined : 'utility')
}
