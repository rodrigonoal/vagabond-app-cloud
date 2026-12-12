import { Atom, Axe, Blend, BookMarked, Bot, Bomb, Castle, ChevronsUp, CircleDotDashed, Cross, createLucideIcon, Crosshair,
  Droplets, Eye, Flag, FlameKindling, FlaskConical, Flower, Footprints, Ghost, Hand, HandCoins, HandFist, HeartPulse, Lamp, Link, LoaderPinwheel,
  MoonStar, Music, Orbit, PawPrint, Route, ScanEye, Shield, ShieldHalf, Shapes, Spade, Sparkles, Sprout, Star, Sun, Swords,
  TreePine, UserRound, VenetianMask, Worm, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Ancestry, HeroClass } from '@vagabond/rulebook/people'
import { englishTypes } from '@vagabond/rulebook/locale'
import type { FunctionCategory } from '@vagabond/rulebook/function-categories'
import { displayName, useT } from './language'
import type { Language } from './language'
import type { RuleMarker } from './RuleMarker'
import { usePerkPurposeMarkers } from './PerkIndicators'

const Flintlock = createLucideIcon('Flintlock', [
  ['path', { d: 'M3 8h15l3-2v4l-3 1h-6l-1 2h-3l-1 6H3l1.5-7L3 11Z', key: 'body' }],
  ['path', { d: 'M10 11v2M15 6V4', key: 'details' }],
])

const ArcaneSword = createLucideIcon('ArcaneSword', [
  ['path', { d: 'M14.5 17.5 6 9V6h3l8.5 8.5M13 19l6-6M16 16l3 3', key: 'sword' }],
  ['path', { d: 'M4.5 15.5C2 13 2.5 7.5 6 4.5s9-3.5 12.5-.5', key: 'orbit' }],
  ['path', { d: 'M20.5 7.5v.01', key: 'spark' }],
])

const Dancer = createLucideIcon('Dancer', [
  ['circle', { cx: 15, cy: 3.5, r: 2, key: 'head' }],
  ['path', { d: 'M14 7.5 11 14l-3 8', key: 'body-leg' }],
  ['path', { d: 'm13.5 9 5-3.5 3 1.5', key: 'raised-arm' }],
  ['path', { d: 'M12.5 10 5 9.5 2.5 12', key: 'arm' }],
  ['path', { d: 'm11 14 6.5 2 4.5-3.5', key: 'kick' }],
])

export const Dagger = createLucideIcon('Dagger', [
  ['path', { d: 'm9 12 6-7 6-2-2 6-7 6', key: 'blade' }],
  ['path', { d: 'm7 10 7 7M9 12l-5 5a2.1 2.1 0 0 0 3 3l5-5', key: 'hilt' }],
])

/** One identity glyph per class, distinct from every ancestry symbol. Jester is an app extension outside the matrix. */
export const classIdentityIcons: Partial<Record<string, LucideIcon>> = {
  alchemist: FlaskConical, barbarian: Axe, bard: Music, dancer: Dancer, druid: TreePine, fighter: Swords,
  gunslinger: Flintlock, hunter: Crosshair, luminary: Sun, magus: ArcaneSword, merchant: HandCoins, pugilist: HandFist,
  revelator: Flag, rogue: Dagger, sorcerer: LoaderPinwheel, vanguard: Castle, witch: MoonStar, wizard: BookMarked,
  jester: Spade,
}

const classColors: Partial<Record<string, string>> = {
  alchemist: 'var(--c-awareness)', barbarian: 'var(--c-might)', bard: 'var(--c-presence)', dancer: 'var(--c-dexterity)',
  druid: 'var(--c-luck)', fighter: 'var(--c-might)', gunslinger: 'var(--c-fatigue)', hunter: 'var(--c-luck)',
  luminary: 'var(--train-granted)', magus: 'var(--c-reflex)', merchant: 'var(--train-granted)', pugilist: 'var(--c-might)',
  revelator: 'var(--c-armor)', rogue: 'var(--c-dexterity)', sorcerer: 'var(--c-mana)', vanguard: 'var(--c-armor)',
  witch: 'var(--c-will)', wizard: 'var(--c-reason)', jester: 'var(--c-presence)',
}

export function classIdentityMarker(entry: HeroClass, language: Language): RuleMarker | undefined {
  const icon = classIdentityIcons[entry.id]
  return icon && { icon, tone: 'class-identity', color: classColors[entry.id], label: displayName(language, entry), lead: true }
}

export const functionCategoryIcons: Record<FunctionCategory, LucideIcon> = {
  destruction: Bomb, control: Link, protection: ShieldHalf, restoration: HeartPulse, enhancement: ChevronsUp,
  utility: Hand, transformation: Shapes, influence: VenetianMask, creation: CircleDotDashed, mobility: Route,
}

