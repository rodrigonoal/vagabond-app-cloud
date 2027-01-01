import { gmFootprintCells } from '@vagabond/domain/gm-grid'
import { gmSquareVisibility } from '@vagabond/domain/gm-movement'
import { linkedToken, type GmEncounter, type GmHero, type GmToken } from '@vagabond/domain/gm-table'
import { leagueCombatTerrain } from './enemy-antimagic'
import type { LeagueFocus } from './spell-focus'

// The adventure has no mind flag. Treat the two animated objects
// and two slimes in the room roster as mindless (Alpha pp. 118–119,
// 172 and 174). This does not confer any condition immunity.
const mindless = new Set(['flying-sword', 'dungeonheart', 'ochre-jelly', 'gelatinous-cube'])
export const sightSources = ['ability-telepath', 'ability-witchsight', 'potion-esp'] as const
export type Sight = typeof sightSources[number]
export const isSight = (id: string): id is Sight => sightSources.some(s => s === id)
export const mindSight = (id?: Sight) => id === 'ability-telepath' || id === 'potion-esp'
export function focusedSight(focus: LeagueFocus | undefined, id: number): Sight | undefined {
  const source = focus?.[id]?.find(entry => isSight(entry.spell))?.spell
  return source && isSight(source) ? source : undefined
}

export function sightOf(hero?: GmHero) {
  return hero && 'focusedSight' in hero && typeof hero.focusedSight === 'string' && isSight(hero.focusedSight)
    ? hero.focusedSight : undefined
}

// Far has no upper bound in this adventure. Telepathy senses a mind,
// never an object, hidden publication, or an unopened area. The potion
// additionally stops at dense barriers. This never grants line of effect.
export function sensesBeing(board: GmEncounter, hero: number, target: GmToken | undefined, source?: Sight, blind = false) {
  if (!source || !target || target.publication?.visible === false || target.kind === 'object') return false
  if (source === 'ability-witchsight') return !blind
  const enemy = board.enemies.find(e => e.id === target.enemyId)
  if (enemy && mindless.has(enemy.profileId ?? '')) return false
  if (source !== 'potion-esp') return true
  const token = linkedToken(board, { type: 'hero', id: hero })
  if (!token) return false
  const clear = gmSquareVisibility(leagueCombatTerrain(board))
  return gmFootprintCells(token).some(a => gmFootprintCells(target).some(b => clear(a, b)))
}

export function castSense(board: GmEncounter, hero: number, targets: readonly { kind: string; id: number }[], source: Sight | undefined, blind: boolean) {
  return !!source && targets.length > 0 && targets.every(t => t.kind !== 'ice' && sensesBeing(board, hero,
    linkedToken(board, { type: t.kind === 'hero' ? 'hero' : 'creature', id: t.id }), source, blind))
}
