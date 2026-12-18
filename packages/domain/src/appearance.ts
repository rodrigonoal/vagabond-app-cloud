import { ancestries } from '@vagabond/rulebook/people'
import { characterName, currentAncestryName } from '@vagabond/rulebook/character-names'
import type { CharacterGender } from './choices'

// Shadow, midtone, highlight. Shared identifiers preserve compatible colors.
export const palette = {
  honey: ['#ab5847', '#e8a36e', '#ffd599'],
  sand: ['#d5806a', '#ffd0a1', '#fff1cb'],
  bronze: ['#843e40', '#ca7750', '#ffa66d'],
  umber: ['#592e38', '#995241', '#e29059'],
  ebony: ['#422638', '#69403c', '#b36c4b'],
  moss: ['#355944', '#79a756', '#c2d979'],
  jade: ['#26524e', '#48a08b', '#8ad2a6'],
  azure: ['#334287', '#5b99e5', '#97f4fc'],
  ice: ['#5282b9', '#9edff8', '#f3ffff'],
  pearl: ['#9689aa', '#ddd9eb', '#fffbe7'],
  plum: ['#583968', '#a46ac0', '#f0b4fb'],
  rose: ['#812f4a', '#c6455e', '#fda07c'],
  copper: ['#692d38', '#bf5134', '#ff934b'],
  coal: ['#2b2236', '#44344c', '#80617a'],
  stone: ['#45506a', '#828c9d', '#ccdcd5'],
  sun: ['#a75936', '#e9a64a', '#ffe598'],
  teal: ['#243954', '#287b80', '#6bc6ae'],
  indigo: ['#342b67', '#6253ad', '#b098ef'],
  lime: ['#548039', '#a2cc49', '#f1f89c'],
  emerald: ['#145443', '#20ad70', '#a0fca2'],
  amber: ['#9b4828', '#ed8b26', '#ffe875'],
  coral: ['#9a3459', '#fb727e', '#ffcab0'],
  amethyst: ['#583585', '#ab6ae7', '#f4bcff'],
  pine: ['#183739', '#26614c', '#539666'],
  rust: ['#5b2833', '#a4422e', '#e97946'],
  crimson: ['#851c39', '#e32b3c', '#ff7152'],
  walnut: ['#47283a', '#844436', '#be7650'],
  gold: ['#ce691a', '#f99c2d', '#ffd460'],
  slate: ['#302942', '#534463', '#88769a'],
  black: ['#05050b', '#080810', '#26263b'],
  midnight: ['#191931', '#2c273e', '#565070'],
  ginger: ['#972f28', '#ef6221', '#ffb841'],
  chestnut: ['#502335', '#8e3927', '#d26332'],
  cream: ['#bb8e6e', '#f7dca8', '#fff3d4'],
}
export type Color = keyof typeof palette
// Each row follows its illustrated sheet. Keep both new cuts after the
// existing options, including the earlier one-off additions.
export const wardrobe = {
  'dwarf': [['highFan','wildWaves','mountainRunner'],['croppedTuft','cloudCurls','pathfinder']],
  'draken': [['quiff','wolfCut','dojo'],['twinKnots','bluntBob','ridgeCoat']],
  'kobold': [['sailfin','ramCurl','slingCoat'],['oryx','quills','scaleHood']],
  'lepus': [['jackrabbit','lopEars','burrowGi'],['bunnyKnot','velvetLoop','trailCowl']],
  'grimalkin': [['lynxTufts','leonine','shadowCoat'],['ruffPlait','snowCat','lunarCape']],
  'ratman': [['topknot','curls','mantle'],['pixie','waves','mantle']],
  'golem': [['steps','crag','quarry'],['stoneBloom','sunDisc','ceremonial']],
  'acid-kindled': [['resinBlock','globules','dojoFoam'],['jellyBuns','slimeSurge','scoutHood']],
  'water-kindled': [['splashCrown','tidalCurl','reefDiver'],['tidePools','waterGlobe','surfSilk']],
  'flame-kindled': [['triFlame','cinderRoll','fireSash'],['torchBraid','fireFan','fireDancer']],
  'frost-kindled': [['iceSwell','pineTail','alpine'],['snowCurls','braidCoil','snowWrap']],
  'air-kindled': [['twister','breezeBraid','updraft'],['cloudBob','galeTails','zephyr']],
  'harpy': [['falconCut','hornedOwl','skyScout'],['pinnedPlume','highPlume','skyDancer']],
  'centaur': [['maneRidge','maneStream','postRider'],['forelock','angledBob','outrider']],
  'changeling': [['pompadour','razor','trickster'],['twinBuns','streamer','acrobat']],
  'halfling': [['quiff','pageboy','courier'],['fountain','coronet','apron']],
  'orc': [['mane','locs','wrestler'],['bob','windswept','huntress']],
  'elf': [['cascade','fan','pathfinder'],['chignon','bob','petals']],
  'human': [['topknot','mane','wayfarer'],['pixie','puffs','brawler']],
  'fiend': [['quiff','mane','outlaw'],['chignon','cascade','dancer']],
  'goblin': [['shag','topknot','scavenger'],['plaits','pixie','acrobat']],
  'spark-kindled': [['undercut', 'tousled', 'scout'], ['windswept', 'bob', 'wraps']],
} as const
type Wardrobe = (typeof wardrobe)[keyof typeof wardrobe][number]
export const hairStyles = ['crop', 'sweep', 'curls', 'braids', 'crest', 'tied', 'buzz', 'bare', 'cowl', 'ringlets', 'streak', 'waves'] as const
export const armorStyles = ['light-armor', 'medium-armor', 'heavy-armor'] as const
export const outfits = [...armorStyles, 'scarf', 'robe', 'court', 'vest', 'mantle', 'coat', 'tunic', 'hide', 'habit', 'waistcoat', 'overcoat', 'traveler', 'silk'] as const
const shortList = ['none', 'stubble', 'trim', 'full', 'moustache'] as const
export const beards = [...shortList, 'braided', 'forked'] as const
export const marks = ['plain', 'paint', 'scar', 'freckles', 'jewel', 'rings', 'spots', 'sparks', 'eyepatch', 'weathered'] as const
export const earShapes = ['round', 'pointed', 'torn', 'notched', 'folded', 'pierced', 'asymmetric', 'scarred'] as const
export type Appearance = {
  skin: Color
  dye: Color
  eyes: Color
  fabric: Color
  spineColor?: Color | 'ivory'
  // Absent on legacy Harpies and when feathers follow the hair dye.
  wingColor?: Color
  earShape?: (typeof earShapes)[number]
  trimColor?: Color
  secondaryColor?: Color
  lightningColor?: Color
  hornShape?: 'ram' | 'upright' | 'swept' | 'curved' | 'forked'
  tailStyle?: 'spined' | 'tailless'
  hornColor?: Color | 'ivory'
  tailColor?: Color | 'element'
  hair:
    | Wardrobe[0 | 1]
    | (typeof hairStyles)[number]
    | 'hood'
    | 'merchant'
    | 'brute'
    | 'horns'
    | 'frill'
    | 'fins'
    | 'spines'
    | 'tuft'
    | 'fold'
    | 'tips'
    | 'sides'
    | 'visor'
    | 'mask'
    | 'rune'
    | 'crown'
    | 'wave'
    | 'drop'
    | 'foam'
    | 'swirl'
  outfit: (typeof outfits)[number] | Wardrobe[2] | 'laurewind'
  beard: (typeof beards)[number]
  detail: (typeof marks)[number]
}
type Base = {
  skins: Color[]
  hair: Appearance['hair']
  fabric: Color
  dye: Color
  beard: Appearance['beard']
}
const natural: Color[] = ['honey', 'sand', 'bronze', 'umber', 'ebony']
function base(
  skins: Color[],
  hair: Appearance['hair'] = 'crop',
  fabric: Color = 'teal',
  dye: Color = 'copper',
  beard: Appearance['beard'] = 'none'
): Base {
  return { skins, hair, fabric, dye, beard }
}
const fur: Color[] = ['pearl', 'honey', 'umber', 'coal', 'stone', 'copper']
const bases = {
  human: base(natural, 'crop', 'teal', 'umber'),
  dwarf: base(natural, 'braids', 'indigo', 'copper', 'full'),
  elf: base(['sand', ...natural, 'plum', 'stone'], 'sweep', 'moss', 'pearl'),
  halfling: base(natural, 'curls', 'copper', 'umber'),
  goblin: base(['moss', 'jade', 'sun', 'stone', 'azure'], 'hood', 'plum', 'coal'),
  orc: base(['jade', 'moss', 'stone', 'rose', 'umber', ...natural], 'crest', 'copper', 'coal'),
  golem: base(['stone', 'bronze', 'ice', 'sun', 'umber'], 'visor', 'indigo'),
  draken: base([...natural, 'copper', 'jade', 'pearl'], 'sweep', 'teal', 'coal'),
  kobold: base(['bronze', 'moss', 'rose', 'azure', 'sun'], 'horns', 'indigo'),
  centaur: base(natural, 'sweep', 'teal', 'umber'),
  grimalkin: base(['honey', ...fur], 'tuft', 'indigo'),
  ratman: base(['stone', 'umber', 'coal', 'cream', 'pearl'], 'bare'),
  lepus: base(fur, 'tuft', 'rose'),
  harpy: base(natural, 'sweep', 'azure', 'plum'),
  changeling: base(['pearl', 'stone', 'plum', ...natural], 'sweep', 'indigo', 'indigo'),
  fiend: base(['rose', 'plum', 'azure', 'coal', ...natural], 'braids', 'indigo', 'coal'),
  'flame-kindled': base([...natural, 'copper', 'rose'], 'crest', 'coal', 'copper'),
  'water-kindled': base(['azure', 'jade', 'ice'], 'wave', 'indigo', 'ice'),
  'air-kindled': base(['bronze', ...natural, 'pearl'], 'curls', 'azure', 'pearl'),
  'frost-kindled': base(['sand', ...natural, 'ice', 'pearl'], 'crest', 'indigo', 'ice'),
  'spark-kindled': base(['bronze', ...natural], 'crop', 'indigo', 'coal'),
  'acid-kindled': base(['lime', 'moss', 'jade', 'teal', 'emerald', 'amber', 'coral', 'amethyst'], 'drop', 'coal', 'jade'),
}
export type Origin = keyof typeof bases
export function originId(id: string): Origin {
  return Object.hasOwn(bases, id) ? (id as Origin) : 'human'
}
export function legacyIdentity(label: string) {
  label = currentAncestryName(label)
  const match = ancestries.find((a) =>
    [a.id, a.name, a.original, characterName(a, 'feminine')].some(
      (s) => s.toLowerCase() === label.trim().toLowerCase()
    )
  )
  return {
    ancestry: match?.id ?? 'human',
    gender:
      match && match.name !== label && characterName(match, 'feminine') === label
        ? ('feminine' as const)
        : ('masculine' as const),
  }
}
export type Identity = { ancestry: string; gender?: CharacterGender; appearance?: Appearance }
// The rulebook describes bodies, not grooming customs. Limit facial hair to
// bases with a visible human-like chin. Keep tusks, fangs and muzzles readable.
const chin: Origin[] = ['human', 'dwarf', 'halfling', 'centaur', 'fiend', 'changeling', 'harpy']
const alternateHair: Partial<Record<Origin, Appearance['hair']>> = {
  human: 'crop',
  dwarf: 'sweep',
  elf: 'braids',
  halfling: 'sweep',
  fiend: 'curls',
  centaur: 'braids',
  goblin: 'tied',
  orc: 'braids',
  lepus: 'fold',
  grimalkin: 'sweep',
  ratman: 'sweep',
  draken: 'braids',
  kobold: 'frill',
  changeling: 'curls',
  harpy: 'braids',
  'flame-kindled': 'sweep',
  'air-kindled': 'sweep',
  'frost-kindled': 'sweep',
  'spark-kindled': 'braids',
}
const alternateDetail: Partial<Record<Origin, Appearance['detail']>> = {
  'water-kindled': 'spots',
  'acid-kindled': 'sparks',
  golem: 'jewel',
  draken: 'rings',
  lepus: 'rings',
}
// Ordered to match each illustrator's head and costume sheets. Slot order
// is internal to the artwork. Saves always use stable cosmetic identifiers.
type Collection = {
  moreHair?: [Appearance['hair'][], Appearance['hair'][]]
  extraHair?: Partial<Record<CharacterGender, Appearance['hair']>>
  extraClothes?: Partial<Record<CharacterGender, Appearance['outfit']>>
  hair: [Appearance['hair'][], Appearance['hair'][]]
  clothes: Appearance['outfit'][]
  dye: Color[]
  marks: Appearance['detail'][]
}
export const collections: Record<Origin, Collection> = {
  elf: {
    extraHair: { feminine: 'waves' },
    extraClothes: { feminine: 'silk' },
    hair: [
      ['sweep', 'crop', 'braids', 'tied'],
      ['sweep', 'crop', 'braids', 'tied'],
    ],
    clothes: ['mantle', 'vest', 'robe', 'coat'],
    dye: ['sun', 'pearl', 'jade', 'coal', 'umber', 'copper'],
    marks: ['plain', 'jewel', 'rings', 'paint'],
  },
  dwarf: {
    hair: [
      ['braids', 'bare', 'crop', 'tied'],
      ['sweep', 'braids', 'curls', 'tied'],
    ],
    clothes: ['scarf', 'robe', 'vest', 'mantle'],
    dye: ['copper', 'umber', 'coal', 'pearl', 'sun', 'jade'],
    marks: ['plain', 'freckles', 'scar', 'rings'],
  },
  goblin: {
    extraHair: { masculine: 'cowl' },
    extraClothes: { masculine: 'habit' },
    hair: [
      ['hood', 'crest', 'bare', 'crop'],
      ['hood', 'crest', 'crop', 'tied'],
    ],
    clothes: ['scarf', 'mantle', 'vest', 'hide'],
    dye: ['coal', 'umber', 'copper', 'sun', 'pearl'],
    marks: ['plain', 'scar', 'rings', 'paint'],
  },
  halfling: {
    hair: [
      ['crop', 'buzz', 'tied', 'curls'],
      ['sweep', 'curls', 'crop', 'braids'],
    ],
    clothes: ['scarf', 'vest', 'court', 'mantle'],
    dye: ['umber', 'coal', 'copper', 'sun', 'pearl'],
    marks: ['plain', 'freckles', 'paint', 'jewel'],
  },
  orc: {
    extraHair: { masculine: 'ringlets' },
    extraClothes: { masculine: 'waistcoat' },
    hair: [
      ['crest', 'buzz', 'crop', 'bare', 'braids'],
      ['braids', 'crest', 'crop', 'tied'],
    ],
    clothes: ['hide', 'vest', 'coat', 'scarf'],
    dye: ['coal', 'umber', 'copper', 'pearl', 'sun', 'chestnut'],
    marks: ['plain', 'scar', 'paint', 'rings'],
  },
  fiend: {
    hair: [
      ['braids', 'sweep', 'crest', 'crop'],
      ['curls', 'crop', 'braids', 'tied'],
    ],
    clothes: ['court', 'vest', 'coat', 'mantle'],
    dye: ['coal', 'plum', 'umber', 'pearl', 'copper'],
    marks: ['plain', 'paint', 'rings', 'scar'],
  },
  draken: {
    extraHair: { feminine: 'ringlets' },
    extraClothes: { feminine: 'overcoat' },
    hair: [
      ['sweep', 'tied', 'crest', 'crop'],
      ['braids', 'sweep', 'tied', 'crop'],
    ],
    clothes: ['vest', 'coat', 'hide', 'court'],
    dye: ['coal', 'umber', 'copper', 'sun', 'pearl', 'jade', 'ginger'],
    marks: ['plain', 'paint', 'rings', 'scar'],
  },
  kobold: {
    hair: [
      ['horns', 'frill', 'fins', 'spines'],
      ['horns', 'frill', 'fins', 'spines'],
    ],
    clothes: ['tunic', 'scarf', 'vest', 'hide'],
    dye: ['copper'],
    marks: ['plain', 'rings', 'spots', 'scar'],
  },
  grimalkin: {
    hair: [
      ['tuft', 'sweep', 'tips', 'sides'],
      ['sweep', 'crop', 'tuft', 'curls'],
    ],
    clothes: ['scarf', 'mantle', 'vest', 'court'],
    dye: ['pearl'],
    marks: ['plain', 'rings', 'spots', 'jewel'],
  },
  lepus: {
    moreHair: [['hood'], ['hood']],
    hair: [
      ['tuft', 'fold', 'tips', 'sides'],
      ['tuft', 'fold', 'tips', 'sides'],
    ],
    clothes: ['scarf', 'vest', 'coat', 'mantle'],
    dye: ['pearl'],
    marks: ['plain', 'rings', 'spots', 'paint'],
  },
  centaur: {
    hair: [
      ['sweep', 'tied', 'braids', 'crop'],
      ['sweep', 'tied', 'braids', 'crop'],
    ],
    clothes: ['vest', 'coat', 'robe', 'mantle'],
    dye: ['umber', 'coal', 'copper', 'sun', 'pearl'],
    marks: ['plain', 'spots', 'freckles', 'paint'],
  },
  harpy: {
    hair: [
      ['sweep', 'tuft', 'crest', 'crown'],
      ['sweep', 'crest', 'braids', 'crown'],
    ],
    clothes: ['scarf', 'mantle', 'vest', 'robe'],
    dye: ['plum', 'pearl', 'coal', 'copper', 'sun'],
    marks: ['plain', 'paint', 'jewel', 'freckles'],
  },
  changeling: {
    hair: [
      ['sweep', 'curls', 'crop', 'tied'],
      ['sweep', 'curls', 'crop', 'tied'],
    ],
    clothes: ['court', 'mantle', 'robe', 'coat'],
    dye: ['pearl', 'coal', 'indigo', 'jade', 'rose'],
    marks: ['plain', 'sparks', 'jewel', 'paint'],
  },
  golem: {
    hair: [
      ['visor', 'mask', 'rune', 'crown'],
      ['visor', 'mask', 'rune', 'crown'],
    ],
    clothes: ['scarf', 'robe', 'vest', 'mantle'],
    dye: ['copper'],
    marks: ['plain', 'paint', 'jewel', 'sparks'],
  },
  'flame-kindled': {
    hair: [
      ['crest', 'sweep', 'crop', 'tied'],
      ['crest', 'sweep', 'crop', 'tied'],
    ],
    clothes: ['scarf', 'court', 'vest', 'robe'],
    dye: ['copper', 'sun', 'rose', 'azure', 'plum'],
    marks: ['plain', 'sparks', 'paint', 'jewel'],
  },
  'water-kindled': {
    hair: [
      ['wave', 'drop', 'foam', 'swirl'],
      ['wave', 'drop', 'foam', 'swirl'],
    ],
    clothes: ['scarf', 'robe', 'court', 'vest'],
    dye: ['ice'],
    marks: ['plain', 'spots', 'sparks', 'jewel'],
  },
  'acid-kindled': {
    hair: [
      ['drop', 'swirl', 'crown', 'foam'],
      ['drop', 'swirl', 'crown', 'foam'],
    ],
    clothes: ['robe', 'vest', 'tunic', 'scarf'],
    dye: ['jade'],
    marks: ['plain', 'spots', 'sparks', 'jewel'],
  },
  'air-kindled': {
    hair: [
      ['curls', 'sweep', 'crest', 'tied'],
      ['curls', 'sweep', 'crest', 'tied'],
    ],
    clothes: ['robe', 'scarf', 'vest', 'mantle'],
    dye: ['pearl', 'stone', 'ice', 'azure'],
    marks: ['plain', 'sparks', 'jewel', 'freckles'],
  },
  'frost-kindled': {
    hair: [
      ['sweep', 'crest', 'sides', 'crop'],
      ['braids', 'tied', 'sweep', 'tips'],
    ],
    clothes: ['coat', 'robe', 'mantle', 'hide'],
    dye: ['ice', 'pearl', 'azure', 'indigo'],
    marks: ['plain', 'jewel', 'freckles', 'paint'],
  },
  'spark-kindled': {
    extraHair: { feminine: 'streak' },
    extraClothes: { feminine: 'traveler' },
    hair: [
      ['crop', 'crest', 'tied', 'braids'],
      ['crop', 'crest', 'tied', 'braids'],
    ],
    clothes: ['robe', 'vest', 'scarf', 'coat'],
    dye: ['coal', 'sun', 'indigo', 'pearl', 'plum', 'midnight', 'copper'],
    marks: ['plain', 'sparks', 'paint', 'jewel', 'eyepatch', 'weathered'],
  },
  human: {
    hair: [
      ['crop', 'curls', 'buzz', 'bare'],
      ['crop', 'curls', 'braids', 'tied'],
    ],
    clothes: ['scarf', 'vest', 'court', 'coat'],
    dye: ['umber', 'copper', 'sun', 'coal', 'pearl', 'jade'],
    marks: ['plain', 'freckles', 'scar', 'paint', 'jewel'],
  },
  ratman: {
    moreHair: [['merchant', 'hood'], ['brute', 'hood']],
    hair: [
      ['bare', 'crop', 'pompadour', 'crest'],
      ['sweep', 'curls', 'tied', 'braids'],
    ],
    clothes: ['scarf', 'waistcoat', 'coat', 'tunic'],
    dye: ['copper', 'chestnut', 'umber', 'ginger', 'coal', 'pearl', 'sun', 'stone'],
    marks: ['plain', 'rings', 'jewel', 'paint'],
  },
}

