import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordLeagueRoundCondition } from './combat-conditions'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import type { LeagueFocus } from './spell-focus'

export function resolveLeagueFade(state: Pick<LeagueBattle, 'heroes' | 'effects' | 'focus'>,
  acting?: number, targets: number[] = [], focused = false) {
  const effects = { ...state.effects }
  const heroes = state.heroes.map((hero) => {
    const active = effects[hero.id] ?? []
    const ended = active.filter((effect) => {
      if (effect.condition !== 'invisible' || !effect.name.startsWith('fade:')) return false
      if (hero.id === acting || effect.name === `fade:${acting}` && targets.includes(hero.id)) return true
      const caster = Number(effect.name.slice(5))
      return (effect.timing === 'manual' || !!effect.die) && !state.focus?.[caster]?.some((entry) => entry.spell === 'fade' && entry.targets.includes(hero.id))
    })
    const grant = acting !== undefined && targets.includes(hero.id)
    if (!grant && !ended.length) return hero
    let actor = ended.reduce((current, effect) => gmFinishEffect(current, effect, undefined, true), leagueCombatHero(hero, active))
    if (grant) {
      const name = `fade:${acting}`
      actor = recordLeagueRoundCondition(actor, 'invisible', name)
      if (focused) actor.effects = actor.effects?.map((effect) => effect.name === name
        ? { ...effect, remaining: undefined, timing: 'manual' as const } : effect)
    }
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, ended)
  })
  const focus: LeagueFocus = {}
  for (const [caster, entries] of Object.entries(state.focus ?? {})) {
    const retained = entries.flatMap<typeof entries[number]>((entry) => {
      if (entry.spell !== 'fade') return [entry]
      const remaining = entry.targets.filter((id) => effects[id]?.some((effect) => effect.name === `fade:${caster}` && (effect.timing === 'manual' || effect.die)))
      return remaining.length ? [{ ...entry, targets: remaining }] : []
    })
    if (retained.length) focus[Number(caster)] = retained
  }
  return { heroes, effects, focus: Object.keys(focus).length ? focus : undefined }
}
