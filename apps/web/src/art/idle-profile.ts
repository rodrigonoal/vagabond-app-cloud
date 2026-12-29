import type { GmCondition } from '@vagabond/domain/gm-table'
import { gmImmobile } from '@vagabond/domain/gm-movement'

export type Idle =
  | 'breath'
  | 'chest'
  | 'heavy'
  | 'slime'
  | 'serpent'
  | 'hover'
  | 'flame'
  | 'small'
  | 'medium'
  | 'large'
  | 'still'
const wings = new Map<string, Idle>()
for (const [size, list] of [
  ['small', 'bat bee-giant flying-spellbook homunculus imp pixie stirge dragon-hatchling pseudodragon firebat'],
  [
    'medium',
    'bat-giant dethbat hawk pteranodon amphiptere griffon hippogriff manticore peryton snallygaster couatl angel byakhee harpy gargoyle',
  ],
  [
    'large',
    'dragon-young dragon-elder dragon-ancient zombie-dragon roc wyvern quetzalcoatlus phoenix pit-fiend sphinx sphinx-archon zotz-demon',
  ],
] as const)
  for (const id of list.split(' ')) wings.set(id, size)
export const physicalWings = (id: string) => wings.has(id)
export function idleBlocked(states: readonly GmCondition[] = [], hp?: number | null) {
  return hp === 0 || gmImmobile(states) || states.includes('restrained')
}

// Raised, opening, power stroke, lowered, folded recovery. The body
// receives lift just after full extension and settles as the wings fold.
const stroke = [
  { pose: 0, end: 0.17, lift: 0 },
  { pose: 1, end: 0.28, lift: 0 },
  { pose: 2, end: 0.45, lift: 1 },
  { pose: 3, end: 0.69, lift: 2 },
  { pose: 4, end: 1, lift: 1 },
] as const
export const harpyStroke = (phase: number) => stroke.find(frame => phase < frame.end) ?? stroke[0]
export function idleProfile(id: string, flight: boolean, person = false): Idle {
  if (flight) return wings.get(id) ?? 'hover'
  if (
    /^(golem|skeleton|animated-armor|stone-colossus|living-statue|joust-guardian|dungeonheart|necrophidius|potead|scarecrow|lich|death-knight|flying-sword)/.test(
      id
    )
  )
    return 'still'
  if (person) return 'breath'
  if (
    /^(ghost|wraith|banshee|shadow|will-o-wisp|floating-eye|ogler|vortex|air-bubble|elemental-(lesser-|greater-)?air)$/.test(
      id
    )
  )
    return 'hover'
  if (/^(black-pudding|gelatinous-cube|grasping-goo|green-slime|grey-ooze|ooze-|ochre-jelly|viskyd)/.test(id))
    return 'slime'
  if (/^elemental-(lesser-|greater-)?fire$/.test(id)) return 'flame'
  if (/^(snake-|sea-serpent|lindworm|purple-worm|amphiptere|couatl)/.test(id)) return 'serpent'
  if (/^(giant|ogre|troll|ape-giant|minotaur|oni|tarrasque|dragon-(elder|ancient)|elephant|mastodon)$/.test(id))
    return 'heavy'
  if (
    /^(dog|cat|bear|wolf|boar|horse|rat|badger|weasel|fox|cattle|deer|lion|sabre-tooth|owl-bear|hellhound|rhinoceros|hippopotamus|chimera|griffon|peryton|hippogriff|sphinx|manticore|drake|dragon-|lizard|alligator|nightmare|rabbit|triceratops)/.test(
      id
    )
  )
    return 'chest'
  if (
    /^(acolyte|apothecary|archer|archmage|assassin|bandit|bard|berserker|bounty-hunter|brawler|brigand|commander|commoner|cultist|druid|jester|gladiator|guard|knight|mage-.+|necromancer|noble|scholar|scout|sellsword|spy|squire|thug|trader|veteran|watchman|harpy|imp|hobgoblin|goblin|kobold|orc|bugbear|angel|vampire|ghoul|medusa|troglodyte|snakeman|ape|owl|hawk|chicken|titio-duende)$/.test(
      id
    )
  )
    return 'breath'
  return 'still'
}
export const isBeat = (p: Idle) => p === 'small' || p === 'medium' || p === 'large'

// Hash the marker, not the profile. A newly revealed marker joins its own cycle.
export function variation(id: number, stream: number) {
  let n = Math.imul(id, 0x9e3779b1) ^ Math.imul(stream, 0x85ebca6b)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function idleClock(id: number, profile: Idle) {
  const v = variation(id, 1)
  const period =
    profile === 'small'
      ? 450 + v * 240
      : profile === 'medium'
        ? 780 + v * 390
        : profile === 'large'
          ? 1360 + v * 620
          : profile === 'heavy'
            ? 5100 + v * 1400
            : profile === 'flame'
              ? 840 + v * 490
              : profile === 'breath' || profile === 'chest' ? 2700 + v * 1250 : 3050 + v * 1900
  return { period, offset: variation(id, 2) * period }
}