const drakenColors = [
  'coal',
  'stone',
  'pearl',
  'sun',
  'copper',
  'teal',
  'jade',
  'ice',
  'azure',
  'plum',
  'lime',
] as const
export function tailPalette(element?: string): Color {
  switch (element) {
    case 'acid':
      return 'lime'
    case 'cold':
      return 'ice'
    case 'fire':
      return 'copper'
    case 'shock':
      return 'sun'
    default:
      return 'rose'
  }
}

// Initial looks and Reset share these saved option names. Explicit choices
// are applied afterwards so existing customized heroes keep their selections.
function look(
  hair: Appearance['hair'], outfit: Appearance['outfit'], skin: Color, dye: Color, eyes: Color,
  fabric: Color,
  features: Partial<Pick<Appearance, 'beard' | 'detail' | 'hornColor' | 'hornShape' | 'tailStyle' | 'tailColor' | 'spineColor'>> = {}
): Partial<Appearance> {
  return { hair, outfit, skin, dye, eyes, fabric, beard: 'none', detail: 'plain', ...features }
}
const initialLooks: Record<Origin, [Partial<Appearance>, Partial<Appearance>]> = {
  'orc': [
    look('mane', 'waistcoat', 'moss', 'copper', 'umber', 'walnut'),
    look('crop', 'scarf', 'moss', 'coal', 'sun', 'rust'),
  ],
  'centaur': [
    look('tied', 'mantle', 'sand', 'coal', 'teal', 'teal', { beard: 'full' }),
    look('tied', 'robe', 'sand', 'pearl', 'azure', 'pine'),
  ],
  'harpy': [
    look('crest', 'robe', 'honey', 'plum', 'teal', 'teal'),
    look('crown', 'mantle', 'umber', 'coal', 'teal', 'pearl'),
  ],
  'dwarf': [
    look('braids', 'heavy-armor', 'sand', 'copper', 'moss', 'crimson', { beard: 'forked' }),
    look('tied', 'medium-armor', 'honey', 'sun', 'teal', 'indigo'),
  ],
  'frost-kindled': [
    look('crest', 'mantle', 'ice', 'indigo', 'teal', 'indigo'),
    look('sweep', 'robe', 'pearl', 'azure', 'teal', 'indigo'),
  ],
  'draken': [
    look('sweep', 'coat', 'ebony', 'coal', 'black', 'coal', {
      hornShape: 'forked', hornColor: 'ice', tailColor: 'ice', spineColor: 'ice',
    }),
    look('ringlets', 'overcoat', 'sand', 'ginger', 'umber', 'crimson', { detail: 'rings', tailStyle: 'tailless' }),
  ],
  'kobold': [
    {}, // The masculine player already uses the base look.
    look('fins', 'hide', 'sun', 'copper', 'azure', 'pine'),
  ],
  'changeling': [
    look('sweep', 'coat', 'pearl', 'jade', 'ice', 'indigo'),
    look('tied', 'court', 'pearl', 'indigo', 'moss', 'pine'),
  ],
  'goblin': [
    look('cowl', 'vest', 'moss', 'coal', 'sun', 'indigo', { detail: 'rings' }),
    look('tied', 'mantle', 'jade', 'sun', 'sun', 'copper'),
  ],
  'golem': [
    look('mask', 'light-armor', 'bronze', 'copper', 'azure', 'pine', { detail: 'jewel' }),
    look('crown', 'heavy-armor', 'stone', 'copper', 'plum', 'indigo'),
  ],
  'grimalkin': [
    look('tips', 'scarf', 'honey', 'pearl', 'moss', 'indigo'),
    look('sweep', 'mantle', 'stone', 'pearl', 'sun', 'crimson'),
  ],
  ratman: [
    look('bare', 'scarf', 'stone', 'copper', 'sun', 'teal'),
    look('tied', 'waistcoat', 'umber', 'ginger', 'jade', 'indigo'),
  ],
  'halfling': [
    look('crop', 'mantle', 'honey', 'umber', 'teal', 'moss'),
    look('curls', 'scarf', 'umber', 'coal', 'sun', 'plum'),
  ],
  'human': [
    look('curls', 'coat', 'ebony', 'coal', 'sun', 'moss', { beard: 'moustache' }),
    look('curls', 'court', 'honey', 'coal', 'teal', 'pine', { detail: 'jewel' }),
  ],
  'flame-kindled': [
    look('tied', 'scarf', 'umber', 'rose', 'rose', 'coal'),
    look('tied', 'court', 'honey', 'azure', 'umber', 'crimson'),
  ],
  'fiend': [
    look('sweep', 'coat', 'rose', 'pearl', 'black', 'coal', { hornShape: 'upright' }),
    look('curls', 'coat', 'plum', 'pearl', 'teal', 'coal'),
  ],
  'lepus': [
    look('tuft', 'light-armor', 'pearl', 'pearl', 'rose', 'walnut'),
    look('tips', 'light-armor', 'coal', 'pearl', 'teal', 'pine'),
  ],
  'air-kindled': [
    look('crest', 'vest', 'honey', 'pearl', 'rose', 'rust'),
    look('tied', 'mantle', 'bronze', 'ice', 'umber', 'indigo'),
  ],
  'elf': [
    look('crop', 'light-armor', 'honey', 'jade', 'teal', 'pine', { detail: 'jewel' }),
    look('crop', 'mantle', 'sand', 'pearl', 'rose', 'plum'),
  ],
  'water-kindled': [
    look('foam', 'court', 'ice', 'ice', 'azure', 'indigo'),
    look('wave', 'robe', 'ice', 'ice', 'rose', 'crimson'),
  ],
  'acid-kindled': [
    look('foam', 'scarf', 'lime', 'jade', 'sun', 'walnut'),
    look('swirl', 'robe', 'amethyst', 'jade', 'ice', 'sun', { detail: 'sparks' }),
  ],
  'spark-kindled': [
    look('crest', 'vest', 'sand', 'plum', 'azure', 'indigo'),
    look('streak', 'light-armor', 'honey', 'coal', 'sun', 'walnut', { detail: 'eyepatch' }),
  ],
}

