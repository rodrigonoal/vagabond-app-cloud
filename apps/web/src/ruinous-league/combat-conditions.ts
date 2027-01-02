import type { GmEncounter } from '@vagabond/domain/gm-table'
import { gmPotionResistance } from '@vagabond/domain/gm-resolution'
import { wakeSleeper } from './spell-sleep'
import { gmAddTimedCondition, gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { gmLimits, nextGmId } from '@vagabond/domain/gm-table'
import type { GmCondition, GmCountdownFace, GmEnemy, GmHero, GmTimedEffect } from '@vagabond/domain/gm-table'
import type { leagueDice } from './league-dice'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'

export const leagueBurns = (effects: readonly GmTimedEffect[] = [], suppressMagic = false) =>
  effects.filter(({ burnSource, burnCaster }) => burnSource !== undefined && !(suppressMagic && burnCaster))
export const leagueSickness = (effects: readonly GmTimedEffect[] = []) => effects.filter(({ sicknessDamage }) => sicknessDamage !== undefined)
export const leaguePoison = (effects: readonly GmTimedEffect[] = []) => leagueSickness(effects).filter(({ sicknessDamage }) => sicknessDamage?.poison)
export const leagueFreezeSpeedPenalty = 10

export function expireLeagueCombatConditions(state: LeagueBattle): LeagueBattle {
  const effects = { ...state.effects }
  const heroes = state.heroes.map((hero) => {
    const active = effects[hero.id] ?? []
    // Round counters do not travel with the party. End the owned status
    // before throwing away its timer. Living carriers keep their poison clock.
    const counters = active.filter(effect => effect.sicknessDamage ? hero.fallen
      : effect.timing === 'round' && !!effect.condition || effect.burnSource !== undefined && hero.fallen
      || effect.condition === 'blinded' && effect.die !== undefined || effect.name === 'shade-contact' || effect.name.startsWith('glow:') || effect.name.startsWith('glow-focus:')
      || effect.name === 'doom' || effect.gasCloud || effect.fieldContact || effect.frostburn || effect.charmCaster
      || effect.name.startsWith('continual:') || effect.name.startsWith('apoplex:'))
    if (!counters.length) return hero
    const actor = counters.reduce((current, counter) => gmFinishEffect(current, counter, undefined, true), leagueCombatHero(hero, active))
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, active)
  })
  // A scene outside the encounter always outlasts the minute of Sleep.
  const { encounter } = state
  return { ...state, effects, heroes, encounter: encounter.enemies.some(e => e.effects?.some(effect => effect.name === 'sleep'))
    ? { ...encounter, enemies: encounter.enemies.map(enemy => wakeSleeper(enemy, true)) } : encounter }
}

export function recordLeagueFreeze(effects: GmTimedEffect[] = [], name: 'freeze' | 'freeze-focus' | 'frostburn-slow' = 'freeze'): GmTimedEffect[] {
  if (effects.length >= gmLimits.counters || effects.some((entry) => entry.name === name && entry.speedPenalty)) return effects
  return [...effects, { id: nextGmId(effects), name, timing: 'round', remaining: 1, speedPenalty: leagueFreezeSpeedPenalty }]
}

export function recordLeagueRoundCondition<T extends GmHero | GmEnemy>(actor: T, condition: GmCondition, name: string): T {
  const effects = actor.effects ?? []
  if (effects.length >= gmLimits.counters || effects.some((entry) => entry.timing === 'round' && entry.condition === condition && entry.name === name)) return actor
  const endsCondition = !actor.conditions.includes(condition) || effects.some((entry) => entry.condition === condition && entry.endsCondition
    || condition === 'paralyzed' && entry.sicknessDamage?.paralysis === true)
  return { ...actor, conditions: [...new Set([...actor.conditions, condition])],
    effects: [...effects, { id: nextGmId(effects), condition, name, timing: 'round', remaining: name === 'sleep' ? 6 : 1, endsCondition }] }
}

export function existingSpellFire(board: GmEncounter, target: number, caster: number) {
  return board.enemies.find(enemy => enemy.id === target)?.effects?.find(e => e.burnCaster && e.burnSource === caster)
}

export function recordLeagueBurn<T extends GmHero | GmEnemy>(hero: T, prior: readonly GmTimedEffect[], source: number, die: GmCountdownFace, caster?: true): T {
  const effects = hero.effects ?? []
  const existing = effects.find(({ burnSource, burnCaster }) => burnSource === source && burnCaster === caster)
  const added = effects.find((effect) => effect.condition === 'burning' && !prior.some(({ id }) => id === effect.id))
  if (!added && !existing) return hero
  if (!existing) return { ...hero, effects: effects.map((effect) => effect === added
    ? { ...effect, burnSource: source, ...(caster && { burnCaster: caster }), timing: 'turn-start' } : effect) }
  return { ...hero, effects: effects.filter((effect) => effect !== added).map((effect) => effect === existing && (effect.die ?? 0) < die
    ? { ...effect, die, lastRoll: undefined, ...(effect.name.startsWith('hex-burn:') && { name: 'hex-burn:' + source + ':' + die }) } : effect) }
}

