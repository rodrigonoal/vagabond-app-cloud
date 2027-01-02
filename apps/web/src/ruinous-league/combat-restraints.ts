import { escapePlants } from './spell-field'
import { rangeLimits } from '@vagabond/domain/gear'
import { gmRecipientImmune, gmResistanceHints } from '@vagabond/domain/gm-resolution'
import { leagueVirtuoso } from './hero-features'
import { leagueFocusImmunities } from './spell-focus'
import { guided } from './spell-guide'
import { gmActionDistance } from '@vagabond/domain/gm-action-range'
import type { GmSave } from '@vagabond/domain/gm-action-range'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import { gmImmobile, newGmMovement } from '@vagabond/domain/gm-movement'
import { gmTokenSide } from '@vagabond/domain/gm-size'
import { gmLimits, linkedToken, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmHero, GmTimedEffect, GmToken } from '@vagabond/domain/gm-table'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { edgedTotal } from '@vagabond/domain/quick-roll'
import { awardCritical, checkAccomplishment } from './combat-dice'
import { rollEscapeSave, type SaveRoll } from './spell-bless'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { leagueHeroInAntimagic, leagueParticipantMovement } from './enemy-antimagic'
import type { LeagueBattle } from './combat-round'

export type EscapeSave = Extract<GmSave, 'fortitude' | 'reflex'>
export type StickyCommand = { kind: 'sticky-roll'; hero: number; choice: SaveRoll }
  | { kind: 'sticky-accept'; hero: number; takeLuck?: true }
export type EscapeCommand = { kind: 'escape-roll'; hero: number; save: EscapeSave; choice: SaveRoll }
  | { kind: 'escape-accept'; hero: number; takeLuck?: true }

function bind<T extends GmHero | GmEnemy>(actor: T, binding: Pick<GmTimedEffect, 'restraintSource' | 'webSource'>): T {
  const effects = actor.effects ?? []
  if (!actor.hp || effects.length >= gmLimits.counters) return actor
  const endsCondition = !actor.conditions.includes('restrained') || effects.some((entry) => entry.condition === 'restrained' && entry.endsCondition)
  return { ...actor, conditions: [...new Set([...actor.conditions, 'restrained' as const])],
    effects: [...effects, { id: nextGmId(effects), name: '', condition: 'restrained', timing: 'manual', endsCondition, ...binding }] }
}

export function recordLeagueRestraint(actor: GmHero, source: NonNullable<GmTimedEffect['restraintSource']>, fromForm = false): GmHero {
  if (actor.effects?.some(({ restraintSource }) => restraintSource?.enemy === source.enemy)) return actor
  const bound = bind(actor, { restraintSource: source })
  if (bound === actor || !fromForm) return bound
  return { ...bound, effects: bound.effects?.map(effect => effect.restraintSource === source ? { ...effect, name: 'polymorph' } : effect) }
}

export function recordLeagueWeb<T extends GmHero | GmEnemy>(encounter: GmEncounter, actor: T, marker: GmToken) {
  if (encounter.tokens.length >= gmLimits.tokens || actor.effects?.some(({ webSource }) => webSource !== undefined)) return
  const id = nextGmId(encounter.tokens)
  const hero = bind(actor, { webSource: id })
  if (hero === actor) return
  const token: GmToken = { id, name: 'Teia', kind: 'object', symbol: 'cloud', color: 'steel', terrain: 'difficult',
    x: marker.x, y: marker.y, spiderWeb: marker.enemyId !== undefined ? { hp: 4, enemy: actor.id } : { hp: 4, hero: actor.id } }
  return { hero, encounter: { ...encounter, tokens: [...encounter.tokens, token] } }
}