export const functionCategoryNames: Record<FunctionCategory, readonly [string, string]> = {
  destruction: ['Destruição', 'Destruction'], control: ['Controle', 'Control'], protection: ['Proteção', 'Protection'],
  restoration: ['Restauração', 'Restoration'], enhancement: ['Fortalecimento', 'Enhancement'],
  utility: ['Utilidade e manipulação', 'Utility & Manipulation'], transformation: ['Transformação', 'Transformation'],
  influence: ['Ilusão e influência', 'Illusion & Influence'], creation: ['Criação e invocação', 'Creation & Summoning'],
  mobility: ['Mobilidade', 'Mobility'],
}

export function functionCategoryMarker(category: FunctionCategory, english: boolean): RuleMarker {
  return { icon: functionCategoryIcons[category], tone: `category-${category}`,
    label: functionCategoryNames[category][english ? 1 : 0], lead: true }
}

const creatureTypeColors: Partial<Record<string, string>> = {
  Artificial: 'var(--c-armor)', Beast: 'var(--c-fatigue)', Cryptid: 'var(--c-reflex)', Fae: 'var(--c-presence)',
  Humanlike: 'var(--c-dexterity)', Outer: 'var(--c-will)', Primordial: 'var(--c-awareness)', Undead: 'var(--c-reason)',
  Beyonder: 'var(--c-will)', Divine: 'var(--train-granted)', Djinn: 'var(--c-mana)', Hellspawn: 'var(--c-might)',
  Plant: 'var(--c-luck)', Shapechanger: 'var(--c-presence)', Slime: 'var(--c-awareness)', Wyrm: 'var(--c-might)',
}

const creatureTypeIcons: Partial<Record<string, LucideIcon>> = {
  Artificial: Bot, Beast: PawPrint, Cryptid: Footprints, Fae: Flower, Humanlike: UserRound, Outer: Orbit,
  Primordial: Atom, Undead: Ghost, Beyonder: ScanEye, Divine: Cross, Djinn: Lamp, Hellspawn: FlameKindling,
  Plant: Sprout, Shapechanger: Blend, Slime: Droplets, Wyrm: Worm,
}

/** The first type word is the primary family; subtypes in parentheses stay in the text. */
export function creatureTypeMarker(type: string, label: string): RuleMarker | undefined {
  const primary = type.match(/[a-z]+/i)?.[0]
  const icon = primary && creatureTypeIcons[primary]
  return icon ? { icon, tone: 'creature-type', color: primary && creatureTypeColors[primary], label, lead: true } : undefined
}

/**
 * Filter markers for ancestry traits and being types, read from the ancestry data.
 */
export function useAncestryTraitMarkers() {
  const t = useT()
  const purposeMarkers = usePerkPurposeMarkers()
  return (entry: Ancestry): RuleMarker[] => {
    const features = new Set(entry.features.map(({ id }) => id))
    const traits: [boolean, LucideIcon, string, string][] = [
      ['innateCasting' in entry || features.has('naturally-attuned'), Sparkles, 'var(--c-reason)', t('Conjuração ancestral', 'Ancestry casting')],
      ['trainings' in entry || 'trainingsChoice' in entry, Star, 'var(--train-granted)', t('Treino extra', 'Extra training')],
      ['movement' in entry || 'speedBonusFeet' in entry || features.has('harpy-flight') || features.has('jetstream'), Footprints,
        'var(--c-reflex)', t('Movimento extra', 'Extra movement')],
      [features.has('darksight'), Eye, 'var(--c-will)', t('Visão no escuro', 'Darksight')],
      ['damageReduction' in entry || 'damageImmunities' in entry || features.has('draconic-resilience'), ShieldHalf,
        'var(--c-might)', t('Resistência a dano', 'Damage resistance')],
      ['armorBonus' in entry, Shield, 'var(--c-armor)', t('Armadura extra', 'Extra armor')],
      ['perks' in entry || features.has('aptitude'), Zap, 'var(--c-awareness)', t('Habilidade extra', 'Extra perk')],
    ]
    const markers: RuleMarker[] = traits.filter(([has]) => has).map(([, icon, color, label]) => ({ icon, color, label, tone: 'ancestry-trait' }))
    const flaw = entry.features.flatMap(purposeMarkers).find(({ tone }) => tone === 'perk-flaw')
    if (flaw) markers.push({ ...flaw, lead: undefined })
    const primary = entry.type.split(/[ (]/)[0]
    const type = creatureTypeMarker(englishTypes[entry.type] ?? englishTypes[primary] ?? primary, t(primary, englishTypes[primary] ?? primary))
    if (type) markers.push({ ...type, tone: 'being-type', lead: undefined })
    return markers
  }
}
