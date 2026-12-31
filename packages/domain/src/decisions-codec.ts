import { normalizeAppearance } from './appearance'
import { classes } from '@vagabond/rulebook/people'
import { deriveCharacter } from './character'
import { arrays, initialDecisions, skillIds } from './choices'
import type { Decisions, PerkDecision } from './choices'
import { isProgressState, jesterPaths } from './progress'
import { migrateLegacyTracking, readSheetTracking, relicBondLimit, trackConcentration } from './sheet-tracking'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const string = (value: unknown) => typeof value === 'string'
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
const hand = (value: unknown) => value === undefined || value === 'left' || value === 'right'
const values = (value: unknown, test: (item: unknown) => boolean) => record(value) && Object.values(value).every(test)
const items = (value: unknown, test: (item: unknown) => boolean) => Array.isArray(value) && value.every(test)
const weaponRef = (value: Record<string, unknown>) => string(value.item) && number(value.copy)

export function materializeAlpha4Perks(state: Decisions): Decisions {
  if (state.ancestry !== 'orc' || state.perks['ancestry-beefy']) return state
  return { ...state, perks: { ...state.perks, 'ancestry-beefy': { id: 'bully' } } }
}

const retiredPerks = new Set(['check-hook', 'chicanery', 'guardian-angel', 'interceptor', 'mage-slayer',
  'briar-healer', 'favors-the-bold', 'patience', 'wander-the-wooded'])
const retiredSpells = new Set(['control', 'exalt'])

function keepSpell(id: string) {
  return !retiredSpells.has(id)
}

function currentPerk(decision: PerkDecision | undefined) {
  if (!decision || retiredPerks.has(decision.id)) return undefined
  return decision.variant && retiredSpells.has(decision.variant) ? { ...decision, variant: undefined } : decision
}

export function removeRetiredHomebrew(state: Decisions): Decisions {
  const perks = Object.fromEntries(Object.entries(state.perks).flatMap(([key, decision]) => {
    const current = currentPerk(decision)
    return current ? [[key, current]] : []
  }))
  const spells = Object.fromEntries(Object.entries(state.spells).filter(([, id]) => keepSpell(id)))
  const progress = state.progress
  const tracking = state.tracking
  const advances = progress?.advances?.map((advance) => {
    const { choices } = advance
    return { ...advance, choices: { ...choices, perk: currentPerk(choices.perk),
      fightingStyle: currentPerk(choices.fightingStyle), spell: choices.spell && keepSpell(choices.spell) ? choices.spell : undefined } }
  })
  const revisions = progress?.revisions?.filter(({ before, after }) => [before, after].every((value) =>
    typeof value === 'string' ? keepSpell(value) : currentPerk(value) === value))
  const concentration = tracking?.concentration?.filter(keepSpell)
  const hexEffects = tracking?.hex?.effects.filter(({ spellId }) => keepSpell(spellId))
  const temporarySpells = tracking?.temporarySpells?.filter(keepSpell)
  const preparations = tracking?.preparations?.filter(({ spell }) => keepSpell(spell))
  const changed = Object.keys(perks).length !== Object.keys(state.perks).length
    || Object.entries(perks).some(([key, decision]) => decision !== state.perks[key])
    || Object.keys(spells).length !== Object.keys(state.spells).length
    || advances?.some(({ choices }, index) => {
      const prior = progress!.advances![index].choices
      return choices.perk !== prior.perk || choices.fightingStyle !== prior.fightingStyle || choices.spell !== prior.spell
    })
    || revisions?.length !== progress?.revisions?.length || concentration?.length !== tracking?.concentration?.length
    || temporarySpells?.length !== tracking?.temporarySpells?.length || preparations?.length !== tracking?.preparations?.length
    || hexEffects?.length !== tracking?.hex?.effects.length
  if (!changed) return state
  return { ...state, perks, spells, progress: progress && { ...progress, advances, revisions },
    tracking: tracking && { ...(concentration ? trackConcentration(tracking, concentration) : tracking), temporarySpells, preparations,
      hex: tracking.hex && hexEffects?.length ? { ...tracking.hex, effects: hexEffects } : undefined } }
}

export function decodeDraftChoices(raw: unknown, version: 1 | 2): Decisions | undefined {
  if (!record(raw)) return
  const { play, ...fields } = raw
  const choices = { ...initialDecisions, ...fields }
  const valid = [choices.name, choices.notes, choices.ancestry, choices.heroClass, choices.potential,
    choices.resistance, choices.ancestryTraining, choices.elfSkill, choices.pack, choices.armor,
    choices.clothing, choices.backpack].every(string)
    && (choices.gender === 'masculine' || choices.gender === 'feminine')
    && (choices.array === null || (Number.isInteger(choices.array) && choices.array >= 0 && choices.array < arrays.length))
    && values(choices.base, number) && values(choices.trainings, string)
    && (choices.classTrainings === undefined || values(choices.classTrainings, (item) => skillIds.some((skill) => skill === item)))
    && (choices.ancestryCastSkill === undefined || skillIds.some((skill) => skill === choices.ancestryCastSkill))
    && (choices.jesterPath === undefined || jesterPaths.some((path) => path === choices.jesterPath))
    && values(choices.spells, string) && values(choices.rulings, string) && values(choices.stored, number)
    && values(choices.perks, (item) => record(item) && string(item.id)
      && (item.variant === undefined || string(item.variant)) && (item.skill === undefined || string(item.skill)))
    && items(choices.formulas, string) && items(choices.weapons, (item) => record(item) && weaponRef(item)
      && (item.grip === '1h' || item.grip === '2h') && hand(item.hand))
    && items(choices.purchases, (item) => record(item) && string(item.id) && number(item.quantity)
      && (item.metal === undefined || string(item.metal)) && (item.materialValue === undefined || number(item.materialValue)))
    && (choices.heldFocus === undefined || string(choices.heldFocus)) && hand(choices.focusHand)
    && (choices.heldLights === undefined || (record(choices.heldLights)
      && Object.entries(choices.heldLights).every(([key, value]) => hand(key) && string(value) && !!value)))
    && (choices.heldInstrument === undefined || string(choices.heldInstrument)) && hand(choices.instrumentHand)
    && (choices.ritualDagger === undefined || (record(choices.ritualDagger) && weaponRef(choices.ritualDagger)
      && (choices.ritualDagger.bound === undefined || choices.ritualDagger.bound === true)))
  if (!valid) return
  if (fields.appearance !== undefined) choices.appearance = normalizeAppearance(choices, fields.appearance)
  if (version === 1 && choices.ancestry === 'elf' && !choices.elfSkill) {
    const oldSkill = classes.find(({ id }) => id === choices.heroClass)?.casting?.skill
    choices.elfSkill = skillIds.find((skill) => skill === oldSkill) ?? ''
  }
  const tracking = record(fields.tracking) && Object.keys(fields.tracking).length === 0 ? {} : readSheetTracking(fields.tracking)
  if ((tracking?.boundRelics?.length ?? 0) + Number(choices.ritualDagger?.bound === true) > relicBondLimit) return
  return { ...choices, tracking: tracking ?? (version === 1 && record(play)
    ? migrateLegacyTracking(play, deriveCharacter(choices).hp) : undefined),
    progress: isProgressState(choices.progress) ? choices.progress : undefined }
}