export function syncLeagueRestraints(state: LeagueBattle): LeagueBattle {
  const finished = state.phase === 'victory' || state.phase === 'defeat' || state.phase === 'withdrawn'
  let updated = finished && state.encounter.tokens.some(({ spiderWeb }) => spiderWeb)
    ? { ...state, encounter: { ...state.encounter, tokens: state.encounter.tokens.filter(({ spiderWeb }) => !spiderWeb) } } : state
  for (const enemy of updated.encounter.enemies) {
    const webs = enemy.effects?.filter(e => e.webSource !== undefined || e.name.startsWith('tar:'))
    if (!webs?.length) continue
    const target = linkedToken(updated.encounter, { type: 'creature', id: enemy.id })
    const released = webs.reduce((current, effect) => {
      if (effect.name.startsWith('tar:')) {
        const owner = Number(effect.name.split(':')[1])
        return !finished && enemy.hp && target && state.heroes.some(h => h.id === owner && !h.fallen)
          ? current : gmFinishEffect(current, effect, undefined, true)
      }
      const web = updated.encounter.tokens.find(t => t.id === effect.webSource && t.spiderWeb?.enemy === enemy.id)
      return enemy.hp && target && web && gmFootprintsOverlap(web, target) ? current : gmFinishEffect(current, effect, undefined, true)
    }, enemy)
    if (released !== enemy) updated = { ...updated, encounter: patchGmEnemy(updated.encounter, enemy.id, () => released) }
  }
  for (const hero of state.heroes) {
    const effects = state.effects[hero.id] ?? []
    const restraints = effects.filter(({ restraintSource, webSource }) => restraintSource || webSource)
    if (!restraints.length) continue
    const actor = leagueCombatHero(hero, effects)
    const token = linkedToken(state.encounter, { type: 'hero', id: hero.id })
    const free = !actor.hp || !actor.conditions.includes('restrained') || !token || finished
    const released = restraints.reduce((current, effect) => {
      if (free) return gmFinishEffect(current, effect, undefined, true)
      if (effect.webSource !== undefined) {
        const web = state.encounter.tokens.find(({ id, spiderWeb }) => id === effect.webSource && spiderWeb?.hero === hero.id)
        return web && gmFootprintsOverlap(web, token) ? current : gmFinishEffect(current, effect, undefined, true)
      }
      const { enemy, reach } = effect.restraintSource!
      const source = state.encounter.enemies.find(({ id }) => id === enemy)
      const marker = linkedToken(state.encounter, { type: 'creature', id: enemy })
      if (source?.hp && (effect.name !== 'polymorph' || source.morphed) && !gmImmobile(source.conditions) && marker && gmTokenSide(marker) === 'opposition'
        && gmActionDistance(marker, token) <= reach) return current
      return gmFinishEffect(current, effect, undefined, true)
    }, actor)
    if (released === actor) continue
    updated = { ...updated, heroes: updated.heroes.map((entry) => entry.id === hero.id ? recordLeagueCombatHero(hero, released, effects) : entry),
      effects: { ...updated.effects, [hero.id]: released.effects ?? [] } }
  }
  return updated
}

export function leagueEscapeProfile(state: LeagueBattle, id: number, save: EscapeSave) {
  const hero = state.heroes.find((entry) => entry.id === id)
  const effects = state.effects[id] ?? []
  const binding = effects.find(({ restraintSource, webSource }) => restraintSource || webSource)
    ?? effects.find(e => e.condition === 'restrained' && e.name === 'sprout' && e.fieldContact)
  const plants = binding?.fieldContact?.zone
  const enemy = state.encounter.enemies.find((entry) => entry.id === binding?.restraintSource?.enemy)
  const web = state.encounter.tokens.find((entry) => entry.id === binding?.webSource && entry.spiderWeb?.hero === id)
  if (!hero || !binding || !(enemy || web || plants) || state.phase !== 'heroes' || state.encounter.acted?.heroIds.includes(id)
    || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(id)
    || state.pending && (state.pending.kind !== 'escape' || state.pending.hero !== id || state.pending.save !== save)) return
  const actor = leagueCombatHero(hero, effects, [], false, leagueHeroInAntimagic(state.encounter, id))
  const marker = linkedToken(state.encounter, { type: 'hero', id })
  const difficulty = actor.saves[save]
  if (!marker || !actor.hp || difficulty == null || !actor.conditions.includes('restrained') || gmImmobile(actor.conditions)
    || actor.conditions.includes('berserk') || actor.conditions.includes('dazed') && !!marker.movement?.spent) return
  const hinder = enemy?.profileId === 'mimic' || enemy?.profileId === 'gelatinous-cube' || actor.conditions.includes('confused')
  return { hero, actor, enemy, web, plants, binding, difficulty, edgeBalance: -Number(hinder), luck: actor.combat?.luck ?? 0 }
}

