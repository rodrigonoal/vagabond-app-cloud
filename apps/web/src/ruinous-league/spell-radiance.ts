import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmAddTimedCondition } from '@vagabond/domain/gm-tactical-events'
import type { gmHeroForm } from '@vagabond/domain/gm-druid'
import { illumination } from '@vagabond/domain/gm-lights'
import { gmLimits, nextGmId, type GmEnemy, type GmEncounter, type GmHero, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { GmLightSource } from '@vagabond/domain/light-items'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import type { LeagueFocus } from './spell-focus'

export type Glow = 'light' | 'moon'
export const isGlow = (spell: unknown): spell is Glow => spell === 'light' || spell === 'moon'
export type GlowFocus = { spell: Glow; source: number; enemies: number[]; targets: number[]; paidThrough: number; damage?: true }
export type GlowReceipt = { spell: Glow; recipients: { target: number; kind: 'hero' | 'enemy' }[] }

export function blindByLight<T extends GmHero | GmEnemy>(actor: T, form?: ReturnType<typeof gmHeroForm>): T {
  if (!actor.hp || gmRecipientImmune({ participant: actor, type: 'archived' in actor ? 'hero' : 'creature',
    name: actor.name, id: actor.id, form }, 'blinded')) return actor
  const next = gmAddTimedCondition(actor, 'blinded', 4, 'round')
  return next === actor ? actor : { ...next, conditions: [...new Set([...actor.conditions, 'blinded' as const])] }
}

export function recordGlow(effects: GmTimedEffect[] = [], spell: Glow, caster: number, focus = false): GmTimedEffect[] {
  const name = (focus ? 'glow-focus:' : 'glow:') + spell + ':' + caster
  if (effects.some(e => e.name === name) || effects.length >= gmLimits.counters) return effects
  return [...effects, { name, id: nextGmId(effects), timing: 'round', remaining: 1 }]
}

export function syncGlow(prior: GmTimedEffect[], focus: LeagueFocus, round: number, side: 'hero' | 'enemy', id: number) {
  let effects = prior.filter(e => !e.name.startsWith('glow-focus:'))
  for (const [caster, entries] of Object.entries(focus)) {
    for (const entry of entries) {
      if ('enemies' in entry && isGlow(entry.spell) && entry.paidThrough === round &&
        (side === 'hero' ? entry.targets : entry.enemies).includes(id)) effects = recordGlow(effects, entry.spell, Number(caster), true)
    }
  }
  return effects
}

function emitters(board: GmEncounter, heroes: readonly GmHero[]) {
  const lights = new Map<number, Map<Glow, number>>()
  for (const token of board.tokens) {
    if (token.kind === 'object' || token.publication?.visible === false) continue
    const actor = token.heroId ? heroes.find(h => h.id === token.heroId) : board.enemies.find(e => e.id === token.enemyId)
    if (!actor?.hp) continue
    for (const effect of actor.effects ?? []) {
      const hex = effect.name.startsWith('hex-light:') || effect.name.startsWith('hex-moon:')
      if (!hex && !effect.name.startsWith('glow:') && !effect.name.startsWith('glow-focus:')) continue
      const [, spell, caster] = (hex ? effect.name.replace('hex-', 'hex:') : effect.name).split(':')
      if (!isGlow(spell) || leagueHeroInAntimagic(board, Number(caster)) || (token.heroId
        ? leagueHeroInAntimagic(board, token.heroId) : leagueEnemyInAntimagic(board, actor.id))) continue
      const sources = lights.get(token.id) ?? new Map<Glow, number>()
      sources.set(spell, Number(caster))
      lights.set(token.id, sources)
    }
  }
  return lights
}

export function withGlow(board: GmEncounter, heroes: readonly GmHero[]) {
  const lights = emitters(board, heroes)
  if (!lights.size) return board
  return { ...board, tokens: board.tokens.map(token => {
    const spells = lights.get(token.id)
    if (!spells) return token
    const sources: GmLightSource[] = [...spells.keys()].map(id => ({ id, on: true, appearance: 'orb' }))
    return { ...token, lights: [...token.lights ?? [], ...sources] }
  }) }
}

// Moon burns the creature subtype. Knowing the Shapechanger perk does not
// turn a druid into a Cryptid. Several overlapping lights still cause one d6.
export function moonExposure(board: GmEncounter, heroes: readonly GmHero[]) {
  const victims = board.enemies.filter(e => e.hp && e.profileId &&
    gmEncounterCreatureById.get(e.profileId)?.type.includes('Shapechanger') && !leagueEnemyInAntimagic(board, e.id))
  const exposed = new Map<number, number>()
  if (!victims.length) return exposed
  const sources = emitters(board, heroes)
  const lit = withGlow(board, heroes)
  const field = illumination(board.columns, board.rows, lit.tokens, board.relief)
  for (const enemy of victims) {
    const token = board.tokens.find(t => t.enemyId === enemy.id)
    if (!token) continue
    const cells = gmFootprintCells(token).map(p => p.x + board.columns * p.y)
    const source = field.emitters.find(source => source.source.id === 'moon' && cells.some(cell => source.cells.includes(cell)))
    if (source) exposed.set(enemy.id, sources.get(source.carrier)?.get('moon') ?? 0)
  }
  return exposed
}
