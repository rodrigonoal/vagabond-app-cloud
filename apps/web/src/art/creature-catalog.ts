import { normalizeAppearance } from '@vagabond/domain/appearance'
import type { Appearance, Origin } from '@vagabond/domain/appearance'
import type { Loadout, Portrait } from '@vagabond/domain/sprite'
import { plate, type Tile } from './miniature'
import study from './atlas/newC.txt?raw'
// Bestiary plates
import fauna12 from './atlas/fauna12.txt?raw'
import fauna11 from './atlas/fauna11.txt?raw'
import fauna10 from './atlas/fauna10.txt?raw'
import fauna9 from './atlas/fauna9.txt?raw'
import fauna8 from './atlas/fauna8.txt?raw'
import fauna7 from './atlas/fauna7.txt?raw'
import fauna6 from './atlas/fauna6.txt?raw'
import fauna5 from './atlas/fauna5.txt?raw'
import fauna4 from './atlas/fauna4.txt?raw'
import fauna3 from './atlas/fauna3.txt?raw'
import fauna2 from './atlas/fauna2.txt?raw'
import fauna1 from './atlas/fauna1.txt?raw'

type Figure = { mask: string; tile: Tile } | { portrait: Portrait; helm?: boolean }
export const figures = new Map<string, Figure>()
function register(source: string, groups: string[]) {
  const tiles = plate(source)
  groups.forEach((names, i) => {
    const mask = names.startsWith('alligator-crocodile') ? 'crocodile' : names.split(' ')[0]
    for (const id of names.split(' ')) figures.set(id, { mask, tile: tiles[i] })
  })
}
function folk(
  ids: string,
  ancestry: Origin,
  look: Partial<Appearance>,
  gear: Omit<Loadout, 'armor'> = {},
  helm = false
) {
  const portrait = { ancestry, appearance: normalizeAppearance({ ancestry }, look, 'bestiary'), ...gear }
  for (const id of ids.split(' ')) figures.set(id, { portrait, helm })
}