export function advanceLeagueEscape(state: LeagueBattle, command: EscapeCommand): LeagueBattle | undefined {
  const { pending } = state
  const id = command.hero
  const save = command.kind === 'escape-roll' ? command.save : pending?.kind === 'escape' && pending.save
  if (!save) return
  const profile = leagueEscapeProfile(state, id, save)
  if (!profile) return
  const { hero, actor, binding, edgeBalance, difficulty } = profile
  const check = pending?.kind === 'escape' ? pending.check : undefined
  const replaceHero = (updated: typeof hero) => state.heroes.map((entry) => entry === hero ? updated : entry)
  if (command.kind === 'escape-roll') {
    const rolled = rollEscapeSave(state, hero, check, edgeBalance, command.choice)
    return rolled && { ...state, random: rolled.random, heroes: replaceHero(rolled.hero),
      pending: { kind: 'escape', hero: id, save, check: rolled.check, blessing: rolled.blessing }, lastEscape: undefined }
  }
  const group = check?.groups[0]
  const critical = !!group && group.dice[0][0] >= (save === 'reflex' ? actor.combat?.reflexCrit ?? 20 : 20)
  if (!group || command.takeLuck && !critical) return
  const passed = edgedTotal(group.dice[0], group.edge, 0) + (pending?.kind === 'escape' ? pending.blessing ?? 0 : 0) >= difficulty
  const free = passed ? gmFinishEffect(actor, binding, undefined, true) : actor
  const released = passed ? recordLeagueCombatHero(hero, free, [binding]) : hero
  const updatedHero = awardCritical(released, critical, command.takeLuck)
  if (!updatedHero) return
  const marker = linkedToken(state.encounter, { type: 'hero', id })
  const encounter = passed && marker && profile.plants ? escapePlants(state.encounter, marker.id, profile.plants) : state.encounter
  const tokens = passed ? encounter.tokens.filter(({ id }) => id !== profile.web?.id).map((token) => {
    if (token.heroId !== id) return token
    const rules = leagueParticipantMovement(encounter, token, free, undefined, gmHeroForm(encounter, id))
    const speed = rules.effective ?? 0
    if (!speed) return token
    const movement = token.movement ?? newGmMovement(token)
    return { ...token, movementMode: rules.movementMode,
      movement: { ...movement, enabled: true, spent: Math.max(movement.spent, speed / 2 + movement.extra) } }
  }) : encounter.tokens
  const mark = checkAccomplishment(check, passed)
  return { ...state, pending: undefined, lastEscape: { hero: id, passed }, heroes: replaceHero(updatedHero),
    checkMarks: mark ? [...new Set([...state.checkMarks ?? [], mark])] : state.checkMarks,
    effects: { ...state.effects, [id]: free.effects ?? [] }, encounter: { ...encounter, tokens } }
}

export function stickyProfile(state: LeagueBattle, id: number, source: number) {
  const { encounter } = state
  const enemy = encounter.enemies.find(entry => entry.id === source)
  if (enemy?.profileId !== 'gelatinous-cube' || !enemy.hp || gmImmobile(enemy.conditions)) return
  const marker = linkedToken(encounter, { type: 'creature', id: source })
  const token = linkedToken(encounter, { type: 'hero', id })
  const hero = state.heroes.find(entry => entry.id === id)
  const effects = state.effects[id] ?? []
  if (!hero || !token || !marker || gmTokenSide(marker) !== 'opposition' || gmActionDistance(marker, token) > rangeLimits.close
    || effects.some(effect => effect.restraintSource?.enemy === source) || effects.length >= gmLimits.counters) return
  const actor = leagueCombatHero(hero, effects, leagueFocusImmunities(state.focus, id), false, leagueHeroInAntimagic(encounter, id))
  const target = { type: 'hero' as const, id, participant: actor, name: actor.name, form: gmHeroForm(encounter, id) }
  const difficulty = actor.saves.fortitude
  if (!actor.hp || difficulty == null || gmRecipientImmune(target, 'restrained')) return
  const hints = gmResistanceHints(enemy, target, undefined, 'fortitude')
  const edgeBalance = Number(hints.enemyExposed) + Number(leagueVirtuoso(effects, 'resolve'))
    - Number(hints.ward && !guided(encounter, source, id))
  return { hero, actor, enemy, difficulty, edgeBalance, luck: actor.combat?.luck ?? 0 }
}

export function advanceSticky(state: LeagueBattle, command: StickyCommand): LeagueBattle | undefined {
  const { pending } = state
  if (pending?.kind !== 'sticky' || command.hero !== pending.hero) return
  const { hero: id, enemy, check } = pending
  const profile = stickyProfile(state, id, enemy)
  if (!profile) return
  const { hero, actor, difficulty, edgeBalance } = profile
  const replaceHero = (updated: typeof hero) => state.heroes.map(entry => entry === hero ? updated : entry)
  if (command.kind === 'sticky-roll') {
    const rolled = rollEscapeSave(state, hero, check, edgeBalance, command.choice)
    return rolled && { ...state, random: rolled.random, heroes: replaceHero(rolled.hero), pending: { ...pending, check: rolled.check, blessing: rolled.blessing } }
  }
  const group = check?.groups[0]
  if (!group || command.takeLuck && group.dice[0][0] !== 20) return
  const passed = edgedTotal(group.dice[0], group.edge, 0) + (pending.blessing ?? 0) >= difficulty
  const result = passed ? actor : recordLeagueRestraint(actor, { enemy, reach: rangeLimits.close })
  const member = passed ? hero : recordLeagueCombatHero(hero, result)
  const updated = awardCritical(member, group.dice[0][0] === 20, command.takeLuck)
  if (!updated) return
  const mark = checkAccomplishment(check, passed)
  return { ...state, pending: undefined, heroes: replaceHero(updated), effects: { ...state.effects, [id]: result.effects ?? [] },
    checkMarks: mark ? [...new Set([...state.checkMarks ?? [], mark])] : state.checkMarks }
}
