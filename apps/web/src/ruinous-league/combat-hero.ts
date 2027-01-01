import { gaseous, potionInvisible, potionResistances } from './potion-time'
import { potionModifiers } from '@vagabond/domain/item-use'
import { deriveCharacter } from '@vagabond/domain/character'
import { feetPerSquare, metersPerSquare } from '@vagabond/domain/distance'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { gmHeroAppearance } from '@vagabond/domain/gm-table'
import type { GmCondition, GmHero, GmTimedEffect } from '@vagabond/domain/gm-table'
import { currentResources, reconcileSheetConditions, sheetConditionEffects, sheetConditionIds } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import type { PartyHero } from './party-save'

export const isLeaguePetrification = (effect: GmTimedEffect) => effect.name === 'petrification' && effect.condition === 'incapacitated'
export function keepStoneCurse(hero: PartyHero, effects: GmTimedEffect[] = []): PartyHero {
  const curse = effects.find(effect => isLeaguePetrification(effect) && effect.timing === 'manual')
  return curse ? { ...hero, stoneCurse: { endsCondition: !!curse.endsCondition, ...(curse.castHD !== undefined && { castHD: curse.castHD }) } } : hero
}

export function endPetrification(hero: PartyHero, effects: GmTimedEffect[]) {
  const ended = effects.filter(isLeaguePetrification)
  const actor = ended.reduce((current, effect) => gmFinishEffect(current, effect, undefined, true), leagueCombatHero(hero, effects))
  return { hero: recordLeagueCombatHero(hero, actor, ended), effects: actor.effects ?? [] }
}

export const isLeagueRayEffect = (effect: GmTimedEffect) => isLeaguePetrification(effect)
  || effect.name === 'muddle' && effect.condition === 'confused' || effect.name === 'enrage' && effect.condition === 'berserk'

export const isLeagueSuspendedEffect = (effect: GmTimedEffect) => effect.castHD !== undefined || isLeagueRayEffect(effect) || !!effect.fieldContact || !!effect.gasCloud || effect.charmCaster !== undefined || effect.burnCaster === true || effect.frostburn === true
  || effect.condition === 'invisible' && effect.name.startsWith('fade:')
  || effect.name.startsWith('apoplex:') || effect.name.startsWith('hex-') || effect.name.startsWith('continual:') || ['doom', 'doom-critical-focus', 'apoplex', 'apoplex-focus', 'color', 'color-focus', 'confuse', 'confuse-focus', 'fear', 'fear-focus', 'zap', 'zap-focus', 'zap-critical-focus'].includes(effect.name)

export function leagueSuspendsCondition(effects: readonly GmTimedEffect[], condition: GmCondition) {
  return effects.some((effect) => effect.condition === condition && effect.endsCondition && isLeagueSuspendedEffect(effect))
    && !effects.some((effect) => effect.condition === condition && !isLeagueSuspendedEffect(effect))
}

export function projectLeagueMagicConditions(hero: PartyHero, effects: GmTimedEffect[] = []) {
  const { choices } = hero
  const tracking = choices.tracking
  const conditions = tracking?.conditions?.filter(({ id }) => !leagueSuspendsCondition(effects, id))
  return conditions?.length !== tracking?.conditions?.length
    ? { ...hero, choices: { ...choices, tracking: { ...tracking, conditions } } } : hero
}

export function restoreLeagueMagicConditions(updated: PartyHero, original: PartyHero, projected: PartyHero) {
  if (original === projected) return updated
  const tracking = updated.choices.tracking
  const hidden = original.choices.tracking?.conditions?.filter(({ id }) => !projected.choices.tracking?.conditions?.some((condition) => condition.id === id)
    && !tracking?.conditions?.some((condition) => condition.id === id)) ?? []
  return { ...updated, choices: { ...updated.choices, tracking: { ...tracking, conditions: [...tracking?.conditions ?? [], ...hidden] } } }
}

export const leaguePetrifiedHeroes = (effects: Record<number, GmTimedEffect[]>, heroes: readonly PartyHero[]) =>
  heroes.filter(({ id }) => effects[id]?.some(isLeaguePetrification)).map(({ id }) => id)