folk('goblin', 'goblin', { outfit: 'vest', fabric: 'copper' }, { right: 'knife' })
folk('gremlin', 'goblin', { skin: 'stone', hair: 'bare' })
folk('hobgoblin', 'goblin', { skin: 'sun', outfit: 'medium-armor' }, { right: 'sword' }, true)
folk('orc', 'orc', {}, { right: 'axe', left: 'shield' })
folk('kobold', 'kobold', {}, { right: 'spear' })
folk('harpy', 'harpy', {})
folk('imp chort', 'fiend', { hair: 'bare' })
folk('pit-fiend', 'fiend', { fabric: 'coal', outfit: 'heavy-armor' }, { right: 'spear' })
folk('brownie', 'halfling', { fabric: 'moss' }, { right: 'knife' })
folk('doppelganger', 'changeling', {})
folk('golem-stone stone-colossus', 'golem', { hair: 'rune', fabric: 'moss' })
folk('living-statue-rock', 'golem', { hair: 'mask', eyes: 'sun', detail: 'sparks' })
folk('golem-clay', 'golem', { skin: 'bronze' })
folk('living-statue-crystal', 'golem', { skin: 'ice', hair: 'crown', detail: 'jewel' }, { right: 'spear' })
folk('living-statue-iron', 'golem', { skin: 'stone', outfit: 'medium-armor' }, { right: 'sword' })
folk(
  'golem-iron',
  'golem',
  { skin: 'stone', eyes: 'rose', outfit: 'heavy-armor' },
  { right: 'sword', both: true }
)
folk('golem-bone', 'golem', { skin: 'ice', eyes: 'rose' })
folk('golem-flesh', 'golem', { skin: 'bronze', eyes: 'rose' })
folk('animated-armor joust-guardian', 'golem', { outfit: 'heavy-armor' }, { right: 'sword' }, true)
folk('archer', 'human', { fabric: 'moss', hair: 'curls' }, { right: 'bow', both: true })
folk(
  'scout',
  'human',
  { fabric: 'teal', outfit: 'vest', hair: 'buzz', dye: 'coal' },
  { right: 'bow', both: true }
)
folk(
  'bandit',
  'human',
  { hair: 'buzz', dye: 'coal', fabric: 'umber', outfit: 'vest', detail: 'scar' },
  { right: 'knife' }
)
folk(
  'brigand',
  'human',
  { hair: 'curls', fabric: 'copper', beard: 'trim', outfit: 'light-armor' },
  { right: 'sword' }
)
folk('thug', 'human', { hair: 'bare', fabric: 'coal', outfit: 'vest' }, { right: 'crossbow', both: true })
folk(
  'brawler',
  'human',
  { hair: 'bare', beard: 'trim', outfit: 'vest', detail: 'scar' },
  { right: 'fist', left: 'fist' }
)
folk(
  'berserker',
  'human',
  { hair: 'buzz', dye: 'copper', beard: 'full', outfit: 'vest', detail: 'paint' },
  { right: 'axe', both: true }
)
folk(
  'assassin',
  'human',
  { fabric: 'coal', hair: 'crop', dye: 'coal', outfit: 'coat' },
  { right: 'knife', left: 'knife' }
)
folk('spy', 'human', { fabric: 'indigo', hair: 'curls', dye: 'pearl', outfit: 'court' }, { right: 'knife' })
folk('guard', 'human', { fabric: 'azure', outfit: 'medium-armor' }, { right: 'spear' }, true)
folk(
  'watchman',
  'human',
  { fabric: 'sun', beard: 'moustache', outfit: 'light-armor' },
  { right: 'spear', both: true },
  true
)
folk(
  'squire',
  'human',
  { fabric: 'rose', hair: 'curls', outfit: 'medium-armor' },
  { right: 'crossbow', both: true }
)
folk('knight', 'human', { fabric: 'rose', outfit: 'heavy-armor' }, { right: 'sword', both: true }, true)
folk(
  'commander',
  'human',
  { fabric: 'sun', dye: 'pearl', beard: 'full', outfit: 'heavy-armor' },
  { right: 'hammer', both: true }
)
folk(
  'veteran',
  'human',
  { fabric: 'plum', beard: 'trim', detail: 'scar', outfit: 'heavy-armor' },
  { right: 'sword', left: 'shield' }
)
folk(
  'gladiator',
  'human',
  { skin: 'umber', hair: 'buzz', detail: 'paint', outfit: 'light-armor' },
  { right: 'axe' }
)
folk(
  'sellsword',
  'human',
  { hair: 'bare', beard: 'stubble', fabric: 'moss', outfit: 'medium-armor' },
  { right: 'sword', left: 'shield' }
)
folk(
  'bounty-hunter',
  'human',
  { skin: 'umber', hair: 'curls', outfit: 'coat', fabric: 'umber' },
  { right: 'gun', both: true }
)
folk('noble', 'human', { hair: 'curls', dye: 'sun', outfit: 'court', fabric: 'plum' }, { right: 'sword' })
folk('trader', 'human', { beard: 'moustache', outfit: 'court', fabric: 'copper', detail: 'jewel' })
folk('commoner', 'human', { outfit: 'vest', dye: 'umber' })
folk(
  'jester',
  'human',
  { outfit: 'court', fabric: 'rose', dye: 'jade', hair: 'curls', detail: 'paint' },
  { right: 'knife' }
)
folk(
  'bard',
  'human',
  { outfit: 'court', fabric: 'teal', hair: 'curls', dye: 'copper' },
  { right: 'instrument' }
)
folk('acolyte', 'human', { outfit: 'coat', fabric: 'pearl' }, { right: 'club', left: 'focus' })
folk('scholar', 'human', { outfit: 'coat', beard: 'trim', fabric: 'indigo' }, { left: 'focus' })
folk('druid', 'human', { outfit: 'coat', fabric: 'moss', beard: 'full' }, { right: 'staff' })
folk('apothecary', 'human', { outfit: 'vest', fabric: 'teal' }, { right: 'bottle' })
folk(
  'archmage',
  'human',
  { hair: 'curls', beard: 'full', dye: 'pearl', outfit: 'court', fabric: 'indigo' },
  { right: 'staff' }
)
folk(
  'cultist',
  'human',
  { hair: 'bare', outfit: 'coat', fabric: 'coal', detail: 'paint' },
  { right: 'knife' }
)
folk(
  'necromancer',
  'human',
  { hair: 'bare', outfit: 'court', fabric: 'coal', eyes: 'rose' },
  { right: 'staff', left: 'focus' }
)
folk(
  'mage-fire',
  'human',
  { outfit: 'coat', fabric: 'copper', hair: 'curls', dye: 'copper' },
  { right: 'staff' }
)
folk('mage-frost', 'human', { outfit: 'coat', fabric: 'azure', dye: 'pearl' }, { right: 'staff' })
folk('mage-shock', 'human', { outfit: 'coat', fabric: 'sun', hair: 'buzz', dye: 'sun' }, { right: 'staff' })
folk('vampire', 'changeling', { outfit: 'mantle', fabric: 'rose', eyes: 'rose', dye: 'coal' })
folk('efreeti', 'flame-kindled', { outfit: 'court' })
folk('nymph', 'elf', { fabric: 'moss', outfit: 'robe' })

register(study, [
  'skeleton skeleton-giant',
  'wolf wolf-dire',
  'green-slime grasping-goo',
  'dragon-young dragon-ancient dragon-elder dragon-hatchling',
])
register(fauna1, [
  'alligator-crocodile-giant',
  'alligator-crocodile',
  'spider-giant spider-giant-tarantella',
  'spider-giant-black-widow',
  'bat bat-giant dethbat',
  'firebat',
  'snake-cobra snake-giant-poisonous',
  'snake-pit-viper snake-giant-constrictor',
  'frog-toad frog-toad-giant',
  'lizard-giant-gecko',
  'basilisk lizard-giant-draco',
  'scorpion-giant',
  'slug-giant',
  'centipede-giant',
  'crab-giant crayfish-giant',
  'mantis-giant',
])