export function igniteLeagueSpell<T extends GmHero | GmEnemy>(actor: T, caster: number, die: 4 | 6): T {
  const timed = gmAddTimedCondition(actor, 'burning', die, 'turn-start')
  const burning = recordLeagueBurn(timed, actor.effects ?? [], caster, die, true)
  return leagueBurns(burning.effects).some(({ burnSource, burnCaster }) => burnSource === caster && burnCaster)
    ? { ...burning, conditions: [...new Set([...burning.conditions, 'burning' as const])] } : burning
}

// Frostburn has a fixed damage die, unlike the countdown in Burn. Keep
// its source so releasing one caster never removes another caster's fire.
export function frostburn<T extends GmHero | GmEnemy>(actor: T, caster: number, die: 4 | 6, focus: boolean): T {
  const name = (focus ? 'frostburn-focus:' : 'frostburn:') + caster + ':' + die
  const next = recordLeagueRoundCondition(actor, 'burning', name)
  if (next === actor) return actor
  const effects = next.effects?.map(effect => effect.name === name ? { ...effect, frostburn: true as const } : effect)
  return { ...next, effects: die === 4 ? recordLeagueFreeze(effects, 'frostburn-slow') : effects }
}

export function syncFrostburn<T extends GmHero | GmEnemy>(actor: T, active?: Map<number, 4 | 6>): T {
  for (const effect of actor.effects ?? []) {
    if (!effect.frostburn || !effect.name.startsWith('frostburn-focus:')) continue
    const [, caster, die] = effect.name.split(':')
    if (active?.get(Number(caster)) !== Number(die)) actor = gmFinishEffect(actor, effect, undefined, true)
  }
  for (const [caster, die] of active ?? []) actor = frostburn(actor, caster, die, true)
  if (actor.effects?.some(effect => effect.name === 'frostburn-slow')
    && !actor.effects.some(effect => effect.frostburn && effect.name.endsWith(':4'))) {
    return { ...actor, effects: actor.effects.filter(effect => effect.name !== 'frostburn-slow') }
  }
  return actor
}

export function startLeagueBurnTurn<T extends GmHero | GmEnemy>(hero: T, dice: ReturnType<typeof leagueDice>, suppressMagic = false,
  cold = hero.effects, bonus = (_caster: number) => 0, moonCaster?: number) {
  let actor = hero
  let damage = 0
  const resist = (type: 'cold' | 'fire' | 'acid') => Number('heroClass' in hero && gmPotionResistance(hero, type))
  const enemySources: number[] = []
  const casters: number[] = []
  for (const effect of leagueBurns(hero.effects)) {
    if (!actor.hp || !effect.die) break
    const flask = effect.name.startsWith('flask:')
    const potent = flask && effect.name.endsWith(':1')
    const faces = dice.roll([{ sides: effect.die, count: 1,
      ...(potent && { explosion: { from: effect.die, to: effect.die } }) }]).groups[0].dice[0]
    const hp = actor.hp
    const amount = faces.reduce((total, face) => total + face, Number(potent))
    const lost = suppressMagic && effect.burnCaster ? 0 : Math.min(hp, Math.max(0, amount + (effect.burnCaster ? bonus(effect.burnSource!) : 0) - resist('fire')))
    const fixed = effect.name.startsWith('hex-burn:') || effect.name.startsWith('flask:alchemists-fire:')
    actor = { ...(fixed ? actor : gmFinishEffect(actor, effect, faces[0])), hp: hp - lost }
    if (lost && effect.burnSource !== undefined) (effect.burnCaster || flask ? casters : enemySources).push(effect.burnSource)
    damage += lost
  }
  if (!suppressMagic && actor.hp) {
    if (moonCaster !== undefined) {
      const lost = Math.min(actor.hp, dice.roll([{ sides: 6, count: 1 }]).groups[0].dice[0][0] + bonus(moonCaster) - resist('cold'))
      if (lost && moonCaster) casters.push(moonCaster)
      damage += lost
      actor = { ...actor, hp: actor.hp - lost }
    }
    // Ground contact lasts only while a creature stands on the surface.
    // These are fixed dice, not countdowns that can be put out in place.
    for (const { fieldContact, name } of cold ?? []) {
      if (!fieldContact?.die || !actor.hp) continue
      const { caster, die } = fieldContact
      const lost = Math.min(actor.hp, dice.roll([{ sides: die, count: 1 }]).groups[0].dice[0][0] + bonus(caster) - resist(name === 'goop' ? 'acid' : 'fire'))
      if (lost) casters.push(caster)
      damage += lost
      actor = { ...actor, hp: actor.hp - lost }
    }
    const sources = new Map<number, 4 | 6>()
    for (const effect of cold ?? []) {
      if (!effect.frostburn) continue
      const [, caster, die] = effect.name.split(':').map(Number)
      if (caster > 0 && (die === 4 || die === 6)) sources.set(caster, sources.get(caster) === 6 ? 6 : die)
    }
    for (const [caster, sides] of sources) {
      if (!actor.hp) break
      const lost = Math.min(actor.hp, dice.roll([{ sides, count: 1 }]).groups[0].dice[0][0] + bonus(caster) - resist('cold'))
      if (lost) casters.push(caster)
      damage += lost
      actor = { ...actor, hp: actor.hp - lost }
    }
  }
  return { actor, damage, enemySources, casters }
}

