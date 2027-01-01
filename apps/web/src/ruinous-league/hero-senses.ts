import { leagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { leaguePerceived } from './enemy-perception'
import { inFog } from './spell-field'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken, type GmEncounter, type GmHero, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain } from './enemy-antimagic'
import type { LeagueFocus } from './spell-focus'

// The adventure has no mind flag. Treat the two animated objects
// and three slimes as mindless (Alpha pp. 118–119,
// 172–174). This does not confer any condition immunity.
const mindless = new Set(['flying-sword', 'dungeonheart', 'grey-ooze', 'ochre-jelly', 'gelatinous-cube'])
export const sightSources = ['ability-telepath', 'ability-witchsight', 'potion-esp'] as const
export type Sight = typeof sightSources[number]
export const isSight = (id: string): id is Sight => sightSources.some(s => s === id)
export const mindSight = (id?: Sight) => id === 'ability-telepath' || id === 'potion-esp'
export function focusedSight(focus: LeagueFocus | undefined, id: number): Sight | undefined {
  const source = focus?.[id]?.find(entry => isSight(entry.spell))?.spell
  return source && isSight(source) ? source : undefined
}

export type Perception = Sight | { focus?: Sight; eye: number; power?: Sight; blind: boolean }

export function sightOf(hero?: GmHero): Perception | undefined {
  if (!hero || !('focusedSight' in hero)) return
  const p = hero.focusedSight
  if (typeof p === 'string') return isSight(p) ? p : undefined
  if (p && typeof p === 'object' && 'eye' in p && typeof p.eye === 'number' && 'blind' in p && typeof p.blind === 'boolean')
    return p as Perception
}

function clearPath(board: GmEncounter, a: GmToken | undefined, b: GmToken) {
  if (!a) return false
  const clear = gmSquareVisibility(leagueCombatTerrain(board))
  return gmFootprintCells(a).some(p => gmFootprintCells(b).some(q => clear(p, q)))
}

// Far has no upper bound in this adventure. Telepathy senses a mind,
// never an object, hidden publication, or an unopened area. The potion
// additionally stops at dense barriers. This never grants line of effect.
function viaFocus(board: GmEncounter, hero: number, target: GmToken | undefined, source?: Sight, blind = false) {
  if (!source || !target || target.publication?.visible === false || target.kind === 'object') return false
  if (source === 'ability-witchsight') return !blind
  const enemy = board.enemies.find(e => e.id === target.enemyId)
  if (enemy && mindless.has(enemy.profileId ?? '')) return false
  if (source !== 'potion-esp') return true
  const token = linkedToken(board, { type: 'hero', id: hero })
  return clearPath(board, token, target)
}

// Borrow only an observer's own sight. Chains of borrowed views would
// otherwise allow two drinkers to route through dense stone.
export function borrowedView(board: GmEncounter, hero: number, target?: GmToken, source?: Perception) {
  if (typeof source !== 'object' || !target || target.kind === 'object' || target.publication?.visible === false) return false
  const eye = board.tokens.find(t => t.id === source.eye && t.publication?.visible !== false)
  if (!eye || eye.id === target.id || !clearPath(board, linkedToken(board, { type: 'hero', id: hero }), eye)) return false
  const observer = board.enemies.find(e => e.id === eye.enemyId)
  const foe = board.enemies.find(e => e.id === target.enemyId)
  if (!clearPath(board, eye, target)) return false
  if (eye.heroId && mindSight(source.power) && viaFocus(board, eye.heroId, target, source.power)) return true
  if (inFog(board, eye, target)) return false
  if (observer) return !!observer.hp && !observer.conditions.includes('unconscious')
    && leaguePerceived(observer, eye, target, foe?.conditions ?? [])
  return !!eye.heroId && !source.blind && (!foe?.conditions.includes('invisible') || source.power === 'ability-witchsight')
}

export function sensesBeing(board: GmEncounter, hero: number, target?: GmToken, source?: Perception, blind = false, throughFog = false) {
  const focus = typeof source === 'object' ? source.focus : source
  return (!throughFog || mindSight(focus)) && viaFocus(board, hero, target, focus, blind)
    || borrowedView(board, hero, target, source)
}