// Garment accents for the two starting looks, masculine then feminine.
const initialTrim: Record<Origin, [Color | undefined, Color]> = {
  elf: ['pearl', 'rose'],
  dwarf: ['crimson', 'ice'],
  goblin: [undefined, 'copper'], // Original leather straps on the masculine vest.
  halfling: ['pearl', 'rose'],
  orc: ['coal', 'indigo'],
  fiend: ['crimson', 'ice'],
  draken: ['gold', 'copper'],
  kobold: ['crimson', 'indigo'],
  grimalkin: ['jade', 'pearl'],
  ratman: ['gold', 'gold'],
  lepus: ['crimson', 'gold'],
  centaur: ['stone', 'gold'],
  harpy: ['pearl', 'pearl'],
  changeling: ['jade', 'gold'],
  golem: ['coal', 'gold'],
  'flame-kindled': ['rose', 'gold'],
  'water-kindled': ['teal', 'pearl'],
  'acid-kindled': ['lime', 'plum'],
  'air-kindled': ['pearl', 'pearl'],
  'frost-kindled': ['pearl', 'ice'],
  'spark-kindled': ['pearl', 'gold'],
  human: ['jade', 'gold'],
}

// An existing cut keeps its save identifier as its face gains expression.
// The associated ears are a starting choice. Each pair remains selectable.
export function ratEars(hair: Appearance['hair']): NonNullable<Appearance['earShape']> {
  switch (hair) {
    case 'bare': case 'sweep': return 'asymmetric'
    case 'crop': case 'pixie': return 'torn'
    case 'crest': case 'braids': return 'pointed'
    case 'pompadour': case 'tied': return 'pierced'
    case 'topknot': case 'brute': return 'scarred'
    case 'merchant': case 'waves': return 'folded'
    case 'hood': return 'notched'
    default: return 'round'
  }
}

