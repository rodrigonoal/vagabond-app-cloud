import { deriveCharacter } from '@vagabond/domain/character'
import { gmLimits, nextGmId, type GmEncounter, type GmTimedEffect } from '@vagabond/domain/gm-table'
import type { LeagueBattle } from './combat-round'
import type { PartyHero } from './party-save'
import { leagueEnemyInAntimagic } from './enemy-antimagic'

// One effect per origin. Repeated casts never multiply Favor and a short cast cannot shorten a critical.
export function guided(board: GmEncounter, enemy: number, ally?: number) {
  const effects = board.enemies.find(entry => entry.id === enemy)?.effects
  return !!effects?.some(({ name }) => {
    const [spell, source, perk] = name.split(':')
    if (spell === 'hex-guide') return ally === undefined || perk === '1' && Number(source) !== ally
    return spell === 'guide' && (ally === undefined || perk === 'unfailing' && Number(source) !== ally)
  }) && !leagueEnemyInAntimagic(board, enemy)
}

export function recordGuide(prior: GmTimedEffect[] = [], caster: PartyHero, rounds?: number) {
  const perk = deriveCharacter(caster.choices).countPerk('unfailing-guidance') > 0
  const name = ['guide', caster.id, perk ? 'unfailing' : 'ordinary', rounds ? 'timed' : 'focused'].join(':')
  const existing = prior.find(effect => effect.name === name)
  if (existing) return !rounds || rounds <= (existing.remaining ?? 0) ? prior
    : prior.map(effect => effect === existing ? { ...effect, remaining: rounds } : effect)
  if (prior.length >= gmLimits.counters) return prior
  return [...prior, { id: nextGmId(prior), name, timing: 'round' as const, remaining: rounds ?? 1 }]
}

export function syncGuide(state: LeagueBattle): LeagueBattle {
  const board = state.encounter
  const focused = Object.entries(state.focus ?? {}).flatMap(([caster, spells]) => spells.flatMap(effect =>
    effect.spell === 'guide' && effect.paidThrough === board.time.round ? [{ caster: Number(caster), enemies: effect.enemies }] : []))
  let changed = false
  const enemies = board.enemies.map(enemy => {
    const current = enemy.effects ?? []
    const sources = focused.filter(effect => effect.enemies.includes(enemy.id)).map(effect => effect.caster)
    const retained = current.filter(({ name }) => !name.startsWith('guide:') || enemy.hp && state.phase !== 'withdrawn'
      && state.phase !== 'victory' && state.phase !== 'defeat' && (!name.endsWith(':focused') || sources.includes(Number(name.split(':')[1]))))
    let effects = retained.length === current.length ? current : retained
    for (const id of sources) {
      const caster = state.heroes.find(hero => hero.id === id)
      if (caster && enemy.hp) effects = recordGuide(effects, caster)
    }
    if (effects === current) return enemy
    changed = true
    return { ...enemy, effects }
  })
  return changed ? { ...state, encounter: { ...board, enemies } } : state
}