export function douseLeagueBurns<T extends GmHero | GmEnemy>(hero: T, suppressMagic = false) {
  return leagueBurns(hero.effects, suppressMagic).reduce((current, effect) => gmFinishEffect(current, effect, undefined, true), hero)
}

export function recordLeagueSickness(hero: GmHero, prior: readonly GmTimedEffect[], interval: 1 | 6, die: GmCountdownFace, poison?: true): GmHero {
  const effects = hero.effects ?? []
  const existing = leagueSickness(effects).find(({ sicknessDamage }) => !sicknessDamage?.countdownOnly && sicknessDamage?.poison === poison)
  const added = effects.find((effect) => effect.condition === 'sickened' && !prior.some(({ id }) => id === effect.id))
  const schedule = { interval, untilRoll: interval, poison }
  if (!added && !existing) return hero
  if (!existing) return { ...hero, effects: effects.map((effect) => effect === added
    ? { ...effect, timing: 'round', sicknessDamage: schedule } : effect) }
  const current = existing.sicknessDamage!
  const stronger = interval < current.interval || interval === current.interval && die > (existing.die ?? 0)
  return { ...hero, effects: effects.filter((effect) => effect !== added).map((effect) => effect === existing && stronger
    ? { ...effect, die, lastRoll: undefined, sicknessDamage: { ...schedule, untilRoll: Math.min(current.untilRoll, interval) } } : effect) }
}

export function recordLeagueSpiderVenom(hero: GmHero, prior: readonly GmTimedEffect[], paralyzes: boolean): GmHero {
  const effects = hero.effects ?? []
  const existing = effects.find(({ sicknessDamage }) => sicknessDamage?.countdownOnly)
  const added = effects.find((effect) => effect.condition === 'sickened' && !prior.some(({ id }) => id === effect.id))
  if (!added) return hero
  const paralysis = existing?.sicknessDamage?.paralysis ?? (paralyzes ? !hero.conditions.includes('paralyzed')
    || effects.some((entry) => entry.condition === 'paralyzed' && entry.endsCondition) : undefined)
  return { ...hero,
    conditions: paralysis === undefined ? hero.conditions : [...new Set([...hero.conditions, 'paralyzed' as const])],
    effects: effects.filter((effect) => effect !== existing).map((effect) => effect === added
      ? { ...effect, name: 'venom', sicknessDamage: { interval: 1, untilRoll: 1, poison: true, countdownOnly: true, paralysis } } : effect),
  }
}

export function finishLeagueSicknessRound(hero: GmHero, dice: ReturnType<typeof leagueDice>) {
  return advanceLeagueSickness(hero, dice, 1)
}

export function advanceLeagueSickness(hero: GmHero, dice: ReturnType<typeof leagueDice>, rounds: number) {
  let actor = hero
  let damage = 0
  while (rounds > 0 && actor.hp) {
    const effects = leagueSickness(actor.effects).filter((effect) => effect.die !== undefined)
    if (!effects.length) break
    const elapsed = Math.min(rounds, ...effects.map(({ sicknessDamage }) => sicknessDamage!.untilRoll))
    const nextRolls = new Map<number, number>()
    let worst = 0
    for (const effect of effects) {
      const { interval, untilRoll } = effect.sicknessDamage!
      if (untilRoll === elapsed) {
        const face = dice.roll([{ sides: effect.die!, count: 1 }]).groups[0].dice[0][0]
        actor = gmFinishEffect(actor, effect, face)
        if ((effect.name === 'fatiguing-venom' || effect.name === 'tarantella') && actor.combat && !actor.combat.immunities?.includes('fatigued')) {
          const fatigue = Math.min(5, actor.combat.fatigue + 1)
          actor = { ...actor, combat: { ...actor.combat, fatigue }, ...(fatigue === 5 && { hp: 0, maxHp: 0 }) }
        }
        if (!effect.sicknessDamage!.countdownOnly) worst = Math.max(worst, face)
        nextRolls.set(effect.id, interval)
      } else {
        nextRolls.set(effect.id, untilRoll - elapsed)
      }
    }
    rounds -= elapsed
    const hp = actor.hp ?? 0
    damage += Math.min(hp, worst)
    actor = { ...actor, hp: Math.max(0, hp - worst), effects: actor.effects?.map((effect) => {
      const untilRoll = nextRolls.get(effect.id)
      return effect.sicknessDamage && untilRoll !== undefined ? { ...effect, sicknessDamage: { ...effect.sicknessDamage, untilRoll } } : effect
    }) }
  }
  return { actor, damage }
}
