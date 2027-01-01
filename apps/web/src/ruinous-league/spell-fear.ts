import { focusedSight, sensesBeing } from './hero-senses'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken, type GmEncounter, type GmEnemy, type GmHero, type GmToken } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { leagueCombatTerrain } from './enemy-antimagic'
import { leaguePerceived } from './enemy-perception'
import { syncHostileFocus, type LeagueFocus } from './spell-focus'

// A figure's ID can collide with an enemy ID. Track the visible map token instead.
export function fearSources(encounter: GmEncounter) {
  return encounter.tokens.filter(token => token.publication?.visible !== false &&
    (token.heroId != null || token.enemyId != null || token.door || token.spellIce))
}

function senses(state: LeagueBattle, actor: GmEnemy | GmHero, side: 'hero' | 'enemy', source: GmToken | undefined) {
  const { encounter } = state
  const token = linkedToken(encounter, { type: side === 'hero' ? 'hero' : 'creature', id: actor.id })
  if (!token || !source || source.publication?.visible === false || actor.conditions.includes('berserk')) return false
  if (token.id === source.id) return true
  const hero = state.heroes.find(h => h.id === source.heroId)
  const target = hero ? leagueCombatHero(hero, state.effects[hero.id]) : encounter.enemies.find(enemy => enemy.id === source.enemyId)
  if (side === 'enemy' ? !leaguePerceived(actor as GmEnemy, token, source, target?.conditions ?? [])
    : (actor.conditions.includes('blinded') || target?.conditions.includes('invisible')) &&
      !sensesBeing(encounter, actor.id, source, focusedSight(state.focus, actor.id), actor.conditions.includes('blinded'))) return false
  const sees = gmSquareVisibility(leagueCombatTerrain(encounter), !!source.spellIce || !!source.door)
  return gmFootprintCells(token).some(origin => gmFootprintCells(source).some(cell => sees(origin, cell)))
}

// Only the recipient finishing its turn makes this check. Other victims of
// the same area and other casters' sources of Fear remain independent.
export function endFearTurn(state: LeagueBattle, enemyId?: number): LeagueBattle {
  const { encounter } = state
  const heroSide = enemyId == null
  const active = heroSide ? Object.values(state.effects).flat() : encounter.enemies.find(e => e.id === enemyId)?.effects
  if (!active?.some(effect => effect.condition === 'frightened')) return state
  const focus: LeagueFocus = { ...state.focus }
  const effects = { ...state.effects }
  let changed = false
  function check<T extends GmHero | GmEnemy>(actor: T) {
    const canSense = (id: number) => senses(state, actor, heroSide ? 'hero' : 'enemy', encounter.tokens.find(t => t.id === id))
    for (const effect of actor.effects ?? []) {
      const index = effect.name.startsWith('continual:fear:') ? 3 : effect.name.startsWith('hex-fear:') ? 2 : 0
      if (!index || canSense(Number(effect.name.split(':')[index]))) continue
      actor = gmFinishEffect(actor, effect, undefined, true)
      changed = true
    }
    const key = heroSide ? 'targets' : 'enemies'
    for (const [caster, spells] of Object.entries(focus)) {
      for (const entry of spells) {
        if (entry.spell !== 'fear' || !entry[key].includes(actor.id) || canSense(entry.fearOf!)) continue
        focus[Number(caster)] = spells.map(spell => spell !== entry ? spell : { ...entry, [key]: entry[key].filter(id => id !== actor.id) })
        changed = true
      }
    }
    return actor
  }
  const heroes = heroSide ? state.heroes.map(hero => {
    const actor = leagueCombatHero(hero, effects[hero.id])
    const next = check(actor)
    if (actor === next) return hero
    effects[hero.id] = next.effects ?? []
    return recordLeagueCombatHero(hero, next, actor.effects)
  }) : state.heroes
  const enemies = heroSide ? encounter.enemies : encounter.enemies.map(enemy => enemy.id === enemyId ? check(enemy) : enemy)
  return changed ? syncHostileFocus({ ...state, heroes, effects, focus: Object.keys(focus).length ? focus : undefined, encounter: { ...encounter, enemies } }) : state
}
