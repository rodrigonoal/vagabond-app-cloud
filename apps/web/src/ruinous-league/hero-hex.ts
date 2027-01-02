import { deriveCharacter } from '@vagabond/domain/character'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { gmLimits, nextGmId, type GmEncounter, type GmEnemy, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmSetHex } from '@vagabond/domain/gm-visual-status'
import { hexLimit } from '@vagabond/domain/hex'
import { leagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { applyLeagueSpellCast, type LeagueSpellCast } from './hero-spell'
import { afflictions, isAffliction } from './spell-affliction'
import { validTempo, validLift } from './spell-tempo'

// The GM records the Witch, target and spell IDs. Each manual effect on the
// recipient additionally keeps the original parameter (e.g. Fear's source).
const spells = ['shrink', 'levitate', 'shade', 'light', 'moon', 'sleep', 'hold', 'guide', 'freeze', 'tempo', 'doom', 'zap', 'burn', 'frostburn', 'leech']
export const canHex = (spell: string) => isAffliction(spell) || spells.includes(spell)
export type HexSpell = { spell: string; value: number }
export type AwayHex = { hero: number; spells: HexSpell[] }
const tag = (spell: string, caster: number) => 'hex-' + spell + ':' + caster + ':'

export function activeHexSpells(board: GmEncounter, caster: number) {
  const row = board.hexes?.find(h => h.heroId === caster)
  const target = row && board.enemies.find(e => e.id === row.enemyId && e.hp)
  return row && target ? row.spells.flatMap(spell => {
    const effect = target.effects?.find(e => e.name.startsWith(tag(spell, caster)))
    return effect ? [{ spell, value: Number(effect.name.split(':')[2]) }] : []
  }) : []
}

export function awayHexes(board: GmEncounter, rooms: GmEncounter[]) {
  const away: AwayHex[] = []
  for (const room of rooms) {
    if (room.id === board.id) continue
    for (const row of room.hexes ?? []) {
      const spells = activeHexSpells(room, row.heroId).flatMap(entry => {
        if (entry.spell !== 'fear') return [entry]
        // Token IDs are local to a room. Only heroes can be present in both rooms.
        const source = room.tokens.find(t => t.id === entry.value)?.heroId
        const token = source && board.tokens.find(t => t.heroId === source)
        return token ? [{ ...entry, value: token.id }] : []
      })
      if (spells.length) away.push({ hero: row.heroId, spells })
    }
  }
  return away.length ? { awayHexes: away } : {}
}

export function endHex(board: GmEncounter, caster: number, spell?: string): GmEncounter {
  const prior = board.hexes?.find(h => h.heroId === caster)
  if (!prior || spell && !prior.spells.includes(spell)) return board
  const kept = spell ? prior.spells.filter(id => id !== spell) : []
  const hexes = board.hexes!.filter(h => h !== prior)
  if (kept.length) hexes.push({ ...prior, spells: kept })
  const enemies = board.enemies.map(enemy => {
    for (const effect of enemy.effects ?? []) {
      if (effect.name.startsWith(spell ? tag(spell, caster) : 'hex-') && Number(effect.name.split(':')[1]) === caster)
        enemy = gmFinishEffect(enemy, effect, undefined, true)
    }
    return enemy
  })
  return { ...board, enemies, hexes: hexes.length ? hexes : undefined }
}

// Waking, dousing, breaking a Charm or losing sight of Fear's source
// can remove just one of the two spells maintained by Grudge Bearer.
export function syncHexes(state: LeagueBattle) {
  let board = state.encounter
  for (const row of board.hexes ?? []) {
    const spells = activeHexSpells(board, row.heroId).map(entry => entry.spell)
    if (!spells.length || !state.heroes.some(hero => hero.id === row.heroId && !hero.fallen))
      board = endHex(board, row.heroId)
    else if (spells.length !== row.spells.length)
      board = { ...board, hexes: board.hexes?.map(h => h === row ? { ...h, spells } : h) }
  }
  const away = state.awayHexes?.filter(entry => state.heroes.some(h => h.id === entry.hero && !h.fallen)
    && !board.hexes?.some(row => row.heroId === entry.hero))
  if (board === state.encounter && away?.length === state.awayHexes?.length) return state
  const pending = state.pending
  return { ...state, encounter: board, awayHexes: away?.length ? away : undefined,
    pending: pending?.kind === 'defense' ? { ...pending, exchange: { ...pending.exchange, encounter: board } } : pending }
}

function hexEffect(enemy: GmEnemy, caster: number, entry: HexSpell): GmTimedEffect | undefined {
  const { spell, value } = entry
  const burning = spell === 'burn' || spell === 'frostburn'
  const condition = isAffliction(spell) ? afflictions[spell] : burning ? 'burning'
    : spell === 'sleep' ? 'unconscious' : spell === 'hold' || spell === 'zap' && value === 1 ? 'paralyzed'
    : spell === 'doom' && value === 1 ? 'vulnerable' : spell === 'zap' ? 'dazed' : undefined
  if (condition && gmRecipientImmune({ type: 'creature', id: enemy.id, name: enemy.name, participant: enemy }, condition)) return
  const effects = enemy.effects ?? []
  if (effects.length >= gmLimits.counters) return
  const endsCondition = !!condition && (!enemy.conditions.includes(condition) || effects.some(e => e.condition === condition && e.endsCondition))
  return { id: nextGmId(effects), name: tag(spell, caster) + value, timing: 'manual',
    ...(condition && { condition, endsCondition }),
    ...(spell === 'charm' && { charmCaster: caster, continualCharm: true }),
    ...(spell === 'frostburn' && { frostburn: true }),
    ...(spell === 'burn' && { burnSource: caster, burnCaster: true, timing: 'turn-start', die: value === 6 ? 6 : 4 }) }
}

function effectValue(cast: LeagueSpellCast, target: number) {
  const { request: { spell }, receipt } = cast
  if (!receipt) return
  const condition = receipt.conditions?.find(c => c.kind === 'enemy' && c.target === target)
  if (receipt.shrunk?.some(r => r.kind === 'enemy' && r.target === target)) return 0
  if (receipt.glow?.recipients.some(r => r.kind === 'enemy' && r.target === target)) return 0
  if (receipt.doomed?.some(r => r.kind === 'enemy' && r.target === target)) return Number(condition?.condition === 'vulnerable')
  if (condition?.condition === 'burning') return condition.die
  if (condition) return spell === 'fear' ? cast.request.fearOf : Number(condition.condition === 'paralyzed')
  if (receipt.tempo?.recipients.some(r => r.kind === 'enemy' && r.target === target)) return receipt.tempo.feet
  if (receipt.guided?.includes(target)) return Number(deriveCharacter(cast.hero.choices).countPerk('unfailing-guidance') > 0)
  if (receipt.slowed?.some(r => r.kind === 'enemy' && r.target === target)
    || receipt.damage.some(hit => !hit.kind && hit.target === target && hit.drained !== undefined)) return 0
}

export function validHexSpell({ spell, value }: HexSpell) {
  return canHex(spell) && Number.isSafeInteger(value) && (spell === 'levitate' ? validLift(value) : spell === 'tempo' ? validTempo(value)
    : spell === 'fear' ? value > 0 : spell === 'burn' || spell === 'frostburn' ? value === 4 || value === 6 : value === 0 || value === 1)
}

export function bindHex(cast: LeagueSpellCast, target: number, away?: AwayHex[]): LeagueSpellCast | undefined {
  const { hero, request: { spell }, receipt } = cast
  if (hero.choices.heroClass !== 'witch' || hero.fallen || !receipt || !canHex(spell) || cast.request.mode === 'damage') return
  const value = effectValue(cast, target)
  if (value === undefined) return
  const actor = leagueCombatHero(hero)
  const prior = cast.encounter.hexes?.find(h => h.heroId === hero.id)
  const current = prior ? activeHexSpells(cast.encounter, hero.id) : away?.find(h => h.hero === hero.id)?.spells ?? []
  const keep = prior?.enemyId === target || (actor.level ?? 1) >= 4
  const entries = [...(keep ? current.filter(entry => entry.spell !== spell) : []), { spell, value }]
  if (entries.length > hexLimit(actor.level ?? 1)) return
  let board = endHex(cast.encounter, hero.id)
  let enemy = board.enemies.find(e => e.id === target && e.kind !== 'npc' && e.hp > 0 && !e.remains)
  if (!enemy || !board.tokens.some(t => t.enemyId === target && t.publication?.visible !== false)) return
  for (const entry of entries) {
    // Burn from the same caster shares one damage roll even if the
    // old countdown was stronger. Other casters keep their own fires.
    const fire: GmTimedEffect | undefined = entry.spell === 'burn'
      ? enemy.effects?.find(e => e.burnCaster && e.burnSource === hero.id) : undefined
    if (fire) enemy = gmFinishEffect(enemy, fire, undefined, true)
    const effect = hexEffect(enemy, hero.id, fire && fire.die === 6 ? { ...entry, value: 6 } : entry)
    if (!effect) {
      if (entry.spell === spell) return
      continue
    }
    const next = gmSetHex(board, actor, target, entry.spell)
    if (next === board) return
    board = next
    const conditions: GmEnemy['conditions'] = effect.condition ? [...new Set([...enemy.conditions, effect.condition])] : enemy.conditions
    enemy = { ...enemy, conditions, effects: [...enemy.effects ?? [], effect] }
  }
  return { ...cast, encounter: { ...board, enemies: board.enemies.map(e => e.id === target ? enemy! : e) },
    receipt: { ...receipt, hex: target } }
}

export function hexChoicesForCast(state: LeagueBattle, cast: LeagueSpellCast) {
  if (cast.hero.choices.heroClass !== 'witch' || !cast.outcome || cast.outcome === 'fail' || cast.maintenance
    || !canHex(cast.request.spell) || cast.request.mode === 'damage') return []
  // Resolve only the declared effects against a copy, including HD limits,
  // immunity, missed recipients and lethal damage. No dice or resources commit.
  const applied = applyLeagueSpellCast(cast, [], state)
  if (!applied?.receipt) return []
  return applied.receipt.damage.flatMap(hit => !hit.kind && bindHex(applied, hit.target, state.awayHexes) ? [hit.target] : [])
}
