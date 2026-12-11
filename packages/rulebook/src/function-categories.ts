// Presentation and search tags shared by spells and alchemical items (Alpha 5 iconography matrix).
// They never replace damage bases, item types or any mechanical metadata.
export const functionCategories = [
  'destruction', 'control', 'protection', 'restoration', 'enhancement',
  'utility', 'transformation', 'influence', 'creation', 'mobility',
] as const
export type FunctionCategory = (typeof functionCategories)[number]

const spellsByCategory: Record<FunctionCategory, readonly string[]> = {
  destruction: ['burn', 'disintegrate', 'erupt', 'frostburn', 'goop', 'leech', 'missile', 'rust'],
  control: ['adhere', 'apoplex', 'confuse', 'doom', 'fear', 'freeze', 'gas', 'hold', 'sleep', 'sprout', 'zap'],
  protection: ['dispel', 'ward'],
  restoration: ['cure', 'hymn', 'life', 'mend'],
  enhancement: ['bless', 'enchant', 'guide'],
  utility: ['amplify', 'aqua', 'gust', 'junk', 'kinesis', 'knock', 'light', 'moon', 'terraform'],
  transformation: ['enflesh', 'polymorph', 'shrink'],
  // Disguise is stored as morph.
  influence: ['babble', 'charm', 'color', 'fade', 'fog', 'mirage', 'morph', 'mute', 'shade', 'speak', 'truth'],
  creation: ['animate', 'beast', 'forge', 'hand', 'raise'],
  mobility: ['blink', 'levitate', 'portal', 'tempo'],
}

const alchemyByCategory: Record<FunctionCategory, readonly string[]> = {
  destruction: ['acid-basic', 'acid-defoliator', 'acid-oxidizing', 'alchemists-fire', 'holy-water', 'oil-basic',
    'poison-basic', 'poison-deadly-nightshade'],
  control: ['adhesive', 'candle-insectbane', 'dwarfblind-stone', 'frigid-azote', 'gravebane', 'insect-repellent',
    'levin-shell', 'potion-control-beast', 'potion-control-person', 'potion-control-monster', 'tanglefoot-bag',
    'thunderstone', 'torch-repel-beast'],
  protection: ['candle-calming', 'candle-restful', 'clearbreath', 'ice-skin', 'longbreath', 'potion-freedom',
    'potion-invulnerability-i', 'potion-invulnerability-ii', 'potion-invulnerability-iii',
    'potion-cold-resistance', 'potion-fire-resistance', 'potion-shock-resistance'],
  restoration: ['antitoxin', 'potion-healing-i', 'potion-healing-ii', 'potion-healing-iii', 'potion-mana-i',
    'potion-mana-ii', 'potion-mana-iii', 'potion-regeneration-i', 'potion-regeneration-ii', 'potion-regeneration-iii',
    'smelling-salts'],
  enhancement: ['oil-anointing', 'oil-bladefire', 'oil-bloodletter', 'oil-crones-ire', 'oil-ghostflame',
    'oil-wyrmwound', 'potion-giant-strength', 'splash-catalyst'],
  utility: ['alkahest', 'candle-basic', 'darksight-powder', 'perfume', 'potion-clairaudience', 'potion-clairvoyance',
    'potion-esp', 'shriek-paste', 'soap', 'sunrod', 'toothpaste', 'torch-basic', 'torch-frigidflame', 'torch-sentry',
    'tindertwig'],
  transformation: ['potion-diminution', 'potion-gaseous-form', 'potion-growth', 'potion-polymorph'],
  influence: ['poison-truth-serum', 'potion-anger-i', 'potion-anger-ii', 'potion-anger-iii', 'potion-invisibility',
    'smoke-stick'],
  creation: ['acid-green-slime', 'homunculus-soup', 'instant-rope', 'instant-wall'],
  mobility: ['potion-flying', 'potion-levitation', 'potion-speed-i', 'potion-speed-ii', 'potion-speed-iii'],
}

const index = (groups: Record<FunctionCategory, readonly string[]>) =>
  new Map(functionCategories.flatMap((category) => groups[category].map((id) => [id, category] as const)))
const spellCategories = index(spellsByCategory)
const alchemyCategories = index(alchemyByCategory)

export const categoryOfSpell = (id: string) => spellCategories.get(id)
export const categoryOfAlchemyItem = (id: string) => alchemyCategories.get(id)
