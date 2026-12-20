import type { Origin } from '@vagabond/domain/appearance'

export const profiles = ['standard', 'slender', 'very-slender', 'broad', 'short-broad', 'short-standard', 'short-slender'] as const
export type Profile = typeof profiles[number]
export type Anatomy = 'biped' | 'wing' | 'centaur'
export type Module = 'ears' | 'long-ears' | 'tail' | 'muzzle' | 'horns' | 'crest' | 'crystals' | 'wisp' |
  'plates' | 'water' | 'acid' | 'beard' | 'scarf' | 'hair' | 'cloak' | 'pauldron' | 'hock' | 'hood' | 'collar'

type Comparison = {
  masculine: Profile
  feminine: Profile
  alternate?: Profile
  graph: Anatomy
  modules: Module[]
  inspect: string
}

function pair(masculine: Profile, feminine: Profile, inspect: string, modules: Module[] = [],
  alternate?: Profile, graph: Anatomy = 'biped'): Comparison {
  return { masculine, feminine, alternate, graph, modules, inspect }
}

// Candidates only. Keep body shape separate from identity, equipment and rules.
// Requiring every origin here prevents a new playable family silently matching human.
export const comparisons = {
  human: pair('standard', 'slender', 'Compare shoulder clearance across bare and covered shoulders.'),
  elf: pair('slender', 'very-slender', 'Preserve the hand around the grip at the narrowest span.', ['ears']),
  orc: pair('broad', 'broad', 'Match equipped and bare shoulder origins.'),
  dwarf: pair('short-broad', 'short-standard', 'Check low pelvis and grip visibility behind the beard.', ['beard']),
  halfling: pair('short-slender', 'short-slender', 'Protect grip size on the short chain.'),
  goblin: pair('short-slender', 'short-slender', 'Check ears under the cowl and arrow clearance.', ['ears']),
  ratman: pair('short-standard', 'short-standard', 'Test ear variants and tail root in a crouch.', ['ears', 'muzzle', 'tail']),
  kobold: pair('short-standard', 'short-standard', 'Check the string path past the muzzle.', ['muzzle', 'tail']),
  lepus: pair('short-standard', 'short-standard', 'Keep the crown independent of long ears.', ['long-ears']),
  draken: pair('standard', 'standard', 'Compare neck and muzzle clearance with the wider chest.', ['muzzle', 'horns', 'tail'], 'broad'),
  grimalkin: pair('short-slender', 'short-slender', 'Compare heel height and crouch under the pelvis.', ['muzzle', 'ears', 'tail'], 'short-standard'),
  fiend: pair('standard', 'slender', 'Check horn clearance and variant appendages.', ['horns'], 'slender'),
  changeling: pair('standard', 'slender', 'Retain socket identities across shape changes.', [], 'slender'),
  'flame-kindled': pair('standard', 'slender', 'Separate crest lag from head movement.', ['crest'], 'slender'),
  'frost-kindled': pair('standard', 'standard', 'Check crystal clearance at the mantle.', ['crystals'], 'broad'),
  'spark-kindled': pair('standard', 'slender', 'Keep elbows stable during electrical accents.', ['wisp'], 'slender'),
  'air-kindled': pair('slender', 'very-slender', 'Check foot visibility before enabling locks.', ['wisp'], 'very-slender'),
  'water-kindled': pair('standard', 'standard', 'Check wave transfer against the rigid control.', ['water']),
  'acid-kindled': pair('standard', 'standard', 'Measure pooling and recovery against water.', ['acid']),
  golem: pair('broad', 'broad', 'Compare plated fists to orc on identical shoulder axes.', ['plates']),
  harpy: pair('standard', 'slender', 'One arm per wing, folded grip and grounded fan.', [], undefined, 'wing'),
  centaur: pair('standard', 'slender', 'Measure hoof span separately from shoulder width.', ['tail'], undefined, 'centaur'),
} satisfies Record<Origin, Comparison>
