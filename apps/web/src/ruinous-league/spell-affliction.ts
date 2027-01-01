import type { GmEnemy, GmHero, GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordLeagueRoundCondition } from './combat-conditions'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { deriveCharacter } from '@vagabond/domain/character'
import { leagueHeroInAntimagic } from './enemy-antimagic'

// A native Rage, an enemy's Apoplex and another ally's perk don't qualify.
export function activeUngarmax(state: LeagueBattle, id: number) {
  const effects = state.effects[id]
  if (!effects?.some(effect => effect.condition === 'berserk') || leagueHeroInAntimagic(state.encounter, id)) return false
  return state.heroes.some(caster => caster.id !== id && effects.some(effect =>
    effect.name === 'apoplex:' + caster.id || effect.name === 'continual:apoplex:' + caster.id ||
    effect.name === 'apoplex-focus' && state.focus?.[caster.id]?.some(spell => spell.spell === 'apoplex' && spell.targets.includes(id)))
    && deriveCharacter(caster.choices).countPerk('ungarmax') > 0)
}

export const afflictions = { apoplex: 'berserk', color: 'blinded', confuse: 'confused' } as const
export type Affliction = keyof typeof afflictions
export const isAffliction = (spell: unknown): spell is Affliction => typeof spell === 'string' && Object.hasOwn(afflictions, spell)
export const elementalCondition = (spell: unknown): spell is 'zap' | 'frostburn' => spell === 'zap' || spell === 'frostburn'
export const conditionFocus = (spell: unknown): spell is Affliction | 'hold' | 'zap' | 'frostburn' =>
  isAffliction(spell) || spell === 'hold' || elementalCondition(spell)
export const focusedConditions = { ...afflictions, hold: 'paralyzed', zap: 'dazed', 'zap-critical': 'paralyzed' } as const
export const isFocusedCondition = (effect: GmTimedEffect) =>
  effect.name.startsWith('frostburn-focus:') || effect.name.endsWith('-focus') && Object.hasOwn(focusedConditions, effect.name.slice(0, -6))

export function applyContinual<T extends GmHero | GmEnemy>(actor: T, spell: Affliction, caster: number): T {
  const name = `continual:${spell}:${caster}`
  if (actor.effects?.some(effect => effect.name === name)) return actor
  const next = recordLeagueRoundCondition(actor, afflictions[spell], name)
  return { ...next, effects: next.effects?.map(effect => effect.name !== name ? effect
    : { ...effect, timing: 'manual', remaining: undefined }) }
}

// A sustained spell can affect several creatures. Ending it releases the
// caster's recipients together, preserving independent sources of the status.
export function continualSpells(state: LeagueBattle) {
  const spells = new Map<string, { spell: Affliction; caster: number; name: string }>()
  const read = ({ name, timing, condition }: GmTimedEffect) => {
    const [prefix, spell, caster] = name.split(':')
    if (timing === 'manual' && prefix === 'continual' && isAffliction(spell) && afflictions[spell] === condition
      && state.heroes.some(hero => hero.id === Number(caster))) spells.set(name, { spell, caster: Number(caster), name })
  }
  state.encounter.enemies.forEach(enemy => enemy.effects?.forEach(read))
  Object.values(state.effects).forEach(entries => entries.forEach(read))
  return [...spells.values()]
}

export function dismissContinual(state: LeagueBattle, name: string): LeagueBattle | undefined {
  if (state.pending || state.phase !== 'heroes' || !continualSpells(state).some(effect => effect.name === name)) return
  const release = <T extends GmHero | GmEnemy>(actor: T): T => {
    const active = actor.effects?.find(effect => effect.name === name)
    return active ? gmFinishEffect(actor, active, undefined, true) : actor
  }
  const effects = { ...state.effects }
  const heroes = state.heroes.map(hero => {
    if (!effects[hero.id]?.some(effect => effect.name === name)) return hero
    const next = release(leagueCombatHero(hero, effects[hero.id]))
    effects[hero.id] = next.effects ?? []
    return recordLeagueCombatHero(hero, next, state.effects[hero.id])
  })
  return { ...state, effects, heroes, encounter: { ...state.encounter, enemies: state.encounter.enemies.map(release) } }
}
