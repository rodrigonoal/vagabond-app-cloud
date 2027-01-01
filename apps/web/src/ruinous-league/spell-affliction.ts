import { soundSpell, type VoiceSpell } from './spell-speech'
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

export const afflictions = { apoplex: 'berserk', charm: 'charmed', color: 'blinded', confuse: 'confused', fear: 'frightened' } as const
export type Affliction = keyof typeof afflictions
export const isAffliction = (spell: unknown): spell is Affliction => typeof spell === 'string' && Object.hasOwn(afflictions, spell)
export const elementalCondition = (spell: unknown): spell is 'zap' | 'frostburn' => spell === 'zap' || spell === 'frostburn'
export const sustainedDamage = (spell: unknown): spell is 'light' | 'moon' | 'zap' | 'frostburn' | 'leech' | 'gas' | 'fog' | 'erupt' | 'goop' | 'sprout' | 'adhere' =>
  spell === 'moon' || spell === 'light' || elementalCondition(spell) || spell === 'leech' || spell === 'gas' || spell === 'fog' || spell === 'erupt' || spell === 'goop' || spell === 'sprout' || spell === 'adhere'
export const conditionFocus = (spell: unknown): spell is Affliction | 'hold' | 'zap' | 'frostburn' =>
  isAffliction(spell) || spell === 'hold' || elementalCondition(spell)
export const focusedConditions = { ...afflictions, 'doom-critical': 'vulnerable', hold: 'paralyzed', zap: 'dazed', 'zap-critical': 'paralyzed' } as const
export const isFocusedCondition = (effect: GmTimedEffect) =>
  effect.name === 'doom-focus' || effect.name.startsWith('charm-focus:') || effect.name.startsWith('frostburn-focus:') || effect.name.endsWith('-focus') && Object.hasOwn(focusedConditions, effect.name.slice(0, -6))

export function applyContinual<T extends GmHero | GmEnemy>(actor: T, spell: Affliction, caster: number, fearOf?: number): T {
  if (spell === 'charm') return charm(actor, caster, 'continual')
  const name = `continual:${spell}:${caster}` + (spell === 'fear' ? ':' + fearOf : '')
  if (actor.effects?.some(effect => effect.name === name)) return actor
  const next = recordLeagueRoundCondition(actor, afflictions[spell], name)
  return { ...next, effects: next.effects?.map(effect => effect.name !== name ? effect
    : { ...effect, timing: 'manual', remaining: undefined }) }
}

// A sustained spell can affect several creatures. Ending it releases the
// caster's recipients together, preserving independent sources of the status.
export function continualSpells(state: LeagueBattle) {
  const spells = new Map<string, { spell: Affliction | VoiceSpell | 'morph'; caster: number; name: string }>()
  const read = ({ name, timing, condition }: GmTimedEffect) => {
    const [prefix, spell, caster] = name.split(':')
    if (timing === 'manual' && prefix === 'continual' && (spell === 'morph' || soundSpell(spell) || isAffliction(spell) && afflictions[spell] === condition)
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

export function charm<T extends GmHero | GmEnemy>(actor: T, caster: number, duration: 'continual' | 'focus' | 'round'): T {
  const name = (duration === 'continual' ? 'continual:charm:' : duration === 'focus' ? 'charm-focus:' : 'charm:') + caster
  if (actor.effects?.some(effect => effect.name === name)) return actor
  const next = recordLeagueRoundCondition(actor, 'charmed', name)
  if (next === actor) return actor
  return { ...next, effects: next.effects?.map(effect => effect.name !== name ? effect
    : { ...effect, charmCaster: caster, ...(duration === 'continual' && { continualCharm: true as const, timing: 'manual' as const, remaining: undefined }) }) }
}

export function syncCharms<T extends GmHero | GmEnemy>(actor: T, casters?: Set<number>) {
  for (const effect of actor.effects ?? []) {
    if (effect.name.startsWith('charm-focus:') && !casters?.has(effect.charmCaster!)) actor = gmFinishEffect(actor, effect, undefined, true)
  }
  for (const caster of casters ?? []) actor = charm(actor, caster, 'focus')
  return actor
}

export function charmerInArea(state: LeagueBattle, actor: number, targets: readonly { kind: string; id: number }[]) {
  if (leagueHeroInAntimagic(state.encounter, actor)) return false
  return targets.some(target => target.kind === 'hero' && state.effects[actor]?.some(effect => effect.charmCaster === target.id))
}

export function charmsTarget(state: LeagueBattle, caster: number, target: number, hero = false) {
  const effects = hero ? state.effects[target] : state.encounter.enemies.find(enemy => enemy.id === target)?.effects
  return !!effects?.some(effect => effect.charmCaster === caster)
}

// Only actual HP loss caused by the charmer ends the bond. A single area spell
// can have other recipients and another caster may charm the same being.
export type CharmDamage = { caster: number; target: number; kind?: 'hero' }
export function breakCharms(state: LeagueBattle, hits: CharmDamage[]): LeagueBattle {
  if (!hits.some(hit => charmsTarget(state, hit.caster, hit.target, hit.kind === 'hero')
    || state.focus?.[hit.caster]?.some(entry => entry.spell === 'charm'))) return state
  let focus = state.focus
  const damaged = (id: number, caster: number, kind?: 'hero') =>
    hits.some(hit => hit.caster === caster && hit.target === id && hit.kind === kind)
  for (const caster of new Set(hits.map(hit => hit.caster))) {
    const spells = focus?.[caster]
    if (!spells?.some(entry => entry.spell === 'charm')) continue
    const kept = spells.map(entry => entry.spell !== 'charm' ? entry : {
      ...entry, enemies: entry.enemies.filter(id => !damaged(id, caster)),
      targets: entry.targets.filter(id => !damaged(id, caster, 'hero')),
    }).filter(entry => entry.spell !== 'charm' || entry.enemies.length || entry.targets.length)
    focus = { ...focus }
    if (kept.length) focus[caster] = kept
    else delete focus[caster]
  }
  function release<T extends GmHero | GmEnemy>(actor: T, kind?: 'hero') {
    for (const effect of actor.effects ?? []) {
      if (effect.charmCaster && damaged(actor.id, effect.charmCaster, kind)) actor = gmFinishEffect(actor, effect, undefined, true)
    }
    return actor
  }
  const effects = { ...state.effects }
  const heroes = state.heroes.map(hero => {
    if (!effects[hero.id]?.some(effect => effect.charmCaster && damaged(hero.id, effect.charmCaster, 'hero'))) return hero
    const actor = release(leagueCombatHero(hero, effects[hero.id]), 'hero')
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, state.effects[hero.id])
  })
  const enemies = state.encounter.enemies.map(enemy => release(enemy))
  return { ...state, heroes, effects, focus: focus && Object.keys(focus).length ? focus : undefined, encounter: { ...state.encounter, enemies } }
}