export function catalog({ ancestry, gender }: Identity, preset: 'player' | 'bestiary' = 'player') {
  const id = originId(ancestry)
  const body = bases[id]
  const feminine = gender === 'feminine'
  const scaled = id === 'kobold'
  const collection = collections[id]
  const base = feminine ? 'feminine' : 'masculine'
  const additions = id in wardrobe ? wardrobe[id as keyof typeof wardrobe][Number(feminine)] : undefined
  const extraHair = collection.extraHair?.[base]
  const extraClothes = collection.extraClothes?.[base]
  const hair = collection.hair[Number(feminine)]
  const cuts = extraHair ? [...hair, extraHair] : hair
  const beard = !feminine && chin.includes(id) ? (id === 'dwarf' ? beards : shortList) : (['none'] as const)
  const options = {
    secondaryColor: ['indigo', 'teal', 'copper', 'moss', 'rose', 'azure', 'coal', 'pearl', 'sun', 'plum', 'pine', 'rust', 'crimson', 'walnut'] as const,
    ...(id === 'harpy' && { wingColor: [...collection.dye, 'jade', 'azure', 'ice', 'rose', 'crimson'] as const }),
    ...(id === 'ratman' && { earShape: earShapes }),
    trimColor: ['gold', 'pearl', 'stone', 'coal', 'copper', 'ice', 'jade', 'teal', 'crimson', 'indigo', 'plum', 'lime', 'rose', 'azure'] as const,
    ...(id === 'spark-kindled' && {
      lightningColor: ['gold', 'ice', 'pearl', 'azure', 'jade', 'lime', 'rose', 'crimson', 'plum', 'ginger', 'indigo'] as const,
    }),
    ...(id === 'fiend' && {
      hornShape: ['ram', 'upright', 'swept'] as const,
      hornColor: ['slate', 'ivory', ...drakenColors, 'walnut'] as const,
    }),
    ...(id === 'draken' && {
      hornShape: ['curved', 'ram', 'forked'] as const,
      tailStyle: ['spined', 'tailless'] as const,
      hornColor: ['ivory', ...drakenColors, 'walnut'] as const,
      spineColor: ['ivory', ...drakenColors, 'walnut'] as const,
      tailColor: ['element', ...drakenColors, 'moss'] as const,
    }),
    skin: [...new Set(body.skins)],
    hair: additions ? [...cuts, additions[0], additions[1], ...(collection.moreHair?.[Number(feminine)] ?? [])] : cuts,
    dye: collection.dye,
    eyes: ['teal', 'azure', 'moss', 'sun', 'rose', 'plum', 'umber', 'ice', 'black', 'jade', 'indigo', 'copper', 'crimson', 'lime', 'stone'],
    beard,
    detail: collection.marks,
    outfit: [...collection.clothes, ...armorStyles, ...(extraClothes ? [extraClothes] : []), ...(additions ? [additions[2]] : []), 'laurewind' as const],
    fabric: ['teal', 'indigo', 'copper', 'moss', 'rose', 'azure', 'coal', 'pearl', 'sun', 'plum', 'pine', 'rust', 'crimson', 'walnut'],
  } as const
  const trimColor = initialTrim[id][Number(feminine)]
  const defaults: Appearance = {
    ...(preset === 'player' && trimColor && { trimColor }),
    ...(id === 'spark-kindled' && { lightningColor: 'gold' }),
    ...(id === 'draken' && { hornShape: 'curved', hornColor: 'ivory', tailStyle: 'spined', tailColor: 'element', spineColor: 'ivory' }),
    ...(id === 'fiend' && preset === 'player' && { hornShape: 'ram', hornColor: 'slate' }),
    skin: body.skins[0],
    hair: feminine ? alternateHair[id] ?? body.hair : body.hair,
    dye: body.dye,
    eyes: scaled || id === 'acid-kindled' || id === 'golem' || id === 'goblin' ? 'sun' : 'teal',
    beard: feminine ? 'none' : body.beard,
    detail: feminine ? alternateDetail[id] ?? 'plain' : 'plain',
    outfit:
      id === 'elf' || id === 'draken' || id === 'centaur'
        ? 'vest'
        : id.endsWith('-kindled')
        ? 'robe'
        : id === 'fiend' || id === 'changeling'
        ? 'court'
        : 'scarf',
    fabric: body.fabric,
  }
  if (id === 'elf' || !collection.clothes.includes(defaults.outfit)) defaults.outfit = collection.clothes[0]
  if (!hair.includes(defaults.hair)) defaults.hair = hair[0]
  if (!options.dye.includes(defaults.dye)) defaults.dye = options.dye[0]
  if (!collection.marks.includes(defaults.detail)) defaults.detail = 'plain'
  // Named bestiary figures keep their registered looks when player presets change.
  if (preset === 'player') Object.assign(defaults, initialLooks[id][Number(feminine)])
  if (id === 'ratman') defaults.earShape = ratEars(defaults.hair)
  return { id, body, feminine, options, defaults, additions }
}
export function normalizeAppearance(
  identity: Identity,
  raw: unknown = identity.appearance,
  preset: 'player' | 'bestiary' = 'player'
): Appearance {
  const { id, defaults, options } = catalog(identity, preset)
  if (raw && typeof raw === 'object') {
    // Saved outfits can predate the trim, horn and tail selectors. Start with
    // their original settings, then apply any explicit choices below.
    if (preset === 'player' && 'outfit' in raw) {
      if (!('trimColor' in raw) || raw.trimColor === undefined) delete defaults.trimColor
      if (id === 'fiend') defaults.hornShape = 'ram'
      if (id === 'draken') {
        defaults.hornShape = 'curved'
        defaults.tailStyle = 'spined'
        defaults.tailColor = 'element'
        defaults.spineColor = 'ivory'
      }
    }
    for (const key of Object.keys(options) as (keyof Appearance)[]) {
      let value = (raw as Record<string, unknown>)[key]
      if (typeof value === 'string' && !(options[key] as readonly string[]).includes(value)) {
        const aliases: Partial<Record<keyof Appearance, Record<string, string[]>>> = {
          outfit: {
            robe: ['court', 'coat'],
            court: ['robe', 'coat', 'mantle'],
            tunic: ['vest', 'scarf'],
            mantle: ['coat', 'scarf'],
            hide: ['vest', 'coat'],
            scarf: ['coat', 'mantle'],
            coat: ['mantle', 'robe'],
            vest: ['tunic', 'hide'],
          },
          hair: {
            crest: ['buzz', 'crop'],
            bare: ['buzz', 'crop'],
            buzz: ['crop'],
            sweep: ['tied', 'braids', 'crop'],
            braids: ['tied', 'sweep', 'curls'],
            tied: ['braids', 'sweep', 'crop'],
          },
          dye: { plum: ['coal', 'umber'], rose: ['copper'], ice: ['pearl'] },
        }
        const alternatives = aliases[key]?.[value]
        if (Array.isArray(alternatives))
          value = alternatives.find((v) => (options[key] as readonly string[]).includes(v))
      }
      if (typeof value === 'string' && (options[key] as readonly string[]).includes(value))
        Object.assign(defaults, { [key]: value })
    }
    if (id === 'ratman' && !('earShape' in raw)) defaults.earShape = ratEars(defaults.hair)
  }
  return defaults
}
// Each fabric has a small harmonized set of accents. Seed mixing keeps
// adjacent seeds independent even for the first choice.
const accents: Partial<Record<Color, Color[]>> = {
  teal: ['sun', 'copper', 'umber', 'pearl'],
  indigo: ['ice', 'sun', 'copper', 'rose'],
  copper: ['coal', 'umber', 'jade', 'sun'],
  moss: ['umber', 'pearl', 'copper', 'coal'],
  rose: ['pearl', 'coal', 'plum', 'umber'],
  azure: ['sun', 'pearl', 'coal', 'ice'],
  coal: ['rose', 'ice', 'jade', 'copper'],
  pearl: ['coal', 'plum', 'umber', 'jade'],
  sun: ['coal', 'umber', 'plum', 'copper'],
  plum: ['pearl', 'rose', 'coal', 'ice'],
}
export function randomAppearance(identity: Identity, seed: number): Appearance {
  function pick<T>(items: readonly T[]): T {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return items[Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * items.length)]
  }
  const { options: o, defaults } = catalog(identity)
  const skin = pick(o.skin)
  const fabric = pick(o.fabric.filter((c) => c !== skin))
  const hair = pick(o.hair)
  const contrast = o.dye.filter((c) => c !== skin && c !== fabric)
  const pair = contrast.filter((c) => accents[fabric]?.includes(c))
  const dye = pick(pair.length ? pair : contrast.length ? contrast : o.dye)
  const beard = pick(o.beard)
  const subtle = beard === 'full' || hair === 'braids'
  const detail = pick(subtle ? o.detail.filter((d) => ['plain', 'jewel', 'rings', 'scar'].includes(d)) : o.detail)
  const eyes = pick(
    o.eyes.filter((c) => c !== skin && (c === dye || c === fabric || c === 'sun' || c === 'teal' || c === 'ice'))
  )
  const outfit = pick(o.outfit.filter((v) => !(v === 'scarf' && (fabric === 'rose' || beard === 'full'))))
  const scales = {
    ...(o.earShape && { earShape: pick([...o.earShape, ratEars(hair), ratEars(hair)]) }),
    ...(o.lightningColor && { lightningColor: pick(o.lightningColor) }),
    ...(o.hornShape && { hornShape: pick(o.hornShape) }),
    ...(o.tailStyle && { tailStyle: pick(o.tailStyle) }),
    ...(o.hornColor && { hornColor: pick(o.hornColor) }),
    ...(o.spineColor && { spineColor: pick(o.spineColor) }),
    ...(o.tailColor && { tailColor: pick(o.tailColor) }),
  }
  const trimColor = pick(o.trimColor.filter((c) => c !== fabric))
  const secondary = outfit === 'laurewind'
    ? { secondaryColor: pick(o.secondaryColor.filter((c) => c !== fabric && c !== trimColor)) }
    : {}
  return { ...defaults, skin, hair, dye, eyes, beard, detail, outfit, fabric, trimColor, ...secondary, ...scales }
}
