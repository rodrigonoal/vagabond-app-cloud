import { secretSkills } from '@vagabond/domain/abilities'
import type { Character } from '@vagabond/domain/character'

export type PlayTalentVisibility = 'Incorporated' | 'Grant' | 'Operational'

const grants = new Set([
  'advancement', 'new-training',
])

const grantChoiceFields = new Map([
  ['aptitude', ['ancestryTraining', 'perk-ancestry']],
  ['ascendancy', ['ancestryTraining']],
  ['beefy', ['perk-ancestry-beefy']],
  ['fighting-style', ['perk-class-fighter', 'level-4-fightingStyle', 'level-8-fightingStyle']],
  ['jester-finale', ['level-10-jesterFinale']],
  ['jester-sickle-and-lute', ['jester-path']],
  ['jester-sickle-lute-enhancement', ['jester-path']],
  ['one-with-nature', ['ancestryTraining']],
  ['strong-potential', ['potential']],
  ['well-versed', ['perk-class-bard']],
])

// Each of these has a complete counterpart in an existing section of Jogar.
const incorporated = new Set([
  'constructed-body', 'deep-pockets', 'fallaway-reverse', 'fearless', 'fighter-valor',
  'grimalkin-claws', 'hulking', 'jester-hybrid', 'jester-tricky-maneuvers',
  'marksmanship', 'mithridatism', 'pack-mule', 'panache',
  'scale', 'scavenger', 'secret-of-mana',
  'sturdy', 'swift', 'tough', 'unfailing-guidance', 'vanguard-indestructible',
])

const classCasting = new Set(['arcanum', 'glamour', 'occultist', 'primal-mystic', 'righteous', 'spellcaster', 'theurgy'])

const innateAffinities = new Set([
  'abyssal-magics', 'affinity-acid-kindled', 'affinity-air-kindled', 'affinity-flame-kindled',
  'affinity-frost-kindled', 'affinity-spark-kindled', 'affinity-water-kindled',
])

const damageReductions = new Set([
  'corrosive-form', 'devilish-resilience', 'flame-form', 'frost-form', 'lightning-form',
])

export function playTalentVisibility(id: string, sheet: Character, { variant, hasRestReminder }: {
  variant?: string; hasRestReminder?: boolean
} = {}): PlayTalentVisibility {
  if (grants.has(id)) return 'Grant'
  const choiceFields = grantChoiceFields.get(id)
  if (choiceFields) return sheet.issues.some(({ field }) => choiceFields.includes(field)) ? 'Operational' : 'Grant'
  if (incorporated.has(id)) return 'Incorporated'
  if (classCasting.has(id)) {
    const choicesPending = sheet.issues.some(({ field }) => field.startsWith('spell-class-') ||
      field === 'spell-overlap' || field === 'damage-base' || id === 'occultist' && field === 'perk-class-witch')
    return choicesPending ? 'Operational' : 'Incorporated'
  }
  if (id === 'tricksy') return hasRestReminder ? 'Incorporated' : 'Operational'

  // The granted perk has its own row or reminder, independent of the granting trait.
  switch (id) {
    case 'darksight':
      if (!sheet.countPerk('infravision')) return 'Operational'
      return sheet.ancestry?.perks?.includes('infravision') ? 'Grant' : 'Incorporated'
    case 'dwarf-tough': return sheet.countPerk('tough') ? 'Grant' : 'Operational'
    case 'gish': return sheet.spells.length ? 'Incorporated' : 'Operational'
    case 'righting-reflex': return sheet.countPerk('cat-like-reflexes') ? 'Grant' : 'Operational'
    case 'nimble': return sheet.countPerk('skirmisher') ? 'Incorporated' : 'Operational'
    case 'footloose': return sheet.countPerk('fallaway-reverse') ? 'Incorporated' : 'Operational'
    case 'pugilist-title-holder':
      return sheet.gear.attacks.some(({ notes }) => notes.some(({ id }) => id === 'title-holder')) ? 'Incorporated' : 'Operational'
    case 'draconic-resilience': return sheet.draconicElement ? 'Incorporated' : 'Operational'
    case 'naturally-attuned': {
      const showsElvenCasting = sheet.spells.some(({ casts }) =>
        casts.some(({ discount, id: skill }) => discount && skill === sheet.elfSkill))
      return showsElvenCasting ? 'Incorporated' : 'Operational'
    }
    case 'magical-secret': {
      const spell = sheet.spells.find(({ entry }) => entry.id === variant)
      return spell && secretSkills.every((skill) => spell.casts.some(({ id }) => id === skill))
        ? 'Incorporated' : 'Operational'
    }
  }

  if (damageReductions.has(id)) return sheet.damageReduction ? 'Incorporated' : 'Operational'
  if (innateAffinities.has(id) && sheet.spells.some(({ entry, casts, ancestryDeliveryDiscount }) =>
    entry.id === sheet.innateSpell && ancestryDeliveryDiscount &&
    casts.some(({ id: skill }) => skill === sheet.ancestryCastSkill))) return 'Incorporated'

  return 'Operational'
}