export function castSense(board: GmEncounter, hero: number, targets: readonly { kind: string; id: number }[], source: Perception | undefined, blind: boolean, throughFog = false) {
  return !!source && targets.length > 0 && targets.every(t => t.kind !== 'ice' && sensesBeing(board, hero,
    linkedToken(board, { type: t.kind === 'hero' ? 'hero' : 'creature', id: t.id }), source, blind, throughFog))
}

export const remotePotions = ['potion-clairvoyance', 'potion-clairaudience'] as const
export type RemotePotion = typeof remotePotions[number]
export type SensoryLink = { hero: number; potion: RemotePotion; token: number }
export type LinkCommand = SensoryLink & { kind: 'link-sense' }

export function senseOptions(state: LeagueBattle, id: number, potion: RemotePotion) {
  const board = state.encounter
  const viewer = state.heroes.find(h => h.id === id && !h.fallen && h.potions?.some(p => p.id === potion))
  if (!viewer) return []
  const actor = linkedToken(board, { type: 'hero', id })
  return board.tokens.flatMap(token => {
    if (token.kind === 'object' || token.heroId === id || token.publication?.visible === false) return []
    const member = state.heroes.find(h => h.id === token.heroId)
    const being = member ? leagueCombatHero(member, state.effects[member.id]) : board.enemies.find(e => e.id === token.enemyId)
    if (!being?.hp || being.conditions.includes('unconscious')) return []
    const blocked = !clearPath(board, actor, token)
    const deaf = being.effects?.some(e => e.name === 'thunderstone')
    const reason = blocked ? 'wall' : potion === 'potion-clairaudience' && deaf ? 'deaf' : undefined
    return [{ token, being, reason, active: !!state.links?.some(l => l.hero === id && l.potion === potion && l.token === token.id) }]
  })
}

export function perceptionFor(state: LeagueBattle, id: number): Perception | undefined {
  const focus = focusedSight(state.focus, id)
  if (!state.links?.some(l => l.hero === id && l.potion === 'potion-clairvoyance')) return focus
  const donor = senseOptions(state, id, 'potion-clairvoyance').find(o => o.active && !o.reason)
  if (!donor) return focus
  return { focus, eye: donor.token.id, power: donor.token.heroId ? focusedSight(state.focus, donor.token.heroId) : undefined,
    blind: donor.being.conditions.includes('blinded') }
}

export function canHear(state: LeagueBattle, id: number) {
  return !state.effects[id]?.some(e => e.name === 'thunderstone')
    || senseOptions(state, id, 'potion-clairaudience').some(o => o.active && !o.reason)
}

export function validLinks(state: LeagueBattle) {
  if (!state.links) return state.links === undefined
  const links = state.links
  return Array.isArray(links) && links.length > 0 && links.length <= state.heroes.length * (state.encounter.tokens.length + 1)
    && links.every(l => l && remotePotions.includes(l.potion) && state.heroes.some(h => h.id === l.hero && h.potions?.some(p => p.id === l.potion))
      && state.encounter.tokens.some(t => t.id === l.token && t.publication?.visible !== false && t.kind !== 'object' && t.heroId !== l.hero))
    && new Set(links.map(l => [l.hero, l.potion, l.potion === 'potion-clairaudience' ? l.token : 0].join(':'))).size === links.length
}

export function retainLinks(state: LeagueBattle) {
  if (!state.links) return state
  const links = state.links.filter(l => state.heroes.some(h => h.id === l.hero && !h.fallen && h.potions?.some(p => p.id === l.potion))
    && state.encounter.tokens.some(t => t.id === l.token && t.publication?.visible !== false && t.kind !== 'object'))
  return links.length === state.links.length ? state : { ...state, links: links.length ? links : undefined }
}

export function linkSense(state: LeagueBattle, command: LinkCommand): LeagueBattle | undefined {
  const { hero, token, potion } = command
  if (state.pending || state.phase !== 'heroes' || !remotePotions.includes(potion)
    || state.encounter.time.round === 1 && state.missedFirstTurn?.includes(hero)) return
  const options = senseOptions(state, hero, potion)
  const choice = options.find(o => o.token.id === token)
  if (token && (!choice || choice.reason && !choice.active)) return
  const prior = state.links ?? []
  const links = prior.filter(l => l.hero !== hero || l.potion !== potion || token && potion === 'potion-clairaudience' && l.token !== token)
  if (choice && !choice.active) links.push({ hero, token, potion })
  else if (links.length === prior.length) return
  return { ...state, links: links.length ? links : undefined }
}
