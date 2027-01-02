import { deriveCharacter } from '@vagabond/domain/character'
import { gmFinishEffect } from '@vagabond/domain/gm-tactical-events'
import { recordLeagueRoundCondition } from './combat-conditions'
import type { LeagueBattle } from './combat-round'
import { leagueCombatHero, recordLeagueCombatHero } from './combat-hero'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmRecipientImmune } from '@vagabond/domain/gm-resolution'
import { gmAddTimedCondition } from '@vagabond/domain/gm-tactical-events'
import { gmHeroForm, gmDruidProfile } from '@vagabond/domain/gm-druid'
import { illumination, lightPaths, sceneryLights } from '@vagabond/domain/gm-lights'
import { gmLimits, nextGmId, type GmEnemy, type GmEncounter, type GmHero, type GmTimedEffect } from '@vagabond/domain/gm-table'
import { gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'
import type { GmLightSource } from '@vagabond/domain/light-items'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'
import type { LeagueFocus } from './spell-focus'

export type Glow = 'shade' | 'light' | 'moon'
export const isGlow = (spell: unknown): spell is Glow => spell === 'shade' || spell === 'light' || spell === 'moon'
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
      const hex = effect.name.startsWith('hex-shade:') || effect.name.startsWith('hex-light:') || effect.name.startsWith('hex-moon:')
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
    const sources: GmLightSource[] = [...spells.keys()].flatMap(id => id === 'shade' ? [] : [{ id, on: true }])
    if (!sources.length) return token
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

// A mobile Shade follows the actual footprint. Use the same walls and
// diagonal corner rules as a carried light. Keep cells out of the save.
export function shadeCells(board: GmEncounter, heroes: readonly GmHero[]) {
  const sources = emitters(board, heroes)
  return coveredCells(board, board.tokens.filter(token => sources.get(token.id)?.has('shade')))
}

function coveredCells(board: GmEncounter, origins: readonly GmToken[]) {
  const cells = new Map<number, GmPoint>()
  for (const token of origins) {
    const footprint = gmFootprintCells(token)
    const paths = lightPaths(board.columns, board.tokens, board.relief)
    for (const origin of footprint) {
      const visible = paths(origin, footprint)
      for (let y = Math.max(0, origin.y - 1); y <= Math.min(board.rows - 1, origin.y + 1); y++) {
        for (let x = Math.max(0, origin.x - 1); x <= Math.min(board.columns - 1, origin.x + 1); x++) {
          if (visible({ x, y })) cells.set(y * board.columns + x, { x, y })
        }
      }
    }
  }
  return cells
}

export const mundaneLight = (source: GmLightSource) =>
  !['moon', 'light', 'moonlit-blade', 'oil-bladefire', 'torch-frigidflame', 'torch-sentry', 'torch-repel-beast',
    'candle-insectbane', 'candle-restful', 'candle-calming', 'sunrod'].includes(source.id)

const sees = (senses?: string) => /Darksight|Darkvision|Blindsight|Echolocation|Seismicsense/i.test(senses ?? '')
function seesInShade(board: GmEncounter, hero: LeagueBattle['heroes'][number]) {
  const form = gmDruidProfile(gmHeroForm(board, hero.id))
  return form ? sees(form.profile.stats.Senses) : !!deriveCharacter(hero.choices).senses.length
}

export function shadeRisk(state: LeagueBattle, targets: readonly { id: number; kind?: string }[]) {
  const board = state.encounter
  const cells = coveredCells(board, board.tokens.filter(t => t.publication?.visible !== false &&
    targets.some(target => target.kind === 'ice' ? false : target.kind === 'enemy' ? t.enemyId === target.id : t.heroId === target.id)))
  return state.heroes.flatMap(hero => {
    const token = board.tokens.find(t => t.heroId === hero.id)
    return token && !hero.fallen && gmFootprintCells(token).some(p => cells.has(p.y * board.columns + p.x)) &&
      !leagueHeroInAntimagic(board, hero.id) && !seesInShade(board, hero) ? [hero.choices.name] : []
  })
}

export function syncShade(state: LeagueBattle): LeagueBattle {
  const relevant = (e: GmTimedEffect) => e.name === 'shade-contact' || e.name.includes(':shade:') || e.name.startsWith('hex-shade:')
  const board = state.encounter
  if (!board.enemies.some(e => e.effects?.some(relevant)) && !Object.values(state.effects).some(list => list.some(relevant))) return state
  const actors = state.heroes.map(hero => leagueCombatHero(hero, state.effects[hero.id]))
  const shade = shadeCells(board, actors)
  const covers = (p: GmPoint) => shade.has(p.y * board.columns + p.x)
  const inside = (token: GmToken) => gmFootprintCells(token).some(covers)
  const darkness = <T extends GmHero | GmEnemy>(actor: T, token: GmToken | undefined, sight: boolean): T => {
    const prior = actor.effects?.find(e => e.name === 'shade-contact')
    if (!actor.hp || sight || !token || !inside(token) || (token.heroId ? leagueHeroInAntimagic(board, token.heroId)
      : leagueEnemyInAntimagic(board, actor.id))) return prior ? gmFinishEffect(actor, prior, undefined, true) : actor
    return recordLeagueRoundCondition(actor, 'blinded', 'shade-contact')
  }
  const effects = { ...state.effects }
  const heroes = state.heroes.map((hero, index) => {
    const token = board.tokens.find(t => t.heroId === hero.id)
    const actor = darkness(actors[index], token, seesInShade(board, hero))
    if (actor === actors[index]) return hero
    effects[hero.id] = actor.effects ?? []
    return recordLeagueCombatHero(hero, actor, state.effects[hero.id])
  })
  const enemies = board.enemies.map(enemy => darkness(enemy, board.tokens.find(t => t.enemyId === enemy.id),
    sees(gmReferenceProfileById.get(enemy.profileId ?? '')?.stats.Senses)))
  const extinguish = (source: GmLightSource) => source.on && mundaneLight(source) ? { ...source, on: false } : source
  const tokens = board.tokens.map(token => {
    if (token.publication?.visible === false || !inside(token)) return token
    const lights = sceneryLights(token)
    return lights.some(light => light.on && mundaneLight(light)) ? { ...token, lights: lights.map(extinguish) } : token
  })
  const lighting = board.lighting?.points ? { ...board.lighting, points: board.lighting.points.map(p =>
    covers(p) ? { ...p, light: extinguish(p.light) } : p) } : board.lighting
  const encounter = { ...board, tokens, lighting, enemies }
  const pending = state.pending
  return { ...state, heroes, effects, encounter, pending: pending?.kind === 'defense' ? { ...pending,
    exchange: { ...pending.exchange, encounter, heroes: pending.exchange.heroes.map(actor => {
      const i = heroes.findIndex(hero => hero.id === actor.id)
      if (i < 0 || state.heroes[i] === heroes[i]) return actor
      const updated = leagueCombatHero(heroes[i], effects[actor.id])
      return { ...actor, effects: updated.effects, conditions: updated.conditions }
    }) } } : pending }
}