register(fauna2, [
  'bear',
  'boar boar-giant',
  'cattle',
  'deer',
  'elephant',
  'mastodon',
  'hippopotamus hippopotamus-behemoth',
  'rhinoceros',
  'ape ape-giant agropelter',
  'yeti',
  'badger',
  'cat-great',
  'sabre-tooth-tiger',
  'cat',
  'rat rat-giant',
  'rabbit',
])

register(fauna3, [
  'horse-riding horse-draft',
  'horse-war',
  'nightmare',
  'unicorn',
  'hippocampus',
  'kelpie',
  'griffon hippogriff',
  'almiraj',
  'dog blink-dog',
  'hellhound church-grim',
  'wolf-winter frost-hound frost-hound-leader',
  'werewolf werewolf-dire',
  'bone-gnasher bone-gnasher-leader',
  'frost-rat frost-rat-matron',
  'weasel-giant',
  'wererat',
])

register(fauna4, [
  'owl',
  'hawk roc',
  'chicken',
  'phoenix',
  'cockatrice',
  'phorusrhacos',
  'achaierai',
  'pteranodon quetzalcoatlus',
  'tyrannosaurus-rex',
  'velociraptor',
  'thunderfoot',
  'triceratops',
  'tarrasque',
  'dragon-turtle',
  'hydra',
  'bulette',
])

register(fauna5, [
  'shark-great-white shark-megalodon',
  'whale-blue',
  'whale-killer',
  'octopus-giant kraken',
  'sea-lion',
  'demon-ray',
  'electric-eel',
  'sea-serpent beisht-kione-dhoo',
  'mermaid',
  'deep-one',
  'thulhan',
  'thoom',
  'froghemoth',
  'amikuk',
  'skeljaskrimsli',
  'dobar-chu',
])

register(fauna6, [
  'ant-giant',
  'bee-giant',
  'beetle-bombardier',
  'beetle-giant-fire',
  'beetle-giant-tiger',
  'ankheg',
  'rust-monster',
  'spider-giant-crab rhagodessa',
  'stirge',
  'carcass-crawler',
  'rot-grub',
  'leech-giant',
  'cave-fisher',
  'purple-worm ripworm',
  'ettercap vigzud',
  'flail-snail carcolh',
])

register(fauna7, [
  'mimic',
  'floating-eye ogler',
  'dungeonheart',
  'flying-spellbook',
  'flying-sword',
  'gargoyle',
  'homunculus',
  'necrophidius',
  'potead-small potead-medium potead-large',
  'scarecrow',
  'piercer',
  'roper',
  'crawling-wall',
  'cloaker darkmantle rumptifusel',
  'will-o-wisp',
  'brollachan',
])

register(fauna8, [
  'ghost',
  'banshee',
  'wraith shadow',
  'grim-reaper',
  'mummy-lord',
  'mummy',
  'lich',
  'death-knight',
  'skeleton-blazing-bones',
  'zombie-dragon',
  'crawling-claw',
  'carrion-clump',
  'zombie zombie-drowner ghoul wight',
  'zombie-boomer',
  'gibbering-mouther',
  'false-hydra',
])

register(fauna9, [
  'drake',
  'amphiptere',
  'couatl',
  'lindworm',
  'pseudodragon',
  'ice-maw ice-maw-ancient',
  'byakhee',
  'wyvern',
  'chimera',
  'manticore',
  'sphinx sphinx-archon',
  'owl-bear',
  'peryton',
  'rimehorn',
  'questing-beast',
  'warp-beast',
])

register(fauna10, [
  'elemental-air elemental-lesser-air elemental-greater-air vortex invisible-stalker',
  'elemental-fire elemental-lesser-fire elemental-greater-fire',
  'elemental-water elemental-lesser-water elemental-greater-water',
  'elemental-earth elemental-lesser-earth elemental-greater-earth',
  'air-bubble',
  'gelatinous-cube',
  'black-pudding',
  'grey-ooze ooze-quicksilver',
  'ooze-blood',
  'ooze-ectoplasmic viskyd',
  'ochre-jelly',
  'magmot',
  'violet-fungus',
  'yellow-mould',
  'treant',
  'shambling-mound',
])

register(fauna11, [
  'viper-tree',
  'wolf-in-sheep-s-clothing',
  'assassin-vine',
  'hydrangean',
  'triffid',
  'otyugh',
  'aurumvorax',
  'carbuncle',
  'catoblepas',
  'jarjacha',
  'hodag',
  'snallygaster',
  'agnar',
  'dimension-ripper',
  'zotz-demon',
  'stolas-demon',
])

register(fauna12, [
  'bugbear',
  'choker',
  'medusa',
  'nymit',
  'snakeman',
  'troglodyte',
  'pixie',
  'satyr',
  'minotaur',
  'hag-green hag-grove',
  'hag-sea',
  'angel',
  'oni',
  'ogre',
  'troll',
  'giant',
])

export const fallback = { mask: 'rune' } as const
