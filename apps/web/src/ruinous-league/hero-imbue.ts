import { gaseous } from './potion-time'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { estimateSpell, spellForCalculator } from '@vagabond/domain/spell-calculator'
import { currentResources, modifierTotal, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import type { PartyHero } from './party-save'

export function leagueImbueOptions(hero: PartyHero) {
  const sheet = deriveCharacter(hero.choices)
  const spells = gaseous(hero) ? [] : sheet.spells.filter(({ entry, casts }) => !!entry.damageBase && !!gmSpellDamageType(entry.id)
    && casts.some(({ difficulty }) => difficulty !== null))
  const weapons = sheet.gear.equipped.map(({ line, copy }) => ({ id: `${line.key}-${copy}`, item: line.item }))
  return { spells, weapons, continual: sheet.features.find(({ id }) => id === 'enspell' || id === 'nimbus')?.id }
}

export function leagueImbueProfile(hero: PartyHero, weapon: string, spell: string, steps: number) {
  const { choices } = hero
  const tracking = choices.tracking
  const sheet = deriveCharacter(choices)
  if (hero.fallen || !sheet.gear.equipped.some(({ line, copy }) => `${line.key}-${copy}` === weapon)) return
  const type = gmSpellDamageType(spell)
  const known = type && spellForCalculator(sheet, spell)
  if (!known || !known.entry.damageBase) return
  const source = known.casts.find(({ difficulty }) => difficulty != null)
  if (source?.difficulty == null) return
  const resources = currentResources(sheet, tracking)
  if (!resources.hp) return
  const estimate = estimateSpell(sheet, { spellId: spell, delivery: 'imbue', mode: 'damage', damageSteps: steps, elvenDiscount: !!source.discount },
    { currentMana: resources.mana, maximumMana: resources.maxMana, currentHp: resources.hp,
      castMaxModifier: modifierTotal(tracking, 'cast-max'), conditionIds: [...sheetConditionEffects(sheet, tracking).active] })
  if (!estimate?.prep || !estimate.damageDice || estimate.prohibitingConditions.length) return
  const { prep, cast, damageDice, handsReady } = estimate
  const continual = sheet.features.find(({ id }) => id === 'enspell' || id === 'nimbus')?.id
  return { prep, cast, damageDice, difficulty: source.difficulty, spell, type, continual, mana: resources.mana ?? 0, handsReady }
}

export function prepareLeagueImbue(hero: PartyHero, weapon: string, spell: string, steps: number) {
  const profile = leagueImbueProfile(hero, weapon, spell, steps)
  if (!profile || !profile.handsReady || profile.prep.exceedsLimit || profile.prep.exceedsPool || profile.prep.missingMana
    || profile.cast.exceedsLimit || profile.cast.exceedsPool) return
  const { choices } = hero
  const details = { ...choices.tracking?.details, 'imbued-weapon': weapon, 'imbued-spell': spell, 'league-imbue-steps': String(steps) }
  return { hero: { ...hero, choices: { ...choices, tracking: { ...choices.tracking, details, mana: profile.mana - profile.prep.mana } } },
    continual: profile.continual }
}

export function leagueReadyImbue(hero: PartyHero, weapon: string) {
  const details = hero.choices.tracking?.details
  if (details?.['imbued-weapon'] !== weapon || !details['imbued-spell']) return
  const profile = leagueImbueProfile(hero, weapon, details['imbued-spell'], Number(details['league-imbue-steps'] ?? 0))
  return profile && !profile.cast.exceedsLimit && !profile.cast.exceedsPool && !profile.cast.missingMana ? profile : undefined
}
