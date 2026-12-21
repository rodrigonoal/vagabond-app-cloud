import { ancestries, classes } from '@vagabond/rulebook/people'
import type { Spell } from '@vagabond/rulebook/magic'
import { perkById, spellById } from './abilities'
import { emptyHands, equipInHand } from './gear-actions'
import type { Decisions } from './choices'
import { classFeaturesAt, deriveCharacter } from './character'
import type { Character } from './character'

const focusPerks = ['conjurer', 'sharpshooter', 'telepath', 'witchsight']
const focusTraits = ['doppelgang', 'harpy-flight']
const perfectGoad = 'jester-perfect-goad'
const abilityPrefix = 'ability-'
const harpyFlight = `${abilityPrefix}harpy-flight`

export const spellSupportsConcentration = (spell: Spell, delivery?: string) =>
  delivery === 'aura' || !/^contínua\b|\bsem concentração\b/i.test(spell.duration)
export const isPreparationDelivery = (delivery: string | undefined): delivery is 'imbue' | 'glyph' =>
  delivery === 'imbue' || delivery === 'glyph'

export function concentrationEntry(id: string) {
  const spell = spellById.get(id)
  if (spell) return { id, kind: 'spell' as const, entry: spell }
  if (!id.startsWith(abilityPrefix)) return
  const ability = id.slice(abilityPrefix.length)
  const perk = focusPerks.includes(ability) ? perkById.get(ability) : undefined
  if (perk) return { id, kind: 'perk' as const, entry: perk }
  const trait = focusTraits.includes(ability) ? ancestries.flatMap(({ features }) => features).find(({ id }) => id === ability) : undefined
  if (trait) return { id, kind: 'trait' as const, entry: trait }
  if (ability === perfectGoad) {
    const feature = classFeaturesAt(classes.find(({ id }) => id === 'jester'), 10).find(({ id }) => id === ability)
    if (feature) return { id, kind: 'feature' as const, entry: feature }
  }
}

function concentrationBlocker(sheet: Character, id: string) {
  if (id !== harpyFlight) return
  const { hands, occupied, capacity } = sheet.gear
  if (hands > 0) return 'hands-occupied'
  if (occupied === null || capacity === null) return 'load-unknown'
  if (occupied * 2 > capacity) return 'load-above-half'
}

// Recompute occupancy after stowing. Knife Juggler can change the slot total.
export function planHarpyTakeoff(state: Decisions, sheet: Character) {
  if (sheet.gear.organicMaul || !sheet.gear.hands || sheet.ancestry?.id !== 'harpy') return
  const stow = equipInHand(emptyHands, 'left')
  const grounded = deriveCharacter({ ...state, ...stow })
  const blocker = concentrationBlocker(grounded, harpyFlight)
  if (blocker) return { blocker, stow: undefined, next: undefined, replaces: false }
  const plan = planConcentration(grounded, state.tracking?.concentration ?? [], harpyFlight)
  return { ...plan, stow, blocker }
}

export function hasActiveHarpyFlight(sheet: Character, active?: readonly string[]) {
  // Hands and load gate takeoff. Once airborne the trait lasts until Focus ends.
  return Boolean(active?.includes(harpyFlight) && sheet.traits.some(({ id }) => id === 'harpy-flight'))
}

export function concentrationOptions(sheet: Character, includePreparation = false) {
  const spells = sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? [...spellById.values()] : sheet.spells.map(({ entry }) => entry)
  const ids = [
    ...spells.filter((spell) => includePreparation || spellSupportsConcentration(spell)).map(({ id }) => id),
    ...sheet.perks.filter(({ entry }) => focusPerks.includes(entry.id)).map(({ entry }) => abilityPrefix + entry.id),
    ...sheet.traits.filter(({ id }) => focusTraits.includes(id)).map(({ id }) => abilityPrefix + id),
    ...sheet.features.filter(({ id }) => id === perfectGoad).map(({ id }) => abilityPrefix + id),
  ]
  return [...new Set(ids)].flatMap((id) => {
    const option = concentrationEntry(id)
    return option ? [{ ...option, blocker: concentrationBlocker(sheet, id) }] : []
  })
}

export function spellConcentrationLimit(sheet: {heroClass?:{id?:string};level:number}) {
  return sheet.heroClass?.id === 'wizard' ? 1 + Math.floor((sheet.level + 2) / 4) : 1
}

export const isSpellFocus = (id: string) => concentrationEntry(id)?.kind === 'spell'

export function planConcentration(sheet: Character, active: readonly string[], id: string) {
  if (concentrationBlocker(sheet, id)) return { next: undefined, replaces: false }
  if (active.includes(id)) return { next: active, replaces: false }
  const limit = spellConcentrationLimit(sheet)
  if (limit === 1) return { next: [id], replaces: active.length > 0 }

  if (isSpellFocus(id)) {
    if (active.filter(isSpellFocus).length >= limit) return { next: undefined, replaces: false }
    return { next: [...active, id], replaces: false }
  }

  const spells = active.filter(isSpellFocus)
  return { next: [...spells, id], replaces: spells.length !== active.length }
}