export function leagueCombatHero(hero: PartyHero, effects: GmTimedEffect[] = [], focus: readonly GmCondition[] = [], warded = false,
  suppressMagic = false): GmHero & { potionFlight?: number } {
  const { choices } = suppressMagic ? projectLeagueMagicConditions(hero, effects) : hero
  const sheet = deriveCharacter(choices)
  const tracking = choices.tracking
  const { hp, maxHp, mana, maxMana } = currentResources(sheet, tracking)
  const { fly, size } = potionModifiers(tracking)
  const { armor, speed, saves } = trackedStatistics(sheet, tracking)
  const { combat } = gmSharedSheetContext(sheet, tracking, choices)
  // A Large hero can still occupy one square (p. 13). Explicit token
  // sizes from Shrink or a beast body take precedence in gmTokenSize.
  if (size) combat.size = Math.max(0, (combat.size ?? 1) + size)
  if (suppressMagic) delete combat.weaponMagic
  const protection = effects.flatMap(({ name, immunities }) => suppressMagic && (name === 'cure' || name === 'hymn') ? [] : immunities ?? [])
  if (hero.potions?.some(p => p.id === 'potion-freedom')) protection.push('restrained', 'paralyzed')
  const resistance = potionResistances(hero)
  const immunities = [...new Set([...combat.immunities ?? [], ...protection, ...(suppressMagic ? [] : focus)])]
  const conditions = new Set(sheetConditionEffects(sheet, tracking).active)
  if (potionInvisible(hero)) conditions.add('invisible')
  return {
    id: hero.id, name: choices.name.trim() || `#${hero.id}`, ancestry: sheet.ancestry?.name ?? '', heroClass: sheet.heroClass?.name ?? '',
    notes: '', archived: false, level: sheet.level, hp: hero.fallen ? 0 : hp, maxHp, mana, maxMana,
    armor: armor === null ? null : armor + Number(warded),
    speed: speed == null ? null : speed * metersPerSquare / feetPerSquare,
    saves: {
      fortitude: saves.find(({ id }) => id === 'endure')?.difficulty ?? null,
      reflex: saves.find(({ id }) => id === 'reflex')?.difficulty ?? null,
      will: saves.find(({ id }) => id === 'will')?.difficulty ?? null,
    },
    ...(gaseous(hero) && { gaseous: true }),
    ...(resistance.length && { potionResistances: resistance }),
    ...(fly && { potionFlight: fly }),
    conditions: [...conditions], combat: { ...combat, immunities }, effects,
    ...gmHeroAppearance(sheet.heroClass?.id, sheet.ancestry?.id),
    ...(!suppressMagic && (hero.stoneCurse || effects.some(isLeaguePetrification)) && { color: 'steel' as const, symbol: 'mountain' as const }),
  }
}

export function recordLeagueCombatHero(hero: PartyHero, resolved: GmHero, expired: GmTimedEffect[] = []): PartyHero {
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const recorded = (choices.tracking?.conditions ?? []).filter(({ id }) => resolved.conditions.includes(id) || !expired.some((effect) =>
    effect.endsCondition && effect.condition === id || id === 'paralyzed' && effect.sicknessDamage?.paralysis === true))
  const active = sheetConditionEffects(sheet, choices.tracking).active
  // A potion projects a status without creating a permanent sheet condition.
  const additions = sheetConditionIds.filter((id) => !active.has(id) && resolved.conditions.includes(id)
    && !(id === 'invisible' && potionInvisible(hero)))
  const fatigue = resolved.combat?.fatigue ?? choices.tracking?.fatigue
  const tracking = reconcileSheetConditions(sheet, { ...choices.tracking, hp: resolved.hp ?? undefined,
    luck: resolved.combat?.luck ?? choices.tracking?.luck, mana: resolved.mana ?? choices.tracking?.mana,
    ...(fatigue !== (choices.tracking?.fatigue ?? 0) && { fatigue }),
    conditions: [...recorded, ...additions.map((id) => ({ id, note: '' }))],
  })
  const anger = hero.anger?.die && !tracking.conditions?.some(c => c.id === 'berserk' && c.note === hero.anger?.id)
    ? undefined : hero.anger
  return { ...hero, ...(hero.anger && { anger }), ...(resolved.hp === 0 && { fallen: true as const }), choices: { ...choices, tracking } }
}

export function standLeagueHero(hero: PartyHero): PartyHero {
  const { choices } = hero
  const tracking = choices.tracking
  return { ...hero, choices: { ...choices, tracking: { ...tracking,
    conditions: tracking?.conditions?.filter(({ id }) => id !== 'prone') } } }
}
