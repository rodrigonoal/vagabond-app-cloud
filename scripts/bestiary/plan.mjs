// Source positions are one-based in the manifest, in reading order.
export const anatomy = {
  newC: 'ivory skeleton|grey wolf with cream mane|green slime|young four-legged red dragon',
  fauna1:
    'long armored crocodilian|low crocodile|hairy spider|black widow with red marking|bat with spread wings|bat with burning wings|hooded cobra|coiled viper|squat frog|clinging gecko|crested basilisk|pincers and curved stinger|slug with feelers|segmented centipede|crab with pincers|raptorial forelegs',
  fauna2:
    'heavy bear|tusked boar|horned bull|antlered deer|trunk and tusks|shaggy mastodon with curled tusks|broad hippopotamus jaws|thick hide and nose horn|broad knuckle-walking ape|white fur and horns|striped badger|large feline|sabre-toothed cat|house cat|long-tailed rat|long-eared rabbit',
  fauna3:
    'chestnut horse|barded horse|burning horse|single-horned horse|fish-tailed horse|aquatic horse|eagle and lion hybrid|horned rabbit|domestic hound|infernal hound|frost wolf|upright wolf|bone-crushing jaws|frost rat|long-bodied mustelid|upright rat',
  fauna4:
    'round owl|hunting hawk|chicken|flaming bird|reptilian rooster|flightless terror bird|long-legged avian monster|winged toothless pterosaur|large jaw and small forelimbs|small running raptor|long-necked sauropod|three horns and frill|armored monster|draconic turtle|many-headed reptile|armored land shark',
  fauna5:
    'toothed shark|baleen whale|black and white orca|eight tentacles|aquatic lion|ray with wide fins|electric eel|dark-maned sea serpent|fish-tailed humanoid|amphibious humanoid|tentacled face|aquatic horror|tentacled frog|aquatic beast|armored aquatic beast|otter hound',
  fauna6:
    'mandibles and antennae|striped winged bee|bombardier beetle|luminous fire beetle|tiger beetle|burrowing insect|rust-colored feelers|crab spider|winged bloodsucker|tentacled crawler|pale grub|toothed leech|cave crustacean|toothed worm|spider humanoid|flail-bearing snail',
  fauna7:
    'toothed chest|levitating central eye|animated heart|open flying tome|levitating blade|winged stone figure|small artificial being|skeletal snake|animated pot|straw dummy|living stalactite|tentacled rock|moving masonry|winged cloak|floating light|shadowy tendrils',
  fauna8:
    'spectral humanoid|wailing specter|hooded apparition|reaper with scythe|royal mummy|wrapped corpse|skeletal spellcaster|undead knight|burning skeleton|rotting dragon|animated hand|heap of corpses|walking corpse|bloated zombie|many eyes and mouths|pale long necks',
  fauna9:
    'small horned drake|winged serpent|feathered serpent|limbed serpent|miniature dragon|icy jaws|winged horror|two-legged dragon|three-headed hybrid|lion and scorpion hybrid|human-headed winged lion|owl and bear hybrid|winged stag|frost horns|spotted hybrid|tentacled feline',
  fauna10:
    'whirling air|living flame|coiling water|living stone|floating bubble|transparent cube|black sludge|grey ooze|blood ooze|ectoplasm|ochre jelly|magma body|violet fungus|yellow mold|tree giant|walking vegetation',
  fauna11:
    'serpentine branches|lure and roots|grasping vines|flower heads|mobile plant|tentacled scavenger|many-legged predator|gem beast|heavy head and long neck|camelid monster|horned beast|winged cryptid|otherworldly beast|rift creature|bat demon|owl demon',
  fauna12:
    'hairy goblinoid|long grasping arms|serpent hair|pick-bearing miner|serpent humanoid|reptilian biped|tiny winged faerie|goat legs and horns|bull-headed biped|woodland hag|sea hag|winged celestial|horned demon|heavy brute|gangly brute|towering humanoid',
}
export const batches = {
  people: [],
  kin: 'goblin gremlin hobgoblin orc kobold harpy brownie doppelganger nymph bugbear choker medusa nymit snakeman troglodyte pixie satyr minotaur ogre troll giant hag-green hag-grove hag-sea werewolf werewolf-dire wererat yeti'.split(
    ' '
  ),
  beasts: ['roc'],
  undead: [],
  invertebrates:
    'ankheg carcass-crawler cave-fisher flail-snail rhagodessa rot-grub rust-monster stirge ettercap carcolh vigzud'.split(
      ' '
    ),
  growth: 'viskyd viper-tree wolf-in-sheep-s-clothing hydrangean triffid magmot mimic otyugh'.split(' '),
  constructs: 'vortex invisible-stalker'.split(' '),
  hybrids:
    'achaierai agropelter almiraj aurumvorax blink-dog bulette carbuncle catoblepas chimera griffon hippogriff hodag jarjacha manticore owl-bear peryton questing-beast sphinx sphinx-archon unicorn warp-beast'.split(
      ' '
    ),
  otherworld:
    'angel brollachan chort dethbat efreeti firebat hellhound imp nightmare oni phoenix pit-fiend stolas-demon will-o-wisp zotz-demon'.split(
      ' '
    ),
  wyrms: 'lindworm couatl byakhee ice-maw ice-maw-ancient'.split(' '),
  waters:
    'amikuk beisht-kione-dhoo deep-one demon-ray dobar-chu electric-eel froghemoth hippocampus kelpie kraken mermaid octopus-giant sea-lion sea-serpent shark-great-white shark-megalodon skeljaskrimsli thoom thulhan whale-blue whale-killer'.split(
      ' '
    ),
  monsters: 'tarrasque'.split(' '),
}
export function batchOf(p) {
  for (const [name, ids] of Object.entries(batches)) if (ids.includes(p.id)) return name
  if (p.type === 'Humanlike') return 'people'
  if (p.type === 'Beast')
    return /^ant-|bee-|beetle-|centipede|crab-|crayfish|leech|mantis|scorpion|slug|spider/.test(p.id)
      ? 'invertebrates'
      : 'beasts'
  if (p.type.startsWith('Undead')) return 'undead'
  if (p.type.startsWith('Artificial') || p.id.startsWith('elemental-')) return 'constructs'
  if (p.type.startsWith('Primordial')) return 'growth'
  if (p.type.includes('Wyrm')) return 'wyrms'
  return 'monsters'
}
// The first word is the canonical art key. Suffixes after | are anatomy notes.
export const replacements = {
  megalodon: [null],
  ocean: [null, null, null, null],
  deep: [
    null,
    'sea-lion|lion forequarters with claws and a fish tail',
    'thoom|orange tentacled warrior with a cannon',
    'octopus-giant|round mantle and eight flexible arms',
  ],
  titans: [null, null, null, null],
  dragons: [
    null,
    null,
    'dragon-hatchling|round hatchling with wing buds',
    'hydra|five serpentine necks, one body and four legs',
  ],
  spirits: [
    'angel|golden hooded angel with wings and a flaming sword',
    'efreeti|fire djinn with smoke tail and brass cuffs',
    'dethbat|disembodied fanged head with bat wings as ears',
    'imp|small winged devil with a barbed tail',
    null,
    'zotz-demon|giant hell bat',
  ],
  hybrids: [
    'achaierai|four stilt legs beneath a heavy hooked beak',
    null,
    null,
    'blink-dog|hound vanishing into blue light',
    null,
    'ogler|imperious floating monster with many eyes',
  ],
  constructs: [
    null,
    'golem-flesh|patchwork stitched giant',
    'joust-guardian|brass mechanical knight with lance and cannon',
    'stone-colossus|massive rune carved stone titan',
    'ripworm|jointed mechanical worm with a saw mouth',
    'invisible-stalker|wind outlined humanoid with swirling fists',
  ],
  depths: [
    'ankheg|six legs, heavy plated shell and oversized mandibles',
    'grasping-goo|slime with a large grasping pseudopod',
    'ooze-quicksilver|liquid silver with a glossy tendril',
    'viskyd|unstable globules of infernal gel',
    'darkmantle|squid-like ceiling ambusher',
    'rumptifusel|living fold of fur with grasping edges',
  ],
  long: [
    'slug-giant|two stalk eyes, low muscular foot and extended slimy body',
    'purple-worm|segmented worm with round toothed maw and hooked tail sting',
    'sea-serpent|very long marine serpent with dorsal spines and a fish tail',
  ],
  crawlers: [
    'crayfish-giant|red crayfish with two claws and a segmented tail',
    'rhagodessa|desert arachnid with sucker-tipped palps',
    'vigzud|extra-planar web spinner with luminous eyes',
    'carcolh|serpent in a snail shell with hairy feelers',
  ],
  crypt: [null, null, null, 'shadow|inky reaching apparition', null, 'vampire|fangs and high collared cape'],
  tall: [null, 'flail-snail|armored snail with four extended flails', null, null],
  sky: [null, null, null, null],
  reptiles: [null, null, null, null],
  meadow: [
    'rabbit|long-eared rabbit',
    'chicken|chicken',
    'cat|house cat',
    'dog|domestic hound',
    'deer|antlered deer',
    'horse-riding horse-draft|chestnut horse',
    'cattle|horned bull',
    null,
    null,
    null,
    'badger|striped badger',
    'rat rat-giant|long-tailed rat',
    'owl|round owl',
    'hawk|hunting hawk',
    'bat bat-giant|bat with spread wings',
    'frog-toad frog-toad-giant|squat frog',
  ],
  savanna: [
    'ape ape-giant|broad knuckle-walking ape',
    null,
    'elephant|trunk and tusks',
    null,
    null,
    'weasel-giant|long-bodied mustelid',
    'horse-war|barded horse',
    'mastodon|shaggy mastodon with raised trunk',
    'lizard-giant-gecko|clinging gecko',
    null,
    'triceratops|three horns and frill',
    'snake-cobra|hooded cobra',
  ],
  river: [
    null,
    null,
    'shark-great-white|slate dorsal fin and a closed white jaw',
    null,
    'whale-blue|long blue baleen whale with ventral grooves',
    'whale-killer|black and white orca with a tall dorsal fin',
  ],
  wyrmstyle: [
    'dragon-ancient|crimson dragon with crown horns and raised wings',
    'dragon-elder|sapphire dragon with ivory horns and a curling tail',
    'zombie-dragon|bone skull, exposed ribs and ragged violet wings',
    'skeleton-giant|giant skeleton with colossal sword',
    'ice-maw-ancient|heavy ice armor, crystal wings and broad jaws',
    'kraken|many coiled tentacles with lightning markings',
  ],
  colossi: [
    'dragon-turtle|armored aquatic shell and draconic jaws',
    'tarrasque|four huge legs, heavy ridged shell, horns and a sweeping tail',
    'wyvern|two taloned hind feet, bat wings and a scorpion sting',
    'roc|great eagle with diving talons',
    'snake-giant-constrictor|large muscular python',
    'snake-giant-poisonous|extended venomous snake',
  ],
  six: [
    'boar boar-giant|tusked boar',
    'bear|heavy bear',
    'sabre-tooth-tiger|sabre-toothed cat',
    'rhinoceros|thick hide and nose horn',
    'hippopotamus hippopotamus-behemoth|broad hippopotamus jaws',
    'wolf wolf-dire|grey wolf with cream mane',
  ],
  predators: [
    'alligator-crocodile|slim low crocodile',
    null,
    null,
    null,
    'cat-great|large feline',
    'snake-pit-viper|coiled viper',
  ],
  longhunters: [
    'shark-megalodon|long-bodied prehistoric shark with scarred back, broad jaw and long crescent tail',
    null,
  ],
  chibi: [
    'ghoul|gaunt crouching fiend with long claws',
    'wight|undead swordsman',
    'zombie-drowner|undead sailor in a navy cap with trailing seaweed',
    'church-grim|spectral hound with a bell',
    'agropelter|long-armed ape lifting a log',
    'hippogriff|eagle talons, horse hooves and flowing tail',
    'chimera|lion, goat and dragon heads',
    'pit-fiend|winged infernal brute with a burning mace and tail',
    'golem-bone|four skeletal arms holding curved blades',
    'lizard-giant-draco|gliding lizard with fan membranes',
    'thunderfoot|pillar legs, long curved neck and curled tail',
    'quetzalcoatlus|long beak and neck, wings spread',
  ],
  riverking: ['alligator-crocodile-giant|heavy elongated ridged crocodile'],
}
export const corrections =
  'lizard-giant-draco quetzalcoatlus skeleton-giant shadow ghoul wight zombie-drowner church-grim zombie-dragon crayfish-giant slug-giant carcolh rhagodessa vigzud grasping-goo ooze-quicksilver viskyd golem-flesh golem-bone stone-colossus joust-guardian ripworm agropelter hippogriff blink-dog imp pit-fiend dethbat efreeti dragon-ancient dragon-elder dragon-hatchling wyvern dragon-turtle purple-worm kraken shark-megalodon shark-great-white whale-blue whale-killer sea-serpent tarrasque darkmantle rumptifusel roc'.split(
    ' '
  )
export const fit = {
  // Longest visible side in map cells. Keep small animals legible beside a
  // standing human while preserving their full square for targeting.
  badger: [0.46],
  bat: [0.37],
  boar: [0.8],
  cat: [0.36],
  chicken: [0.34],
  dog: [0.53],
  'dog/1': [0.71],
  'frog-toad': [0.24],
  hawk: [0.46],
  owl: [0.38],
  rabbit: [0.3],
  rat: [0.27],
  'snake-cobra': [0.49],
  'snake-pit-viper': [0.39],
  wolf: [0.78],
  'beetle-bombardier': [0.26],
  'electric-eel': [0.69],
  giant: [0.985, 0, 0.005],
  harpy: [0.98],
  gremlin: [0.81],
  brownie: [0.83, 0, 0.055],
  'ape-giant': [0.985, 0, 0.006],
  'alligator-crocodile-giant': [0.99],
  'alligator-crocodile': [0.98],
  tarrasque: [0.995],
  'sea-serpent': [0.995],
  roc: [0.99],
  'dragon-ancient': [0.99],
  'dragon-elder': [0.98],
  hydra: [0.99],
  kraken: [0.985],
  'purple-worm': [0.99],
  'slug-giant': [0.99],
  'shark-megalodon': [0.99],
}
