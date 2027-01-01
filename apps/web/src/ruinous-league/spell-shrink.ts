import { gmFootprintCells, gmFootprintsOverlap, type GmPoint } from '@vagabond/domain/gm-grid'
import { gmCenterAnchor, gmFootprintCenter } from '@vagabond/domain/gm-path'
import { gmSizeFootprint, gmTokenSize } from '@vagabond/domain/gm-size'
import { gmLimits, gmSizes, nextGmId, type GmEncounter, type GmTimedEffect, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatHero } from './combat-hero'
import type { LeagueBattle } from './combat-round'
import { leagueEnemyInAntimagic, leagueHeroInAntimagic } from './enemy-antimagic'

// Touch and Remote select whole individuals. A geometric Delivery must
// cover every occupied square of the original miniature (p. 97).
export function fitsDelivery(token: GmToken, cells: GmPoint[]) {
  return gmFootprintCells(token).every(p => cells.some(c => c.x === p.x && c.y === p.y))
}

export function recordShrink(prior: GmTimedEffect[] = [], caster: number, critical: boolean) {
  const name = 'shrink:' + caster
  const existing = prior.find(e => e.name === name)
  if (existing?.die && !critical || !existing && prior.length >= gmLimits.counters) return prior
  const effect: GmTimedEffect = { id: existing?.id ?? nextGmId(prior), name, timing: 'round',
    ...(critical ? { die: 6 as const } : { remaining: 1 }) }
  return [...prior.filter(e => e !== existing), effect]
}

function restoreBody(board: GmEncounter, token: GmToken, tokens: GmToken[]) {
  const { width, height, size, shape, footprint, dx, dy } = token.shrunk!
  const original = { ...token, width, height, size, shape, footprint, shrunk: undefined }
  const anchors = gmFootprintCells({ ...original, x: 0, y: 0 }).map(cell =>
    ({ ...original, x: token.x - cell.x, y: token.y - cell.y }))
  const distance = (p: GmPoint) => Math.abs(p.x - token.x - dx) + Math.abs(p.y - token.y - dy)
  const blocked = tokens.filter(t => t.id !== token.id && (t.terrain === 'wall' || t.door && t.door !== 'open'
    || t.spellIce || t.heroId || t.enemyId && board.enemies.some(e => e.id === t.enemyId && e.hp)))
  // Grow around the current square, preferring the exact original anchor.
  // If trapped in a passage, keep the compressed footprint until clear.
  return anchors.sort((a, b) => distance(a) - distance(b)).find(t => t.x >= 0 && t.y >= 0
    && t.x + (width ?? 1) <= board.columns && t.y + (height ?? 1) <= board.rows
    && !blocked.some(other => gmFootprintsOverlap(other, t))) ?? { ...token, size, shrunk: { ...token.shrunk!, compressed: true as const } }
}

export function syncShrink(state: LeagueBattle): LeagueBattle {
  const { encounter } = state
  const active = ['heroes', 'enemies', 'surprise'].includes(state.phase)
  const focus = Object.values(state.focus ?? {}).flat().filter(e => e.spell === 'shrink')
  const tokens = [...encounter.tokens]
  for (const [index, t] of tokens.entries()) {
    if (!t.heroId && !t.enemyId) continue
    const enemy = t.enemyId && encounter.enemies.find(e => e.id === t.enemyId)
    const effects = t.heroId ? state.effects[t.heroId] : enemy ? enemy.effects : undefined
    const affected = active && (effects?.some(e => /^(?:hex-)?shrink:/.test(e.name))
      || focus.some(e => t.heroId ? e.targets.includes(t.heroId) : e.enemies.includes(t.enemyId!)))
    if (!affected && !t.shrunk) continue
    const hero = t.heroId && state.heroes.find(h => h.id === t.heroId)
    const reduced = affected && (hero ? !hero.fallen && !leagueHeroInAntimagic(encounter, hero.id)
      : enemy && enemy.hp > 0 && !leagueEnemyInAntimagic(encounter, enemy.id))
    if (!reduced) {
      if (t.shrunk) tokens[index] = restoreBody(encounter, t, tokens)
      continue
    }
    if (t.shrunk && !t.shrunk.compressed) continue
    const { width, height, size, shape, footprint, facing, movementMode } = t.shrunk ?? t
    const smaller = gmSizes[Math.max(0, gmTokenSize(t, encounter.enemies, hero ? [leagueCombatHero(hero)] : []) - 1)]
    const body = gmSizeFootprint(smaller)
    const position = gmCenterAnchor(gmFootprintCenter(t), body, encounter)
    tokens[index] = { ...t, ...body, ...position, size: smaller, footprint: undefined, shape: undefined,
      shrunk: { width, height, size, shape, footprint, facing, movementMode, dx: t.x - position.x, dy: t.y - position.y } }
  }
  if (tokens.every((t, i) => t === encounter.tokens[i])) return state
  const board = { ...encounter, tokens }
  const pending = state.pending
  return { ...state, encounter: board, ...(pending?.kind === 'defense' && { pending: { ...pending,
    exchange: { ...pending.exchange, encounter: board } } }) }
}
