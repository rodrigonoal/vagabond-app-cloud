// Classify talents and traits by their main mechanical effect.
// General perks follow the Alpha 6 iconography matrix.
const perksByPurpose = {
  defense: [
    'counterspell', 'reflective-barrier', 'abjurer', 'archaeologist', 'cat-like-reflexes', 'fallaway-reverse', 'mithridatism', 'panache',
    'perfect-parry', 'protector', 'selfless', 'shieldmaster', 'situational-awareness', 'sixth-sense',
  ],
  offense: [
    'akimbo-trigger', 'ambusher', 'beat-rush', 'bravado', 'bully', 'cardistry', 'corpse-exploder',
    'covering-fire', 'cross-counter', 'cryptozoologist', 'drunken-master', 'dusted-knuckle', 'heavy-arms',
    'infesting-burst', 'instant-weapon', 'knife-juggler', 'limit-break', 'marksmanship', 'mesmer',
    'mounted-combatant', 'poisoner', 'provoker', 'quick-draw', 'ricochet', 'salbenist', 'sentinel', 'sharpshooter',
    'snareroot-trapper', 'steady-aim', 'strategist', 'ungarmax', 'vehement-magic', 'vituperation',
  ],
  support: [
    'innervate', 'vampiric-embrace', 'assured-healer', 'endless-stamina', 'grim-harvest', 'inspiring-presence', 'master-chef',
    'medic', 'necromancer', 'quality-assurance', 'rally', 'sage', 'second-wind', 'unfailing-guidance',
  ],
  utility: [
    'animal-companion', 'arcane-artisan', 'athame', 'bookworm', 'celestial-illuminator', 'climber', 'conjurer',
    'deft-hands', 'diplomat', 'esoteric-recall', 'extrovert', 'familiar', 'fluid-motion', 'gish',
    'harmonic-resonance', 'heightened-cognition', 'heightened-intellect', 'heightened-magnetism', 'ice-knife',
    'impersonator', 'infravision', 'master-artisan', 'master-breaker', 'medium', 'natural-instinct', 'pack-mule',
    'peerless-athlete', 'reanimator', 'resourceful', 'ritualist', 'scout', 'shapechanger', 'silver-tongued',
    'skirmisher', 'storm-raiser', 'swimmer', 'telepath', 'transvection', 'treads-lightly', 'vigilance',
    'portalmancer', 'rune-scribe', 'water-walker', 'witchsight',
  ],
  advancement: [
    'advancement', 'magical-secret', 'new-training', 'secret-of-mana', 'tough',
  ],
  flaw: [],
} as const

export type PerkPurpose = keyof typeof perksByPurpose

const ancestryTraitsByPurpose = {
  defense: [
    'constructed-body', 'corrosive-form', 'devilish-resilience', 'draconic-resilience', 'fearless', 'flame-form',
    'frost-form', 'lightning-form', 'nimble', 'righting-reflex', 'scale', 'scavenger', 'sturdy',
  ],
  offense: ['breath-attack', 'hulking', 'pack-instincts'],
  support: ['tricksy'],
  utility: [
    'amorphous', 'aquatic', 'burden-bearer', 'darksight', 'doppelgang', 'elven-eyes', 'false-life',
    'grimalkin-claws', 'harpy-flight', 'jetstream', 'jumper', 'spry', 'swift', 'trap-craft',
  ],
  advancement: [
    'abyssal-magics', 'affinity-acid-kindled', 'affinity-air-kindled', 'affinity-flame-kindled',
    'affinity-frost-kindled', 'affinity-spark-kindled', 'affinity-water-kindled', 'aptitude',
    'ascendancy', 'beefy', 'beguiler', 'dwarf-tough', 'enthralling-song', 'naturally-attuned',
    'one-with-nature', 'strong-potential',
  ],
  flaw: ['antimagic-susceptible'],
} satisfies Record<PerkPurpose, string[]>

const classFeaturesByPurpose = {
  defense: [
    'barbarian-rancor', 'bard-enjoy-the-silence', 'dancer-don-t-stop-me-now', 'druid-tempest-within',
    'footloose', 'jester-perfect-goad', 'jester-tricky-maneuvers', 'pugilist-moxie',
    'revelator-paragon-s-aura', 'stalwart',
  ],
  offense: [
    'alchemist-potency', 'barbarian-bloodthirsty', 'barbarian-rip-and-tear', 'bard-audacity', 'crowd-control',
    'dancer-captivator', 'deadeye', 'druid-savagery', 'enspell', 'feral-shift', 'fighter-harrying',
    'fighter-valor', 'fisticuffs', 'gunslinger-bad-medicine', 'gunslinger-grit', 'gunslinger-headshot',
    'gunslinger-high-noon', 'hex', 'hunter-apex-predator', 'hunter-lethal-precision', 'hunters-mark',
    'magus-esoteric-flow', 'magus-sword-sorcery', 'momentum', 'pugilist-haymaker', 'pugilist-title-holder',
    'rage', 'revelator-holy-diver', 'revelator-smite', 'rogue-lethal-weapon', 'rope-a-dope',
    'shooting-irons', 'sneak-attack', 'sorcerer-spell-slinger', 'sorcerer-twinned-spell', 'vanguard-armored-titan',
    'vanguard-force-unrelenting', 'vanguard-indestructible', 'vanguard-wall', 'witch-misery-business',
    'witch-soul-link', 'witch-widdershins',
  ],
  support: [
    'bard-climax', 'bard-overtuned', 'dancer-double-time', 'druid-force-of-nature', 'jester-lucky-streak',
    'luminary-ever-cure', 'luminary-life-giver', 'luminary-overheal', 'luminary-revivify', 'merchant-line-goes-up',
    'radiant-healer', 'revelator-lay-on-hands', 'rogue-knack', 'sorcerer-overpowered', 'step-up', 'virtuoso',
  ],
  utility: [
    'alchemist-eureka', 'alchemist-mix', 'alchemist-prima-materia', 'barbarian-aggressor', 'catalyze',
    'dancer-evasive', 'deep-pockets', 'druid-beast-mode', 'fighter-muster-for-battle', 'gold-sink',
    'hunter-killer-instinct', 'hunter-rover', 'infiltrator', 'magus-magi-s-rite', 'magus-arcane-surge', 'merchant-diamond-hands',
    'merchant-midas-touch', 'merchant-opportunist', 'nimbus', 'page-master', 'rogue-agile-maneuver',
    'rogue-evasive', 'sorcerer-quickening', 'tap', 'wizard-extracurricular', 'wizard-sculpt-spell', 'wrath',
  ],
  advancement: [
    'alchemy', 'arcanum', 'fighting-style', 'glamour', 'jester-finale', 'jester-hybrid', 'jester-mockery',
    'jester-sickle-and-lute', 'jester-sickle-lute-enhancement', 'occultist', 'primal-mystic', 'righteous',
    'spellcaster', 'survivalist', 'theurgy', 'well-versed', 'witch-grudge-bearer', 'wizard-archwizard',
    'wizard-manifold-mind',
  ],
  flaw: [],
} satisfies Record<PerkPurpose, string[]>

const purposes = Object.keys(perksByPurpose) as PerkPurpose[]
const purposeById = new Map<string, PerkPurpose>(purposes.flatMap((purpose) =>
  [...perksByPurpose[purpose], ...ancestryTraitsByPurpose[purpose], ...classFeaturesByPurpose[purpose]]
    .map((id) => [id, purpose] as const),
))

export function purposeOfPerk(id: string) {
  return purposeById.get(id)
}
