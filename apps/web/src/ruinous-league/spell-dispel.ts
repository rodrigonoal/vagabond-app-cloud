import { spellById } from '@vagabond/domain/abilities'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { linkedToken, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import type { LeagueBattle } from './combat-round'
import type { CastRequest } from './hero-spell'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import { isAreaDelivery, leagueSpellArea } from './spell-area'

type Recipient = { kind: 'hero' | 'enemy' | 'ice'; id: number }
type Magic = Pick<LeagueBattle, 'focus' | 'effects' | 'encounter' | 'wards'>
export type DispelTarget = {
  key: string; spell: string; hd: number; host?: Recipient
  zone?: number; timed?: number; caster?: number; ward?: number
}

// An ordinary grapple, injury or rage is never a spell. A maintained spell
// is represented by its source, not a second copy for its projected status.
function namedSpell(effect: GmTimedEffect) {
  const { name, condition } = effect
  if (name.includes('-focus') || name === 'shade-contact' || effect.gasCloud || effect.fieldContact) return
  if (effect.frostburn) return 'frostburn'
  if (effect.burnCaster) return 'burn'
  if (effect.castHD !== undefined || name === 'muddle' || name === 'enrage' || name === 'petrification') {
    if (condition === 'berserk') return 'apoplex'
    if (condition === 'confused') return 'confuse'
    if (condition === 'burning') return 'burn'
    if (name === 'petrification') return 'petrification'
    if (condition === 'paralyzed') return 'hold'
  }
  const [id] = name.replace(/^(continual:|glow:|hex-)/, '').split(':')
  return spellById.has(id) ? id : undefined
}

export function dispelOptions(state: Magic, caster: number, request: CastRequest, targets: readonly Recipient[]) {
  const { encounter } = state
  const options: DispelTarget[] = []
  const area = isAreaDelivery(request.delivery) && request.delivery !== 'aura'
  const cells = area ? leagueSpellArea(encounter, caster, request)?.cells ?? [] : []
  for (const host of targets) {
    const { id, kind } = host
    if (kind === 'ice') continue
    const hero = kind === 'hero'
    const token = linkedToken(encounter, { type: hero ? 'hero' : 'creature', id })
    if (!token || token.publication?.visible === false ||
      (hero ? leagueHeroInAntimagic(encounter, id) : leagueEnemyInAntimagic(encounter, id))) continue
    if (!area) cells.push(...gmFootprintCells(token))
    const effects = hero ? state.effects[id] : encounter.enemies.find(e => e.id === id)?.effects
    for (const effect of effects ?? []) {
      const spell = namedSpell(effect)
      if (spell) options.push({ key: kind + ':' + id + ':' + effect.id, spell, host, hd: effect.castHD ?? 0, timed: effect.id })
    }
    for (const [source, entries] of Object.entries(state.focus ?? {})) {
      for (const entry of entries) {
        if (!spellById.has(entry.spell) || 'zone' in entry || !(hero ? entry.targets.includes(id) : 'enemies' in entry && entry.enemies.includes(id))) continue
        const key = 'focus:' + source + ':' + entry.spell
        if (!options.some(o => o.key === key)) options.push({ key, spell: entry.spell, hd: 0, host, caster: Number(source) })
      }
    }
    if (hero) for (const ward of state.wards ?? []) {
      if (ward.targets.includes(id)) options.push({ key: 'ward:' + ward.caster + ':' + id, spell: 'ward', hd: 0, host, ward: ward.caster })
    }
  }
  for (const zone of encounter.spellZones ?? []) {
    if (zone.kind === 'shade' || zone.kind === 'water' || !zone.cells.some(c => cells.some(p => c.x === p.x && c.y === p.y))) continue
    options.push({ key: 'zone:' + zone.id, zone: zone.id, hd: 0, spell: zone.kind })
  }
  return options
}

export function dispelPlan(state: Magic, caster: number, request: CastRequest, targets: readonly Recipient[], level: number) {
  const options = dispelOptions(state, caster, request, targets)
  const area = isAreaDelivery(request.delivery) && request.delivery !== 'aura'
  if (area) return request.magic === undefined ? options.filter(o => o.hd <= level) : []
  const keys = request.magic
  if (!Array.isArray(keys) || keys.length !== targets.length || new Set(keys).size !== keys.length) return []
  const selected = options.filter(o => keys.includes(o.key) && o.hd <= level)
  if (selected.length !== keys.length || selected.some((o, i) => o.host && selected.slice(0, i).some(other => other.host === o.host))) return []
  return selected
}

// Remove only the resolved magic. The regular Focus and area synchronizers
// then reconcile light, movement, form, hazards and independent conditions.
export function endMagic(state: LeagueBattle, selected: DispelTarget[]): LeagueBattle {
  const effects = { ...state.effects }
  const heroes = state.heroes.map(hero => {
    const current = effects[hero.id] ?? []
    const removed = current.filter(e => selected.some(o => o.host?.kind === 'hero' && o.host.id === hero.id && o.timed === e.id))
    if (!removed.length) return hero
    const actor = removed.reduce((h, e) => gmFinishEffect(h, e, undefined, true), leagueCombatHero(hero, current))
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, removed)
  })
  const enemies = state.encounter.enemies.map(enemy => {
    for (const effect of enemy.effects ?? []) {
      if (selected.some(o => o.host?.kind === 'enemy' && o.host.id === enemy.id && o.timed === effect.id))
        enemy = gmFinishEffect(enemy, effect, undefined, true)
    }
    return enemy
  })
  const spellZones = state.encounter.spellZones?.filter(z => !selected.some(o => o.zone === z.id))
  const focus = { ...state.focus }
  for (const [caster, entries] of Object.entries(focus)) {
    const retained = entries.filter(entry => !selected.some(o => o.caster === Number(caster) && o.spell === entry.spell
      || 'zone' in entry && entry.zone === o.zone))
    if (retained.length) focus[Number(caster)] = retained
    else delete focus[Number(caster)]
  }
  const wards = state.wards?.flatMap(w => {
    const targets = w.targets.filter(id => !selected.some(o => o.ward === w.caster && o.host?.id === id))
    return targets.length ? [{ ...w, targets }] : []
  })
  return { ...state, heroes, effects, focus: Object.keys(focus).length ? focus : undefined, wards: wards?.length ? wards : undefined,
    encounter: { ...state.encounter, enemies, spellZones } }
}
