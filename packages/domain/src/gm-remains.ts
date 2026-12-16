import type { GmEnemy } from './gm-table'

// Order is the row index of the packed illustrations. Save only the GM's
// choice, never the atlas index or a copy of the miniature.
export const remainsPlates = [
  'fallen', 'bones', 'wisp', 'wolf',
  'zombie', 'robe', 'goblin', 'armor',
  'dragon', 'lizard', 'snake', 'bird',
  'bear', 'spider', 'beetle', 'horse',
  'slime', 'stone', 'metal', 'plant',
  'ash', 'ice', 'acid', 'water',
  'bat', 'fish', 'rat', 'cat',
  'tentacles', 'crab', 'frog', 'sludge',
  'dracolich', 'hydra', 'tarrasque', 'whale',
  'elephant', 'boar', 'rhino', 'stag',
  'unicorn', 'rabbit', 'owl', 'frostwolf',
  'chest', 'eye', 'clay', 'worm',
  'elder', 'hatchling', 'turtle', 'silver',
  'hyena', 'snowrat', 'redgel', 'orc',
  'winter', 'toy', 'sphinx', 'book',
] as const
export type RemainsPlate = typeof remainsPlates[number]
export const deathStyles = ['natural', 'fire', 'cold', 'acid'] as const
export type DeathStyle = typeof deathStyles[number]
const elemental = { fire: 'ash', cold: 'ice', acid: 'acid' } as const

// Group by the anatomy of the illustrated profile, not just its rulebook type.
const families: Partial<Record<RemainsPlate, string>> = {
  fallen: 'ape ape-giant acolyte apothecary archer assassin bandit bard berserker bounty-hunter brawler brigand commoner jester noble scout spy thug trader giant minotaur ogre troll yeti brollachan brownie doppelganger mermaid nymph pixie satyr deep-one oni titio-saco titio-bengala angel pit-fiend',
  bones: 'golem-bone necrophidius skeleton skeleton-blazing-bones skeleton-giant lich grim-reaper',
  wisp: 'ghost banshee shadow wraith ooze-ectoplasmic invisible-stalker will-o-wisp air-bubble elemental-air elemental-greater-air elemental-lesser-air dimension-ripper',
  wolf: 'wolf wolf-dire dog blink-dog werewolf werewolf-dire hellhound church-grim dobar-chu hodag',
  zombie: 'golem-flesh homunculus zombie zombie-boomer zombie-drowner ghoul vampire mummy mummy-lord wight crawling-claw carrion-clump',
  robe: 'archmage cultist druid mage-fire mage-frost mage-shock necromancer scholar hag-green hag-grove hag-sea medusa',
  goblin: 'goblin gremlin bugbear hobgoblin kobold troglodyte titio-duende imp chort choker nymit',
  armor: 'commander gladiator guard knight sellsword squire veteran watchman death-knight',
  dragon: 'dragon-young drake pseudodragon dragon-ancient wyvern',
  lizard: 'alligator-crocodile alligator-crocodile-giant lizard-giant-draco lizard-giant-gecko tyrannosaurus-rex velociraptor basilisk carbuncle lindworm skeljaskrimsli agnar',
  snake: 'electric-eel snake-cobra snake-pit-viper snake-giant-poisonous snake-giant-constrictor amphiptere snakeman couatl sea-serpent beisht-kione-dhoo',
  bird: 'chicken hawk phorusrhacos pteranodon quetzalcoatlus achaierai cockatrice griffon harpy peryton snallygaster roc phoenix',
  bear: 'bear badger owl-bear agropelter aurumvorax catoblepas jarjacha amikuk',
  spider: 'spider-giant-black-widow spider-giant-crab spider-giant-tarantella spider-giant ettercap rhagodessa vigzud',
  beetle: 'ant-giant bee-giant beetle-bombardier beetle-giant-fire beetle-giant-tiger mantis-giant ankheg cave-fisher rust-monster',
  horse: 'horse-draft horse-riding horse-war hippogriff hippocampus nightmare kelpie',
  slime: 'green-slime gelatinous-cube grasping-goo ochre-jelly titio-geleia',
  stone: 'gargoyle living-statue-rock piercer golem-stone stone-colossus elemental-earth elemental-greater-earth elemental-lesser-earth crawling-wall roper',
  metal: 'animated-armor flying-sword joust-guardian living-statue-iron titio-homem-de-ferro titio-embrulhadora golem-iron',
  plant: 'scarecrow assassin-vine viper-tree hydrangean shambling-mound treant triffid violet-fungus yellow-mould wolf-in-sheep-s-clothing',
  ash: 'efreeti elemental-lesser-fire elemental-fire elemental-greater-fire firebat magmot',
  ice: 'living-statue-crystal titio-boneco ice-maw ice-maw-ancient',
  water: 'elemental-lesser-water elemental-water elemental-greater-water vortex',
  bat: 'bat bat-giant stirge cloaker darkmantle dethbat demon-ray byakhee zotz-demon',
  fish: 'shark-great-white shark-megalodon sea-lion',
  rat: 'rat rat-giant weasel-giant wererat',
  cat: 'cat cat-great sabre-tooth-tiger chimera manticore warp-beast',
  tentacles: 'octopus-giant kraken froghemoth otyugh thulhan rumptifusel thoom',
  crab: 'crab-giant crayfish-giant scorpion-giant',
  frog: 'frog-toad frog-toad-giant',
  sludge: 'black-pudding',
  dracolich: 'zombie-dragon',
  hydra: 'hydra false-hydra',
  tarrasque: 'tarrasque bulette',
  whale: 'whale-blue whale-killer',
  elephant: 'elephant mastodon',
  boar: 'boar boar-giant',
  rhino: 'rhinoceros hippopotamus hippopotamus-behemoth thunderfoot triceratops',
  stag: 'deer cattle titio-rodolpho rimehorn questing-beast',
  unicorn: 'unicorn',
  rabbit: 'rabbit almiraj',
  owl: 'owl stolas-demon',
  frostwolf: 'wolf-winter frost-hound frost-hound-leader',
  chest: 'mimic',
  eye: 'ogler floating-eye gibbering-mouther dungeonheart',
  clay: 'golem-clay potead-small potead-medium potead-large',
  worm: 'slug-giant centipede-giant leech-giant ripworm carcass-crawler flail-snail rot-grub purple-worm carcolh',
  elder: 'dragon-elder',
  hatchling: 'dragon-hatchling',
  turtle: 'dragon-turtle',
  silver: 'ooze-quicksilver grey-ooze',
  hyena: 'bone-gnasher bone-gnasher-leader',
  snowrat: 'frost-rat frost-rat-matron',
  redgel: 'ooze-blood viskyd',
  orc: 'orc',
  winter: 'titio-doce',
  toy: 'titio-quebra-nozes',
  sphinx: 'sphinx sphinx-archon',
  book: 'flying-spellbook',
}
export const remainsByProfile = new Map<string, RemainsPlate>()
for (const plate of remainsPlates) {
  for (const id of families[plate]?.split(' ') ?? []) remainsByProfile.set(id, plate)
}

export function remainsFor(creature?: GmEnemy): RemainsPlate | undefined {
  if (!creature?.remains || creature.hp !== 0) return
  if (creature.remains !== 'natural') return elemental[creature.remains]
  return remainsByProfile.get(creature.profileId ?? '') ?? 'fallen'
}
